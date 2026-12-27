import { useEffect, useState } from "react";

function Cover({ image, path }) {
  const [localUrl, setLocalUrl] = useState("");
  const [failed, setFailed] = useState("");
  const file = image?.file;
  useEffect(() => {
    if (!file) {
      setLocalUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setLocalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // Avoid making remote requests for a partially typed manual URL.
  const manual = /^\/(?![\/\\])/.test(path) ? path : "";
  const src = file ? localUrl : image?.url || manual;
  if (!src || failed === src) {
    return <span>{src ? "Image unavailable" : path ? "Manual image URL" : "Add a product image"}</span>;
  }
  return <img src={src} alt="" onError={() => setFailed(src)} />;
}

export default function ProductPreview({ product, image, stock, variantCount }) {
  const [arabic, setArabic] = useState(false);
  const current = Number(product.price);
  const original = Number(product.compareAtPrice);
  const valid = product.price !== "" && product.price != null && Number.isFinite(current) && current >= 0;
  const sale = valid && original > current;
  const available = stock !== "" && stock != null && Number.isInteger(Number(stock)) && Number(stock) >= 0;
  const name = (arabic && product.nameAr?.trim()) || product.name?.trim() || "Product name";
  const description = (arabic && product.descriptionAr?.trim()) || product.description;
  return (
    <aside className="me-preview" aria-label="Product preview">
      <div className="me-top">
        <h2>Live preview</h2>
        <button type="button" onClick={() => setArabic(value => !value)}
          aria-label="Preview Arabic content" aria-pressed={arabic}>
          {arabic ? "English" : "العربية"}
        </button>
      </div>
      <div className="me-cover">
        <Cover image={image} path={product.image?.trim()} />
        {sale && <b>−{Math.floor(100 * (original - current) / original)}%</b>}
      </div>
      <small>{product.category?.replaceAll("-", " ") || "Category"}</small>
      <h3 dir="auto">{name}</h3>
      <div dir="auto">{product.brand}</div>
      <div className="me-price">
        {valid ? `QAR ${current.toFixed(2)}` : "Price pending"}
        {sale && <del>QAR {original.toFixed(2)}</del>}
      </div>
      {description && <p dir="auto">{description}</p>}
      <div className="me-summary">
        <strong>{product.isActive ? "Active" : "Inactive"}{product.isFeatured && " · Featured"}</strong>
        <div>{!available ? "Stock pending" : Number(stock) === 0 ? "Out of stock" :
          Number(stock) <= 5 ? `Low stock · ${stock} left` : `${stock} in stock`}</div>
        {variantCount > 0 && <div>Stock calculated from {variantCount} {variantCount === 1 ? "variant" : "variants"}</div>}
      </div>
    </aside>
  );
}
