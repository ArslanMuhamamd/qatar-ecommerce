
import Coupon from "../models/Coupon.js";

// Create errors that API routes can return as HTTP 400.
function couponError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

// Standardize coupon codes.
// Example: " welcome10 " becomes "WELCOME10".
export function normalizeCouponCode(value) {
  if (typeof value !== "string") {
    throw couponError("Please enter a valid discount code.");
  }

  const code = value.trim().toUpperCase();

  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    throw couponError("Please enter a valid discount code.");
  }

  return code;
}

// Check whether a coupon can be applied to a subtotal.
//
// IMPORTANT:
// The subtotal must be calculated from real product prices
// stored in MongoDB, never from prices sent by the customer.
export async function validateCouponForSubtotal({
  code,
  subtotal,
  session = null,
}) {
  const normalizedCode = normalizeCouponCode(code);

  const numericSubtotal = Number(subtotal);
  const subtotalCents = Math.round(
    numericSubtotal * 100
  );

  if (
    !Number.isFinite(numericSubtotal) ||
    numericSubtotal < 0 ||
    !Number.isSafeInteger(subtotalCents)
  ) {
    throw couponError("Invalid order subtotal.");
  }

  // Load the coupon from MongoDB.
  let query = Coupon.findOne({
    code: normalizedCode,
  });

  // Support MongoDB transactions during order creation.
  if (session) {
    query = query.session(session);
  }

  const coupon = await query;

  if (!coupon || !coupon.isActive) {
    throw couponError(
      "This discount code is invalid or inactive."
    );
  }

  const now = new Date();

  // Check start date.
  if (
    coupon.startsAt &&
    now < coupon.startsAt
  ) {
    throw couponError(
      "This discount code is not active yet."
    );
  }

  // Check expiration date.
  if (
    coupon.expiresAt &&
    now >= coupon.expiresAt
  ) {
    throw couponError(
      "This discount code has expired."
    );
  }

  // Check whether the usage limit has been reached.
  if (
    coupon.maxUses !== null &&
    coupon.maxUses !== undefined &&
    coupon.usedCount >= coupon.maxUses
  ) {
    throw couponError(
      "This discount code has reached its usage limit."
    );
  }

  // Minimum order value excludes delivery fees.
  const minimumCents = Math.round(
    Number(coupon.minSubtotal || 0) * 100
  );

  if (subtotalCents < minimumCents) {
    throw couponError(
      `This discount code requires a minimum subtotal of QAR ${(minimumCents / 100).toFixed(2)}.`
    );
  }

  let discountCents = 0;

  if (coupon.discountType === "percentage") {
    discountCents = Math.round(
      (subtotalCents * coupon.discountValue) / 100
    );
  } else if (coupon.discountType === "fixed") {
    discountCents = Math.round(
      coupon.discountValue * 100
    );
  } else {
    throw couponError(
      "Invalid discount configuration."
    );
  }

  // A coupon must never reduce the subtotal below zero.
  discountCents = Math.min(
    subtotalCents,
    Math.max(0, discountCents)
  );

  return {
    coupon,
    couponCode: coupon.code,
    discountAmount: discountCents / 100,
    discountedSubtotal:
      (subtotalCents - discountCents) / 100,
  };
}
