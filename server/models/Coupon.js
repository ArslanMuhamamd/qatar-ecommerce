
import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    // Example: WELCOME10
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 32,
      match: /^[A-Z0-9_-]+$/,
    },

    // Percentage: 10% off
    // Fixed: QAR 25 off
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },

    discountValue: {
      type: Number,
      required: true,
      min: 0.01,
      validate: {
        validator: function (value) {
          if (!Number.isFinite(value)) {
            return false;
          }

          if (this.discountType === "percentage") {
            return value <= 100;
          }

          return true;
        },
        message:
          "Percentage discounts cannot exceed 100%.",
      },
    },

    // Minimum product subtotal required.
    // Delivery fees are not included.
    minSubtotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Optional start date.
    startsAt: {
      type: Date,
      default: null,
    },

    // Optional expiration date.
    expiresAt: {
      type: Date,
      default: null,
      validate: {
        validator: function (value) {
          if (!value || !this.startsAt) {
            return true;
          }

          return value > this.startsAt;
        },
        message:
          "Expiration date must be after the start date.",
      },
    },

    // Null means unlimited uses.
    maxUses: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator: (value) =>
          value === null ||
          Number.isInteger(value),
        message: "Usage limit must be a whole number.",
      },
    },

    // Increased only after a successful order.
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Usage count must be a whole number.",
      },
    },

    // Admin can enable or disable the code.
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Each discount code must be unique.
couponSchema.index(
  { code: 1 },
  { unique: true }
);

const Coupon = mongoose.model(
  "Coupon",
  couponSchema
);

export default Coupon;
