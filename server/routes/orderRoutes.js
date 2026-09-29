import express from "express";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Product from "../models/Product.js";

const router = express.Router();

// CREATE a new order
router.post("/", async (req, res) => {
  try {
    const {
      customer,
      delivery,
      items,
      paymentMethod = "cod",
    } = req.body;

    // Basic validation
    if (!customer?.fullName || !customer?.phone) {
      return res.status(400).json({
        message: "Customer name and phone number are required",
      });
    }

    if (!delivery?.area || !delivery?.address) {
      return res.status(400).json({
        message: "Delivery area and address are required",
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order must contain at least one product",
      });
    }

    // Combine duplicate product entries
    const requestedItems = new Map();

    for (const item of items) {
      if (
        !mongoose.Types.ObjectId.isValid(item.product) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity",
        });
      }

      const productId = item.product.toString();

      requestedItems.set(
        productId,
        (requestedItems.get(productId) || 0) + item.quantity
      );
    }

    const productIds = [...requestedItems.keys()];

    // Get real products from MongoDB
    const products = await Product.find({
      _id: {
        $in: productIds,
      },
      isActive: true,
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        message: "One or more products are unavailable",
      });
    }

    const orderItems = [];

    let subtotal = 0;

    for (const product of products) {
      const quantity = requestedItems.get(
        product._id.toString()
      );

      // Check actual stock from MongoDB
      if (quantity > product.stock) {
        return res.status(400).json({
          message: `Only ${product.stock} units of ${product.name} are available`,
        });
      }

      const itemTotal = product.price * quantity;

      subtotal += itemTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        image:
          product.images && product.images.length > 0
            ? product.images[0]
            : "",
        price: product.price,
        quantity,
      });
    }

    // We'll add real delivery pricing later
    const deliveryFee = 0;

    const total = subtotal + deliveryFee;

    const order = await Order.create({
      customer: {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email || "",
      },

      delivery: {
        area: delivery.area,
        address: delivery.address,
        notes: delivery.notes || "",
      },

      items: orderItems,

      subtotal,
      deliveryFee,
      total,

      paymentMethod,

      paymentStatus: "pending",
      orderStatus: "pending",
    });

    res.status(201).json({
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create order",
      error: error.message,
    });
  }
});

export default router;