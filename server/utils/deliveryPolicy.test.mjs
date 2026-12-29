import test from "node:test";
import assert from "node:assert/strict";
import { defaults, available, checkPrice, validatePolicy } from "./deliveryPolicy.js";
import { deliveryDays } from "./deliveryWindows.js";

test("allow custom free areas and enforce minimum and free threshold in cents", () => {
  const p = defaults();
  assert.deepEqual(p.fees, {Doha:10,"Al Rayyan":15,Lusail:15,"Al Wakrah":20,
    "Al Khor":30,"The Pearl":15,"West Bay":10,Other:30});
  assert.equal(checkPrice(p,"Doha",100,10),10);
  assert.throws(() => checkPrice(p,"Doha",100,0));
  p.fees.Lusail = 0;
  p.fees.Doha = 15.25;
  p.minimum = 50;
  p.freeAt = 100;
  assert.throws(() => checkPrice(p,"Doha",4999,15.25));
  assert.equal(checkPrice(p,"Doha",5000,15.25),15.25);
  assert.equal(checkPrice(p,"Doha",9999,15.25),15.25);
  assert.equal(checkPrice(p,"Doha",10000,0),0);
  assert.throws(() => checkPrice(p,"Doha",9999,0));
  assert.equal(checkPrice(p,"Lusail",9999,0),0);
});
test("validate currency, limits, and dates", () => {
  const p = defaults();
  assert.deepEqual(validatePolicy(p),p);
  for (const n of [-1,1.111,null,"0",NaN]) assert.throws(() => validatePolicy({...p,minimum:n}));
  assert.throws(() => validatePolicy({...p,holidays:["2027-02-29"]}));
  assert.throws(() => validatePolicy({...p,limits:{...p.limits,"09:00–12:00":0.5}}));
});
test("hide full windows and blocked days without changing other dates", () => {
  const p = defaults();
  p.holidays = ["2027-01-01"];
  p.limits["09:00–12:00"] = 1;
  const list = available(deliveryDays(new Date("2026-12-31T00:00:00Z")),p,
    new Map([["2026-12-31 09:00–12:00",1]]));
  assert.equal(list[0].slots.length,3);
  assert.equal(list[1].slots.length,0);
  assert.equal(list[2].slots.length,4);
});
