
import express from "express";
import mongoose from "mongoose";
import crypto from "crypto";

import Review from "../models/Review.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();

// GET approved reviews for a product.
// Public endpoint: never expose order IDs or tracking codes.
router.get("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const reviews = await Review.find({
      product: productId,
      status: "approved",
    })
      .select("rating comment language createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const reviewCount = reviews.length;

    const averageRating =
      reviewCount > 0
        ? reviews.reduce(
            (sum, review) => sum + review.rating,
            0
          ) / reviewCount
        : 0;

    return res.status(200).json({
      reviews,
      reviewCount,
      averageRating: Number(averageRating.toFixed(1)),
    });
  } catch (error) {
    console.error("Fetch product reviews error:", error.message);

    return res.status(500).json({
      message: "Could not load product reviews.",
    });
  }
});

// POST a verified purchase review.
// Requires the order's private confirmation/tracking code.
router.post("/", async (req, res) => {
  try {
    const {
      orderId,
      productId,
      confirmationToken,
      rating,
      comment,
      language = "en",
    } = req.body || {};

    if (
      typeof orderId !== "string" ||
      typeof productId !== "string" ||
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !mongoose.Types.ObjectId.isValid(productId) ||
      typeof confirmationToken !== "string" ||
      !/^[0-9a-fA-F]{64}$/.test(confirmationToken)
    ) {
      return res.status(400).json({
        message: "Invalid order or tracking details.",
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5.",
      });
    }

    if (
      typeof comment !== "string" ||
      comment.trim().length < 10 ||
      comment.trim().length > 1000
    ) {
      return res.status(400).json({
        message: "Review must contain 10 to 1000 characters.",
      });
    }

    if (!["en", "ar"].includes(language)) {
      return res.status(400).json({
        message: "Invalid review language.",
      });
    }

    // Hash the provided private code.
    // The original code is never stored in the Review.
    const confirmationTokenHash = crypto
      .createHash("sha256")
      .update(confirmationToken)
      .digest("hex");

    // Verify:
    // 1. The order exists.
    // 2. The private tracking code matches.
    // 3. The order has been delivered.
    // 4. The product was purchased in that order.
    const verifiedOrder = await Order.findOne({
      _id: orderId,
      confirmationTokenHash,
      orderStatus: "delivered",
      "items.product": productId,
    }).select("_id");

    if (!verifiedOrder) {
      return res.status(403).json({
        message:
          "A verified delivered order containing this product is required.",
      });
    }

    const productExists = await Product.exists({
      _id: productId,
    });

    if (!productExists) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // The unique index in Review.js prevents
    // duplicate reviews for the same order/product.
    const review = await Review.create({
      product: productId,
      order: verifiedOrder._id,
      rating,
      comment: comment.trim(),
      language,
      status: "pending",
    });

    return res.status(201).json({
      message: "Review submitted for admin approval.",
      review: {
        _id: review._id,
        status: review.status,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "This product has already been reviewed for this order.",
      });
    }

    console.error("Submit review error:", error.message);

    return res.status(500).json({
      message: "Could not submit review.",
    });
  }
});

// GET reviews for admin moderation.
// Protected: only logged-in admins can access.
router.get("/admin", adminAuth, async (req, res) => {
  try {
    const status = req.query.status || "pending";

    if (
      !["pending", "approved", "rejected"].includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid review status.",
      });
    }

    const reviews = await Review.find({ status })
      .populate("product", "name nameAr slug")
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json(reviews);
  } catch (error) {
    console.error("Fetch admin reviews error:", error.message);

    return res.status(500).json({
      message: "Could not load reviews.",
    });
  }
});

// APPROVE, REJECT, or RESET a review.
// Protected: only admins can change review status.
router.patch(
  "/admin/:reviewId/status",
  adminAuth,
  async (req, res) => {
    try {
      const { reviewId } = req.params;
      const { status } = req.body || {};

      if (!mongoose.Types.ObjectId.isValid(reviewId)) {
        return res.status(400).json({
          message: "Invalid review ID.",
        });
      }

      if (
        !["pending", "approved", "rejected"].includes(status)
      ) {
        return res.status(400).json({
          message: "Invalid review status.",
        });
      }

      const review = await Review.findByIdAndUpdate(
        reviewId,
        { status },
        {
          returnDocument: "after",
          runValidators: true,
        }
      );

      if (!review) {
        return res.status(404).json({
          message: "Review not found.",
        });
      }

      return res.status(200).json({
        message: "Review status updated successfully.",
        review: {
          _id: review._id,
          status: review.status,
        },
      });
    } catch (error) {
      console.error("Update review error:", error.message);

      return res.status(500).json({
        message: "Could not update review.",
      });
    }
  }
);

export default router;
