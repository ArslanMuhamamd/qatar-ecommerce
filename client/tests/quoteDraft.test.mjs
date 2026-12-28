import {test} from "node:test";
import assert from "node:assert/strict";
import {quoteDraft, qatarDate} from "../src/components/quoteDraft.mjs";

const now = new Date("2026-12-31T21:00:00Z");
const request = {description:"  Flowers & tea #2 🌹  ",quantity:"2",budget:"",date:"",area:""};

test("reject whitespace and past Qatar dates",()=>{
  assert.equal(qatarDate(now),"2027-01-01");
  assert.equal(quoteDraft({...request,description:"   "},false,now).error,"description");
  assert.equal(quoteDraft({...request,date:"2026-12-31"},false,now).error,"date");
});
test("English enquiry encodes the draft and omits empty fields",()=>{
  const url = new URL(quoteDraft(request,false,now).url);
  assert.equal(url.origin + url.pathname,"https://wa.me/97471437270");
  assert.equal(url.searchParams.size,1);
  const message = url.searchParams.get("text");
  assert.ok(message.includes(request.description.trim()));
  assert.match(message,/Quantity: 2/);
  assert.doesNotMatch(message,/budget|Delivery area|Preferred date/);
});
test("Arabic enquiry includes optional details and accepts today",()=>{
  const fields={...request,description:"ورد",area:"الدوحة",date:"2027-01-01",budget:"250"};
  const message=new URL(quoteDraft(fields,true,now).url).searchParams.get("text");
  for(const part of ["طلب خاص","الكمية: 2","ورد","الدوحة","2027-01-01","250"]) assert.ok(message.includes(part));
});
