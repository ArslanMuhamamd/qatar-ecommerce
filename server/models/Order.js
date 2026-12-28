
import mongoose from "mongoose";


const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    slug: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    // Selected size/color variant, if applicable.
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    variantSize: {
      type: String,
      default: "",
    },

    variantColor: {
      type: String,
      default: "",
    },
  },
  {
    _id: false,
  }
);


const orderSchema = new mongoose.Schema(
  {
    // Customer-friendly 6-digit order number.
    // Optional so existing orders remain valid.
    orderNumber: {
      type: Number,
      min: 100000,
      max: 999999,
      validate: {
        validator: Number.isInteger,
        message: "Order number must be a 6-digit integer",
      },
    },

    customer: {

      fullName: {
        type: String,
        required: true,
        trim: true,
      },

      phone: {
        type: String,
        required: true,
        trim: true,
      },

      email: {
        type: String,
        trim: true,
        lowercase: true,
        default: "",
      },
    },

    gift: {
      type: new mongoose.Schema({
        recipient: { type: String, trim: true, required: true, maxlength: 100 },
        phone: { type: String, required: true, match: /^\d{8}$/ },
        message: { type: String, trim: true, maxlength: 250, default: "" },
      }, { _id: false }),
      default: undefined,
    },

    delivery: {
      requestedWindow: String,
      area: {
        type: String,
        required: true,
        trim: true,
      },

      address: {
        type: String,
        required: true,
        trim: true,
      },

      notes: {
        type: String,
        trim: true,
        default: "",
      },
    },

    items: {
      type: [orderItemSchema],
      required: true,
    },

    // Original subtotal before discounts.
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    // Coupon used for this order.
    // Needed to restore coupon usage on cancellation.
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      default: null,
    },

    // Snapshot of the code used at checkout.
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    // Discount deducted from the subtotal, in QAR.
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    deliveryFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Final total =
    // subtotal - discountAmount + deliveryFee
    total: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "online", "bank_transfer"],
      default: "cod",
    },

    paymentStatus: {
      type: String,
      enum: [
        "pending",
        "paid",
        "failed",
        "refunded",
      ],
      default: "pending",
    },

    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "preparing",
        "out-for-delivery",
        "delivered",
        "cancelled",
      ],
      default: "pending",
    },


    // Record when each order status was reached.
    // Existing orders remain compatible.
    statusHistory: {
      type: [
        {
          status: {
            type: String,
            required: true,
            enum: [
              "pending",
              "confirmed",
              "preparing",
              "out-for-delivery",
              "delivered",
              "cancelled",
            ],
          },

          changedAt: {
            type: Date,
            default: Date.now,
          },

          changedBy: {
            type: String,
            enum: ["system", "admin"],
            default: "system",
          },
        },
      ],
      default: [],
    },


    // Only the hash of the private tracking code
    // is stored. Never return it in normal queries.
    confirmationTokenHash: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);


// Prevent two orders from receiving the same
// six-digit number.
//
// The partial index allows older orders to
// remain without an orderNumber.
orderSchema.index(
  { orderNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      orderNumber: { $type: "number" },
    },
  }
);
// Ensure the same private checkout token cannot
// create two different orders.
//
// This unique index is part of duplicate-order
// protection for retries and repeated submissions.
orderSchema.index(
  { confirmationTokenHash: 1 },
  {
    unique: true,
    partialFilterExpression: {
      confirmationTokenHash: { $type: "string" },
    },
  }
);


const Order = mongoose.model(
  "Order",
  orderSchema
);

export default Order;
