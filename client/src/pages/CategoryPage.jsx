import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function CategoryPage() {
  const { category } = useParams();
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

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [addedProductId, setAddedProductId] =
    useState(null);

  const isArabic =
    i18n.language?.startsWith("ar");

  const handleAddToCart = (product) => {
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

    setAddedProductId(product._id);

    window.setTimeout(() => {
      setAddedProductId((currentId) =>
        currentId === product._id
          ? null
          : currentId
      );
    }, 2000);
  };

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

        const filteredProducts =
          data.filter(
            (product) =>
              product.category === category
          );

        if (!controller.signal.aborted) {
          setProducts(filteredProducts);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError("load-error");
          setProducts([]);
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
  }, [category]);

  const categoryTitle = t(
    `categoryNames.${category}`,
    {
      defaultValue: category || "",
    }
  );

  return (
    <main>
      <section className="products-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              {t("categoryPage.eyebrow")}
            </p>

            <h1>{categoryTitle}</h1>
          </div>
        </div>

        {loading && (
          <p>
            {t("categoryPage.loading")}
          </p>
        )}

        {error && (
          <p role="alert">
            {t("categoryPage.loadError")}
          </p>
        )}

        {!loading &&
          !error &&
          products.length === 0 && (
            <p>
              {t(
                "categoryPage.noProducts"
              )}
            </p>
          )}

        {!loading && !error && (
          <div className="product-grid">
            {products.map((product) => {
              const existingItem =
                cartItems.find(
                  (item) =>
                    item._id === product._id
                );

              const quantityInCart =
                Number(
                  existingItem?.quantity
                ) || 0;

              const stock =
                Number(product.stock) || 0;

              const outOfStock =
                stock <= 0;

              const maxInCart =
                !outOfStock &&
                quantityInCart >= stock;

              const savedToWishlist =
                isInWishlist(product._id);

              const wasJustAdded =
                addedProductId ===
                product._id;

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

                    <p className="product-brand">
                      {product.brand}
                    </p>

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

                    <p
                      style={{
                        margin:
                          "8px 0 14px",
                        fontWeight: 600,
                        color: outOfStock
                          ? "#d11a2a"
                          : "#b75c00",
                      }}
                    >
                      {outOfStock
                        ? t(
                            "common.outOfStock"
                          )
                        : t(
                            "search.inStock",
                            {
                              count: stock,
                            }
                          )}
                    </p>

                    <button
                      type="button"
                      className="add-cart-btn"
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

                    {wasJustAdded && (
                      <p
                        style={{
                          margin:
                            "10px 0 0",
                          textAlign:
                            "center",
                          fontWeight: 600,
                          color: "#159447",
                        }}
                      >
                        {t(
                          "common.addedToCart"
                        )}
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