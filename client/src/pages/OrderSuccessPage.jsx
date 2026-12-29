import { transferRequest } from "./transferRequest.mjs";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { OfferInvite } from "../components/OfferInvite";
import { useTranslation } from "react-i18next";

import "./OrderSuccess.css";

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
  const [showDetails, setShowDetails] = useState(false);
  const [retry, setRetry] = useState(0);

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
      setShowDetails(false);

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
          if (data?._id !== orderId) throw new Error("fetchFailed");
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
  }, [orderId, retry]);

  const dir = isArabic ? "rtl" : "ltr";
  if (loading || (order && order._id !== orderId)) {
    return <main dir={dir} className="ms-confirm"><p role="status">{t("orderSuccess.loading")}</p></main>;
  }

  if (error || !order) {
    return (
      <main dir={dir} className="ms-confirm">
        <section className="cf-box cf-fallback">
          <h1>{t("orderSuccess.unavailableTitle")}</h1>
          <p role="alert">{error === "tokenMissing"
            ? text("Open your confirmation in the original checkout tab, or track your order with its six-digit number.",
              "افتح تأكيد الطلب في علامة التبويب التي أتممت فيها الشراء أو تتبّع طلبك برقمه المكوّن من ستة أرقام.")
            : text("We couldn’t load the confirmation. Check the order status before ordering again.",
              "تعذّر عرض التأكيد. تحقّق من حالة طلبك قبل إعادة الطلب.")}</p>
          <div className="cf-actions">
            <Link className="cf-primary" to="/track-order">{text("Track your order", "تتبّع طلبك")}</Link>
            {error !== "tokenMissing" && <button type="button" onClick={() => setRetry(value => value + 1)}>
              {text("Try again", "حاول مرة أخرى")}
            </button>}
            <Link to="/">{t("common.continueShopping")}</Link>
          </div>
        </section>
      </main>
    );
  }

  const transferUrl = transferRequest(order, isArabic);
  const number = /^[1-9][0-9]{5}$/.test(String(order.orderNumber)) ? String(order.orderNumber) : "";
  const delivered = order.orderStatus === "delivered";
  const cancelled = order.orderStatus === "cancelled";
  const status = {
    pending: text("Order received", "تم استلام الطلب"),
    confirmed: text("Confirmed", "تم التأكيد"),
    preparing: text("Preparing", "قيد التجهيز"),
    "out-for-delivery": text("Out for delivery", "خرج للتوصيل"),
    delivered: text("Delivered", "تم التوصيل"),
    cancelled: text("Cancelled", "ملغي"),
  }[order.orderStatus] || order.orderStatus;
  const payment = {
    paid: text("Paid", "مدفوع"),
    pending: text("Pending", "بانتظار الدفع"),
    refunded: text("Refunded", "تم رد المبلغ"),
    failed: text("Payment failed", "تعذّر الدفع"),
  }[order.paymentStatus];
  const placed = Date.parse(order.createdAt);
  const coupon = order.couponCode?.trim();
  const copy = async privateDetails => {
    const value = privateDetails
      ? [
          "MARSA SELECT",
          number && text(`Order number: ${number}`, `رقم الطلب: ${number}`),
          text(`Private reference: ${order._id}`, `المرجع الخاص: ${order._id}`),
          text(`Private code: ${trackingCode}`, `الرمز الخاص: ${trackingCode}`),
        ].filter(Boolean).join("\n")
      : number;
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(privateDetails
        ? text("Private details copied. Store them somewhere safe.", "تم نسخ البيانات الخاصة. احفظها في مكان آمن.")
        : text("Order number copied.", "تم نسخ رقم الطلب."));
    } catch {
      setCopyMessage(text("Select the text and copy it manually.", "حدّد النص وانسخه يدوياً."));
    }
  };

  return (
    <main dir={dir} className="ms-confirm">
      <div className="cf-heading">
        <span className="cf-icon" aria-hidden="true">{cancelled ? "×" : "✓"}</span>
        <div>
          <h1>{cancelled ? text("Order cancelled", "تم إلغاء الطلب") : t("orderSuccess.thankYou")}</h1>
          {Number.isFinite(placed) && <p>
            {new Date(placed).toLocaleString(isArabic ? "ar-QA" : "en-GB", {
              timeZone: "Asia/Qatar", dateStyle: "medium", timeStyle: "short",
            })} · {text("Qatar time", "بتوقيت قطر")}
          </p>}
        </div>
      </div>
      <div className="cf-layout">
        <div>
          <section className="cf-box">
            {number && <div className="cf-number">
              <div>
                <span>{text("Order number", "رقم الطلب")}</span>
                <strong dir="ltr">{number}</strong>
              </div>
              <button type="button" onClick={() => copy(false)}>{text("Copy number", "نسخ الرقم")}</button>
            </div>}
            <dl>
              <div><dt>{t("orderSuccess.orderStatus")}</dt><dd className="cf-status">{status}</dd></div>
              <div><dt>{text("Customer", "العميل")}</dt><dd dir="auto">{order.customer?.fullName}</dd></div>
              <div><dt>{t("orderSuccess.deliveryArea")}</dt><dd dir="auto">{order.delivery?.area}</dd></div>
              {order.delivery?.requestedWindow && <div>
                <dt>{text("Requested delivery (Qatar)", "موعد التوصيل المطلوب بتوقيت قطر")}</dt>
                <dd dir="ltr">{order.delivery.requestedWindow}</dd>
              </div>}
              <div><dt>{t("orderSuccess.paymentMethod")}</dt><dd>{order.paymentMethod === "cod"
                ? t("orderSuccess.cashOnDelivery") : order.paymentMethod === "bank_transfer"
                  ? text("Bank transfer", "تحويل بنكي") : t("orderSuccess.onlinePayment")}</dd></div>
              {payment && <div><dt>{text("Payment status", "حالة الدفع")}</dt><dd>{payment}</dd></div>}
            </dl>
            {transferUrl && (
              <div className="cf-private">
                <p role="status">{text(
                  "Payment pending. Ask us for bank details on WhatsApp. Use your order number as the transfer reference. We’ll prepare your order after verifying payment.",
                  "بانتظار الدفع. اطلب بيانات الحساب عبر واتساب واستخدم رقم الطلب كمرجع للتحويل. سنجهز طلبك بعد تأكيد استلام المبلغ."
                )}</p>
                <div className="cf-actions">
                  <a className="cf-primary" href={transferUrl} target="_blank" rel="noopener noreferrer">
                    {text("Request bank details on WhatsApp", "اطلب بيانات الحساب عبر واتساب")}
                  </a>
                </div>
                <bdi dir="ltr">+974 7143 7270</bdi>
              </div>
            )}
            {order.gift && (
              <div className="cf-private">
                <strong>{text("Gift for", "هدية إلى")} <bdi>{order.gift.recipient}</bdi></strong>
                {order.gift.message && <p dir="auto" style={{ whiteSpace: "pre-wrap" }}>{order.gift.message}</p>}
                <p>{text("Gift receipt without prices", "إيصال هدية بدون أسعار")}</p>
              </div>
            )}
            <div className="cf-actions">
              {number && <Link className="cf-primary" to={`/track-order#order=${number}`}>
                {text("Track your order", "تتبّع طلبك")}
              </Link>}
              {(delivered || !number) && <Link to="/track-order#reviews" state={{ reviewNumber: number }}>
                {delivered ? text("Review your purchase", "قيّم مشترياتك") : text("Older orders", "الطلبات السابقة")}
              </Link>}
              <Link to="/">{t("common.continueShopping")}</Link>
            </div>
            {trackingCode && <div className="cf-private">
              <button type="button" aria-expanded={showDetails} aria-controls="cf-credentials"
                onClick={() => { setShowDetails(value => !value); setCopyMessage(""); }}>
                {text("Private order details", "بيانات الطلب الخاصة")}
                <span aria-hidden="true">{showDetails ? "−" : "+"}</span>
              </button>
              <p>{text("Save these details before closing this tab to verify a purchase later or on another device.",
                "احفظ هذه البيانات قبل إغلاق علامة التبويب للتحقق من مشترياتك لاحقاً أو من جهاز آخر.")}</p>
              <div id="cf-credentials" hidden={!showDetails}>
                {showDetails && <>
                  <label>{text("Private order reference", "مرجع الطلب الخاص")}
                    <input readOnly dir="ltr" value={order._id} onFocus={event => event.target.select()} />
                  </label>
                  <label>{text("Private tracking code", "رمز التتبع الخاص")}
                    <textarea readOnly dir="ltr" rows={3} value={trackingCode} onFocus={event => event.target.select()} />
                  </label>
                  <p>{text("Keep these details private. Avoid sharing screenshots.", "احتفظ بهذه البيانات لنفسك ولا تشارك لقطات الشاشة.")}</p>
                  <button type="button" onClick={() => copy(true)}>{text("Copy private details", "نسخ البيانات الخاصة")}</button>
                </>}
              </div>
            </div>}
            <p role="status">{copyMessage}</p>
          </section>
        </div>
        <section className="cf-box cf-summary">
          <h2>{text("Order summary", "ملخص الطلب")}</h2>
          {order.items.map((item, index) => (
            <div className="cf-item" key={index}>
              {item.image && <img src={item.image} alt="" referrerPolicy="no-referrer"
                onError={event => { event.currentTarget.hidden = true; }} />}
              <div><strong dir="auto">{item.name}</strong>
                <p dir="auto">{[item.variantSize, item.variantColor].filter(Boolean).join(" · ")}</p>
                <p>{t("orderSuccess.quantityShort")} {item.quantity}</p>
              </div>
              <bdi>{formatPrice(Number(item.price) * Number(item.quantity))}</bdi>
            </div>
          ))}
          <dl>
            <div><dt>{t("orderSuccess.subtotal")}</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            {Number(order.discountAmount) > 0 && <div className="cf-saving">
              <dt>{text("Discount", "الخصم")} {coupon && <bdi>({coupon})</bdi>}</dt>
              <dd>−{formatPrice(order.discountAmount)}</dd>
            </div>}
            <div><dt>{t("orderSuccess.delivery")}</dt><dd>{Number(order.deliveryFee) === 0
              ? t("orderSuccess.freeDelivery", { price: formatPrice(0) }) : formatPrice(order.deliveryFee)}</dd></div>
            <div className="cf-total"><dt>{t("orderSuccess.total")}</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </section>
      </div>
      <OfferInvite />
    </main>
  );
}

export default OrderSuccessPage;
