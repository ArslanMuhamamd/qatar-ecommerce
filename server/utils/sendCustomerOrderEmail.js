
const formatPrice = (amount) => {
  const value = Number(amount);
  return `QAR ${(Number.isFinite(value) ? value : 0).toFixed(2)}`;
};

const safeText = (value) =>
  String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();

const escapeHtml = (value) =>
  safeText(value).replace(/[&<>"']/g, (character) => {
    const escapes = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return escapes[character];
  });

const itemDescription = (item) => {
  const choices = [
    item.variantSize ? `Size: ${safeText(item.variantSize)}` : "",
    item.variantColor ? `Color: ${safeText(item.variantColor)}` : "",
  ].filter(Boolean);

  return [
    safeText(item.name),
    choices.length ? `(${choices.join(" / ")})` : "",
  ]
    .filter(Boolean)
    .join(" ");
};

// Called after the order transaction has committed.
// Delivery errors must never change the saved order.
export async function sendCustomerOrderEmail(order) {
  const recipient = safeText(order?.customer?.email).toLowerCase();

  // Email is optional at checkout.
  if (!recipient) return;

  if (
    recipient.length > 254 ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(recipient)
  ) {
    console.warn("Customer order email skipped: invalid recipient.");
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !sender) {
    console.warn("Customer order email skipped: Resend is not configured.");
    return;
  }

  try {
    const orderId = String(order._id);
    const orderNumber =
      Number.isSafeInteger(order.orderNumber) &&
      order.orderNumber >= 100000 &&
      order.orderNumber <= 999999
        ? String(order.orderNumber)
        : orderId;

    const name = safeText(order.customer?.fullName) || "Customer";
    const requested = safeText(order.delivery?.requestedWindow);
    const area = safeText(order.delivery?.area);
    const address = safeText(order.delivery?.address);
    const notes = safeText(order.delivery?.notes);
    const couponCode = safeText(order.couponCode);
    const discount = Math.max(0, Number(order.discountAmount) || 0);

    const paymentMethod =
      order.paymentMethod === "cod"
        ? "Cash on Delivery"
        : order.paymentMethod === "bank_transfer"
          ? "Bank transfer pending. We will contact you with account details. Please use your order number as reference. We prepare the gift after payment is verified. The recipient pays nothing. / بانتظار التحويل البنكي. سنرسل لك بيانات الحساب. استخدم رقم الطلب كمرجع. نجهّز الهدية بعد تأكيد الدفع ولن يدفع المستلم شيئاً."
          : "Online Payment";

    const storeUrl = (
      process.env.CLIENT_URL || "https://qatar-ecommerce.pages.dev"
    ).replace(/\/+$/, "");
    const trackingUrl = `${storeUrl}/track-order`;

    const items = (Array.isArray(order.items) ? order.items : []).map(
      (item) => {
        const quantity = Number(item.quantity);
        return {
          label: itemDescription(item),
          quantity,
          total: formatPrice(Number(item.price) * quantity),
        };
      }
    );

    const itemText = items.map(
      (item) => `- ${item.label} × ${item.quantity}: ${item.total}`
    );

    const discountText =
      discount > 0
        ? `Discount${couponCode ? ` (${couponCode})` : ""}: -${formatPrice(discount)}`
        : "";

    const plainText = [
      "MARSA SELECT | Order Confirmation",
      "تأكيد طلبك من مرسى سيليكت",
      "",
      `Hello ${name},`,
      "Thank you! Your order has been received successfully.",
      `Order number: ${orderNumber}`,
      "",
      "Products:",
      ...itemText,
      "",
      `Subtotal: ${formatPrice(order.subtotal)}`,
      ...(discountText ? [discountText] : []),
      `Delivery fee: ${formatPrice(order.deliveryFee)}`,
      `Total: ${formatPrice(order.total)}`,
      `Payment method: ${paymentMethod}`,
      ...(requested ? [`Requested delivery / موعد التوصيل المطلوب (Qatar): ${requested}`] : []),
      `Delivery area: ${area}`,
      `Delivery address: ${address}`,
      ...(notes ? [`Delivery notes: ${notes}`] : []),
      "",
      `Track your order status: ${trackingUrl}`,
      "Use your six-digit order number to check its status.",
      "Keep the private tracking code from your confirmation page for detailed order access.",
      "",
      "------------------------------",
      "",
      `مرحباً ${name}،`,
      "شكراً لتسوقك من مرسى سيليكت. تم استلام طلبك بنجاح.",
      `رقم الطلب: ${orderNumber}`,
      "المنتجات:",
      ...itemText,
      `المجموع الفرعي: ${formatPrice(order.subtotal)}`,
      ...(discount > 0
        ? [
            `الخصم${couponCode ? ` (${couponCode})` : ""}: -${formatPrice(discount)}`,
          ]
        : []),
      `رسوم التوصيل: ${formatPrice(order.deliveryFee)}`,
      `الإجمالي: ${formatPrice(order.total)}`,
      `منطقة التوصيل: ${area}`,
      `عنوان التوصيل: ${address}`,
      "",
      `تتبع حالة الطلب: ${trackingUrl}`,
      "استخدم رقم الطلب المكوّن من ستة أرقام لمعرفة حالته.",
      "احتفظ برمز التتبع الخاص الظاهر في صفحة تأكيد الطلب للاطلاع على تفاصيل الطلب.",
      "",
      "Thank you / شكراً لكم",
      "MARSA SELECT",
    ].join("\n");

    const itemRows = items
      .map(
        (item) => `
          <tr>
            <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">
              ${escapeHtml(item.label)}
              <br>
              <span style="color:#64748b;font-size:12px;">
                Qty: ${item.quantity}
              </span>
            </td>
            <td align="right" style="padding:12px 8px;border-bottom:1px solid #e5e7eb;white-space:nowrap;">
              ${escapeHtml(item.total)}
            </td>
          </tr>`
      )
      .join("");

    const discountRow =
      discount > 0
        ? `<tr>
            <td style="padding:6px 8px;">
              ${escapeHtml(
                `Discount${couponCode ? ` (${couponCode})` : ""}`
              )}
            </td>
            <td align="right" style="padding:6px 8px;color:#047857;">
              -${escapeHtml(formatPrice(discount))}
            </td>
          </tr>`
        : "";

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MARSA SELECT Order Confirmation</title>
</head>
<body style="margin:0;background:#f4f7f6;color:#1f2937;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    Your MARSA SELECT order #${escapeHtml(orderNumber)} is confirmed. / تم استلام طلبك.
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
    style="padding:24px 12px;background:#f4f7f6;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
          style="max-width:620px;background:#ffffff;border-radius:14px;overflow:hidden;">

          <tr>
            <td style="background:#0f766e;color:#ffffff;padding:28px 26px;text-align:center;">
              <div style="font-size:26px;font-weight:bold;">MARSA SELECT</div>
              <div style="font-size:14px;margin-top:8px;">
                Order received · تم استلام طلبك
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:26px;">
              <h1 style="font-size:22px;margin:0 0 12px;">
                Thank you, ${escapeHtml(name)}!
              </h1>

              <p style="line-height:1.6;margin:0 0 18px;">
                We have received your order successfully.
                We'll contact you if we need any delivery details.
              </p>

              <div style="background:#ecfdf5;padding:16px;border-radius:10px;margin-bottom:20px;">
                <strong>Order number / رقم الطلب</strong>
                <br>
                <span style="font-size:25px;color:#0f766e;font-weight:bold;">
                  ${escapeHtml(orderNumber)}
                </span>
              </div>

              <h2 style="font-size:17px;margin:20px 0 10px;">
                Your products
              </h2>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
                style="font-size:14px;border-collapse:collapse;">
                ${itemRows}
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
                style="margin-top:14px;font-size:14px;">
                <tr>
                  <td style="padding:6px 8px;">Subtotal</td>
                  <td align="right" style="padding:6px 8px;">
                    ${escapeHtml(formatPrice(order.subtotal))}
                  </td>
                </tr>

                ${discountRow}

                <tr>
                  <td style="padding:6px 8px;">Delivery fee</td>
                  <td align="right" style="padding:6px 8px;">
                    ${escapeHtml(formatPrice(order.deliveryFee))}
                  </td>
                </tr>

                <tr>
                  <td style="padding:12px 8px;border-top:1px solid #cbd5e1;font-size:18px;">
                    <strong>Total</strong>
                  </td>
                  <td align="right" style="padding:12px 8px;border-top:1px solid #cbd5e1;font-size:18px;">
                    <strong>${escapeHtml(formatPrice(order.total))}</strong>
                  </td>
                </tr>
              </table>

              <h2 style="font-size:17px;margin:22px 0 8px;">
                Delivery details
              </h2>

              <p style="line-height:1.7;margin:0;">
                ${requested ? `Requested delivery / موعد التوصيل المطلوب (Qatar): <bdi>${escapeHtml(requested)}</bdi><br>` : ""}
                ${escapeHtml(area)}
                <br>
                ${escapeHtml(address)}
                ${notes ? `<br>Notes: ${escapeHtml(notes)}` : ""}
              </p>

              <p style="line-height:1.7;margin:12px 0 20px;">
                <strong>Payment:</strong> ${escapeHtml(paymentMethod)}
              </p>

              <div style="text-align:center;margin:24px 0;">
                <a href="${escapeHtml(trackingUrl)}"
                  style="background:#0f766e;color:#ffffff;text-decoration:none;display:inline-block;border-radius:8px;padding:13px 22px;font-weight:bold;">
                  Track Order / تتبع الطلب
                </a>
              </div>

              <p style="color:#64748b;font-size:13px;line-height:1.7;">
                Use your six-digit order number to check the order status.
                Keep the private tracking code shown on your confirmation page
                for detailed order access. We never email that private code.
              </p>

              <div dir="rtl" lang="ar"
                style="border-top:1px solid #e5e7eb;padding-top:20px;margin-top:22px;text-align:right;line-height:1.9;">
                <h2 style="font-size:19px;margin:0 0 8px;">
                  شكراً لطلبك من مرسى سيليكت!
                </h2>

                <p style="margin:0 0 10px;">
                  مرحباً ${escapeHtml(name)}، تم استلام طلبك بنجاح.
                </p>

                <p style="margin:0;">
                  رقم الطلب:
                  <strong>${escapeHtml(orderNumber)}</strong>
                  <br>
                  المجموع النهائي:
                  <strong>${escapeHtml(formatPrice(order.total))}</strong>
                  <br>
                  منطقة التوصيل:
                  ${escapeHtml(area)}
                </p>

                <p style="font-size:13px;color:#64748b;">
                  يمكنك تتبع حالة طلبك باستخدام رقم الطلب.
                  احتفظ برمز التتبع الخاص الظاهر في صفحة تأكيد الطلب
                  للاطلاع على التفاصيل.
                </p>
              </div>
            </td>
          </tr>

          <tr>
            <td style="background:#f1f5f9;padding:18px;text-align:center;font-size:12px;color:#64748b;">
              MARSA SELECT · Qatar
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `qatarstore-customer-order-${orderId}`,
      },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        subject: `MARSA SELECT Order #${orderNumber} | تأكيد الطلب`,
        html,
        text: plainText,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(
        `Customer order email failed: HTTP ${response.status}`
      );
      return;
    }

    console.log(
      `Customer order email submitted for order ${orderNumber}`
    );
  } catch (error) {
    console.error(
      "Customer order email error:",
      error.message
    );
  }
}
