import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useWishlist } from "../context/WishlistContext.jsx";
import { useCart } from "../context/CartContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function WishlistPage() {
  const { t } = useTranslation();

  const {
    wishlistItems,
    toggleWishlist,
  } = useWishlist();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const [activeProducts, setActiveProducts] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Check current product prices and availability when
  // Wishlist opens, Refresh is clicked, or the customer
  // returns to this browser tab.
  useEffect(() => {
    let controller;

    const fetchProducts = async () => {
      controller?.abort();

      controller = new AbortController();

      const currentController = controller;

      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: currentController.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Could not load current product information."
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product data received."
          );
        }

        if (!currentController.signal.aborted) {
          setActiveProducts(data);
        }
      } catch (err) {
        if (
          !currentController.signal.aborted &&
          err.name !== "AbortError"
        ) {
          setError("availability-error");
          setActiveProducts([]);
        }
      } finally {
        if (!currentController.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible"
      ) {
        fetchProducts();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      controller?.abort();
    };
  }, [refreshKey]);

  // Add a product only after checking current stock.
  const handleAddToCart = (product) => {
    if (loading || error || !product) {
      return;
    }

    const existingItem = cartItems.find(
      (item) => item._id === product._id
    );

    const quantityInCart =
      Number(existingItem?.quantity) || 0;

    const availableStock =
      Number(product.stock) || 0;

    if (
      availableStock <= 0 ||
      quantityInCart >= availableStock
    ) {
      return;
    }

    addToCart(product);

    showCartNotice(
      t("common.addedToCart")
    );
  };

  const handleRefresh = () => {
    setRefreshKey(
      (current) => current + 1
    );
  };

  const getCategoryLabel = (category) =>
    t(`categoryNames.${category}`, {
      defaultValue: category,
    });

  const savedCountText =
    wishlistItems.length === 1
      ? t("wishlist.savedProduct")
      : t("wishlist.savedProducts");

  return (
    <main className="wishlist-page">
      <section className="products-section">
        {/* Page heading */}
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              {t("wishlist.eyebrow")}
            </p>

            <h1>
              {t("wishlist.heading")}
            </h1>

            <p>
              {wishlistItems.length}{" "}
              {savedCountText}
            </p>
          </div>

          {wishlistItems.length > 0 && (
            <button
              type="button"
              className="wishlist-refresh-btn"
              disabled={loading}
              onClick={handleRefresh}
            >
              {loading
                ? t("wishlist.refreshing")
                : t(
                    "wishlist.refreshWishlist"
                  )}
            </button>
          )}
        </div>

        {/* Empty wishlist */}
        {wishlistItems.length === 0 ? (
          <div className="wishlist-empty">
            <p>
              {t("wishlist.empty")}
            </p>

            <Link to="/products">
              {t(
                "wishlist.browseProducts"
              )}
            </Link>
          </div>
        ) : (
          <>
            {/* Loading state */}
            {loading && (
              <p>
                {t("wishlist.checking")}
              </p>
            )}

            {/* API error */}
            {error && (
              <p
                className="wishlist-error"
                role="alert"
              >
                {t("wishlist.error")}
              </p>
            )}

            {/* Saved products */}
            {!loading && (
              <div className="product-grid">
                {wishlistItems.map(
                  (savedProduct) => {
                    const currentProduct =
                      error
                        ? null
                        : activeProducts.find(
                            (item) =>
                              item._id ===
                              savedProduct._id
                          );

                    const product =
                      currentProduct ||
                      savedProduct;

                    const stock =
                      currentProduct
                        ? Number(
                            currentProduct.stock
                          ) || 0
                        : 0;

                    const existingItem =
                      cartItems.find(
                        (item) =>
                          item._id ===
                          savedProduct._id
                      );

                    const quantityInCart =
                      Number(
                        existingItem?.quantity
                      ) || 0;

                    const canAddToCart =
                      !error &&
                      Boolean(
                        currentProduct
                      ) &&
                      stock > 0 &&
                      quantityInCart <
                        stock;

                    const productImage = (
                      <div className="product-image-wrapper">
                        {product
                          .images?.[0] ? (
                          <img
                            src={
                              product
                                .images[0]
                            }
                            alt={
                              product.name
                            }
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
                    );

                    return (
                      <div
                        className="product-card"
                        key={
                          savedProduct._id
                        }
                      >
                        {/* Product image */}
                        {currentProduct ? (
                          <Link
                            to={`/products/${currentProduct.slug}`}
                          >
                            {productImage}
                          </Link>
                        ) : (
                          productImage
                        )}

                        <div className="product-info">
                          <p className="product-category">
                            {getCategoryLabel(
                              product.category
                            )}
                          </p>

                          {/* Product name */}
                          {currentProduct ? (
                            <Link
                              to={`/products/${currentProduct.slug}`}
                            >
                              <h3>
                                {
                                  currentProduct.name
                                }
                              </h3>
                            </Link>
                          ) : (
                            <h3>
                              {
                                savedProduct.name
                              }
                            </h3>
                          )}

                          <p className="product-brand">
                            {product.brand}
                          </p>

                          {/* Verified price and stock */}
                          {currentProduct ? (
                            <>
                              <div className="product-price">
                                <strong>
                                  {t(
                                    "common.qar"
                                  )}{" "}
                                  {Number(
                                    currentProduct.price
                                  ).toFixed(
                                    2
                                  )}
                                </strong>
                              </div>

                              <p className="wishlist-stock">
                                {stock > 0
                                  ? `${stock} ${t(
                                      "wishlist.inStock"
                                    )}`
                                  : t(
                                      "common.outOfStock"
                                    )}
                              </p>
                            </>
                          ) : (
                            <p className="wishlist-unavailable">
                              {error
                                ? t(
                                    "wishlist.availabilityUnknown"
                                  )
                                : t(
                                    "common.unavailable"
                                  )}
                            </p>
                          )}

                          {/* Add to Cart */}
                          <button
                            type="button"
                            className="add-cart-btn"
                            disabled={
                              !canAddToCart
                            }
                            onClick={() =>
                              handleAddToCart(
                                currentProduct
                              )
                            }
                          >
                            {error
                              ? t(
                                  "wishlist.availabilityUnknownButton"
                                )
                              : !currentProduct
                                ? t(
                                    "common.unavailable"
                                  )
                                : stock <= 0
                                  ? t(
                                      "common.outOfStock"
                                    )
                                  : quantityInCart >=
                                      stock
                                    ? t(
                                        "common.maxInCart"
                                      )
                                    : t(
                                        "common.addToCart"
                                      )}
                          </button>

                          {/* Remove from Wishlist */}
                          <button
                            type="button"
                            className="wishlist-remove-btn"
                            onClick={() =>
                              toggleWishlist(
                                savedProduct
                              )
                            }
                          >
                            {t(
                              "wishlist.removeWishlist"
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default WishlistPage;