import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function SearchResultsPage() {
  const { t, i18n } = useTranslation();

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

  const [products, setProducts] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [
    cartFeedback,
    setCartFeedback,
  ] = useState(null);

  const isArabic =
    i18n.language?.startsWith("ar");

  // Use Arabic product name when available.
  // Otherwise fall back to English.
  const getProductName = (product) =>
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  // Load active products from the configured backend.
  useEffect(() => {
    const controller =
      new AbortController();

    const fetchProducts =
      async () => {
        setLoading(true);
        setError("");

        try {
          const response =
            await fetch(
              `${API_URL}/api/products`,
              {
                signal:
                  controller.signal,
                cache: "no-store",
              }
            );

          if (!response.ok) {
            throw new Error(
              "loadError"
            );
          }

          const data =
            await response.json();

          if (
            !Array.isArray(data)
          ) {
            throw new Error(
              "loadError"
            );
          }

          if (
            !controller.signal
              .aborted
          ) {
            setProducts(data);
          }
        } catch (err) {
          if (
            !controller.signal
              .aborted &&
            err.name !==
              "AbortError"
          ) {
            setError(
              "loadError"
            );
          }
        } finally {
          if (
            !controller.signal
              .aborted
          ) {
            setLoading(false);
          }
        }
      };

    fetchProducts();

    return () => {
      controller.abort();
    };
  }, []);

  // Search both English and Arabic product content.
  const matchingProducts = query
  ? products.filter((product) => {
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

      const searchableText = [
        product.name,
        product.nameAr,
        product.brand,
        product.category,
        categoryEnglish,
        categoryArabic,
        product.description,
        product.descriptionAr,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(
        query.toLowerCase()
      );
    })
  : [];

  // Add a product without exceeding its available stock.
  const handleAddToCart = (
    product
  ) => {
    const existingItem =
      cartItems.find(
        (item) =>
          item._id === product._id
      );

    const quantityInCart =
      Number(
        existingItem?.quantity
      ) || 0;

    const availableStock =
      Number(product.stock) || 0;

    if (
      availableStock <= 0 ||
      quantityInCart >=
        availableStock
    ) {
      setCartFeedback({
        productId: product._id,
        message: t(
          "search.maxStockReached"
        ),
        type: "warning",
      });

      return;
    }

    addToCart(product);

    showCartNotice(
      t("common.addedToCart")
    );

    setCartFeedback({
      productId: product._id,
      message: t(
        "common.addedToCart"
      ),
      type: "success",
    });
  };

  const getCategoryLabel = (
    category
  ) =>
    t(
      `categoryNames.${category}`,
      {
        defaultValue: category,
      }
    );

  if (loading) {
    return (
      <main className="search-results-page">
        <p>
          {t("search.loading")}
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="search-results-page">
        <h1>
          {t("search.heading")}
        </h1>

        <p role="alert">
          {t(
            "allProducts.loadError"
          )}
        </p>
      </main>
    );
  }

  return (
    <main className="search-results-page">
      <h1>
        {t("search.heading")}
      </h1>

      {!query ? (
        <p>
          {t("search.enterSearch")}
        </p>
      ) : (
        <>
          <p>
            {matchingProducts.length ===
            1
              ? t(
                  "search.resultFor",
                  {
                    count: 1,
                    query,
                  }
                )
              : t(
                  "search.resultsFor",
                  {
                    count:
                      matchingProducts.length,
                    query,
                  }
                )}
          </p>

          {matchingProducts.length ===
          0 ? (
            <p>
              {t(
                "search.noMatches"
              )}
            </p>
          ) : (
            <div className="search-products-grid">
              {matchingProducts.map(
                (product) => {
                  const existingItem =
                    cartItems.find(
                      (item) =>
                        item._id ===
                        product._id
                    );

                  const quantityInCart =
                    Number(
                      existingItem?.quantity
                    ) || 0;

                  const stock =
                    Number(
                      product.stock
                    ) || 0;

                  const outOfStock =
                    stock <= 0;

                  const maxInCart =
                    quantityInCart >=
                    stock;

                  const savedToWishlist =
                    isInWishlist(
                      product._id
                    );

                  const productName =
                    getProductName(
                      product
                    );

                  return (
                    <div
                      key={
                        product._id
                      }
                      className="search-product-card"
                    >
                      <Link
                        to={`/products/${product.slug}`}
                        className="search-product-link"
                      >
                        {product
                          .images?.[0] && (
                          <img
                            src={
                              product
                                .images[0]
                            }
                            alt={
                              productName
                            }
                          />
                        )}

                        <p className="product-category">
                          {getCategoryLabel(
                            product.category
                          )}
                        </p>

                        <h2>
                          {productName}
                        </h2>

                        <p>
                          {
                            product.brand
                          }
                        </p>

                        <strong>
                          {t(
                            "common.qar"
                          )}{" "}
                          {Number(
                            product.price
                          ).toFixed(
                            2
                          )}
                        </strong>

                        <p
                          className={
                            outOfStock
                              ? "search-stock-out"
                              : stock <=
                                  10
                                ? "search-stock-low"
                                : "search-stock-available"
                          }
                        >
                          {outOfStock
                            ? t(
                                "common.outOfStock"
                              )
                            : t(
                                "search.inStock",
                                {
                                  count:
                                    stock,
                                }
                              )}
                        </p>
                      </Link>

                      <button
                        type="button"
                        className="search-add-to-cart"
                        disabled={
                          outOfStock ||
                          maxInCart
                        }
                        onClick={() =>
                          handleAddToCart(
                            product
                          )
                        }
                      >
                        {outOfStock
                          ? t(
                              "common.outOfStock"
                            )
                          : maxInCart
                            ? t(
                                "common.maxInCart"
                              )
                            : t(
                                "common.addToCart"
                              )}
                      </button>

                      {cartFeedback?.productId ===
                        product._id && (
                        <p
                          className={`search-cart-feedback ${cartFeedback.type}`}
                          role="status"
                        >
                          {
                            cartFeedback.message
                          }
                        </p>
                      )}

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
                          toggleWishlist(
                            product
                          )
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
                  );
                }
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default SearchResultsPage;