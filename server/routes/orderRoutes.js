import express from "express";
import mongoose from "mongoose";
import crypto from "crypto";

import Order from "../models/Order.js";
import {
  generateOrderNumber,
  isOrderNumberCollision,
} from "../utils/orderNumber.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import {
  validateCouponForSubtotal,
} from "../utils/couponPricing.js";
import {
  reserveCouponUsage,
} from "../utils/couponUsage.js";

import adminAuth from "../middleware/adminAuth.js";
import { getDeliveryFee } from "../config/deliveryFees.js";
import { rateLimit } from "express-rate-limit";


const router = express.Router();

// Notify the store owner after an order is successfully created.
// Email failures must never cancel a customer's order.
async function sendNewOrderEmail(order) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.warn(
      "Order notification skipped: RESEND_API_KEY is not configured."
    );
    return;
  }

  try {
    const recipient =
      process.env.ORDER_NOTIFICATION_EMAIL ||
      "arslanmuhammad.dev@gmail.com";

    const sender =
      process.env.RESEND_FROM_EMAIL ||
      "QatarStore <onboarding@resend.dev>";

    const orderItems = order.items.map((item) => {
      const itemTotal =
        Number(item.price) * Number(item.quantity);

      return (
        `${item.name} × ${item.quantity}` +
        ` — QAR ${itemTotal.toFixed(2)}`
      );
    });

    const adminBaseUrl = (
      process.env.CLIENT_URL ||
      "https://qatar-ecommerce.pages.dev"
    ).replace(/\/+$/, "");

    const message = [
      "New QatarStore order received!",
      "",
      `Order ID: ${order._id}`,
      "",
      `Customer: ${order.customer.fullName}`,
      `Phone: ${order.customer.phone}`,
      `Email: ${order.customer.email || "Not provided"}`,
      "",
      `Delivery Area: ${order.delivery.area}`,
      `Address: ${order.delivery.address}`,
      `Notes: ${order.delivery.notes || "None"}`,
      "",
      "Products:",
      ...orderItems,
      "",
      `Subtotal: QAR ${Number(order.subtotal).toFixed(2)}`,
      `Delivery Fee: QAR ${Number(order.deliveryFee).toFixed(2)}`,
      `Total: QAR ${Number(order.total).toFixed(2)}`,
      "",
      `Payment Method: ${
        order.paymentMethod === "cod"
          ? "Cash on Delivery"
          : order.paymentMethod
      }`,
      "",
      `View order: ${adminBaseUrl}/admin/orders/${order._id}`,
    ].join("\n");

    const response = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `qatarstore-order-${order._id}`,
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          subject: `New QatarStore Order - ${order._id}`,
          text: message,
        }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) {
      console.error(
        `Order notification failed: HTTP ${response.status}`
      );
      return;
    }

    console.log(
      `Order notification submitted for ${order._id}`
    );
  } catch (error) {
    console.error(
      "Order notification error:",
      error.message
    );
  }
}

// Public delivery fee quote
router.get("/delivery-quote", (req, res) => {
  const { area } = req.query;

  const deliveryFee = getDeliveryFee(area);

  if (deliveryFee === null) {
    return res.status(400).json({
      message: "Please select a valid delivery area.",
    });
  }

  return res.json({
    area,
    deliveryFee,
    currency: "QAR",
  });
});


// Limit attempts to guess six-digit order numbers.
// This protects the public tracking endpoint only.
const publicOrderTrackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message:
      "Too many tracking attempts. Please try again later.",
  },
});

// PUBLIC: Track an order using its six-digit number.
// Never return customer details or the private token.
router.get(
  "/track/:orderNumber",
  publicOrderTrackingLimiter,
  async (req, res) => {
    res.set("Cache-Control", "no-store");

    try {
      const { orderNumber } = req.params;

      // Accept exactly six digits.
      if (!/^[1-9][0-9]{5}$/.test(orderNumber)) {
        return res.status(400).json({
          message: "Enter a valid six-digit order number.",
        });
      }

      const order = await Order.findOne({
        orderNumber: Number(orderNumber),
      })
        .select(
          "orderNumber orderStatus statusHistory createdAt"
        )
        .lean();

      if (!order) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      // Explicitly build a safe public response.
      const statusHistory = Array.isArray(
        order.statusHistory
      )
        ? order.statusHistory.map((entry) => ({
            status: entry.status,
            changedAt: entry.changedAt,
          }))
        : [];

      return res.status(200).json({
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
        statusHistory,
      });
    } catch (error) {
      console.error(
        "Public order tracking error:",
        error.message
      );

      return res.status(500).json({
        message:
          "Unable to check order status right now.",
      });
    }
  }
);


// CREATE a new order
router.post("/", async (req, res) => {

  // Temporarily disable online payment until
// the payment gateway is integrated.
if (req.body?.paymentMethod !== "cod") {
  return res.status(400).json({
    message:
      "Online Payment is not available yet. Please use Cash on Delivery.",
  });
}

const selectedDeliveryFee = getDeliveryFee(
  req.body?.delivery?.area
);

if (selectedDeliveryFee === null) {
  return res.status(400).json({
    message: "Please select a valid delivery area.",
  });
}
  const session = await mongoose.startSession();

  try {
    const {
  customer,
  delivery,
  items,
  paymentMethod = "cod",
  couponCode = "",
} = req.body;

// An empty coupon is allowed.
// Any supplied coupon must be a string.
if (typeof couponCode !== "string") {
  return res.status(400).json({
    message: "Invalid discount code.",
  });
}

const enteredCouponCode = couponCode.trim();
    // Basic validation
    if (!customer?.fullName || !customer?.phone) {
      return res.status(400).json({
        message:
          "Customer name and phone number are required",
      });
    }

    if (!delivery?.area || !delivery?.address) {
      return res.status(400).json({
        message:
          "Delivery area and address are required",
      });
    }

    if (
      !items ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message:
          "Order must contain at least one product",
      });
    }

    // Combine duplicate products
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
        (requestedItems.get(productId) || 0) +
          item.quantity
      );
    }

    const productIds = [...requestedItems.keys()];

    let createdOrder;
    const confirmationToken =
  crypto.randomBytes(32).toString("hex");

   const confirmationTokenHash =
  crypto
    .createHash("sha256")
    .update(confirmationToken)
    .digest("hex");

    // Retry the complete transaction if a six-digit
// order number is already taken.
const MAX_ORDER_NUMBER_ATTEMPTS = 5;

for (
  let attempt = 0;
  attempt < MAX_ORDER_NUMBER_ATTEMPTS;
  attempt++
) {
  try {
    await session.withTransaction(async () => {
      const products = await Product.find({
        _id: {
          $in: productIds,
        },
        isActive: true,
      }).session(session);

      if (products.length !== productIds.length) {
        throw new Error(
          "One or more products are unavailable"
        );
      }

      const orderItems = [];
      let subtotal = 0;

      for (const product of products) {
        const quantity = requestedItems.get(
          product._id.toString()
        );

        if (quantity > product.stock) {
          throw new Error(
            `Only ${product.stock} units of ${product.name} are available`
          );
        }

        subtotal += product.price * quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          slug: product.slug,
          image:
            product.images &&
            product.images.length > 0
              ? product.images[0]
              : "",
          price: product.price,
          quantity,
        });

        // Reduce stock
        product.stock -= quantity;

        await product.save({
          session,
        });
      }


const deliveryFee = selectedDeliveryFee;

// Work in whole QAR cents to avoid decimal rounding errors.
const subtotalCents = Math.round(subtotal * 100);
const deliveryFeeCents = Math.round(deliveryFee * 100);

let appliedCoupon = null;
let appliedCouponCode = "";
let discountAmount = 0;

if (enteredCouponCode) {
  // Validate against product prices calculated on the server.
  const couponResult = await validateCouponForSubtotal({
    code: enteredCouponCode,
    subtotal: subtotalCents / 100,
    session,
  });

  // Reserve one coupon use inside this order transaction.
  // MongoDB rolls this back if order creation fails.
  await reserveCouponUsage({
    coupon: couponResult.coupon,
    session,
  });

  appliedCoupon = couponResult.coupon._id;
  appliedCouponCode = couponResult.couponCode;
  discountAmount = couponResult.discountAmount;
}

const discountCents = Math.round(
  discountAmount * 100
);

const totalCents =
  subtotalCents - discountCents + deliveryFeeCents;

const total = totalCents / 100;


      const orders = await Order.create(
  [
    {
      // Customer-friendly six-digit order number.
      orderNumber: generateOrderNumber(),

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

            subtotal: Math.round(subtotal * 100) / 100,

              coupon: appliedCoupon,
              couponCode: appliedCouponCode,
              discountAmount,

              deliveryFee,
              total,

            paymentMethod,


            paymentStatus: "pending",
            orderStatus: "pending",

            // Record the first event in the order timeline.
            statusHistory: [
              {
                status: "pending",
                changedAt: new Date(),
                changedBy: "system",
              },
            ],

            confirmationTokenHash,

          },
        ],
        {
          session,
        }
      );

            createdOrder = orders[0];
    });

    // Transaction committed successfully.
    break;
  } catch (error) {
    const canRetry =
      isOrderNumberCollision(error) &&
      attempt < MAX_ORDER_NUMBER_ATTEMPTS - 1;

    if (!canRetry) {
      throw error;
    }

    // MongoDB has rolled back the transaction.
    // The next attempt will generate a new number.
    console.warn(
      "Order number collision; retrying checkout transaction."
    );
  }
}

    // Send only after the order transaction succeeds.
// The helper handles email errors without affecting checkout.
// Send admin and customer notifications independently.
// Neither email can undo a successful order.
// Keep admin order notifications active.
// Customer emails will be enabled after domain verification.
await sendNewOrderEmail(createdOrder);

    const {
  confirmationTokenHash: _confirmationTokenHash,
  ...safeOrder
      } = createdOrder.toObject();

      res.status(201).json({
        message: "Order created successfully",
        order: safeOrder,
        confirmationToken,
      });
  } catch (error) {
        const statusCode =
        error.statusCode === 400 ||
        error.message.includes("available") ||
        error.message.includes("unavailable")
          ? 400
          : 500;

    res.status(statusCode).json({
      message:
        error.message || "Failed to create order",
    });
  } finally {
    await session.endSession();
  }
});

// GET all orders
// GET all orders - admin only
router.get("/", adminAuth, async (req, res) => {
  try {
    const orders = await Order.find().sort({
      createdAt: -1,
    });

    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
});

// GET customer order confirmation securely
router.post("/:id/confirmation", async (req, res) => {
  try {
    const { confirmationToken } = req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(req.params.id)
    ) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    if (!confirmationToken) {
      return res.status(401).json({
        message: "Confirmation token is required",
      });
    }

    const confirmationTokenHash = crypto
      .createHash("sha256")
      .update(confirmationToken)
      .digest("hex");

    const order = await Order.findOne({
      _id: req.params.id,
      confirmationTokenHash,
    });

    if (!order) {
      return res.status(401).json({
        message: "Invalid order confirmation token",
      });
    }

res.status(200).json({
  _id: order._id,
  orderNumber: order.orderNumber ?? null,

  customer: {

    fullName: order.customer.fullName,
  },

  delivery: {
    area: order.delivery.area,
  },

  items: order.items,


subtotal: order.subtotal,
couponCode: order.couponCode || "",
discountAmount: order.discountAmount || 0,
deliveryFee: order.deliveryFee,
total: order.total,



paymentMethod: order.paymentMethod,
paymentStatus: order.paymentStatus,
orderStatus: order.orderStatus,

// Securely return the order's status timeline.
// This route already requires the private
// order confirmation token.
statusHistory: (order.statusHistory || []).map(
  (entry) => ({
    status: entry.status,
    changedAt: entry.changedAt,
    changedBy: entry.changedBy,
  })
),

createdAt: order.createdAt,

});
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch order confirmation",
      error: error.message,
    });
  }
});

// GET one order by ID - admin only
router.get("/:id", adminAuth, async (req, res) => {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(req.params.id)
    ) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(
      req.params.id
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }


    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch order",
      error: error.message,
    });
  }
});


// UPDATE order status
// UPDATE order status
router.patch("/:id/status", adminAuth, async (req, res) => {
  try {
    const { orderStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const allowedStatuses = [
      "pending",
      "confirmed",
      "preparing",
      "out-for-delivery",
      "delivered",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (order.orderStatus === "cancelled") {
      return res.status(400).json({
        message:
          "Cancelled orders cannot be updated",
      });
    }


    // Record an event only when the status actually changes.
              // This prevents duplicate timeline entries.
              if (order.orderStatus !== orderStatus) {
                order.orderStatus = orderStatus;

                order.statusHistory.push({
                  status: orderStatus,
                  changedAt: new Date(),
                  changedBy: "admin",
                });
              }

              await order.save();


    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update order status",
      error: error.message,
    });
  }
});



// UPDATE payment status
router.patch(
  "/:id/payment-status",
  adminAuth,
  async (req, res) => {
  try {
    const { paymentStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const allowedStatuses = [
      "pending",
      "paid",
      "failed",
      "refunded",
    ];

    if (!allowedStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        message: "Invalid payment status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        paymentStatus,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      message: "Payment status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update payment status",
      error: error.message,
    });
  }
});


// CANCEL order and restore product stock
router.patch("/:id/cancel", adminAuth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid order ID",
    });
  }

  const session = await mongoose.startSession();

  try {
    let cancelledOrder;

    await session.withTransaction(async () => {
      const order = await Order.findById(
        req.params.id
      ).session(session);

      if (!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      if (order.orderStatus === "cancelled") {
        const error = new Error(
          "Order is already cancelled"
        );
        error.statusCode = 400;
        throw error;
      }

      if (order.orderStatus === "delivered") {
        const error = new Error(
          "Delivered orders cannot be cancelled"
        );
        error.statusCode = 400;
        throw error;
      }

      // Restore stock for every item
      for (const item of order.items) {
        const result = await Product.updateOne(
          {
            _id: item.product,
          },
          {
            $inc: {
              stock: item.quantity,
            },
          },
          {
            session,
          }
        );

        if (result.matchedCount !== 1) {
          throw new Error(
            `Product ${item.name} could not be found`
          );
        }
      }


// Release the coupon use when cancelling an order
// that originally redeemed a discount.
if (order.coupon) {
  const couponResult = await Coupon.updateOne(
    {
      _id: order.coupon,
      usedCount: { $gt: 0 },
    },
    {
      $inc: { usedCount: -1 },
    },
    { session }
  );

  if (couponResult.modifiedCount !== 1) {
    throw new Error(
      "Could not restore coupon usage. Cancellation was not completed."
    );
  }
}


    // Record the cancellation in the order timeline.
    // The history and order status are saved together
    // inside the existing MongoDB transaction.
    order.orderStatus = "cancelled";

    if (!Array.isArray(order.statusHistory)) {
      order.statusHistory = [];
    }

    order.statusHistory.push({
      status: "cancelled",
      changedAt: new Date(),
      changedBy: "admin",
    });

    await order.save({
      session,
    });



      cancelledOrder = order;
    });

    res.status(200).json({
      message:
        "Order cancelled and stock restored successfully",
      order: cancelledOrder,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      message:
        error.message || "Failed to cancel order",
    });
  } finally {
    await session.endSession();
  }
});



export default router;