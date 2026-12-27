
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import "./Tracking.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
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

const cardStyle = {
  background: "#fff",
  border: "1px solid #eaded6",
  borderRadius: "18px",
  padding: "clamp(18px, 4vw, 36px)",
  marginBottom: "18px",
};

const fieldStyle = {
  boxSizing: "border-box",
  display: "block",
  width: "100%",
  padding: "12px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  background: "#ffffff",
};

const labelStyle = {
  display: "block",
  fontWeight: 600,
  marginBottom: "8px",
};

function OrderTimeline({ order, isArabic }) {
  const text = (en, ar) => (isArabic ? ar : en);

  const statusLabel = (status) =>
    STATUS_LABELS[status]?.[isArabic ? 1 : 0] ||
    status;

  const currentStatus = order.orderStatus;
  const currentIndex = ORDER_STEPS.indexOf(currentStatus);
  const isCancelled = currentStatus === "cancelled";

  // Use only valid timestamps recorded by the backend.
  const history = Array.isArray(order.statusHistory)
    ? order.statusHistory.filter(
        (entry) =>
          entry &&
          STATUS_LABELS[entry.status] &&
          entry.changedAt &&
          !Number.isNaN(
            new Date(entry.changedAt).getTime()
          )
      )
    : [];

  const formatDate = (dateValue) => {
    if (!dateValue) return null;

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return new Intl.DateTimeFormat(
      isArabic ? "ar-QA" : "en-QA",
      {
        timeZone: "Asia/Qatar",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }
    ).format(date);
  };

  const getStatusDate = (status) => {
    const matching = history
      .filter((entry) => entry.status === status)
      .sort(
        (a, b) =>
          new Date(b.changedAt).getTime() -
          new Date(a.changedAt).getTime()
      );

    if (matching.length > 0) {
      return formatDate(matching[0].changedAt);
    }

    // Older orders still have a real creation time.
    if (status === "pending") {
      return formatDate(order.createdAt);
    }

    // Never invent historical status-change dates.
    return null;
  };

  // Cancelled orders display recorded events rather
  // than implying all delivery stages were reached.
  const cancellationEvents = [...history];

  if (
    !cancellationEvents.some(
      (entry) => entry.status === "pending"
    )
  ) {
    cancellationEvents.unshift({
      status: "pending",
      changedAt: order.createdAt || null,
    });
  }

  if (
    isCancelled &&
    !cancellationEvents.some(
      (entry) => entry.status === "cancelled"
    )
  ) {
    cancellationEvents.push({
      status: "cancelled",
      changedAt: null,
    });
  }

  cancellationEvents.sort((a, b) => {
    if (!a.changedAt) return 1;
    if (!b.changedAt) return -1;

    return (
      new Date(a.changedAt) -
      new Date(b.changedAt)
    );
  });

  return (
    <section style={cardStyle} aria-live="polite">
      <h2 style={{ marginTop: 0 }}>
        {text("Order Progress", "تقدم الطلب")}
      </h2>

      <p
        style={{
          color: "#645855",
          overflowWrap: "anywhere",
        }}
      >
        {text("Order Number", "رقم الطلب")}:{" "}
        <span dir="ltr">
  {order.orderNumber ?? order._id}
</span>
      </p>

      {isCancelled && (
        <p
          role="status"
          style={{
            padding: "14px",
            background: "#fef2f2",
            color: "#991b1b",
            borderRadius: "8px",
          }}
        >
          {text(
            "This order was cancelled.",
            "تم إلغاء هذا الطلب."
          )}
        </p>
      )}

      <ol
        style={{
          listStyle: "none",
          padding: 0,
          margin: "18px 0",
        }}
      >
        {isCancelled
          ? cancellationEvents.map((entry, index) => {
              const isCancellation =
                entry.status === "cancelled";

              const date = formatDate(entry.changedAt);

              return (
                <li
                  key={`${entry.status}-${index}`}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "14px",
                    padding: "14px 0",
                    borderBottom:
                      "1px solid #e5e7eb",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "32px",
                      height: "32px",
                      flexShrink: 0,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      background: isCancellation
                        ? "#b91c1c"
                        : "#761735",
                      color: "#ffffff",
                      fontWeight: 700,
                    }}
                  >
                    {isCancellation ? "×" : "✓"}
                  </span>

                  <div>
                    <strong
                      style={{
                        color: isCancellation
                          ? "#991b1b"
                          : "#541328",
                      }}
                    >
                      {statusLabel(entry.status)}
                    </strong>

                    <div
                      style={{
                        fontSize: "13px",
                        color: "#645855",
                        marginTop: "4px",
                      }}
                    >
                      {date ||
                        text(
                          "Time not recorded",
                          "لم يتم تسجيل الوقت"
                        )}
                    </div>
                  </div>
                </li>
              );
            })
          : ORDER_STEPS.map((status, index) => {
              const reached =
                index <= currentIndex;

              const current =
                index === currentIndex;

              const date = reached
                ? getStatusDate(status)
                : null;

              return (
                <li
                  key={status}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "14px",
                    padding: "14px 0",
                    borderBottom:
                      "1px solid #e5e7eb",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "32px",
                      height: "32px",
                      flexShrink: 0,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      background: reached
                        ? "#761735"
                        : "#e5e7eb",
                      color: reached
                        ? "#ffffff"
                        : "#645855",
                      fontWeight: 700,
                    }}
                  >
                    {reached && !current
                      ? "✓"
                      : index + 1}
                  </span>

                  <div>
                    <strong
                      style={{
                        color: reached
                          ? "#541328"
                          : "#736762",
                      }}
                    >
                      {statusLabel(status)}
                    </strong>

                    <div
                      style={{
                        fontSize: "13px",
                        color: "#645855",
                        marginTop: "4px",
                      }}
                    >
                      {date ||
                        (reached
                          ? text(
                              "Time not recorded",
                              "لم يتم تسجيل الوقت"
                            )
                          : text(
                              "Not reached yet",
                              "لم يتم الوصول إليها بعد"
                            ))}
                    </div>

                    {current && (
                      <div
                        style={{
                          color: "#761735",
                          fontSize: "12px",
                          marginTop: "4px",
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

      <p
        style={{
          color: "#645855",
          fontSize: "12px",
          lineHeight: 1.6,
        }}
      >
        {text(
          "Times are shown in Qatar time. Older status changes may not have recorded timestamps.",
          "تُعرض الأوقات بتوقيت قطر. قد لا تتوفر أوقات التغييرات السابقة للطلبات القديمة."
        )}
      </p>

      <p
        style={{
          color: "#645855",
          fontSize: "13px",
          marginBottom: 0,
        }}
      >
        {text(
          "Submit the form again to refresh your order status.",
          "أعد إرسال النموذج لتحديث حالة الطلب."
        )}
      </p>
    </section>
  );
}


function normalizeDigits(value) {
  return value.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0));
}

function SixDigitTracker({ isArabic, children }) {
  const text = (en, ar) => (isArabic ? ar : en);

  const { hash } = useLocation();
  const [number, setNumber] = useState(() => /^#order=([1-9][0-9]{5})$/.exec(hash)?.[1] || "");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(null);

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);

  const handleCheck = async (event) => {
    event.preventDefault();

    requestRef.current?.abort();
    setTrackedOrder(null);
    setError("");

    const value = number.trim();

    if (!/^[1-9][0-9]{5}$/.test(value)) {
      setLoading(false);
      setError(
        text(
          "Enter a valid six-digit order number.",
          "أدخل رقم طلب صالحاً مكوناً من ستة أرقام."
        )
      );
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/orders/track/${encodeURIComponent(value)}`,
        {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? "not-found"
            : response.status === 429
            ? "limited"
            : "unavailable"
        );
      }

      const data = await response.json();

      if (!controller.signal.aborted) {
        setTrackedOrder(data);
      }
    } catch (requestError) {
      if (controller.signal.aborted) return;

      const messages = {
        "not-found": text(
          "Order not found. Please check the number.",
          "لم يتم العثور على الطلب. تحقق من الرقم."
        ),
        limited: text(
          "Too many attempts. Please try again in 15 minutes.",
          "محاولات كثيرة جداً. حاول مرة أخرى بعد 15 دقيقة."
        ),
        unavailable: text(
          "Unable to check your order right now.",
          "تعذر التحقق من طلبك حالياً."
        ),
      };

      setError(
        messages[requestError.message] ||
          messages.unavailable
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  return (
    <>
      <section style={cardStyle}>
        <p className="mt-intro">
          {text("Enter the six-digit number from your order confirmation.",
            "أدخل رقم الطلب المكوّن من ستة أرقام الوارد في تأكيد طلبك.")}
        </p>

        <form onSubmit={handleCheck}>
          <label
            htmlFor="six-digit-order-number"
            style={labelStyle}
          >
            {text("Order Number", "رقم الطلب")}
          </label>

          <input
            id="six-digit-order-number"
            type="text"
            inputMode="numeric"
            pattern="[1-9][0-9]{5}"
            required
            dir="ltr"
            autoComplete="off"
            placeholder="······"
            value={number}
            onChange={(event) => {
              requestRef.current?.abort();
              setNumber(normalizeDigits(event.target.value.trim()));
              setTrackedOrder(null);
              setError("");
              setLoading(false);
            }}
            style={{
              ...fieldStyle,
              marginBottom: "18px",
              fontSize: "20px",
              letterSpacing: "3px",
              textAlign: "center",
            }}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              background: "#761735",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 600,
              cursor: loading ? "wait" : "pointer",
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
            <p role="alert" style={{ color: "#b91c1c" }}>
              {error}
            </p>
          )}
        </form>
        {trackedOrder?.orderStatus !== "delivered" && children}
      </section>

      {trackedOrder?.orderStatus === "delivered" && (
        <Link className="mt-switch" to="/track-order#reviews"
          state={{ reviewNumber: String(trackedOrder.orderNumber) }}>
          <strong>{text("Write a verified review", "اكتب تقييماً موثّقاً")}</strong>
          <span>{text("Review your delivered items", "قيّم المنتجات التي استلمتها")}</span>
          <span aria-hidden="true">{isArabic ? "←" : "→"}</span>
        </Link>
      )}
      {trackedOrder && (
        <OrderTimeline
          order={trackedOrder}
          isArabic={isArabic}
        />
      )}
    </>
  );
}


function savedPurchase(number) {
  try {
    let id = sessionStorage.getItem(`reviewOrder:${number}`);
    if (!id) {
      // Older checkout tabs have no index. Avoid probing multiple orders.
      const keys = Object.keys(sessionStorage).filter(key =>
        /^orderConfirmationToken:[a-f0-9]{24}$/i.test(key)
      );
      if (keys.length !== 1) return null;
      id = keys[0].split(":")[1];
    }
    if (!/^[a-f0-9]{24}$/i.test(id)) return null;
    const token = sessionStorage.getItem(`orderConfirmationToken:${id}`);
    if (token && /^[a-f0-9]{64}$/i.test(token)) return { id, token };
  } catch {
    // Private browsing may block storage.
  }
  return null;
}

function PrivateTracker({ isArabic, children }) {
  const text = (en, ar) => isArabic ? ar : en;
  const initial = useLocation().state?.reviewNumber;
  const [number, setNumber] = useState(/^[1-9][0-9]{5}$/.test(initial) ? String(initial) : "");
  const [manual, setManual] = useState(false);
  const [visible, setVisible] = useState(false);

  // Order tracking state.
  const [orderId, setOrderId] = useState("");
  const [trackingCode, setTrackingCode] =
    useState("");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Verified product reviews.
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

  const [
    submittedProductIds,
    setSubmittedProductIds,
  ] = useState([]);

  const requestController = useRef(null);
  const reviewController = useRef(null);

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

  const clearVerifiedOrder = () => {
    requestController.current?.abort();
    reviewController.current?.abort();

    setOrder(null);
    setError("");
    setLoading(false);

    resetReviewForm();
  };

  const handleTrackOrder = async (event) => {
    event.preventDefault();

    clearVerifiedOrder();
    if (!manual && !/^[1-9][0-9]{5}$/.test(number)) {
      setError(text("Enter a six-digit order number.", "أدخل رقم طلب من ستة أرقام."));
      return;
    }
    const saved = manual ? null : savedPurchase(number);
    const missing = text(
      "We couldn't verify this order here. Check the number, return to your checkout tab or use your private details below.",
      "تعذّر التحقق هنا. راجع الرقم أو ارجع إلى علامة تبويب الشراء أو استخدم بياناتك الخاصة أدناه."
    );
    if (!manual && !saved) {
      setError(missing);
      return;
    }
    const cleanOrderId = saved?.id ?? orderId.trim();
    const cleanTrackingCode = saved?.token ?? trackingCode.trim();

    if (
      !/^[0-9a-fA-F]{24}$/.test(cleanOrderId) ||
      !/^[0-9a-fA-F]{64}$/.test(cleanTrackingCode)
    ) {
      setLoading(false);

      setError(
        text(
          "Check the 24-character reference and 64-character tracking code.",
          "تحقق من مرجع الطلب المكوّن من 24 خانة ورمز التتبع المكوّن من 64 خانة."
        )
      );

      return;
    }

    const controller = new AbortController();
    requestController.current = controller;

    setLoading(true);

    try {
      // Keep the existing private-token-protected API.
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
          [400, 401, 404].includes(response.status)
            ? "invalid"
            : "unavailable"
        );
      }

      const data = await response.json();

      if (!controller.signal.aborted) {
        if (!manual) {
          if (String(data.orderNumber) !== number || data._id !== cleanOrderId) {
            setError(missing);
            return;
          }
          setOrderId(cleanOrderId);
          setTrackingCode(cleanTrackingCode);
        }
        setOrder(data);

        // Reviews are available after delivery only.
        if (
          data.orderStatus === "delivered" &&
          data.items?.length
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
            ? !manual ? missing : text(
                "Order not found. Check your private order reference and tracking code.",
                "لم يتم العثور على الطلب. تحقق من مرجع الطلب الخاص ورمز التتبع."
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

    const comment = reviewComment.trim();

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
      submittedProductIds.includes(
        reviewProductId
      )
    ) {
      return;
    }

    if (
      comment.length < 10 ||
      comment.length > 1000
    ) {
      setReviewError(
        text(
          "Your review must contain 10 to 1000 characters.",
          "يجب أن تحتوي المراجعة على 10 إلى 1000 حرف."
        )
      );

      return;
    }

    const cleanOrderId = orderId.trim();
    const cleanTrackingCode =
      trackingCode.trim();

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
            comment,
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
        setSubmittedProductIds(
          (previous) => [
            ...new Set([
              ...previous,
              reviewProductId,
            ]),
          ]
        );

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

  const isCancelled =
    order?.orderStatus === "cancelled";

  const isDelivered =
    order?.orderStatus === "delivered";

  // An order may contain multiple products.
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
    <>
      <section style={cardStyle}>
        <p className="mt-intro">
          {manual ? text("Use the private details from your order confirmation.",
            "استخدم البيانات الخاصة الواردة في تأكيد طلبك.")
            : text("In the tab where you checked out, enter your six-digit order number to review delivered items.",
              "في علامة التبويب التي أتممت فيها الشراء، أدخل رقم طلبك المكوّن من ستة أرقام لتقييم المنتجات المستلمة.")}
        </p>
        <form onSubmit={handleTrackOrder}>
          {!manual ? (
            <>
              <label htmlFor="review-number" style={labelStyle}>{text("Order number", "رقم الطلب")}</label>
              <input id="review-number" type="text" inputMode="numeric" required
                dir="ltr" autoComplete="off" placeholder="······" value={number}
                onChange={event => {
                  clearVerifiedOrder();
                  setNumber(normalizeDigits(event.target.value.trim()));
                }}
                style={{ ...fieldStyle, marginBottom: 18, fontSize: 20, letterSpacing: 3, textAlign: "center" }}
              />
            </>
          ) : (
          <>
          <label
            htmlFor="track-order-id"
            style={labelStyle}
          >
            {text("Private order reference", "مرجع الطلب الخاص")}
          </label>

          <input
            id="track-order-id"
            type="text"
            required
            dir="ltr"
            autoComplete="off"
            placeholder={text("24-character reference", "مرجع من 24 خانة")}
            spellCheck={false}
            autoCapitalize="none"
            value={orderId}
            onChange={(event) => {
              setOrderId(event.target.value);
              clearVerifiedOrder();
            }}
            style={{
              ...fieldStyle,
              marginBottom: "20px",
            }}
          />

          <label
            htmlFor="track-order-code"
            style={labelStyle}
          >
            {text(
              "Private Tracking Code",
              "رمز التتبع الخاص"
            )}
          </label>

          <div className="mt-secret">
            <input
              id="track-order-code"
              type={visible ? "text" : "password"}
              required
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              placeholder={text("64-character code", "رمز من 64 خانة")}
              value={trackingCode}
              onChange={event => {
                setTrackingCode(event.target.value);
                clearVerifiedOrder();
              }}
              style={fieldStyle}
            />
            <button type="button" aria-controls="track-order-code"
              onClick={() => setVisible(value => !value)}>
              {visible ? text("Hide", "إخفاء") : text("Show", "إظهار")}
            </button>
          </div>
          <p className="mt-hint">
            {text("Keep this code private. Never share it in a message or screenshot.",
              "احتفظ بهذا الرمز لنفسك ولا تشاركه في رسالة أو لقطة شاشة.")}
          </p>

          </>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              background: "#761735",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 600,
              cursor: loading
                ? "wait"
                : "pointer",
            }}
          >
            {loading
              ? text(
                  "Checking...",
                  "جارٍ التحقق..."
                )
              : text(
                  "Verify purchase",
                  "تحقق من الشراء"
                )}
          </button>

          {error && (
            <p
              role="alert"
              style={{ color: "#b91c1c" }}
            >
              {error}
            </p>
          )}
        </form>
        <button className="mt-alternate" type="button" onClick={() => {
          clearVerifiedOrder();
          setVisible(false);
          setOrderId("");
          setTrackingCode("");
          setManual(!manual);
        }}>
          {manual ? text("Use a six-digit order number", "استخدم رقم طلب من ستة أرقام")
            : text("Older order or different device? Use private details", "طلب سابق أو جهاز آخر؟ استخدم بياناتك الخاصة")}
        </button>
        {children}
      </section>

      {/* New order timeline */}
      {order && (manual || !isDelivered) && (
        <OrderTimeline
          order={order}
          isArabic={isArabic}
        />
      )}

      {/* Existing verified product reviews */}
      {order && !isCancelled && (
        <section
          style={cardStyle}
          aria-label={text(
            "Product Reviews",
            "مراجعات المنتجات"
          )}
        >
          <h2 style={{ marginTop: 0 }}>
            {text(
              "Review Your Products",
              "قيّم منتجاتك"
            )}
          </h2>

          {!isDelivered ? (
            <p
              style={{
                color: "#645855",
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
                  color: "#645855",
                  lineHeight: 1.7,
                }}
              >
                {text(
                  "Thank you for shopping with MARSA SELECT! Share your experience with a product you purchased.",
                  "شكراً لتسوقك من مرسى سيليكت! شاركنا تجربتك مع أحد المنتجات التي اشتريتها."
                )}
              </p>

              <form onSubmit={handleSubmitReview}>
                <label
                  htmlFor="review-product"
                  style={labelStyle}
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

                    setReviewProductId(
                      event.target.value
                    );
                    setReviewComment("");
                    setReviewRating(5);
                    setReviewLoading(false);
                    setReviewError("");
                    setReviewSuccess("");
                  }}
                  required
                  style={{
                    ...fieldStyle,
                    marginBottom: "20px",
                  }}
                >
                  <option value="">
                    {text(
                      "Choose a product",
                      "اختر منتجاً"
                    )}
                  </option>

                  {reviewableProducts.map(
                    (product) => (
                      <option
                        key={product.id}
                        value={product.id}
                      >
                        {product.name}
                      </option>
                    )
                  )}
                </select>

                <fieldset
                  style={{
                    border: 0,
                    padding: 0,
                    margin: "0 0 20px",
                  }}
                >
                  <legend style={labelStyle}>
                    {text(
                      "Your Rating",
                      "تقييمك"
                    )}
                  </legend>

                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      flexWrap: "wrap",
                    }}
                  >
                    {[1, 2, 3, 4, 5].map(
                      (star) => (
                        <button
                          key={star}
                          type="button"
                          disabled={
                            reviewLoading ||
                            alreadySubmitted
                          }
                          aria-label={text(
                            `${star} ${
                              star === 1
                                ? "star"
                                : "stars"
                            }`,
                            `${star} نجوم`
                          )}
                          aria-pressed={
                            reviewRating === star
                          }
                          onClick={() => {
                            setReviewRating(star);
                            setReviewError("");
                          }}
                          style={{
                            border: "none",
                            background: "transparent",
                            color:
                              star <= reviewRating
                                ? "#f59e0b"
                                : "#d1d5db",
                            fontSize: "32px",
                            padding: "4px",
                            cursor:
                              reviewLoading ||
                              alreadySubmitted
                                ? "not-allowed"
                                : "pointer",
                          }}
                        >
                          ★
                        </button>
                      )
                    )}
                  </div>

                  <p
                    style={{
                      fontSize: "13px",
                      color: "#645855",
                      margin: "6px 0 0",
                    }}
                  >
                    {reviewRating} / 5
                  </p>
                </fieldset>

                <label
                  htmlFor="review-comment"
                  style={labelStyle}
                >
                  {text(
                    "Your Review",
                    "مراجعتك"
                  )}
                </label>

                <textarea
                  id="review-comment"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={5}
                  disabled={
                    reviewLoading ||
                    alreadySubmitted
                  }
                  value={reviewComment}
                  onChange={(event) => {
                    setReviewComment(
                      event.target.value
                    );
                    setReviewError("");
                  }}
                  placeholder={text(
                    "Tell us what you think about this product...",
                    "أخبرنا برأيك في هذا المنتج..."
                  )}
                  style={{
                    ...fieldStyle,
                    resize: "vertical",
                  }}
                />

                <p
                  style={{
                    fontSize: "12px",
                    color: "#645855",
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
                        ? "#736762"
                        : "#761735",
                    color: "#ffffff",
                    fontWeight: 600,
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
                    }}
                  >
                    ✅ {reviewSuccess}
                  </p>
                )}
              </form>

              <p
                style={{
                  color: "#645855",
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

    </>
  );
}

function TrackOrderPage() {
  const { i18n } = useTranslation();
  const isArabic = i18n.language?.startsWith("ar");
  const text = (en, ar) => isArabic ? ar : en;
  const { hash } = useLocation();
  const privateMode = hash === "#reviews";
  const Tracker = privateMode ? PrivateTracker : SixDigitTracker;
  const heading = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [privateMode]);

  return (
    <main className="ms-tracking">
      <header>
        <span className="mt-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="27" height="27" fill="none"
            stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            {privateMode ? (
              <path d="M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3" />
            ) : (
              <path d="m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5V14" />
            )}
          </svg>
        </span>
        <h1 ref={heading} tabIndex={-1}>
          {privateMode ? text("Review your order", "قيّم طلبك")
            : text("Track your order", "تتبّع طلبك")}
        </h1>
      </header>
      <Tracker isArabic={isArabic}>
        <Link className="mt-switch" to={privateMode ? "/track-order" : "/track-order#reviews"}>
          <strong>{privateMode
            ? text("Looking for delivery updates?", "هل تريد متابعة التوصيل؟")
            : text("Older orders & verified reviews", "الطلبات السابقة والتقييمات الموثّقة")}</strong>
          <span>{privateMode
            ? text("Check order status", "تتبّع حالة الطلب")
            : text("Review a delivered purchase", "قيّم طلباً تم تسليمه")}</span>
          <span aria-hidden="true">{isArabic ? "←" : "→"}</span>
        </Link>
      </Tracker>
      <Link className="mt-home" to="/">{text("Continue shopping", "متابعة التسوق")}</Link>
    </main>
  );
}

export default TrackOrderPage;
