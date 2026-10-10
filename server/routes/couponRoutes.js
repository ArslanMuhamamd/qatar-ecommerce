
import express from "express";
import mongoose from "mongoose";

import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import adminAuth from "../middleware/adminAuth.js";

import {
  normalizeCouponCode,
  validateCouponForSubtotal,
} from "../utils/couponPricing.js";

const router = express.Router();

// --------------------------------------------------
// PUBLIC: Validate a coupon against actual cart prices
// POST /api/coupons/validate
// --------------------------------------------------
router.post("/validate", async (req, res) => {
  try {
    const { code, items } = req.body || {};

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return res.status(400).json({
        message: "Please provide a valid shopping cart.",
      });
    }

    const requestedItems = new Map();

    for (const item of items) {
      const productId = item?.product;
      const quantity = item?.quantity;

      if (
        typeof productId !== "string" ||
        !/^[a-f\d]{24}$/i.test(productId) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity.",
        });
      }

      const normalizedId = productId.toLowerCase();

      const existingQuantity =
        requestedItems.get(normalizedId) || 0;

      const combinedQuantity =
        existingQuantity + quantity;

      if (!Number.isSafeInteger(combinedQuantity)) {
        return res.status(400).json({
          message: "Invalid product quantity.",
        });
      }

      requestedItems.set(
        normalizedId,
        combinedQuantity
      );
    }

    const productIds = [...requestedItems.keys()];

    // Use real product prices from MongoDB.
    const products = await Product.find({
      _id: {
        $in: productIds.map(
          (id) => new mongoose.Types.ObjectId(id)
        ),
      },
      isActive: true,
    })
      .select("_id name price stock")
      .lean();

    if (products.length !== productIds.length) {
      return res.status(400).json({
        message:
          "One or more products are unavailable.",
      });
    }

    let subtotalCents = 0;

    for (const product of products) {
      const quantity = requestedItems.get(
        product._id.toString()
      );

      const stock = Number(product.stock);
      const price = Number(product.price);

      if (
        !Number.isFinite(stock) ||
        quantity > stock
      ) {
        return res.status(400).json({
          message:
            `Only ${stock} units of ${product.name} are available.`,
        });
      }

      if (
        !Number.isFinite(price) ||
        price < 0
      ) {
        return res.status(400).json({
          message: "Invalid product price.",
        });
      }

      const unitPriceCents = Math.round(price * 100);

      const lineTotalCents =
        unitPriceCents * quantity;

      if (
        !Number.isSafeInteger(lineTotalCents) ||
        !Number.isSafeInteger(
          subtotalCents + lineTotalCents
        )
      ) {
        return res.status(400).json({
          message: "Invalid order subtotal.",
        });
      }

      subtotalCents += lineTotalCents;
    }

    const subtotal = subtotalCents / 100;

    const result = await validateCouponForSubtotal({
      code,
      subtotal,
    });

    return res.status(200).json({
      valid: true,
      couponCode: result.couponCode,
      discountType: result.coupon.discountType,
      discountValue: result.coupon.discountValue,
      subtotal,
      discountAmount: result.discountAmount,
      discountedSubtotal: result.discountedSubtotal,
      currency: "QAR",
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({
        valid: false,
        message: error.message,
      });
    }

    console.error(
      "Coupon validation error:",
      error.message
    );

    return res.status(500).json({
      valid: false,
      message:
        "Could not validate the discount code. Please try again.",
    });
  }
});

// --------------------------------------------------
// ADMIN: List all coupons
// GET /api/coupons/admin
// --------------------------------------------------
router.get("/admin", adminAuth, async (req, res) => {
  try {
    const coupons = await Coupon.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      coupons,
    });
  } catch (error) {
    console.error(
      "Could not load coupons:",
      error.message
    );

    return res.status(500).json({
      message: "Could not load discount codes.",
    });
  }
});

// --------------------------------------------------
// ADMIN: Create a coupon
// POST /api/coupons/admin
// --------------------------------------------------
router.post("/admin", adminAuth, async (req, res) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      minSubtotal = 0,
      startsAt = null,
      expiresAt = null,
      maxUses = null,
      isActive = true,
    } = req.body || {};

    // Validate and normalize the code.
    const normalizedCode =
      normalizeCouponCode(code);

    // Only support percentage or fixed discounts.
    if (
      !["percentage", "fixed"].includes(
        discountType
      )
    ) {
      return res.status(400).json({
        message: "Invalid discount type.",
      });
    }

    // Validate the discount value.
    if (
      typeof discountValue !== "number" ||
      !Number.isFinite(discountValue) ||
      discountValue <= 0
    ) {
      return res.status(400).json({
        message:
          "Discount value must be greater than zero.",
      });
    }

    if (
      discountType === "percentage" &&
      discountValue > 100
    ) {
      return res.status(400).json({
        message:
          "Percentage discounts cannot exceed 100%.",
      });
    }

    // Money values must use a maximum of two decimals.
    if (
      discountType === "fixed" &&
      !Number.isSafeInteger(
        Math.round(discountValue * 100)
      )
    ) {
      return res.status(400).json({
        message: "Invalid fixed discount amount.",
      });
    }

    if (
      discountType === "fixed" &&
      Math.abs(
        discountValue * 100 -
        Math.round(discountValue * 100)
      ) > 0.000001
    ) {
      return res.status(400).json({
        message:
          "Fixed discounts must have no more than two decimal places.",
      });
    }

    // Minimum subtotal validation.
    if (
      typeof minSubtotal !== "number" ||
      !Number.isFinite(minSubtotal) ||
      minSubtotal < 0 ||
      !Number.isSafeInteger(
        Math.round(minSubtotal * 100)
      )
    ) {
      return res.status(400).json({
        message: "Invalid minimum order amount.",
      });
    }

    if (
      Math.abs(
        minSubtotal * 100 -
        Math.round(minSubtotal * 100)
      ) > 0.000001
    ) {
      return res.status(400).json({
        message:
          "Minimum order amount must have no more than two decimal places.",
      });
    }

    // Usage limits are optional.
    if (
      maxUses !== null &&
      (
        !Number.isSafeInteger(maxUses) ||
        maxUses < 1
      )
    ) {
      return res.status(400).json({
        message:
          "Usage limit must be a positive whole number.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "Invalid active status.",
      });
    }

    // Validate optional dates.
    const parseOptionalDate = (value) => {
      if (value === null || value === "") {
        return null;
      }

      if (typeof value !== "string") {
        throw Object.assign(
          new Error("Please enter a valid date."),
          { statusCode: 400 }
        );
      }

      const parsed = new Date(value);

      if (Number.isNaN(parsed.getTime())) {
        throw Object.assign(
          new Error("Please enter a valid date."),
          { statusCode: 400 }
        );
      }

      return parsed;
    };

    const startDate = parseOptionalDate(startsAt);
    const expirationDate =
      parseOptionalDate(expiresAt);

    if (
      startDate &&
      expirationDate &&
      expirationDate <= startDate
    ) {
      return res.status(400).json({
        message:
          "Expiration date must be after the start date.",
      });
    }

    // Check if the code already exists.
    const existingCoupon = await Coupon.findOne({
      code: normalizedCode,
    });

    if (existingCoupon) {
      return res.status(409).json({
        message:
          "This discount code already exists.",
      });
    }

    // Only explicitly permitted fields are saved.
    // The client cannot set usedCount.
    const coupon = await Coupon.create({
      code: normalizedCode,
      discountType,
      discountValue,
      minSubtotal,
      startsAt: startDate,
      expiresAt: expirationDate,
      maxUses,
      isActive,
      usedCount: 0,
    });

    return res.status(201).json({
      message: "Discount code created successfully.",
      coupon,
    });
  } catch (error) {
    // Handle a duplicate code created concurrently.
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "This discount code already exists.",
      });
    }

    if (
      error.statusCode === 400 ||
      error.name === "ValidationError"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error(
      "Coupon creation error:",
      error.message
    );

    return res.status(500).json({
      message: "Could not create discount code.",
    });
  }
});


//
// ADMIN: Enable or disable a coupon
// PATCH /api/coupons/admin/:couponId/status
//
// Example body:
// {
//   "isActive": false
// }
//
router.patch(
  "/admin/:couponId/status",
  adminAuth,
  async (req, res) => {
    try {
      const { couponId } = req.params;
      const { isActive } = req.body || {};

      // Validate the coupon ID.
      if (!/^[a-f\d]{24}$/i.test(couponId)) {
        return res.status(400).json({
          message: "Invalid discount code ID.",
        });
      }

      // Only accept a real boolean.
      // Strings such as "false" must not be accepted.
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          message:
            "Please provide a valid active status.",
        });
      }

      // Update only the enabled/disabled state.
      // Usage count and discount details remain unchanged.
      const coupon = await Coupon.findByIdAndUpdate(
        couponId,
        {
          $set: {
            isActive,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!coupon) {
        return res.status(404).json({
          message: "Discount code not found.",
        });
      }

      return res.status(200).json({
        message: isActive
          ? "Discount code enabled successfully."
          : "Discount code disabled successfully.",
        coupon,
      });
    } catch (error) {
      console.error(
        "Coupon status update error:",
        error.message
      );

      return res.status(500).json({
        message:
          "Could not update discount code status.",
      });
    }
  }
);


export default router;
