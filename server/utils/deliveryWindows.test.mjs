import test from "node:test";
import assert from "node:assert/strict";
import { deliveryDays, requestedWindow } from "./deliveryWindows.js";

test("Qatar midnight, year boundary and 30 days ahead", () => {
  const days = deliveryDays(new Date("2026-12-31T21:00:00Z"));
  assert.equal(days[0].date, "2027-01-01");
  assert.equal(days.length, 31);
  assert.equal(days.at(-1).date, "2027-01-31");
  assert.equal(days[0].slots.length, 4);
});
test("started windows expire, tomorrow stays available", () => {
  for (const [hour, count] of [[6,3],[9,2],[13,1],[17,0]]) {
    const start = Date.UTC(2026,11,28,hour);
    assert.equal(deliveryDays(new Date(start-1))[0].slots.length,count+1);
    const days = deliveryDays(new Date(start));
    assert.equal(days[0].slots.length,count);
    assert.equal(days[1].slots.length,4);
  }
});
test("reject stale, forged or disabled requests and allow unscheduled orders", () => {
  const days = deliveryDays(new Date("2026-12-28T07:00:00Z"));
  const value = "2026-12-28 12:00–16:00";
  assert.equal(requestedWindow(value, days), value);
  assert.equal(requestedWindow(undefined, []), undefined);
  assert.throws(() => requestedWindow(value, []));
  for (const input of [null, {}, [value], "2026-12-28 09:00–12:00", "2026-12-29 02:00–05:00", "2027-01-28 12:00–16:00"])
    assert.throws(() => requestedWindow(input, days));
});
