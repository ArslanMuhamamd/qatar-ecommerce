
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import ProductRatingSummary from "../components/ProductRatingSummary.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// Common category keywords in English and Arabic.
const CATEGORY_KEYWORDS = {
  perfumes: [
    "perfume",
    "perfumes",
    "fragrance",
    "scent",
    "عطر",
    "عطور",
  ],
  flowers: [
    "flower",
    "flowers",
    "rose",
    "roses",
    "bouquet",
    "ورد",
    "ورود",
    "زهور",
  ],
  beauty: [
    "beauty",
    "makeup",
    "cosmetics",
    "مكياج",
    "تجميل",
  ],
  gifts: [
    "gift",
    "gifts",
    "present",
    "هدية",
    "هدايا",
  ],
  toys: [
    "toy",
    "toys",
    "game",
    "games",
    "لعبة",
    "العاب",
  ],
  "mobile-accessories": [
    "mobile",
    "phone",
    "charger",
    "case",
    "accessories",
    "هاتف",
    "جوال",
    "شاحن",
    "اكسسوارات",
  ],
};

// Normalize English and Arabic text for searching.
function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Count character differences between two strings.
function getEditDistance(first, second) {
  if (first === second) {
    return 0;
  }

  const previous = Array.from(
    { length: second.length + 1 },
    (_, index) => index
  );

  for (let i = 1; i <= first.length; i += 1) {
    const current = [i];

    for (let j = 1; j <= second.length; j += 1) {
      const cost =
        first[i - 1] === second[j - 1] ? 0 : 1;

      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost
      );
    }

    for (
      let j = 0;
      j < current.length;
      j += 1
    ) {
      previous[j] = current[j];
    }
  }

  return previous[second.length];
}

// Allow a small number of spelling errors.
function isCloseMatch(query, candidate) {
  const search = normalizeSearchText(query);
  const value = normalizeSearchText(candidate);

  if (!search || !value || search.length < 3) {
    return false;
  }

  const allowedEdits =
    search.length >= 6 ? 2 : 1;

  const possibleWords = [
    value,
    ...value.split(/\s+/),
  ];

  return possibleWords.some((word) => {
    if (
      Math.abs(word.length - search.length) >
      allowedEdits
    ) {
      return false;
    }

    return (
      getEditDistance(search, word) <=
      allowedEdits
    );
  });
}

function SearchResultsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const query = (
    searchParams.get("q") || ""
  ).trim();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const {
    toggleWishlist,
    isInWishlist,
  } = useWishlist();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cartFeedback, setCartFeedback] =
    useState(null);

  const isArabic =
    i18n.language?.startsWith("ar");

  const getProductName = (product) =>
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  // Load products from the backend.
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
          throw new Error("loadError");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("loadError");
        }

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (err) {
        if (
          !controller.signal.aborted &&
          err.name !== "AbortError"
        ) {
          setError("loadError");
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
  }, []);

  // Build searchable terms for each product.
  const getSearchTerms = (product) => {
    const categoryEnglish = i18n.t(
      `categoryNames.${product.category}`,
      {
        lng: "en",
        defaultValue: product.category,
      }
    );

    const categoryArabic = i18n.t(
      `categoryNames.${product.category}`,
      {
        lng: "ar",
        defaultValue: product.category,
      }
    );

    return [
      product.name,
      product.nameAr,
      product.brand,
      product.category,
      categoryEnglish,
      categoryArabic,
      product.description,
      product.descriptionAr,
      ...(CATEGORY_KEYWORDS[product.category] || []),
    ].filter(Boolean);
  };

  const normalizedQuery =
    normalizeSearchText(query);

  // First try normal matching.
  const exactMatches = query
    ? products.filter((product) =>
        getSearchTerms(product).some((term) =>
          normalizeSearchText(term).includes(
            normalizedQuery
          )
        )
      )
    : [];

  // Only use spelling correction when there are
  // no normal search results.
  const closestMatches =
    query && exactMatches.length === 0
      ? products.filter((product) =>
          getSearchTerms(product).some((term) =>
            isCloseMatch(query, term)
          )
        )
      : [];

  const showingClosestMatches =
    exactMatches.length === 0 &&
    closestMatches.length > 0;

  const matchingProducts =
    exactMatches.length > 0
      ? exactMatches
      : closestMatches;

  // Normal products go directly into the cart.
  // Variant products open Product Details first.
  const handleAddToCart = (product) => {
    const availableStock =
      Number(product.stock) || 0;

    if (availableStock <= 0) {
      setCartFeedback({
        productId: product._id,
        message: t("common.outOfStock"),
        type: "warning",
      });

      return;
    }

    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    if (hasVariants) {
      navigate(`/products/${product.slug}`);
      return;
    }

    // Normal products use one cart item.
    // Sum quantities defensively in case of
    // older cart data containing duplicate lines.
    const quantityInCart = cartItems.reduce(
      (total, item) =>
        String(item._id) === String(product._id)
          ? total + (Number(item.quantity) || 0)
          : total,
      0
    );

    if (quantityInCart >= availableStock) {
      setCartFeedback({
        productId: product._id,
        message: t("search.maxStockReached"),
        type: "warning",
      });

      return;
    }

    addToCart(product);

    showCartNotice(t("common.addedToCart"));

    setCartFeedback({
      productId: product._id,
      message: t("common.addedToCart"),
      type: "success",
    });
  };

  const getCategoryLabel = (category) =>
    t(`categoryNames.${category}`, {
      defaultValue: category,
    });

  if (loading) {
    return (
      <main className="search-results-page">
        <p>{t("search.loading")}</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="search-results-page">
        <h1>{t("search.heading")}</h1>

        <p role="alert">
          {t("allProducts.loadError")}
        </p>
      </main>
    );
  }

  return (
    <main className="search-results-page">
      <h1>{t("search.heading")}</h1>

      {!query ? (
        <p>{t("search.enterSearch")}</p>
      ) : (
        <>
          {/* Show spelling correction notice */}
          {showingClosestMatches && (
            <p
              role="status"
              style={{
                backgroundColor: "#f0fdfa",
                color: "#115e59",
                border: "1px solid #99f6e4",
                padding: "12px 16px",
                borderRadius: "8px",
                marginBottom: "16px",
              }}
            >
              {isArabic
                ? `لم نجد نتائج مطابقة تماماً لـ "${query}". إليك أقرب النتائج المقترحة.`
                : `No exact matches for "${query}". Here are the closest matching products.`}
            </p>
          )}

          <p>
            {matchingProducts.length === 1
              ? t("search.resultFor", {
                  count: 1,
                  query,
                })
              : t("search.resultsFor", {
                  count: matchingProducts.length,
                  query,
                })}
          </p>

          {matchingProducts.length === 0 ? (
            <p>{t("search.noMatches")}</p>
          ) : (
            <div className="search-products-grid">
              {matchingProducts.map((product) => {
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

                const outOfStock =
                  stock <= 0;

                const maxInCart =
                  !hasVariants &&
                  !outOfStock &&
                  quantityInCart >= stock;

                const savedToWishlist =
                  isInWishlist(product._id);

                const productName =
                  getProductName(product);

                return (
                  <div
                    key={product._id}
                    className="search-product-card"
                  >
                    {/* Product details */}
                    <Link
                      to={`/products/${product.slug}`}
                      className="search-product-link"
                    >
                      {product.images?.[0] && (
                        <img
                          src={product.images[0]}
                          alt={productName}
                        />
                      )}

                      <p className="product-category">
                        {getCategoryLabel(
                          product.category
                        )}
                      </p>

                      <h2>{productName}</h2>

                      {/* Approved customer ratings */}
                      <ProductRatingSummary
                        productId={product._id}
                      />

                      <p>{product.brand}</p>

                      <strong>
                        {t("common.qar")}{" "}
                        {Number(
                          product.price
                        ).toFixed(2)}
                      </strong>

                      <p
                        className={
                          outOfStock
                            ? "search-stock-out"
                            : stock <= 10
                            ? "search-stock-low"
                            : "search-stock-available"
                        }
                      >
                        {outOfStock
                          ? t("common.outOfStock")
                          : t("search.inStock", {
                              count: stock,
                            })}
                      </p>
                    </Link>

                    {/* Add to Cart / Choose Options */}
                    <button
                      type="button"
                      className="search-add-to-cart"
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

                    {/* Cart feedback */}
                    {!hasVariants &&
                      cartFeedback?.productId ===
                        product._id && (
                        <p
                          className={`search-cart-feedback ${cartFeedback.type}`}
                          role="status"
                        >
                          {cartFeedback.message}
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
                        ? t("common.removeWishlist")
                        : t("common.addWishlist")}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default SearchResultsPage;
