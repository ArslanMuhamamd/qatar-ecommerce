export const defaults = { category:"", min:"", max:"", stock:false, sale:false, sort:"default" };

export function nameOf(p, ar) {
  return (ar && p.nameAr?.trim()) || p.name || "";
}

export function available(p) {
  return Number(p.stock) > 0 && (!p.variants?.length || p.variants.some(v => Number(v.stock) > 0));
}

export function filterProducts(products, filters, ar) {
  const {category, min, max, stock, sale, sort} = filters;
  if (+min < 0 || +max < 0) return {error:"negativePrice", items:[]};
  if (min !== "" && max !== "" && +min > +max) return {error:"invalidPriceRange", items:[]};
  const items = products.filter(p => p.isActive !== false &&
    (!category || p.category === category) &&
    (min === "" || +p.price >= +min) && (max === "" || +p.price <= +max) &&
    (!stock || available(p)) && (!sale || +p.compareAtPrice > +p.price));
  const date = p => Date.parse(p.createdAt) || 0;
  const byName = new Intl.Collator(ar ? "ar" : "en", {numeric:true, sensitivity:"base"});
  const compare = {
    priceLowHigh:(a,b) => +a.price - +b.price,
    priceHighLow:(a,b) => +b.price - +a.price,
    nameAZ:(a,b) => byName.compare(nameOf(a,ar),nameOf(b,ar)),
    nameZA:(a,b) => byName.compare(nameOf(b,ar),nameOf(a,ar)),
    newest:(a,b) => date(b) - date(a),
    oldest:(a,b) => date(a) - date(b),
  };
  if (Object.hasOwn(compare,sort)) items.sort(compare[sort]);
  return {items};
}
