export function transferRequest(order, arabic) {
  if (order.paymentMethod !== "bank_transfer" || order.paymentStatus !== "pending" ||
      order.orderStatus !== "pending" || !/^[1-9][0-9]{5}$/.test(String(order.orderNumber)) ||
      !Number.isFinite(order.total) || order.total <= 0) return "";
  const ref = "#" + order.orderNumber;
  const total = order.total.toFixed(2);
  const message = arabic
    ? "مرحباً مرسى سيليكت، أرجو إرسال بيانات الحساب لتحويل مبلغ " + total + " ر.ق للطلب " + ref
    : "Hello MARSA SELECT, please send bank details for order " + ref + " (QAR " + total + ").";
  return "https://wa.me/97471437270?text=" + encodeURIComponent(message);
}
