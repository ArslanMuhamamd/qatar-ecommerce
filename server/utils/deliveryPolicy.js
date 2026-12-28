import { DELIVERY_FEES_QAR } from "../config/deliveryFees.js";
import { windows } from "./deliveryWindows.js";

export const defaults = () => ({
  fees: { ...DELIVERY_FEES_QAR }, minimum: 0, freeAt: 0, holidays: [],
  limits: Object.fromEntries(windows.map(slot => [slot, 0])),
});

function amount(n) {
  if (!Number.isFinite(n) || n < 0 || n > 999999 || Number(n.toFixed(2)) !== n)
    throw new Error("Use non-negative QAR amounts up to 999999 with at most two decimal places.");
  return n;
}

export function validatePolicy(data) {
  const policy = defaults();
  for (const area of Object.keys(policy.fees)) policy.fees[area] = amount(data?.fees?.[area]);
  policy.minimum = amount(data.minimum);
  policy.freeAt = amount(data.freeAt);
  for (const slot of windows) {
    const n = data.limits?.[slot];
    if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error("Use whole capacities from 0 to 9999.");
    policy.limits[slot] = n;
  }
  if (!Array.isArray(data.holidays) || data.holidays.length > 366 ||
    data.holidays.some(day => typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10) !== day))
    throw new Error("Enter up to 366 valid dates.");
  policy.holidays = [...new Set(data.holidays)].sort();
  return policy;
}

export function available(days, policy, counts) {
  return days.map(({date, slots}) => ({
    date, slots: policy.holidays.includes(date) ? [] : slots.filter(slot =>
      !policy.limits[slot] || (counts.get(date + " " + slot) || 0) < policy.limits[slot]),
  }));
}

export function checkPrice(policy, area, cents, expected) {
  if (cents < Math.round(policy.minimum * 100)) throw new Error("Minimum order not reached.");
  const fee = policy.freeAt > 0 && cents >= Math.round(policy.freeAt * 100) ? 0 : policy.fees[area];
  if (expected !== fee) throw new Error("Delivery price changed.");
  return fee;
}
