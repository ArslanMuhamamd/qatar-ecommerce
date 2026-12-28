import test from "node:test";
import assert from "node:assert/strict";
import { initialCatalog, published, updateCatalog } from "./occasionCatalog.js";
import { validOccasions } from "./occasions.js";
import { occasions } from "../../client/src/occasions.mjs";
const rows = initialCatalog();
const holiday = {...rows[0],id:"qatar-national-day",en:"Qatar National Day",ar:"اليوم الوطني القطري",
  start:"2027-12-01",end:"2027-12-18"};
test("original names, icons and order remain intact",()=>{
  assert.deepEqual(rows.map(r=>[r.id,r.en,r.ar]),occasions.map(o=>o.slice(0,3)));
  assert.deepEqual(published(rows),rows);
});
test("new collections at chosen positions work in product validation",()=>{
  const next=updateCatalog(rows,holiday,true,2);
  assert.equal(next[1].id,holiday.id);
  assert.ok(validOccasions(["birthday",holiday.id],next.map(r=>r.id)));
  assert.equal(rows.length,11);
});
test("visibility includes the first and last Qatar dates",()=>{
  for(const [day,count] of [["2027-11-30",0],["2027-12-01",1],["2027-12-18",1],["2027-12-19",0]])
    assert.equal(published([holiday],day).length,count);
  assert.equal(published([{...holiday,enabled:false}],"2027-12-18").length,0);
});
test("rename and reorder without changing link or duplicating collection",()=>{
  const next=updateCatalog(rows,{...rows[0],en:"Birthdays"},false,11);
  assert.equal(next.at(-1).id,"birthday");
  assert.equal(next.length,11);
  assert.equal(next.at(-1).en,"Birthdays");
});
test("reject duplicate URLs, invalid dates, blank names and unknown designs",()=>{
  for(const invalid of [{id:"love"},{id:"/bad"},{start:"2027-02-29"},{end:"2027-10-10"},
    {en:" "},{ar:""},{color:"red"},{icon:"missing"}])
    assert.throws(()=>updateCatalog(rows,{...holiday,...invalid},true,1));
  assert.throws(()=>updateCatalog(rows,holiday,true,0));
});
