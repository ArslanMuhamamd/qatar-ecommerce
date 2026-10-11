
import crypto from "crypto";

// Generate a random six-digit order number.
// Minimum: 100000
// Maximum: 999999
export function generateOrderNumber() {
  return crypto.randomInt(100000, 1000000);
}

// Identify MongoDB duplicate order-number errors.
// Checkout will use this to safely retry.
export function isOrderNumberCollision(error) {
  return (
    error?.code === 11000 &&
    (
      error?.keyPattern?.orderNumber === 1 ||
      Object.prototype.hasOwnProperty.call(
        error?.keyValue || {},
        "orderNumber"
      )
    )
  );
}
