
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

  const text = (en, ar) => (isArabic ? ar : en);

  const [orderId, setOrderId] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestController = useRef(null);

  useEffect(() => {
    return () => {
      requestController.current?.abort();
    };
  }, []);

  const handleTrackOrder = async (event) => {
    event.preventDefault();

    requestController.current?.abort();

    setOrder(null);
    setError("");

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

  const currentStatus = order?.orderStatus;

  const currentStepIndex =
    ORDER_STEPS.indexOf(currentStatus);

  const isCancelled =
    currentStatus === "cancelled";

  const getStatusLabel = (status) => {
    const labels = STATUS_LABELS[status];

    return labels
      ? labels[isArabic ? 1 : 0]
      : status || "";
  };

  return (
    <main
      style={{
        maxWidth: "700px",
        margin: "40px auto",
        padding: "0 16px 50px",
      }}
    >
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
              setOrderId(event.target.value);
              setOrder(null);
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
              setTrackingCode(event.target.value);
              setOrder(null);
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

      <div style={{ marginTop: "24px", textAlign: "center" }}>
        <Link to="/">
          {text("Continue Shopping", "متابعة التسوق")}
        </Link>
      </div>
    </main>
  );
}

export default TrackOrderPage;
