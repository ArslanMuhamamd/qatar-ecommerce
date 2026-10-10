
import Coupon from "../models/Coupon.js";

// Reserve one use of a coupon inside an existing
// MongoDB transaction.
//
// Call this only after validateCouponForSubtotal()
// has checked the coupon and calculated the discount.
//
// If the order transaction fails, MongoDB automatically
// rolls back this usage increase along with the order
// and any inventory changes.
export async function reserveCouponUsage({
  coupon,
  session,
}) {
  if (!coupon?._id || !session) {
    throw new Error(
      "Coupon reservation requires an active transaction."
    );
  }

  const now = new Date();

  // Recheck critical conditions when reserving.
  // The usedCount comparison prevents an outdated
  // validation result from reserving a coupon again.
  const result = await Coupon.updateOne(
    {
      _id: coupon._id,
      isActive: true,
      usedCount: coupon.usedCount,

      $and: [
        // The promotion must have started.
        {
          $or: [
            { startsAt: null },
            { startsAt: { $lte: now } },
          ],
        },

        // The promotion must not have expired.
        {
          $or: [
            { expiresAt: null },
            { expiresAt: { $gt: now } },
          ],
        },

        // Unlimited uses, or space under the limit.
        {
          $or: [
            { maxUses: null },
            {
              maxUses: {
                $gt: coupon.usedCount,
              },
            },
          ],
        },
      ],
    },
    {
      $inc: {
        usedCount: 1,
      },
    },
    {
      session,
    }
  );

  if (result.modifiedCount !== 1) {
    const error = new Error(
      "This discount code is no longer available. Please try again."
    );

    error.statusCode = 400;

    throw error;
  }
}
