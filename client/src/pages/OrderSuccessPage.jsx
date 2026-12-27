
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { OfferInvite } from "../components/OfferInvite";
import { useTranslation } from "react-i18next";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function OrderSuccessPage() {
  const { t, i18n } = useTranslation();
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [trackingCode, setTrackingCode] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const isArabic = i18n.language?.startsWith("ar");

  const text = (english, arabic) =>
    isArabic ? arabic : english;

  const formatPrice = (amount) =>
    `${t("common.qar")} ${Number(amount).toFixed(2)}`;

  // Retrieve the order securely using its private
  // confirmation token stored in sessionStorage.
  useEffect(() => {
    const controller = new AbortController();

    const fetchOrder = async () => {
      setLoading(true);
      setError("");
      setOrder(null);
      setTrackingCode("");
      setCopyMessage("");

      try {
        const confirmationToken =
          sessionStorage.getItem(
            `orderConfirmationToken:${orderId}`
          );

        if (!confirmationToken) {
          throw new Error("tokenMissing");
        }

        const response = await fetch(
          `${API_URL}/api/orders/${encodeURIComponent(
            orderId
          )}/confirmation`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              confirmationToken,
            }),
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("fetchFailed");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          // Index the existing tab-only credential without duplicating it.
          if (/^[1-9][0-9]{5}$/.test(String(data.orderNumber))) {
            try {
              sessionStorage.setItem(`reviewOrder:${data.orderNumber}`, orderId);
            } catch {
              // Storage limits must never hide a successful checkout.
            }
          }
          setOrder(data);
          setTrackingCode(confirmationToken);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError(
            fetchError.message || "loadFailed"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchOrder();

    return () => {
      controller.abort();
    };
  }, [orderId]);

  const getErrorText = () => {
    if (!error) {
      return t("orderSuccess.unavailableMessage");
    }

    return t(`orderSuccess.errors.${error}`, {
      defaultValue: t(
        "orderSuccess.unavailableMessage"
      ),
    });
  };

  // Copy the order number and private tracking code.
  const handleCopyTrackingDetails = async () => {
    if (!order || !trackingCode) {
      return;
    }


      const details = [
        "MARSA SELECT Order Details",
        `Order Number: ${order.orderNumber ?? order._id}`,
        `Private Order Reference: ${order._id}`,
        `Private Tracking Code: ${trackingCode}`,
      ].join("\n");


    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }

      await navigator.clipboard.writeText(details);

      setCopyMessage(
        text(
          "Tracking details copied! Save them somewhere private.",
          "تم نسخ بيانات التتبع! احتفظ بها في مكان خاص."
        )
      );
    } catch {
      setCopyMessage(
        text(
          "Could not copy automatically. Please copy the order number and tracking code manually.",
          "تعذر النسخ تلقائياً. يرجى نسخ رقم الطلب ورمز التتبع يدوياً."
        )
      );
    }
  };

  if (loading) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <p>{t("orderSuccess.loading")}</p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <h1>
            {t("orderSuccess.unavailableTitle")}
          </h1>

          <p className="order-success-message">
            {getErrorText()}
          </p>

          <Link
            to="/"
            className="continue-shopping-btn"
          >
            {t("common.continueShopping")}
          </Link>
        </div>
      </main>
    );
  }

  // Existing orders without coupons remain compatible.
  const discountAmount =
    Number(order.discountAmount) || 0;

  const couponCode =
    typeof order.couponCode === "string"
      ? order.couponCode.trim()
      : "";

  const hasDiscount =
    discountAmount > 0 &&
    Number.isFinite(discountAmount);

  return (
    <main className="order-success-page">
      <div className="order-success-card">
        {/* Confirmation heading */}
        <div className="success-icon">✓</div>

        <p className="section-eyebrow">
          {t("orderSuccess.confirmedEyebrow")}
        </p>

        <h1>{t("orderSuccess.thankYou")}</h1>

        <p className="order-success-message">
          {t("orderSuccess.successMessage", {
            name: order.customer.fullName,
          })}
        </p>

        {/* Order number */}
        <div className="order-number">
          <span>
            {t("orderSuccess.orderId")}
          </span>


        <strong
          style={{
            overflowWrap: "anywhere",
            fontSize: order.orderNumber ? "28px" : undefined,
            letterSpacing: order.orderNumber ? "2px" : undefined,
          }}
        >
          {order.orderNumber ?? order._id}
        </strong>

        </div>

        {/* Order details */}
        <div className="order-success-details">
          <div className="summary-row">
            <span>
              {t("orderSuccess.orderStatus")}
            </span>

            <strong>
              {order.orderStatus}
            </strong>
          </div>

          <div className="summary-row">
            <span>
              {t("orderSuccess.paymentMethod")}
            </span>

            <strong>
              {order.paymentMethod === "cod"
                ? t("orderSuccess.cashOnDelivery")
                : t("orderSuccess.onlinePayment")}
            </strong>
          </div>

          <div className="summary-row">
            <span>
              {t("orderSuccess.deliveryArea")}
            </span>

            <strong>
              {order.delivery.area}
            </strong>
          </div>
        </div>

        {/* Ordered products */}
        <div className="order-success-items">
          <h2>
            {t("orderSuccess.orderItems")}
          </h2>

          {order.items.map((item, index) => (
            <div
              className="checkout-product"
              key={`${item.product}-${index}`}
            >
              <div>
                <strong>{item.name}</strong>

                <p>
                  {t("orderSuccess.quantityShort")}
                  : {item.quantity}
                </p>
              </div>

              <span>
                {formatPrice(
                  Number(item.price) *
                    Number(item.quantity)
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Order subtotal */}
        <div className="summary-row">
          <span>
            {t("orderSuccess.subtotal")}
          </span>

          <strong>
            {formatPrice(order.subtotal)}
          </strong>
        </div>

        {/* Applied discount — only for coupon orders */}
        {hasDiscount && (
          <div className="summary-row">
            <span>
              {text("Discount", "الخصم")}

              {couponCode && (
                <>
                  {" "}
                  <span
                    style={{
                      color: "#047857",
                      fontWeight: 600,
                    }}
                  >
                    ({couponCode})
                  </span>
                </>
              )}
            </span>

            <strong
              style={{
                color: "#047857",
              }}
            >
              −{formatPrice(discountAmount)}
            </strong>
          </div>
        )}

        {/* Delivery fee */}
        <div className="summary-row">
          <span>
            {t("orderSuccess.delivery")}
          </span>

          <strong>
            {Number(order.deliveryFee) === 0
              ? t("orderSuccess.freeDelivery", {
                  price: formatPrice(0),
                })
              : formatPrice(order.deliveryFee)}
          </strong>
        </div>

        {/* Final total from the backend */}
        <div className="summary-total">
          <span>
            {t("orderSuccess.total")}
          </span>

          <strong>
            {formatPrice(order.total)}
          </strong>
        </div>

        {/* Customer order tracking details */}
        {trackingCode && (
          <section
            aria-label={text(
              "Order tracking details",
              "بيانات تتبع الطلب"
            )}
            style={{
              marginTop: "28px",
              marginBottom: "24px",
              padding: "20px",
              border: "1px solid #99f6e4",
              borderRadius: "12px",
              backgroundColor: "#f0fdfa",
            }}
          >
            <h2
              style={{
                marginTop: 0,
                marginBottom: "10px",
                color: "#115e59",
                fontSize: "20px",
              }}
            >
              📦{" "}
              {text(
                "Track Your Order",
                "تتبع طلبك"
              )}
            </h2>

            <p
              style={{
                color: "#134e4a",
                fontSize: "14px",
                lineHeight: 1.7,
                marginBottom: "18px",
              }}
            >

            {text(
              "Use your six-digit number to track your order or review delivered items in this tab. Save the private details below before closing this tab to review later.",
              "استخدم رقم الطلب المكوّن من ستة أرقام للتتبع أو التقييم بعد التوصيل في علامة التبويب هذه. احفظ البيانات الخاصة أدناه قبل إغلاقها لتتمكن من التقييم لاحقاً."
            )}

            </p>

            {/* Order number */}
            <div
              style={{
                marginBottom: "16px",
              }}
            >
              <label
                htmlFor="tracking-order-number"
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "6px",
                  color: "#134e4a",
                }}
              >
                {text(
                  "Private Order Reference",
                  "مرجع الطلب الخاص"
                )}
              </label>

              <input
                id="tracking-order-number"
                type="text"
                readOnly
                value={order._id}
                dir="ltr"
                onFocus={(event) =>
                  event.target.select()
                }
                style={{
                  boxSizing: "border-box",
                  width: "100%",
                  padding: "12px",
                  background: "#ffffff",
                  border: "1px solid #99f6e4",
                  borderRadius: "8px",
                  color: "#111827",
                  fontSize: "13px",
                }}
              />
            </div>

            {/* Private tracking code */}
            <div
              style={{
                marginBottom: "18px",
              }}
            >
              <label
                htmlFor="private-tracking-code"
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "6px",
                  color: "#134e4a",
                }}
              >
                {text(
                  "Private Tracking Code",
                  "رمز التتبع الخاص"
                )}
              </label>

              <textarea
                id="private-tracking-code"
                readOnly
                value={trackingCode}
                rows={2}
                dir="ltr"
                onFocus={(event) =>
                  event.target.select()
                }
                style={{
                  boxSizing: "border-box",
                  width: "100%",
                  padding: "12px",
                  background: "#ffffff",
                  border: "1px solid #99f6e4",
                  borderRadius: "8px",
                  color: "#111827",
                  fontSize: "13px",
                  overflowWrap: "anywhere",
                  resize: "none",
                }}
              />
            </div>

            <button
              type="button"
              onClick={handleCopyTrackingDetails}
              style={{
                width: "100%",
                padding: "13px 16px",
                backgroundColor: "#0f766e",
                border: "none",
                borderRadius: "8px",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              📋{" "}
              {text(
                "Copy Tracking Details",
                "نسخ بيانات التتبع"
              )}
            </button>

            {copyMessage && (
              <p
                role="status"
                style={{
                  marginTop: "12px",
                  color: "#115e59",
                  fontSize: "13px",
                }}
              >
                {copyMessage}
              </p>
            )}

            <p
              style={{
                marginTop: "14px",
                marginBottom: 0,
                fontSize: "12px",
                lineHeight: 1.6,
                color: "#115e59",
              }}
            >
              🔒{" "}
              {text(
                "Keep this code private. It cannot be recovered from this page after your browser session ends.",
                "احتفظ بهذا الرمز بشكل خاص. لا يمكن استرجاعه من هذه الصفحة بعد انتهاء جلسة المتصفح."
              )}
            </p>
          </section>
        )}

        <OfferInvite />
        <p className="order-success-note">
          {t("orderSuccess.referenceNote")}
        </p>

        <Link
          to="/"
          className="continue-shopping-btn"
        >
          {t("common.continueShopping")}
        </Link>
      </div>
    </main>
  );
}

export default OrderSuccessPage;
