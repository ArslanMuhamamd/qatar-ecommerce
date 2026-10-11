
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
  },
  {
    _id: false,
  }
);

const orderSchema = new mongoose.Schema(
  {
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

    delivery: {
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
      enum: ["cod", "online"],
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

const Order = mongoose.model(
  "Order",
  orderSchema
);

export default Order;
