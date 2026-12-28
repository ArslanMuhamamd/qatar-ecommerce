// Qatar local time. All dates and windows offered to checkout come from the server.
const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Qatar", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export const windows = ["09:00–12:00", "12:00–16:00", "16:00–20:00", "20:00–22:00"];

export function deliveryDays(now = new Date()) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type, p.value]));
  const midnight = Date.UTC(+parts.year, +parts.month - 1, +parts.day);
  const time = parts.hour + ":" + parts.minute;
  return Array.from({ length: 31 }, (_, index) => ({
    date: new Date(midnight + index * 86400000).toISOString().slice(0, 10),
    slots: windows.filter(slot => index > 0 || slot.slice(0, 5) > time),
  }));
}

export function requestedWindow(value, days) {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !days.some(day =>
    day.slots.some(slot => value === day.date + " " + slot)
  )) throw new Error("Select an available delivery window.");
  return value;
}
