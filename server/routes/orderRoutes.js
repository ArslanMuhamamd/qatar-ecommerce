
import express from "express";
import mongoose from "mongoose";
import crypto from "crypto";
import { rateLimit } from "express-rate-limit";

import { deliveryDays, requestedWindow } from "../utils/deliveryWindows.js";
import { transferOptions } from "../utils/transferOptions.mjs";
import { parseGift } from "../utils/parseGift.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import {
  generateOrderNumber,
  isOrderNumberCollision,
} from "../utils/orderNumber.js";
import {
  validateCouponForSubtotal,
} from "../utils/couponPricing.js";
import {
  reserveCouponUsage,
} from "../utils/couponUsage.js";
import adminAuth from "../middleware/adminAuth.js";
import { validatePolicy } from "../utils/deliveryPolicy.js";
import { readSettings, saveSettings, quoteDays, reserveDelivery } from "../utils/deliveryStore.js";
import { getDeliveryFee } from "../config/deliveryFees.js";
import { sendCustomerOrderEmail } from "../utils/sendCustomerOrderEmail.js";

const router = express.Router();
const settingsEnabled = () => process.env.MARSA_DELIVERY_SETTINGS === "1";
const schedule = () => settingsEnabled() || process.env.MARSA_SCHEDULE === "1" ? deliveryDays() : [];

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

// Combine duplicate order lines using BOTH the product
// ID and the selected variant ID.
function parseRequestedItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest(
      "Order must contain at least one product"
    );
  }

  const requested = new Map();

  for (const item of items) {
    const productId = item?.product;
    const variantId = item?.variantId;
    const quantity = item?.quantity;

    if (
      typeof productId !== "string" ||
      !/^[a-f\d]{24}$/i.test(productId) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      (variantId != null &&
        (typeof variantId !== "string" ||
          !/^[a-f\d]{24}$/i.test(variantId)))
    ) {
      throw badRequest(
        "Invalid product, variant, or quantity"
      );
    }

    const normalizedProductId =
      productId.toLowerCase();

    const normalizedVariantId =
      variantId?.toLowerCase() || null;

    const key =
      `${normalizedProductId}:` +
      `${normalizedVariantId || ""}`;

    const existing = requested.get(key);

    const newQuantity =
      (existing?.quantity || 0) + quantity;

    if (!Number.isSafeInteger(newQuantity)) {
      throw badRequest(
        "Requested quantity is too large"
      );
    }

    requested.set(key, {
      productId: normalizedProductId,
      variantId: normalizedVariantId,
      quantity: newQuantity,
    });
  }

  return [...requested.values()];
}

// Notify the store owner after an order is created.
// Email failures must never cancel a successful order.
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
      "MARSA SELECT <onboarding@resend.dev>";

    const orderItems = order.items.map((item) => {
      const variant = [
        item.variantSize,
        item.variantColor,
      ]
        .filter(Boolean)
        .join(" / ");

      const name = variant
        ? `${item.name} (${variant})`
        : item.name;

      const itemTotal =
        Number(item.price) *
        Number(item.quantity);

      return (
        `${name} × ${item.quantity}` +
        ` — QAR ${itemTotal.toFixed(2)}`
      );
    });

    const adminBaseUrl = (
      process.env.CLIENT_URL ||
      "https://qatar-ecommerce.pages.dev"
    ).replace(/\/+$/, "");

    const message = [
      "New MARSA SELECT order received!",
      "",
      `Order ID: ${order._id}`,
      "",
      `Customer: ${order.customer.fullName}`,
      `Phone: ${order.customer.phone}`,
      `Email: ${
        order.customer.email || "Not provided"
      }`,
      "",
      ...(order.gift ? ["GIFT — see admin for recipient and price-free receipt."] : []),
      ...(order.delivery.requestedWindow ? [`Requested (Qatar): ${order.delivery.requestedWindow}`] : []),
      `Delivery Area: ${order.delivery.area}`,
      `Address: ${order.delivery.address}`,
      `Notes: ${
        order.delivery.notes || "None"
      }`,
      "",
      "Products:",
      ...orderItems,
      "",
      `Subtotal: QAR ${Number(
        order.subtotal
      ).toFixed(2)}`,
      `Delivery Fee: QAR ${Number(
        order.deliveryFee
      ).toFixed(2)}`,
      `Total: QAR ${Number(
        order.total
      ).toFixed(2)}`,
      "",
      `Payment Method: ${
        order.paymentMethod === "cod"
          ? "Cash on Delivery"
          : order.paymentMethod === "bank_transfer" ? "Bank transfer - verify funds before fulfilment" : order.paymentMethod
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
          "Idempotency-Key":
            `qatarstore-order-${order._id}`,
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          subject:
            `New MARSA SELECT Order - ${order._id}`,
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

// PUBLIC: Delivery fee quote.
router.get("/delivery-settings", adminAuth, async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!settingsEnabled()) return res.status(404).json({message:"Delivery settings are disabled on this server."});
  return res.json(await readSettings());
});

router.patch("/delivery-settings", adminAuth, async (req, res) => {
  if (!settingsEnabled()) return res.sendStatus(404);
  const version = req.body?.version;
  if (!Number.isSafeInteger(version) || version < 0) return res.sendStatus(400);
  let policy;
  try { policy = validatePolicy(req.body.policy); }
  catch (error) { return res.status(400).json({message:error.message}); }
  if (!await saveSettings(policy, version)) return res.status(409).json({
    message:"Settings changed in another tab. Reload before editing.",
  });
  return res.json({policy, version:version+1});
});

router.get("/delivery-quote", async (req, res) => {
  const { area } = req.query;

  const deliveryFee = getDeliveryFee(area);

  if (deliveryFee === null) {
    return res.status(400).json({
      message:
        "Please select a valid delivery area.",
    });
  }

  res.set("Cache-Control", "no-store");
  const policy = settingsEnabled() ? (await readSettings()).policy : null;
  return res.json({
    days: policy ? await quoteDays(policy) : schedule(),
    area,
    deliveryFee: policy ? policy.fees[area] : deliveryFee,
    minimum: policy?.minimum || 0,
    freeAt: policy?.freeAt || 0,
    currency: "QAR",
    supportsGifts: true,
    ...transferOptions(process.env),
  });
});

// Protect public six-digit tracking against guessing.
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

// PUBLIC: Track by six-digit order number.
// Never expose customer information or private tokens.
router.get(
  "/track/:orderNumber",
  publicOrderTrackingLimiter,
  async (req, res) => {
    res.set("Cache-Control", "no-store");

    try {
      const { orderNumber } = req.params;

      if (!/^[1-9][0-9]{5}$/.test(orderNumber)) {
        return res.status(400).json({
          message:
            "Enter a valid six-digit order number.",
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

// CREATE ORDER
// Product inventory, coupon usage, and order
// creation are handled in one MongoDB transaction.
// Limit automated checkout requests.
// Applies only to placing orders, not browsing.
const createOrderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message:
      "Too many order attempts. Please try again in 15 minutes.",
  },
});
router.post(["/", "/gift"], createOrderLimiter, async (req, res) => {
    // The checkout token is also the private
  // confirmation token for this order.
  const confirmationToken = req.body?.checkoutToken;

  if (
    typeof confirmationToken !== "string" ||
    !/^[a-f0-9]{64}$/.test(confirmationToken)
  ) {
    return res.status(400).json({
      message: "Invalid checkout token. Please refresh checkout.",
    });
  }

  // Store only the hash, never the original token.
  const confirmationTokenHash = crypto
    .createHash("sha256")
    .update(confirmationToken)
    .digest("hex");

  res.set("Cache-Control", "no-store");

  // If a previous checkout succeeded but its response
  // was lost, return that order instead of creating another.
  try {
    const existingOrder = await Order.findOne({
      confirmationTokenHash,
    });

    if (existingOrder) {
      return res.status(200).json({
        message: "Order already created",
        order: existingOrder.toObject(),
        confirmationToken,
      });
    }
  } catch (error) {
    console.error("Checkout retry lookup failed:", error);

    return res.status(500).json({
      message: "Unable to verify checkout. Please try again.",
    });
  }
  const transfer = req.body?.paymentMethod === "bank_transfer";
  const options = transferOptions(process.env);
  const allowed = req.path === "/gift" ? options.supportsGiftTransfer : options.supportsBankTransfer;
  if (req.body?.paymentMethod !== "cod" && !(transfer && allowed)) {
    return res.status(400).json({
      message:
        "This payment option is unavailable. Please refresh checkout.",
    });
  }

  const baseFee = getDeliveryFee(
    req.body?.delivery?.area
  );

  if (baseFee === null) {
    return res.status(400).json({
      message:
        "Please select a valid delivery area.",
    });
  }

  const {
    customer,
    delivery,
    items,
    paymentMethod = "cod",
    couponCode = "",
  } = req.body;

  if (typeof couponCode !== "string") {
    return res.status(400).json({
      message: "Invalid discount code.",
    });
  }

  if (
    !customer?.fullName ||
    !customer?.phone
  ) {
    return res.status(400).json({
      message:
        "Customer name and phone number are required",
    });
  }

  if (
    !delivery?.area ||
    !delivery?.address
  ) {
    return res.status(400).json({
      message:
        "Delivery area and address are required",
    });
  }

  let requested;
  try {
    requested = requestedWindow(delivery.requestedWindow, schedule());
  } catch (error) {
    return res.status(400).json({ code: "WINDOW_UNAVAILABLE", message: error.message });
  }

  let gift;
  try {
    gift = parseGift(req.body.gift, paymentMethod);
    if (req.path === "/gift" && !gift) throw new Error("Gift recipient details are required.");
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  let requestedItems;

  try {
    requestedItems = parseRequestedItems(items);
  } catch (error) {
    return res
      .status(error.statusCode || 400)
      .json({
        message: error.message,
      });
  }

  const productIds = [
    ...new Set(
      requestedItems.map(
        (item) => item.productId
      )
    ),
  ];

  const enteredCouponCode =
    couponCode.trim();

  let session;

  try {
    session = await mongoose.startSession();

    let createdOrder;

    const MAX_ORDER_NUMBER_ATTEMPTS = 5;

    // Retry the full transaction if the generated
    // six-digit order number already exists.
    for (
      let attempt = 0;
      attempt < MAX_ORDER_NUMBER_ATTEMPTS;
      attempt++
    ) {
      try {
        await session.withTransaction(
          async () => {
            const products =
              await Product.find({
                _id: {
                  $in: productIds,
                },
                isActive: true,
              }).session(session);

            if (
              products.length !==
              productIds.length
            ) {
              throw badRequest(
                "One or more products are unavailable"
              );
            }

            const productsById = new Map(
              products.map((product) => [
                product._id.toString(),
                product,
              ])
            );

            const orderItems = [];

            let subtotalCents = 0;

            // Process every product/variant pair.
            for (
              const requested of requestedItems
            ) {
              const product =
                productsById.get(
                  requested.productId
                );

              const variants =
                product.variants || [];

              const hasVariants =
                variants.length > 0;

              let selectedVariant = null;

              if (hasVariants) {
                // A variant product must include
                // the exact variant ID.
                if (
                  !requested.variantId
                ) {
                  throw badRequest(
                    `Please select a size/color option for ${product.name}`
                  );
                }

                selectedVariant =
                  variants.find(
                    (variant) =>
                      variant._id.toString() ===
                      requested.variantId
                  );

                if (!selectedVariant) {
                  throw badRequest(
                    `Selected size/color option is unavailable for ${product.name}`
                  );
                }
              } else if (
                requested.variantId
              ) {
                // Prevent arbitrary variant IDs
                // being accepted for normal products.
                throw badRequest(
                  `This product has no size/color options: ${product.name}`
                );
              }

              // Check stock for the exact variant.
              const stock = hasVariants
                ? Number(
                    selectedVariant.stock
                  )
                : Number(product.stock);

              if (
                !Number.isSafeInteger(stock) ||
                stock <
                  requested.quantity
              ) {
                throw badRequest(
                  `Only ${Math.max(
                    0,
                    stock || 0
                  )} units of ${product.name} are available`
                );
              }

              // Also verify overall product stock.
              // This matters when customers order
              // several variants of one product.
              if (
                !Number.isSafeInteger(
                  product.stock
                ) ||
                product.stock <
                  requested.quantity
              ) {
                throw badRequest(
                  `Not enough total stock for ${product.name}`
                );
              }

              // Prices always come from MongoDB,
              // not from the customer's browser.
              const unitPriceCents =
                Math.round(
                  Number(product.price) *
                    100
                );

              subtotalCents +=
                unitPriceCents *
                requested.quantity;

              if (
                !Number.isSafeInteger(
                  subtotalCents
                )
              ) {
                throw badRequest(
                  "Order subtotal is too large"
                );
              }

              // Save the selected option alongside
              // the product's name, price, and image.
              orderItems.push({
                product: product._id,

                variantId:
                  selectedVariant?._id ||
                  null,

                variantSize:
                  selectedVariant?.size ||
                  "",

                variantColor:
                  selectedVariant?.color ||
                  "",

                name: product.name,
                slug: product.slug,

                image:
                  product.images?.[0] ||
                  "",

                price: product.price,
                quantity:
                  requested.quantity,
              });

              // Deduct from the selected variant.
              if (selectedVariant) {
                selectedVariant.stock -=
                  requested.quantity;
              }

              // Always deduct from product total.
              product.stock -=
                requested.quantity;
            }

            // Save each changed product once,
            // inside the same transaction.
            for (
              const product of products
            ) {
              await product.save({
                session,
              });
            }

            const subtotal =
              subtotalCents / 100;

            let appliedCoupon = null;
            let appliedCouponCode = "";
            let discountAmount = 0;

            if (enteredCouponCode) {
              const couponResult =
                await validateCouponForSubtotal({
                  code:
                    enteredCouponCode,
                  subtotal,
                  session,
                });

              // Coupon usage is rolled back if
              // order creation fails.
              await reserveCouponUsage({
                coupon:
                  couponResult.coupon,
                session,
              });

              appliedCoupon =
                couponResult.coupon._id;

              appliedCouponCode =
                couponResult.couponCode;

              discountAmount =
                couponResult.discountAmount;
            }

            const deliveryFee = settingsEnabled()
              ? await reserveDelivery(session, delivery, subtotalCents - Math.round(discountAmount * 100))
              : baseFee;
            const totalCents =
              subtotalCents -
              Math.round(
                discountAmount * 100
              ) +
              Math.round(
                deliveryFee * 100
              );

            if (transfer && totalCents <= 0) {
              throw badRequest("No transfer is needed for a zero total. Select cash on delivery.");
            }

            const orders =
              await Order.create(
                [
                  {
                    orderNumber:
                      generateOrderNumber(),

                    ...(gift ? { gift } : {}),
                    customer: {
                      fullName:
                        customer.fullName,
                      phone:
                        customer.phone,
                      email:
                        customer.email ||
                        "",
                    },

                    delivery: {
                      requestedWindow: requested,
                      area:
                        delivery.area,
                      address:
                        delivery.address,
                      notes:
                        delivery.notes ||
                        "",
                    },

                    items:
                      orderItems,

                    subtotal,

                    coupon:
                      appliedCoupon,

                    couponCode:
                      appliedCouponCode,

                    discountAmount,

                    deliveryFee,

                    total:
                      totalCents / 100,

                    paymentMethod,

                    paymentStatus:
                      "pending",

                    orderStatus:
                      "pending",

                    statusHistory: [
                      {
                        status:
                          "pending",
                        changedAt:
                          new Date(),
                        changedBy:
                          "system",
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
          }
        );

        // Transaction committed.
        break;
      } catch (error) {
                // Two identical checkout requests may arrive
        // before either one finishes.
        //
        // The unique MongoDB index allows only one
        // order with this checkout token.
        const isDuplicateCheckoutToken =
          error?.code === 11000 &&
          (
            error?.keyPattern?.confirmationTokenHash === 1 ||
            /confirmationTokenHash_1/.test(error?.message || "")
          );

        if (isDuplicateCheckoutToken) {
          const existingOrder = await Order.findOne({
            confirmationTokenHash,
          });

          if (!existingOrder) {
            return res.status(503).json({
              message:
                "Checkout is still processing. Please try again shortly.",
            });
          }

          // Never expose the stored token hash.
          const {
            confirmationTokenHash: _hidden,
            ...safeOrder
          } = existingOrder.toObject();

          return res.status(200).json({
            message: "Order already created",
            order: safeOrder,
            confirmationToken,
          });
        }
        const canRetry =
          isOrderNumberCollision(
            error
          ) &&
          attempt <
            MAX_ORDER_NUMBER_ATTEMPTS -
              1;

        if (!canRetry) {
          throw error;
        }

        console.warn(
          "Order number collision; retrying checkout transaction."
        );
      }
    }

    // Email is sent only after the order
    // transaction has committed.
    // The order has been successfully saved.
// Notify both the store owner and customer.
// Email failures must never cancel the order.
await Promise.allSettled([
  sendNewOrderEmail(createdOrder),
  sendCustomerOrderEmail(createdOrder),
]);

    // Never return the stored token hash.
    const {
      confirmationTokenHash: _hidden,
      ...safeOrder
    } = createdOrder.toObject();

    return res.status(201).json({
      message:
        "Order created successfully",
      order: safeOrder,
      confirmationToken,
    });
  } catch (error) {
    const statusCode =
      error.statusCode || 500;

    if (statusCode === 500) {
      console.error(
        "Order creation failed:",
        error
      );
    }

    return res
      .status(statusCode)
      .json({
        ...(error.deliveryChanged ? {code:"DELIVERY_CHANGED"} : {}),
        message:
          statusCode === 500
            ? "Failed to create order"
            : error.message,
      });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// GET ALL ORDERS — ADMIN ONLY
router.get(
  "/",
  adminAuth,
  async (req, res) => {
    try {
      const orders =
        await Order.find().sort({
          createdAt: -1,
        });

      return res
        .status(200)
        .json(orders);
    } catch (error) {
      return res.status(500).json({
        message:
          "Failed to fetch orders",
        error: error.message,
      });
    }
  }
);

// GET PRIVATE CUSTOMER ORDER CONFIRMATION
router.post(
  "/:id/confirmation",
  async (req, res) => {
    try {
      const {
        confirmationToken,
      } = req.body || {};

      if (
        !mongoose.Types.ObjectId.isValid(
          req.params.id
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid order ID",
        });
      }

      if (
        typeof confirmationToken !==
          "string" ||
        !/^[a-f0-9]{64}$/.test(
          confirmationToken
        )
      ) {
        return res.status(401).json({
          message:
            "Confirmation token is required",
        });
      }

      const confirmationTokenHash =
        crypto
          .createHash("sha256")
          .update(
            confirmationToken
          )
          .digest("hex");

      const order =
        await Order.findOne({
          _id:
            req.params.id,
          confirmationTokenHash,
        });

      if (!order) {
        return res.status(401).json({
          message:
            "Invalid order confirmation token",
        });
      }

      return res.status(200).json({
        _id:
          order._id,

        orderNumber:
          order.orderNumber ?? null,

        customer: {
          fullName:
            order.customer.fullName,
        },

        ...(order.gift ? { gift: {
          recipient: order.gift.recipient,
          message: order.gift.message,
        } } : {}),

        delivery: {
          requestedWindow: order.delivery.requestedWindow,
          area:
            order.delivery.area,
        },

        items:
          order.items,

        subtotal:
          order.subtotal,

        couponCode:
          order.couponCode || "",

        discountAmount:
          order.discountAmount ||
          0,

        deliveryFee:
          order.deliveryFee,

        total:
          order.total,

        paymentMethod:
          order.paymentMethod,

        paymentStatus:
          order.paymentStatus,

        orderStatus:
          order.orderStatus,

        statusHistory: (
          order.statusHistory ||
          []
        ).map((entry) => ({
          status:
            entry.status,
          changedAt:
            entry.changedAt,
          changedBy:
            entry.changedBy,
        })),

        createdAt:
          order.createdAt,
      });
    } catch (error) {
      return res.status(500).json({
        message:
          "Failed to fetch order confirmation",
        error: error.message,
      });
    }
  }
);

// GET SINGLE ORDER — ADMIN ONLY
router.get(
  "/:id",
  adminAuth,
  async (req, res) => {
    try {
      if (
        !mongoose.Types.ObjectId.isValid(
          req.params.id
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid order ID",
        });
      }

      const order =
        await Order.findById(
          req.params.id
        );

      if (!order) {
        return res.status(404).json({
          message:
            "Order not found",
        });
      }

      return res
        .status(200)
        .json(order);
    } catch (error) {
      return res.status(500).json({
        message:
          "Failed to fetch order",
        error: error.message,
      });
    }
  }
);

// UPDATE ORDER STATUS — ADMIN ONLY
router.patch(
  "/:id/status",
  adminAuth,
  async (req, res) => {
    try {
      const {
        orderStatus,
      } = req.body;

      if (
        !mongoose.Types.ObjectId.isValid(
          req.params.id
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid order ID",
        });
      }

      const allowedStatuses = [
        "pending",
        "confirmed",
        "preparing",
        "out-for-delivery",
        "delivered",
      ];

      if (
        !allowedStatuses.includes(
          orderStatus
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid order status",
        });
      }

      const order =
        await Order.findById(
          req.params.id
        );

      if (!order) {
        return res.status(404).json({
          message:
            "Order not found",
        });
      }

      if (
        order.orderStatus ===
        "cancelled"
      ) {
        return res.status(400).json({
          message:
            "Cancelled orders cannot be updated",
        });
      }

      if (order.paymentMethod === "bank_transfer" && order.orderStatus !== orderStatus) {
        // Check payment and advance fulfilment in the same write.
        const updated = await Order.findOneAndUpdate(
          { _id: order._id, orderStatus: order.orderStatus, paymentStatus: "paid" },
          { $set: { orderStatus }, $push: { statusHistory: {
            status: orderStatus, changedAt: new Date(), changedBy: "admin",
          } } },
          { new: true, runValidators: true }
        );
        if (!updated) return res.status(409).json({
          message: "Refresh the order and verify full payment before fulfilment.",
        });
        return res.json({ message: "Order status updated successfully", order: updated });
      }

      // Record only actual status changes.
      if (
        order.orderStatus !==
        orderStatus
      ) {
        order.orderStatus =
          orderStatus;

        order.statusHistory.push({
          status:
            orderStatus,
          changedAt:
            new Date(),
          changedBy:
            "admin",
        });
      }

      await order.save();

      return res.status(200).json({
        message:
          "Order status updated successfully",
        order,
      });
    } catch (error) {
      return res.status(500).json({
        message:
          "Failed to update order status",
        error: error.message,
      });
    }
  }
);

// UPDATE PAYMENT STATUS — ADMIN ONLY
router.patch(
  "/:id/payment-status",
  adminAuth,
  async (req, res) => {
    try {
      const {
        paymentStatus,
      } = req.body;

      if (
        !mongoose.Types.ObjectId.isValid(
          req.params.id
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid order ID",
        });
      }

      const allowedStatuses = [
        "pending",
        "paid",
        "failed",
        "refunded",
      ];

      if (
        !allowedStatuses.includes(
          paymentStatus
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid payment status",
        });
      }

      const current = await Order.findById(req.params.id);
      if (!current) return res.status(404).json({ message: "Order not found" });
      const filter = { _id: current._id };
      if (current.paymentMethod === "bank_transfer") {
        const refund = paymentStatus === "refunded" && current.paymentStatus === "paid" &&
          ["cancelled", "delivered"].includes(current.orderStatus);
        const awaiting = current.orderStatus === "pending" &&
          ["pending", "failed"].includes(current.paymentStatus);
        if (!refund && !(awaiting && (paymentStatus === "pending" || paymentStatus === "failed" ||
            (paymentStatus === "paid" && req.body.transferVerified === true)))) {
          return res.status(409).json({ message: "Verify the full transfer before marking paid. Record refunds only after cancellation or delivery." });
        }
        filter.orderStatus = current.orderStatus;
        filter.paymentStatus = current.paymentStatus;
      }
      const order =
        await Order.findOneAndUpdate(
          filter,
          { $set: { paymentStatus } },
          {
            new: true,
            runValidators: true,
          }
        );

      if (!order) {
        return res.status(409).json({ message: "Order changed. Refresh before updating payment." });
      }

      return res.status(200).json({
        message:
          "Payment status updated successfully",
        order,
      });
    } catch (error) {
      return res.status(500).json({
        message:
          "Failed to update payment status",
        error: error.message,
      });
    }
  }
);

// CANCEL ORDER — ADMIN ONLY
// Restore total product stock and selected variant
// stock within the same MongoDB transaction.
router.patch(
  "/:id/cancel",
  adminAuth,
  async (req, res) => {
    if (
      !mongoose.Types.ObjectId.isValid(
        req.params.id
      )
    ) {
      return res.status(400).json({
        message:
          "Invalid order ID",
      });
    }

    let session;

    try {
      session =
        await mongoose.startSession();

      let cancelledOrder;

      await session.withTransaction(
        async () => {
          const order =
            await Order.findById(
              req.params.id
            ).session(session);

          if (!order) {
            const error =
              new Error(
                "Order not found"
              );

            error.statusCode = 404;
            throw error;
          }

          if (
            order.orderStatus ===
            "cancelled"
          ) {
            throw badRequest(
              "Order is already cancelled"
            );
          }

          if (
            order.orderStatus ===
            "delivered"
          ) {
            throw badRequest(
              "Delivered orders cannot be cancelled"
            );
          }

          // Restore every purchased line item.
          for (
            const item of order.items
          ) {
            if (item.variantId) {
              // Restore the exact variant and
              // the total product stock.
              const result =
                await Product.updateOne(
                  {
                    _id:
                      item.product,

                    "variants._id":
                      item.variantId,
                  },
                  {
                    $inc: {
                      stock:
                        item.quantity,

                      "variants.$.stock":
                        item.quantity,
                    },
                  },
                  {
                    session,
                  }
                );

              if (
                result.matchedCount !==
                1
              ) {
                throw badRequest(
                  `Cannot restore ${item.name}: its selected variant no longer exists`
                );
              }
            } else {
              // Legacy product order:
              // Never restore only total stock if
              // the product now has variants.
              const result =
                await Product.updateOne(
                  {
                    _id:
                      item.product,

                    "variants.0": {
                      $exists: false,
                    },
                  },
                  {
                    $inc: {
                      stock:
                        item.quantity,
                    },
                  },
                  {
                    session,
                  }
                );

              if (
                result.matchedCount !==
                1
              ) {
                throw badRequest(
                  `Cannot restore ${item.name}: product inventory structure has changed`
                );
              }
            }
          }

          // Restore coupon usage too.
          if (order.coupon) {
            const couponResult =
              await Coupon.updateOne(
                {
                  _id:
                    order.coupon,

                  usedCount: {
                    $gt: 0,
                  },
                },
                {
                  $inc: {
                    usedCount: -1,
                  },
                },
                {
                  session,
                }
              );

            if (
              couponResult.modifiedCount !==
              1
            ) {
              throw new Error(
                "Could not restore coupon usage. Cancellation was not completed."
              );
            }
          }

          // Update the order timeline.
          order.orderStatus =
            "cancelled";

          if (
            !Array.isArray(
              order.statusHistory
            )
          ) {
            order.statusHistory = [];
          }

          order.statusHistory.push({
            status:
              "cancelled",
            changedAt:
              new Date(),
            changedBy:
              "admin",
          });

          await order.save({
            session,
          });

          cancelledOrder = order;
        }
      );

      return res.status(200).json({
        message:
          "Order cancelled and stock restored successfully",

        order:
          cancelledOrder,
      });
    } catch (error) {
      return res
        .status(
          error.statusCode ||
            500
        )
        .json({
          message:
            error.message ||
            "Failed to cancel order",
        });
    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }
);

export default router;
