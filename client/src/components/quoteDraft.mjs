export function qatarDate(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone:"Asia/Qatar", year:"numeric", month:"2-digit", day:"2-digit"
  }).format(now);
}

export function quoteDraft(fields, ar, now = new Date()) {
  const {description, quantity, budget, area, date} = fields;
  if (!description.trim()) return {error:"description"};
  if (date && date < qatarDate(now)) return {error:"date"};
  const text = (en, arabic) => ar ? arabic : en;
  const lines = [
    text("MARSA SELECT · Custom request", "مارسا سيلكت · طلب خاص"),
    text("Please check availability and quote the total including delivery.",
         "يرجى التحقق من التوفر وإرسال السعر الإجمالي شاملاً التوصيل."),
    description.trim(),
    text("Quantity", "الكمية") + ": " + quantity,
    budget && text("Total budget (QAR)", "الميزانية الإجمالية (ر.ق)") + ": " + budget,
    area.trim() && text("Delivery area", "منطقة التوصيل") + ": " + area.trim(),
    date && text("Preferred date (Qatar)", "التاريخ المفضل (قطر)") + ": " + date,
  ];
  const message = lines.filter(Boolean).join("\n");
  return {url:"https://wa.me/97471437270?text=" + encodeURIComponent(message)};
}
