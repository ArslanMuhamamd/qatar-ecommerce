export function contactNumber(value) {
  const digits = String(value || "").replace(/[٠-٩]/g, n => n.charCodeAt(0) - 1632)
    .replace(/[+()\s-]/g, "").replace(/^00974/, "974");
  if (/^\d{8}$/.test(digits)) return "974" + digits;
  return /^974\d{8}$/.test(digits) ? digits : "";
}

export function whatsappUrl(phone, message) {
  const number = contactNumber(phone);
  if (!number || !message.trim()) return "";
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(message.trim().toWellFormed());
}

function deliveryTime(value, ar) {
  const match = /^(\d{4}-\d\d-\d\d) ([01]\d|2[0-3]):([0-5]\d)–([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return "";
  const [, date, start, sm, end, em] = match;
  const day = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(+day) || day.toISOString().slice(0,10) !== date) return "";
  // Stored hours are already Qatar wall time.
  const label = day.toLocaleDateString(ar ? "ar-QA" : "en-GB", {
    dateStyle:"long", timeZone:"Asia/Qatar", calendar:"gregory",
  });
  const hour = (h, m) => (+h % 12 || 12) + ":" + m + " " +
    (ar ? (+h < 12 ? "ص" : "م") : (+h < 12 ? "AM" : "PM"));
  return "📅 " + (ar ? "الموعد المطلوب بتوقيت قطر" : "Requested delivery (Qatar time)") +
    "\n" + label + " · " + hour(start, sm) + " – " + hour(end, em);
}

function buyerSummary(order, ar) {
  const lines = [];
  const items = order.items || [];
  const money = n => ar ? n.toFixed(2) + " ر.ق" : "QAR " + n.toFixed(2);
  for (const item of items.slice(0, 4)) {
    const name = [ar && item.nameAr || item.name, item.variantSize, item.variantColor]
      .filter(Boolean).join(" · ").replace(/\s+/g, " ").trim();
    const short = Array.from(name);
    lines.push("🛍️ " + (short.length > 48 ? short.slice(0,47).join("") + "…" : name) + " × " + item.quantity);
  }
  if (items.length > 4) lines.push(ar ? "وبقية المنتجات في تفاصيل الطلب" : "More items in your order details");
  if (order.discountAmount > 0) lines.push((ar ? "الخصم " : "Discount ") + money(Number(order.discountAmount)));
  if (Number.isFinite(order.deliveryFee)) lines.push("🚚 " + (ar ? "التوصيل " : "Delivery ") +
    (order.deliveryFee === 0 ? (ar ? "مجاني" : "FREE") : money(order.deliveryFee)));
  if (Number.isFinite(order.total)) lines.push("💰 " + (ar ? "الإجمالي " : "Total ") + money(order.total));
  if (order.paymentStatus === "paid") lines.push(ar ? "✓ تم الدفع" : "✓ Paid");
  else if (order.paymentMethod === "cod" && order.total > 0)
    lines.push(ar ? "الدفع عند الاستلام" : "Cash on delivery");
  const timing = deliveryTime(order.delivery?.requestedWindow, ar);
  if (timing) lines.push(timing);
  return lines.length ? "\n\n" + lines.join("\n") : "";
}

export function templates(order, recipient, arabic, reviewLink = "") {
  const t = (en, ar) => arabic ? ar : en;
  const result = [];
  const add = (id, label, body) => result.push({ id, label, body });
  const stage = order.orderStatus;
  const paid = order.paymentStatus === "paid";
  const transfer = order.paymentMethod === "bank_transfer";
  const hold = transfer && !paid;
  if (stage === "cancelled" || order.paymentStatus === "refunded") return result;
  if (recipient) {
    // Gift delivery messages deliberately use no buyer or order fields.
    if (!order.gift || hold) return result;
    if (stage === "confirmed" || stage === "preparing" || stage === "out-for-delivery")
      add("coordinate", "Arrange delivery", t(
        "Hello from MARSA SELECT. We have a delivery for you. When would be a convenient time to receive it?",
        "مرحباً من مرسى سيليكت. لدينا توصيل لك. ما الوقت المناسب لاستلامه؟"));
    if (stage === "out-for-delivery")
      add("arrival", "Out for delivery", t(
        "Hello from MARSA SELECT. Your delivery is on its way. Please keep your phone nearby so our driver can reach you.",
        "مرحباً من مرسى سيليكت. توصيلك في الطريق إليك. يرجى إبقاء هاتفك قريباً ليتواصل معك السائق."));
    return result;
  }
  const ref = /^[1-9]\d{5}$/.test(String(order.orderNumber)) ? " #" + order.orderNumber : "";
  const first = String(order.customer?.fullName || "").trim().split(/\s+/)[0];
  const name = /^[\p{L}\p{M}'’-]{1,32}$/u.test(first) ? " " + first : "";
  const heading = t("🌹 *MARSA SELECT* · Order", "🌹 *مرسى سيليكت* · الطلب") + ref +
    "\n\n" + t("Hello" + name + ",", "مرحباً" + name + "،") + "\n";
  const summary = stage === "pending" || stage === "confirmed" ? buyerSummary(order, arabic) : "";
  const total = Number(order.total);
  const amount = Number.isFinite(total) && total > 0 ? total.toFixed(2) : "";
  if (hold) {
    if (stage === "pending" && amount && ref && ["pending","failed"].includes(order.paymentStatus))
      add("transfer", "Bank transfer instructions", heading + t(
        "Please transfer QAR " + amount + " using " + order.orderNumber + " as the reference. We’ll prepare your gift once we verify receipt. The recipient pays nothing.",
        "يرجى تحويل " + amount + " ر.ق وكتابة " + order.orderNumber + " في خانة مرجع التحويل. سنجهز هديتك بعد تأكيد استلام المبلغ. لن يدفع المستلم شيئاً.") + summary);
    return result;
  }
  if (stage === "pending") add("received", "Order received", heading + t(
    "Thank you for shopping with us. We’ve received your order and will confirm delivery details shortly.",
    "شكراً لتسوقك معنا. استلمنا طلبك وسنتواصل معك لتأكيد تفاصيل التوصيل.") + summary);
  if (stage === "confirmed") add("confirmed", "Order confirmation", heading + t(
    "Your order is confirmed. Thank you for choosing MARSA SELECT.",
    "تم تأكيد طلبك. شكراً لاختيارك مرسى سيليكت.") + summary);
  if (stage === "preparing") add("preparing", "Preparing order", heading + t(
    "We’re preparing your order. We’ll let you know when it’s on its way.",
    "نعمل الآن على تجهيز طلبك وسنخبرك عند خروجه للتوصيل."));
  if (stage === "out-for-delivery") add("dispatch", "Out for delivery", heading + t(
    "Your order is on its way. Our driver may call to coordinate delivery.",
    "طلبك في الطريق. قد يتصل السائق لتنسيق التوصيل."));
  if (stage === "delivered") {
    add("delivered", "Delivery completed", heading + t(
      "Your order has been delivered. Thank you for choosing MARSA SELECT!",
      "تم توصيل طلبك. شكراً لاختيارك مرسى سيليكت!"));
    add("review", "Request a review", heading + t(
      "How was your purchase? We’d love your honest feedback. Open the review page in the tab you used at checkout, or use your saved private details on the website.",
      "كيف كانت تجربتك؟ يسعدنا سماع رأيك. افتح صفحة التقييم في التبويب الذي أتممت فيه الطلب أو استخدم بياناتك الخاصة المحفوظة على الموقع.") +
      (reviewLink ? "\n" + reviewLink : ""));
  }
  if (paid && amount) add("paid", "Payment received", heading + t(
    "We’ve received your payment of QAR " + amount + ". Thank you!",
    "تم استلام دفعتك بقيمة " + amount + " ر.ق. شكراً لك!"));
  return result;
}
