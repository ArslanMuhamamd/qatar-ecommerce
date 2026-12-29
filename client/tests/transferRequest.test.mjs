import test from "node:test";
import assert from "node:assert/strict";
import { transferRequest } from "../src/pages/transferRequest.mjs";
const order = {paymentMethod:"bank_transfer", paymentStatus:"pending", orderStatus:"pending",
  orderNumber:123456, total:115.5, customer:{phone:"Private"}, confirmationToken:"Secret"};
for (const ar of [true,false]) {
  test((ar ? "Arabic" : "English") + " WhatsApp request uses the order number and total only", () => {
    const url = new URL(transferRequest(order,ar));
    assert.equal(url.origin + url.pathname,"https://wa.me/97471437270");
    const message = url.searchParams.get("text");
    assert.match(message,ar ? /بيانات الحساب/ : /bank details/);
    assert.match(message,/#123456/);
    assert.match(message,/115\.50/);
    assert.doesNotMatch(message,/Private|Secret/);
    assert.equal(transferRequest({...order,gift:{recipient:"Private"}},ar),url.href);
  });
}
test("no WhatsApp payment request on COD, invalid, closed or settled orders", () => {
  for (const patch of [{paymentMethod:"cod"},{orderStatus:"cancelled"},{paymentStatus:"paid"},
    {paymentStatus:"refunded"},{paymentStatus:"failed"},{total:0},{orderNumber:"bad"}])
    assert.equal(transferRequest({...order,...patch},false),"");
});
