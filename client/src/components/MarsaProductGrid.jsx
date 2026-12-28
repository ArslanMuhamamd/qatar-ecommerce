import CustomRequest from "./CustomRequest.jsx";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import ProductRatingSummary from "./ProductRatingSummary.jsx";
import { available, defaults, filterProducts, nameOf } from "./collectionFilters.mjs";
import "../Featured.css";
import "./MarsaProductGrid.css";

function Card({product, isArabic}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const {cartItems, addToCart, showCartNotice} = useCart();
  const {toggleWishlist, isInWishlist} = useWishlist();
  const [added,setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const productName = nameOf(product,isArabic);
  const stock = Number(product.stock);
  const hasVariants = Boolean(product.variants?.length);
  const outOfStock = !available(product);
  const inCart = cartItems.reduce((n,item) => String(item._id) === String(product._id)
    ? n + (Number(item.quantity) || 0) : n, 0);
  const maxInCart = !hasVariants && inCart >= stock;
  function add() {
    if (outOfStock || maxInCart) return;
    if (hasVariants) return navigate("/products/" + product.slug);
    addToCart(product);
    showCartNotice(t("common.addedToCart"));
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1600);
  }

  const onSale = Number(product.compareAtPrice) > Number(product.price);
  const discount = onSale
    ? Math.floor(100 * (product.compareAtPrice - product.price) / product.compareAtPrice)
    : 0;
  const saved = isInWishlist(product._id);

  return (
    <div
      className="product-card"
      key={product._id}
    >
      <button
        type="button"
        className="ms-heart"
        aria-pressed={saved}
        aria-label={`${t(saved ? "common.removeWishlist" : "common.addWishlist")} — ${productName}`}
        onClick={() => toggleWishlist(product)}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"
          stroke="currentColor" strokeWidth="1.8" fill={saved ? "currentColor" : "none"}>
          <path d="M12 21 3.5 12C-2 5 6-1 12 6 18-1 26 5 20.5 12Z" />
        </svg>
      </button>
      {outOfStock ? (
        <span className="ms-tag sold">{t("common.outOfStock")}</span>
      ) : discount > 0 ? (
        <span className="ms-tag"><bdi dir="ltr">−{discount}%</bdi></span>
      ) : null}
      <Link
        to={`/products/${product.slug}`}
      >
        <div className="product-image-wrapper">
          {product.images?.length >
          0 ? (
            <img loading="lazy"
              src={
                product.images[0]
              }
              alt={productName}
              className="product-image"
            />
          ) : (
            <div className="product-image-placeholder">
              {t(
                "common.productImage"
              )}
            </div>
          )}
        </div>
      </Link>

      <div className="product-info">
        <p className="product-category">
          {t(
            `categoryNames.${product.category}`,
            {
              defaultValue:
                product.category,
            }
          )}
        </p>

        <Link
          to={`/products/${product.slug}`}
        >
          <h3>
            {productName}
          </h3>
        </Link>

        {/* Approved customer ratings */}
        <ProductRatingSummary
          productId={
            product._id
          }
        />

        {product.brand && <p className="product-brand">{product.brand}</p>}
        {!outOfStock && !hasVariants && stock <= 3 && (
          <p className="ms-stock">
            {isArabic ? `المتبقي: ${stock}` : `Only ${stock} left`}
          </p>
        )}

        <div className="product-price">
          <strong>
            {t("common.qar")}{" "}
            {product.price}
          </strong>

          {onSale && (
            <span>
              {t("common.qar")}{" "}
              {
                product.compareAtPrice
              }
            </span>
          )}
        </div>

        <button
          type="button"
          className="add-cart-btn"
          disabled={
            outOfStock ||
            maxInCart
          }
          onClick={() =>
            add()
          }
        >
          {outOfStock
            ? t(
                "common.outOfStock"
              )
            : hasVariants
              ? t(
                  "common.chooseOptions",
                  {
                    defaultValue:
                      isArabic
                        ? "اختر الخيارات"
                        : "Choose Options",
                  }
                )
              : maxInCart
                ? t(
                    "common.maxInCart"
                  )
                : t(added ? "common.addedToCart" : "common.addToCart")}
        </button>

      </div>
    </div>
  );
}

const pageSize = 12;
const sorts = ["default","priceLowHigh","priceHighLow","nameAZ","nameZA","newest","oldest"];

export default function Collection({title, eyebrow, products, loading, error, notice, empty, all, initialRequest, singleCategory}) {
  const {t,i18n} = useTranslation();
  const ar = i18n.language?.startsWith("ar");
  const label = key => t("allProducts." + key);
  const [filters,setFilters] = useState(defaults);
  const [page,setPage] = useState(1);
  const start = useRef(null);
  const {items,error:invalid} = filterProducts(products,filters,ar);
  const pages = Math.max(1,Math.ceil(items.length/pageSize));
  const current = Math.min(pages,page);
  const categories = [...new Set(products.map(p=>p.category).filter(Boolean))];
  const active = Object.keys(defaults).some(k => filters[k] !== defaults[k]);

  function update(change) {
    setFilters(prev => ({...prev,...change}));
    setPage(1);
  }
  function move(next) {
    setPage(next);
    start.current?.focus();
    start.current?.scrollIntoView({block:"start"});
  }
  return <main dir={ar ? "rtl" : "ltr"}>
    <section className="products-section ms-featured mc-list">
      <div className="section-heading">
        <div>
          <p className="section-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
        </div>
        {!all && <Link className="view-all-btn" to="/products">{label("heading")}</Link>}
      </div>
      {loading ? <p role="status">{label("loadingProducts")}</p>
        : error ? <p role="alert">{label("loadError")}</p>
        : !products.length ? <p>{empty || label("noProducts")}</p> : <>
        {notice && <p className="mc-notice">{notice}</p>}
        <div className="mc-tools">
          {!singleCategory && <label>{label("category")}
            <select value={filters.category} onChange={e=>update({category:e.target.value})}>
              <option value="">{label("allCategories")}</option>
              {categories.map(c=><option key={c} value={c}>{t("categoryNames."+c,{defaultValue:c})}</option>)}
            </select>
          </label>}
          {["min","max"].map(key=><label key={key}>{label(key+"Qar")}
            <input type="number" min="0" step="0.01" inputMode="decimal" placeholder={key==="min"?"0":"—"}
              value={filters[key]} onChange={e=>update({[key]:e.target.value})} aria-invalid={Boolean(invalid)}/>
          </label>)}
          <label>{label("sortBy")}
            <select value={filters.sort} onChange={e=>update({sort:e.target.value})}>
              {sorts.map(s=><option key={s} value={s}>{label(s==="default"?"defaultSort":s)}</option>)}
            </select>
          </label>
          <div className="mc-options">
            <label><input type="checkbox" checked={filters.stock} onChange={e=>update({stock:e.target.checked})}/>{label("inStockOnly")}</label>
            <label><input type="checkbox" checked={filters.sale} onChange={e=>update({sale:e.target.checked})}/>{ar?"العروض فقط":"On sale"}</label>
            <button type="button" disabled={!active} onClick={()=>update(defaults)}>{label("resetFilters")}</button>
          </div>
        </div>
        <div ref={start} className="mc-result" tabIndex={-1} role="status">
          {invalid ? label(invalid) : !items.length ? label("noMatches")
            : items.length + " " + label(items.length===1?"productAvailable":"productsAvailable")}
        </div>
        <div className="product-grid">
          {items.slice((current-1)*pageSize,current*pageSize).map(p=>
            <Card key={p._id} product={p} isArabic={ar}/>)}
        </div>
        {pages>1 && <nav className="mc-pages" aria-label={ar?"صفحات المنتجات":"Product pages"}>
          <button disabled={current===1} onClick={()=>move(current-1)}>{ar?"السابق":"Previous"}</button>
          <span>{current} / {pages}</span>
          <button disabled={current===pages} onClick={()=>move(current+1)}>{ar?"التالي":"Next"}</button>
        </nav>}
      </>}
      {!loading && <CustomRequest ar={ar} initial={initialRequest} />}
    </section>
  </main>;
}
