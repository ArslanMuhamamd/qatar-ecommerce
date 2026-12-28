import test from "node:test";
import assert from "node:assert/strict";
import { board } from "../src/pages/deliveryBoard.mjs";

const request = {orderStatus:"pending", delivery:{requestedWindow:"2026-12-31 09:00–12:00"}};
test("Qatar midnight and year rollover", () => {
  const result = board([request], new Date("2026-12-31T21:00:00Z"));
  assert.equal(result.today,"2027-01-01");
  assert.equal(result.tomorrow,"2027-01-02");
  assert.ok(result.rows[0].overdue);
});
test("window is active at start and overdue at end", () => {
  const row = hour => board([request], Date.UTC(2026,11,31,hour)).rows[0];
  assert.equal(row(5).active,false);
  assert.equal(row(6).active,true);
  assert.equal(row(8).overdue,false);
  assert.equal(row(9).overdue,true);
  assert.equal(row(9).active,false);
});
test("exclude closed orders, order by time, flag transfers and keep standard orders", () => {
  const transfer = {...request, paymentMethod:"bank_transfer",paymentStatus:"pending"};
  const rows = board([{orderStatus:"pending"}, {...request,orderStatus:"cancelled"},
    {...request,orderStatus:"delivered"}, {...transfer,paymentStatus:"paid",delivery:{requestedWindow:"2027-01-01 12:00–16:00"}},
    transfer],Date.UTC(2026,11,31,7)).rows;
  assert.equal(rows.length,3);
  assert.ok(rows[0].hold);
  assert.equal(rows[1].hold,false);
  assert.equal(rows[2].day,undefined);
  assert.equal(rows[2].overdue,false);
});
