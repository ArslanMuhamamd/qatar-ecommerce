import test from "node:test";
import assert from "node:assert/strict";
import {defaults, published, validate} from "./socialLinks.mjs";
test("only the store WhatsApp appears initially",()=>{
  const rows=defaults();
  rows[0].url="https://example.com";
  assert.deepEqual(published(validate(rows)).map(r=>r.url),["https://wa.me/97471437270"]);
});
test("save order, trim blanks and hide disabled links",()=>{
  const rows=defaults();
  rows[1].url=" https://www.instagram.com/shop/ ";
  rows[2].url="https://facebook.com/shop";
  rows[3].url="https://www.tiktok.com/@shop";
  rows[4].url="https://snapchat.com/add/shop";
  rows[2].enabled=false;
  rows[0].url="";
  assert.deepEqual(published(validate(rows.reverse())).map(r=>r.platform),["snapchat","tiktok","instagram","whatsapp"]);
});
test("reject mismatched domains and duplicate networks",()=>{
  const rows=defaults();
  for (const url of ["http://instagram.com/test","https://instagram.com.example.org/a","https://tiktok.com/@a","invalid"]) {
    rows[1].url=url;
    assert.throws(()=>validate(rows));
  }
  rows[1]=rows[0];
  assert.throws(()=>validate(rows));
});
