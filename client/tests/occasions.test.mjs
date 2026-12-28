import test from "node:test";
import assert from "node:assert/strict";
import { occasions, collections, belongs } from "../src/occasions.mjs";
import { validOccasions, occasionIds, sampleOccasions } from "../../server/utils/occasions.js";

test("client and server agree on eleven bilingual collections", () => {
  assert.deepEqual(occasions.map(row => row[0]), occasionIds);
  assert.equal(new Set(occasionIds).size,11);
  assert.ok(occasions.every(([,en,ar,path]) => en && /[ء-ي]/.test(ar) && path.startsWith("M")));
});
test("legacy, unassigned and inactive products create no links", () => {
  assert.deepEqual(collections([{category:"flowers"},{occasions:[]},{isActive:false,occasions:["love"]}]),[]);
});
test("one item belongs to multiple occasions without changing category", () => {
  const product = {category:"flowers",occasions:["birthday","love"]};
  assert.deepEqual(collections([product,product]).map(row=>row[0]),["birthday","love"]);
  assert.ok(belongs(product,"birthday"));
  assert.equal(belongs(product,"wedding"),false);
  assert.equal(product.category,"flowers");
  assert.deepEqual(collections([{...product,occasions:[]}]),[]);
});
test("allow clearing and reject unsupported, duplicate or malformed input", () => {
  assert.ok(validOccasions([]));
  assert.ok(validOccasions(occasionIds));
  for(const bad of [null,{},"love",["other"],["birthday","birthday"],[{}]])
    assert.equal(validOccasions(bad),false);
});
test("demo assignments cover all groups and respect saved choices", () => {
  const rows = ["toys","flowers","beauty","perfumes"].map(category=>({category}));
  assert.equal(collections(rows.map(sampleOccasions)).length,11);
  assert.equal(rows[0].occasions,undefined);
  assert.deepEqual(sampleOccasions({category:"toys",occasions:[]}).occasions,[]);
});
test("Christmas and Diwali stay separate from birthdays and support shared products", () => {
  const ids = ["christmas","diwali"];
  assert.ok(validOccasions(ids));
  const product = {occasions:ids};
  assert.deepEqual(collections([product]).map(row => row.slice(1,3)),
    [["Christmas","عيد الميلاد المجيد"],["Diwali","ديوالي"]]);
  assert.equal(belongs(product,"birthday"),false);
  assert.ok(belongs(sampleOccasions({category:"toys"}),"christmas"));
  assert.ok(belongs(sampleOccasions({category:"flowers"}),"diwali"));
  assert.deepEqual(collections([{...product,isActive:false}]),[]);
});
