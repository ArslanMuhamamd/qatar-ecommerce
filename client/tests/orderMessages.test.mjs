import test from "node:test";
import assert from "node:assert/strict";
import { templates, whatsappUrl, contactNumber } from "../src/pages/orderMessages.mjs";

const order = {orderStatus:"pending",orderNumber:123456,total:195,paymentMethod:"bank_transfer",
  paymentStatus:"pending",customer:{fullName:"BuyerOnly"},gift:{recipient:"Recipient",message:"Surprise"},
  delivery:{requestedWindow:"2027-01-01 09:00–12:00",address:"Hidden"},confirmationToken:"Secret"};
test("Qatar contact normalization, invalid contacts and encoded text", () => {
  assert.equal(contactNumber("٥٥٥٥ ٠٠٠٠"),"97455550000");
  assert.equal(contactNumber("00974 5555-0000"),"97455550000");
  assert.equal(whatsappUrl("bad","Hello"),"");
  assert.equal(whatsappUrl("55550000"," "),"");
  const message = "شكراً\n#123456 & 🎁";
  const url = new URL(whatsappUrl("+97455550000",message));
  assert.equal(url.pathname,"/97455550000");
  assert.equal(url.searchParams.get("text"),message);
});
for (const arabic of [true,false]) {
  const lang = arabic ? "Arabic" : "English";
  test(lang + " transfer hold and payment verification", () => {
    const buyer = templates(order,false,arabic);
    assert.deepEqual(buyer.map(t=>t.id),["transfer"]);
    assert.match(buyer[0].body,/195.00/);
    assert.deepEqual(templates(order,true,arabic),[]);
    const paid = templates({...order,paymentStatus:"paid"},false,arabic);
    assert.deepEqual(paid.map(t=>t.id),["received","paid"]);
    assert.match(paid[0].body,arabic ? /يناير/ : /1 January 2027/);
  });
  test(lang + " stage matching and recipient privacy", () => {
    for(const [orderStatus,id] of Object.entries({confirmed:"confirmed",preparing:"preparing","out-for-delivery":"dispatch",delivered:"delivered"})) {
      const o = {...order,orderStatus,paymentStatus:"paid"};
      const buyer = templates(o,false,arabic,"https://example.com/track-order#reviews");
      assert.equal(buyer[0].id,id);
      assert.equal(buyer.some(t=>t.body.includes("#reviews")),id==="delivered");
      assert.doesNotMatch(JSON.stringify(buyer),/Secret|Hidden|Surprise/);
      const recipient = templates(o,true,arabic);
      assert.equal(recipient.length,id==="delivered"?0:id==="dispatch"?2:1);
      for(const item of recipient) {
        assert.doesNotMatch(item.body,/195|123456|BuyerOnly|Secret|Hidden|Surprise|QAR|2027/);
        assert.equal(/[ء-ي]/.test(item.body),arabic);
      }
    }
    assert.deepEqual(templates({...order,orderStatus:"cancelled"},false,arabic),[]);
    assert.deepEqual(templates({...order,paymentStatus:"refunded"},false,arabic),[]);
    assert.deepEqual(templates({...order,paymentMethod:"cod"},false,arabic).map(t=>t.id),["received"]);
  });
}

const sample = {...order, customer:{fullName:"Sam Example"}, paymentMethod:"cod", total:170,
  deliveryFee:0, items:[{name:"Ribbon Teddy",quantity:2}], delivery:{requestedWindow:"2026-12-28 16:00–20:00"}};
test("buyer receipt personalizes and shows free delivery and requested Qatar time", () => {
  const body = templates(sample,false,false)[0].body;
  for (const text of ["Hello Sam,", "Ribbon Teddy × 2", "Delivery FREE", "QAR 170.00",
    "Cash on delivery", "28 December 2026", "4:00 PM – 8:00 PM"]) assert.ok(body.includes(text),text);
  assert.doesNotMatch(body,/Example|2026-12-28/);
  const ar = templates(sample,false,true)[0].body;
  assert.match(ar,/التوصيل مجاني/);
  assert.match(ar,/4:00 م/);
  assert.match(ar,/ديسمبر/);
});
test("confirmed paid order shows discount, delivery fee, noon and no collection request", () => {
  const body = templates({...sample,orderStatus:"confirmed",paymentStatus:"paid",discountAmount:20,
    deliveryFee:10,total:160,delivery:{requestedWindow:"2027-01-01 12:00–16:00"}},false,false)[0].body;
  assert.match(body,/12:00 PM/);
  assert.match(body,/Delivery QAR 10.00/);
  assert.match(body,/Discount QAR 20.00/);
  assert.match(body,/Total QAR 160.00/);
  assert.doesNotMatch(body,/Cash on delivery/);
});
test("long carts are summarized and recipient drafts exclude buyer summary", () => {
  const long = {...sample,orderStatus:"confirmed",items:Array(20).fill(sample.items[0])};
  const body = templates(long,false,false)[0].body;
  assert.equal(body.match(/Ribbon Teddy/g).length,4);
  assert.match(body,/More items/);
  assert.ok(body.length<1000);
  for(const ar of [true,false]) assert.doesNotMatch(templates(long,true,ar)[0].body,/Sam|Teddy|170|123456|2026/);
});
