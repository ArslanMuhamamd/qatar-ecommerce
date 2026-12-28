
import { useEffect, useState } from "react";
import {
  useParams,
  Link,
  useNavigate,
} from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useOccasions } from "../useOccasions.js";
import { belongs } from "../occasions.mjs";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import ProductRatingSummary from "../components/ProductRatingSummary.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function CategoryPage() {
  const { category, occasion } = useParams();
  const occasions = useOccasions(false, Boolean(occasion));
  const group = occasions.find(([id]) => id === occasion);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const {
    toggleWishlist,
    isInWishlist,
  } = useWishlist();

  const [items, setItems] = useState([]);
  const products = occasion && !group ? [] : items;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [addedProductId, setAddedProductId] =
    useState(null);

  const isArabic = i18n.language?.startsWith("ar");

  // Normal products go directly into the cart.
  // Variant products open Product Details for size/color selection.
  const handleAddToCart = (product) => {
    const availableStock =
      Number(product.stock) || 0;

    if (availableStock <= 0) {
      return;
    }

    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    if (hasVariants) {
      navigate(`/products/${product.slug}`);
      return;
    }

    const quantityInCart = cartItems.reduce(
      (total, item) =>
        String(item._id) === String(product._id)
          ? total + (Number(item.quantity) || 0)
          : total,
      0
    );

    if (quantityInCart >= availableStock) {
      return;
    }

    addToCart(product);

    showCartNotice(t("common.addedToCart"));

    setAddedProductId(product._id);

    window.setTimeout(() => {
      setAddedProductId((currentId) =>
        currentId === product._id
          ? null
          : currentId
      );
    }, 2000);
  };

  // Load products belonging to the selected category.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Failed to fetch products"
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information received"
          );
        }

        const filteredProducts = data.filter(
          (product) =>
            occasion ? belongs(product, occasion) : product.category === category
        );

        if (!controller.signal.aborted) {
          setItems(filteredProducts);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError("load-error");
          setItems([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      controller.abort();
    };
  }, [category, occasion]);

  const categoryTitle = occasion
    ? (group?.[isArabic ? 2 : 1] || (isArabic ? "مناسبة غير متاحة" : "Occasion unavailable"))
    : t(
    `categoryNames.${category}`,
    {
      defaultValue: category || "",
    }
  );

  return (
    <main>
      <section className="products-section">
        {/* Category heading */}
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              {occasion ? (isArabic ? "تسوّق حسب المناسبة" : "Shop by Occasion") : t("categoryPage.eyebrow")}
            </p>

            <h1>{categoryTitle}</h1>
          </div>
          {occasion && <Link className="view-all-btn" to="/products">{isArabic ? "جميع المنتجات" : "All products"}</Link>}
        </div>

        {/* Loading */}
        {loading && (
          <p>{t("categoryPage.loading")}</p>
        )}

        {/* Error */}
        {error && (
          <p role="alert">
            {t("categoryPage.loadError")}
          </p>
        )}

        {/* No products */}
        {!loading &&
          !error &&
          products.length === 0 && (
            <p>
              {t("categoryPage.noProducts")}
            </p>
          )}

        {/* Category product cards */}
        {!loading && !error && (
          <div className="product-grid">
            {products.map((product) => {
              const hasVariants =
                Array.isArray(product.variants) &&
                product.variants.length > 0;

              const quantityInCart = cartItems.reduce(
                (total, item) =>
                  String(item._id) === String(product._id)
                    ? total + (Number(item.quantity) || 0)
                    : total,
                0
              );

              const stock =
                Number(product.stock) || 0;

              const outOfStock = stock <= 0;

              const maxInCart =
                !hasVariants &&
                !outOfStock &&
                quantityInCart >= stock;

              const savedToWishlist =
                isInWishlist(product._id);

              const wasJustAdded =
                !hasVariants &&
                addedProductId === product._id;

              // Arabic name with English fallback.
              const productName =
                isArabic &&
                product.nameAr?.trim()
                  ? product.nameAr
                  : product.name;

              return (
                <div
                  className="product-card"
                  key={product._id}
                >
                  {/* Product image */}
                  <Link
                    to={`/products/${product.slug}`}
                  >
                    <div className="product-image-wrapper">
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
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

                  {/* Product information */}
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
                      <h3>{productName}</h3>
                    </Link>

                    {/* Approved customer ratings */}
                    <ProductRatingSummary
                      productId={product._id}
                    />

                    <p className="product-brand">
                      {product.brand}
                    </p>

                    {/* Product price */}
                    <div className="product-price">
                      <strong>
                        {t("common.qar")}{" "}
                        {Number(
                          product.price
                        ).toFixed(2)}
                      </strong>

                      {product.compareAtPrice && (
                        <span>
                          {t("common.qar")}{" "}
                          {Number(
                            product.compareAtPrice
                          ).toFixed(2)}
                        </span>
                      )}
                    </div>

                    {/* Stock information */}
                    <p
                      style={{
                        margin: "8px 0 14px",
                        fontWeight: 600,
                        color: outOfStock
                          ? "#d11a2a"
                          : "#b75c00",
                      }}
                    >
                      {outOfStock
                        ? t("common.outOfStock")
                        : t("search.inStock", {
                            count: stock,
                          })}
                    </p>

                    {/* Add to Cart / Choose Options */}
                    <button
                      type="button"
                      className="add-cart-btn"
                      disabled={
                        outOfStock ||
                        maxInCart
                      }
                      onClick={() =>
                        handleAddToCart(product)
                      }
                    >
                      {outOfStock
                        ? t("common.outOfStock")
                        : maxInCart
                        ? t("common.maxInCart")
                        : hasVariants
                        ? t("common.chooseOptions", {
                            defaultValue: isArabic
                              ? "اختر الخيارات"
                              : "Choose Options",
                          })
                        : t("common.addToCart")}
                    </button>

                    {/* Add to Cart feedback */}
                    {wasJustAdded && (
                      <p
                        role="status"
                        aria-live="polite"
                        style={{
                          margin: "10px 0 0",
                          textAlign: "center",
                          fontWeight: 600,
                          color: "#159447",
                        }}
                      >
                        {t("common.addedToCart")}
                      </p>
                    )}

                    {/* Wishlist */}
                    <button
                      type="button"
                      className={`wishlist-toggle-btn ${
                        savedToWishlist
                          ? "is-saved"
                          : ""
                      }`}
                      aria-pressed={
                        savedToWishlist
                      }
                      onClick={() =>
                        toggleWishlist(product)
                      }
                    >
                      {savedToWishlist
                        ? t(
                            "common.removeWishlist"
                          )
                        : t(
                            "common.addWishlist"
                          )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default CategoryPage;
