const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Qatar", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function shiftDay(day, offset) {
  return new Date(Date.parse(day + "T00:00:00Z") + offset * 86400000).toISOString().slice(0,10);
}

export function board(orders, now) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type, p.value]));
  const today = [parts.year, parts.month, parts.day].join("-");
  const tomorrow = shiftDay(today, 1);
  const time = parts.hour + ":" + parts.minute;
  const rows = orders.filter(o => !["cancelled","delivered"].includes(o.orderStatus)).map(order => {
    const match = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d)–(\d\d:\d\d)$/.exec(order.delivery?.requestedWindow || "");
    const [, day, start, end] = match || [];
    const overdue = Boolean(day && (day < today || (day === today && end <= time)));
    const active = day === today && start <= time && time < end;
    const hold = order.paymentMethod === "bank_transfer" && order.paymentStatus !== "paid";
    return { order, day, start, end, overdue, active, hold };
  }).sort((a,b) => (a.day || "z").localeCompare(b.day || "z") ||
    (a.start || "").localeCompare(b.start || "") || Date.parse(a.order.createdAt) - Date.parse(b.order.createdAt));
  return { today, tomorrow, rows };
}
