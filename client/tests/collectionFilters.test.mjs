import test from "node:test";
import assert from "node:assert/strict";
import {defaults, available, filterProducts} from "../src/components/collectionFilters.mjs";

const products = [
  {name:"Teddy", nameAr:"أرنب", price:"85", compareAtPrice:110, category:"toys", stock:3, createdAt:"2026-01-01"},
  {name:"Box", nameAr:"زهور", price:195, category:"flowers", stock:5, variants:[{stock:0}], createdAt:"2026-02-01"},
  {name:"Hidden", isActive:false, price:1, stock:1}
];
const names = (args,ar=false) => filterProducts(products,{...defaults,...args},ar).items.map(p=>p.name);
test("sale and category use current price and exclude inactive products",()=>{
  assert.deepEqual(names({sale:true}),["Teddy"]);
  assert.deepEqual(names({category:"flowers"}),["Box"]);
});
test("stock checks include variant availability",()=>{
  assert.deepEqual(names({stock:true}),["Teddy"]);
  assert.equal(available({stock:4,variants:[{stock:0},{stock:1}]}),true);
  assert.equal(available({stock:0,variants:[{stock:1}]}),false);
});
test("inclusive prices, zero maximum and invalid ranges",()=>{
  assert.deepEqual(names({min:"85",max:"85"}),["Teddy"]);
  assert.deepEqual(names({max:"0"}),[]);
  assert.equal(filterProducts(products,{...defaults,min:"2",max:"1"}).error,"invalidPriceRange");
  assert.equal(filterProducts(products,{...defaults,min:"-1"}).error,"negativePrice");
});
test("language, price and date sorting preserve source order",()=>{
  for (const sort of ["priceHighLow","newest","nameAZ"]) assert.deepEqual(names({sort}),["Box","Teddy"]);
  assert.deepEqual(names({sort:"nameAZ"},true),["Teddy","Box"]);
  assert.deepEqual(names({}),["Teddy","Box"]);
});
