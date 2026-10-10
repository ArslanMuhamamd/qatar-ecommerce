
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const ORDER_STEPS = [
  "pending",
  "confirmed",
  "preparing",
  "out-for-delivery",
  "delivered",
];

const STATUS_LABELS = {
  pending: ["Order Placed", "تم تقديم الطلب"],
  confirmed: ["Confirmed", "تم التأكيد"],
  preparing: ["Preparing", "قيد التجهيز"],
  "out-for-delivery": [
    "Out for Delivery",
    "خرج للتوصيل",
  ],
  delivered: ["Delivered", "تم التوصيل"],
  cancelled: ["Cancelled", "ملغي"],
};

function TrackOrderPage() {
  const { i18n } = useTranslation();

  const isArabic = i18n.language?.startsWith("ar");

  const text = (en, ar) =>
    isArabic ? ar : en;

  // Existing order tracking state.
  const [orderId, setOrderId] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestController = useRef(null);

  // Product review state.
  const [reviewProductId, setReviewProductId] =
    useState("");

  const [reviewRating, setReviewRating] =
    useState(5);

  const [reviewComment, setReviewComment] =
    useState("");

  const [reviewLoading, setReviewLoading] =
    useState(false);

  const [reviewError, setReviewError] =
    useState("");

  const [reviewSuccess, setReviewSuccess] =
    useState("");

  const [submittedProductIds, setSubmittedProductIds] =
    useState([]);

  const reviewController = useRef(null);

  // Cancel outstanding requests if the page closes.
  useEffect(() => {
    return () => {
      requestController.current?.abort();
      reviewController.current?.abort();
    };
  }, []);

  const resetReviewForm = () => {
    reviewController.current?.abort();

    setReviewProductId("");
    setReviewRating(5);
    setReviewComment("");
    setReviewLoading(false);
    setReviewError("");
    setReviewSuccess("");
    setSubmittedProductIds([]);
  };

  const handleTrackOrder = async (event) => {
    event.preventDefault();

    requestController.current?.abort();

    setOrder(null);
    setError("");

    resetReviewForm();

    const cleanOrderId = orderId.trim();
    const cleanTrackingCode = trackingCode.trim();

    if (
      !/^[0-9a-fA-F]{24}$/.test(cleanOrderId) ||
      !/^[0-9a-fA-F]{64}$/.test(cleanTrackingCode)
    ) {
      setError(
        text(
          "Please enter a valid order number and tracking code.",
          "يرجى إدخال رقم طلب ورمز تتبع صالحين."
        )
      );
      return;
    }

    const controller = new AbortController();
    requestController.current = controller;

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/orders/${encodeURIComponent(
          cleanOrderId
        )}/confirmation`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            confirmationToken: cleanTrackingCode,
          }),
          signal: controller.signal,
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          response.status === 401 ||
          response.status === 400 ||
          response.status === 404
            ? "invalid"
            : "unavailable"
        );
      }

      const data = await response.json();

      if (!controller.signal.aborted) {
        setOrder(data);

        // Select the first purchased product for reviews.
        if (
          data.orderStatus === "delivered" &&
          data.items?.length > 0
        ) {
          setReviewProductId(
            String(data.items[0].product)
          );
        }
      }
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setError(
          requestError.message === "invalid"
            ? text(
                "Order not found. Please check your order number and private tracking code.",
                "لم يتم العثور على الطلب. تحقق من رقم الطلب ورمز التتبع الخاص."
              )
            : text(
                "Unable to check the order right now. Please try again.",
                "تعذر التحقق من الطلب حالياً. يرجى المحاولة مرة أخرى."
              )
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();

    if (
      !order ||
      order.orderStatus !== "delivered" ||
      reviewLoading
    ) {
      return;
    }

    const cleanComment = reviewComment.trim();

    setReviewError("");
    setReviewSuccess("");

    if (!reviewProductId) {
      setReviewError(
        text(
          "Please select a product.",
          "يرجى اختيار منتج."
        )
      );
      return;
    }

    if (
      cleanComment.length < 10 ||
      cleanComment.length > 1000
    ) {
      setReviewError(
        text(
          "Your review must contain 10 to 1000 characters.",
          "يجب أن تحتوي المراجعة على 10 إلى 1000 حرف."
        )
      );
      return;
    }

    // The backend also validates the order,
    // private code, purchased product and rating.
    const cleanOrderId = orderId.trim();
    const cleanTrackingCode = trackingCode.trim();

    if (
      !/^[0-9a-fA-F]{24}$/.test(cleanOrderId) ||
      !/^[0-9a-fA-F]{64}$/.test(cleanTrackingCode)
    ) {
      setReviewError(
        text(
          "Please verify your order again.",
          "يرجى التحقق من طلبك مرة أخرى."
        )
      );
      return;
    }

    reviewController.current?.abort();

    const controller = new AbortController();
    reviewController.current = controller;

    setReviewLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId: cleanOrderId,
            productId: reviewProductId,
            confirmationToken: cleanTrackingCode,
            rating: reviewRating,
            comment: cleanComment,
            language: isArabic ? "ar" : "en",
          }),
          signal: controller.signal,
          cache: "no-store",
        }
      );

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error("duplicate");
        }

        if (response.status === 403) {
          throw new Error("notEligible");
        }

        if (response.status === 400) {
          throw new Error("invalid");
        }

        throw new Error("unavailable");
      }

      if (!controller.signal.aborted) {
        setSubmittedProductIds((previous) => [
          ...new Set([
            ...previous,
            reviewProductId,
          ]),
        ]);

        setReviewComment("");

        setReviewSuccess(
          text(
            "Thank you! Your review has been submitted and is waiting for admin approval.",
            "شكراً لك! تم إرسال مراجعتك وهي بانتظار موافقة الإدارة."
          )
        );
      }
    } catch (requestError) {
      if (!controller.signal.aborted) {
        const messages = {
          duplicate: text(
            "You've already reviewed this product for this order.",
            "لقد قمت بمراجعة هذا المنتج مسبقاً لهذا الطلب."
          ),
          notEligible: text(
            "A verified delivered order containing this product is required.",
            "يجب أن يكون لديك طلب تم توصيله ويحتوي على هذا المنتج."
          ),
          invalid: text(
            "Please check your rating and review details.",
            "يرجى التحقق من التقييم وبيانات المراجعة."
          ),
          unavailable: text(
            "Could not submit your review. Please try again.",
            "تعذر إرسال المراجعة. يرجى المحاولة مرة أخرى."
          ),
        };

        setReviewError(
          messages[requestError.message] ||
            messages.unavailable
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setReviewLoading(false);
      }
    }
  };

  const currentStatus = order?.orderStatus;

  const currentStepIndex =
    ORDER_STEPS.indexOf(currentStatus);

  const isCancelled =
    currentStatus === "cancelled";

  const isDelivered =
    currentStatus === "delivered";

  const getStatusLabel = (status) => {
    const labels = STATUS_LABELS[status];

    return labels
      ? labels[isArabic ? 1 : 0]
      : status || "";
  };

  // An order can contain multiple different products.
  const reviewableProducts = order
    ? [
        ...new Map(
          (order.items || []).map((item) => [
            String(item.product),
            {
              id: String(item.product),
              name: item.name,
            },
          ])
        ).values(),
      ]
    : [];

  const alreadySubmitted =
    submittedProductIds.includes(
      reviewProductId
    );

  return (
    <main
      style={{
        maxWidth: "700px",
        margin: "40px auto",
        padding: "0 16px 50px",
      }}
    >
      {/* Order tracking form */}
      <section
        style={{
          padding: "24px",
          border: "1px solid #e5e7eb",
          borderRadius: "14px",
          background: "#ffffff",
        }}
      >
        <h1 style={{ marginTop: 0 }}>
          📦 {text("Track Your Order", "تتبع طلبك")}
        </h1>

        <p
          style={{
            color: "#6b7280",
            lineHeight: 1.7,
          }}
        >
          {text(
            "Enter the order number and private tracking code you received after checkout.",
            "أدخل رقم الطلب ورمز التتبع الخاص الذي حصلت عليه بعد إتمام الشراء."
          )}
        </p>

        <form onSubmit={handleTrackOrder}>
          <label
            htmlFor="track-order-id"
            style={{
              display: "block",
              fontWeight: "600",
              marginBottom: "8px",
            }}
          >
            {text("Order Number", "رقم الطلب")}
          </label>

          <input
            id="track-order-id"
            type="text"
            value={orderId}
            onChange={(event) => {
              requestController.current?.abort();
              reviewController.current?.abort();

              setOrderId(event.target.value);
              setOrder(null);
              setError("");
              setReviewError("");
              setReviewSuccess("");
              setLoading(false);
              setReviewLoading(false);
            }}
            required
            dir="ltr"
            autoComplete="off"
            placeholder="24-character order number"
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "12px",
              marginBottom: "20px",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
            }}
          />

          <label
            htmlFor="track-order-code"
            style={{
              display: "block",
              fontWeight: "600",
              marginBottom: "8px",
            }}
          >
            {text(
              "Private Tracking Code",
              "رمز التتبع الخاص"
            )}
          </label>

          <textarea
            id="track-order-code"
            value={trackingCode}
            onChange={(event) => {
              requestController.current?.abort();
              reviewController.current?.abort();

              setTrackingCode(event.target.value);
              setOrder(null);
              setError("");
              setReviewError("");
              setReviewSuccess("");
              setLoading(false);
              setReviewLoading(false);
            }}
            required
            rows={2}
            dir="ltr"
            autoComplete="off"
            placeholder={text(
              "Paste your tracking code",
              "الصق رمز التتبع"
            )}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "12px",
              marginBottom: "20px",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
              resize: "vertical",
              overflowWrap: "anywhere",
            }}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              background: "#111111",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: loading
                ? "wait"
                : "pointer",
            }}
          >
            {loading
              ? text("Checking...", "جارٍ التحقق...")
              : text(
                  "Check Order Status",
                  "التحقق من حالة الطلب"
                )}
          </button>

          {error && (
            <p
              role="alert"
              style={{
                color: "#b91c1c",
                marginTop: "14px",
              }}
            >
              {error}
            </p>
          )}
        </form>
      </section>

      {/* Order status results */}
      {order && (
        <section
          aria-live="polite"
          style={{
            marginTop: "24px",
            padding: "24px",
            border: "1px solid #e5e7eb",
            borderRadius: "14px",
            background: "#ffffff",
          }}
        >
          <h2 style={{ marginTop: 0 }}>
            {text("Order Progress", "تقدم الطلب")}
          </h2>

          <p
            style={{
              color: "#6b7280",
              overflowWrap: "anywhere",
            }}
          >
            {text("Order Number", "رقم الطلب")}:{" "}
            <span dir="ltr">{order._id}</span>
          </p>

          {isCancelled ? (
            <div
              role="status"
              style={{
                padding: "16px",
                borderRadius: "8px",
                background: "#fef2f2",
                color: "#991b1b",
              }}
            >
              <strong>
                {getStatusLabel("cancelled")}
              </strong>

              <p style={{ marginBottom: 0 }}>
                {text(
                  "This order was cancelled.",
                  "تم إلغاء هذا الطلب."
                )}
              </p>
            </div>
          ) : (
            <ol
              style={{
                listStyle: "none",
                margin: "24px 0",
                padding: 0,
              }}
            >
              {ORDER_STEPS.map((status, index) => {
                const completed =
                  index < currentStepIndex;

                const current =
                  index === currentStepIndex;

                const active =
                  index <= currentStepIndex;

                return (
                  <li
                    key={status}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      padding: "13px 0",
                      borderBottom:
                        "1px solid #e5e7eb",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        display: "inline-flex",
                        justifyContent: "center",
                        alignItems: "center",
                        width: "32px",
                        height: "32px",
                        flexShrink: 0,
                        borderRadius: "50%",
                        background: active
                          ? "#0f766e"
                          : "#e5e7eb",
                        color: active
                          ? "#ffffff"
                          : "#6b7280",
                        fontWeight: "700",
                      }}
                    >
                      {completed ? "✓" : index + 1}
                    </span>

                    <div>
                      <strong
                        style={{
                          color: active
                            ? "#115e59"
                            : "#9ca3af",
                        }}
                      >
                        {getStatusLabel(status)}
                      </strong>

                      {current && (
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#0f766e",
                            marginTop: "3px",
                          }}
                        >
                          {text(
                            "Current status",
                            "الحالة الحالية"
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <p
            style={{
              color: "#6b7280",
              fontSize: "13px",
            }}
          >
            {text(
              "To see the latest status, click Check Order Status again.",
              "لعرض أحدث حالة، اضغط على التحقق من حالة الطلب مرة أخرى."
            )}
          </p>
        </section>
      )}

      {/* Product Reviews */}
      {order && !isCancelled && (
        <section
          aria-label={text(
            "Product Reviews",
            "مراجعات المنتجات"
          )}
          style={{
            marginTop: "24px",
            padding: "24px",
            border: "1px solid #e5e7eb",
            borderRadius: "14px",
            background: "#ffffff",
          }}
        >
          <h2 style={{ marginTop: 0 }}>
            ⭐{" "}
            {text(
              "Review Your Products",
              "قيّم منتجاتك"
            )}
          </h2>

          {!isDelivered ? (
            <p
              style={{
                color: "#6b7280",
                lineHeight: 1.7,
              }}
            >
              {text(
                "You can leave a product review after your order has been delivered.",
                "يمكنك كتابة مراجعة للمنتجات بعد توصيل طلبك."
              )}
            </p>
          ) : (
            <>
              <p
                style={{
                  color: "#6b7280",
                  lineHeight: 1.7,
                }}
              >
                {text(
                  "Thank you for shopping with QatarStore! Share your experience with a product you purchased.",
                  "شكراً لتسوقك من قطر ستور! شاركنا تجربتك مع أحد المنتجات التي اشتريتها."
                )}
              </p>

              <form onSubmit={handleSubmitReview}>
                {/* Purchased product selection */}
                <label
                  htmlFor="review-product"
                  style={{
                    display: "block",
                    fontWeight: "600",
                    marginBottom: "8px",
                  }}
                >
                  {text(
                    "Select Product",
                    "اختر المنتج"
                  )}
                </label>

                <select
                  id="review-product"
                  value={reviewProductId}
                  onChange={(event) => {
                    reviewController.current?.abort();

                    setReviewProductId(event.target.value);
                    setReviewComment("");
                    setReviewRating(5);
                    setReviewLoading(false);
                    setReviewError("");
                    setReviewSuccess("");
                  }}
                  required
                  style={{
                    boxSizing: "border-box",
                    width: "100%",
                    padding: "12px",
                    marginBottom: "20px",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    background: "#ffffff",
                  }}
                >
                  <option value="">
                    {text(
                      "Choose a product",
                      "اختر منتجاً"
                    )}
                  </option>

                  {reviewableProducts.map((product) => (
                    <option
                      key={product.id}
                      value={product.id}
                    >
                      {product.name}
                    </option>
                  ))}
                </select>

                {/* Star rating */}
                <fieldset
                  style={{
                    border: "none",
                    padding: 0,
                    margin: "0 0 20px",
                  }}
                >
                  <legend
                    style={{
                      fontWeight: "600",
                      marginBottom: "8px",
                    }}
                  >
                    {text(
                      "Your Rating",
                      "تقييمك"
                    )}
                  </legend>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        disabled={
                          reviewLoading ||
                          alreadySubmitted
                        }
                        onClick={() => {
                          setReviewRating(star);
                          setReviewError("");
                        }}
                        aria-label={text(
                          `${star} ${star === 1 ? "star" : "stars"}`,
                          `${star} نجوم`
                        )}
                        aria-pressed={
                          reviewRating === star
                        }
                        style={{
                          background: "transparent",
                          border: "none",
                          color:
                            star <= reviewRating
                              ? "#f59e0b"
                              : "#d1d5db",
                          fontSize: "32px",
                          cursor:
                            reviewLoading ||
                            alreadySubmitted
                              ? "not-allowed"
                              : "pointer",
                          padding: "4px",
                        }}
                      >
                        ★
                      </button>
                    ))}
                  </div>

                  <p
                    style={{
                      fontSize: "13px",
                      color: "#6b7280",
                      marginTop: "6px",
                    }}
                  >
                    {reviewRating} / 5
                  </p>
                </fieldset>

                {/* Written review */}
                <label
                  htmlFor="review-comment"
                  style={{
                    display: "block",
                    fontWeight: "600",
                    marginBottom: "8px",
                  }}
                >
                  {text(
                    "Your Review",
                    "مراجعتك"
                  )}
                </label>

                <textarea
                  id="review-comment"
                  value={reviewComment}
                  onChange={(event) => {
                    setReviewComment(event.target.value);
                    setReviewError("");
                  }}
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={5}
                  disabled={
                    reviewLoading ||
                    alreadySubmitted
                  }
                  placeholder={text(
                    "Tell us what you think about this product...",
                    "أخبرنا برأيك في هذا المنتج..."
                  )}
                  style={{
                    boxSizing: "border-box",
                    width: "100%",
                    padding: "12px",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    resize: "vertical",
                    marginBottom: "6px",
                  }}
                />

                <p
                  style={{
                    fontSize: "12px",
                    color: "#6b7280",
                    margin: "0 0 16px",
                  }}
                >
                  {reviewComment.length} / 1000
                </p>

                <button
                  type="submit"
                  disabled={
                    reviewLoading ||
                    alreadySubmitted ||
                    !reviewProductId
                  }
                  style={{
                    width: "100%",
                    padding: "14px",
                    border: "none",
                    borderRadius: "8px",
                    background:
                      reviewLoading ||
                      alreadySubmitted
                        ? "#9ca3af"
                        : "#0f766e",
                    color: "#ffffff",
                    fontWeight: "600",
                    cursor:
                      reviewLoading ||
                      alreadySubmitted
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  {reviewLoading
                    ? text(
                        "Submitting...",
                        "جارٍ الإرسال..."
                      )
                    : alreadySubmitted
                    ? text(
                        "Review Submitted",
                        "تم إرسال المراجعة"
                      )
                    : text(
                        "Submit Review",
                        "إرسال المراجعة"
                      )}
                </button>

                {reviewError && (
                  <p
                    role="alert"
                    style={{
                      color: "#b91c1c",
                      marginTop: "14px",
                    }}
                  >
                    {reviewError}
                  </p>
                )}

                {reviewSuccess && (
                  <p
                    role="status"
                    style={{
                      color: "#047857",
                      marginTop: "14px",
                    }}
                  >
                    ✅ {reviewSuccess}
                  </p>
                )}
              </form>

              <p
                style={{
                  color: "#6b7280",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  marginTop: "16px",
                }}
              >
                {text(
                  "Reviews are published only after admin approval. You can submit one review per product for each order.",
                  "تُنشر المراجعات بعد موافقة الإدارة فقط. يمكنك إرسال مراجعة واحدة لكل منتج ضمن كل طلب."
                )}
              </p>
            </>
          )}
        </section>
      )}

      {/* Continue shopping */}
      <div
        style={{
          marginTop: "24px",
          textAlign: "center",
        }}
      >
        <Link to="/">
          {text(
            "Continue Shopping",
            "متابعة التسوق"
          )}
        </Link>
      </div>
    </main>
  );
}

export default TrackOrderPage;
