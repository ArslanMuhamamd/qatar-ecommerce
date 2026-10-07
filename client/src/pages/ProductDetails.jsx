import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function ProductDetails() {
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

  const { slug } = useParams();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);

  // Load the current product using the configured API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      setLoading(true);
      setError("");
      setProduct(null);
      setQuantity(1);
      setAddedToCart(false);

      try {
        const response = await fetch(
          `${API_URL}/api/products/slug/${encodeURIComponent(
            slug
          )}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "notFound"
              : "loadError"
          );
        }

        const data = await response.json();

        if (!data || !data._id) {
          throw new Error("loadError");
        }

        if (!controller.signal.aborted) {
          setProduct(data);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError(
            fetchError.message === "notFound"
              ? "notFound"
              : "loadError"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      controller.abort();
    };
  }, [slug]);

  // Find how many units are already in the cart.
  const itemInCart = product
    ? cartItems.find(
        (item) => item._id === product._id
      )
    : null;

  const quantityInCart =
    Number(itemInCart?.quantity) || 0;

  const availableStock =
    Number(product?.stock) || 0;

  // Prevent adding more than available stock.
  const remainingStock = Math.max(
    0,
    availableStock - quantityInCart
  );

  const selectedQuantity = Math.min(
    quantity,
    remainingStock
  );

  const handleAddToCart = () => {
    if (!product) {
      return;
    }

    const safeQuantity = Math.max(
      1,
      Math.min(
        Number(quantity) || 1,
        remainingStock
      )
    );

    if (
      remainingStock <= 0 ||
      safeQuantity <= 0
    ) {
      return;
    }

    addToCart(product, safeQuantity);

    showCartNotice(
      t("common.addedToCart")
    );

    setAddedToCart(true);

    window.setTimeout(() => {
      setAddedToCart(false);
    }, 2000);
  };

  const getCategoryLabel = (category) =>
    t(`categoryNames.${category}`, {
      defaultValue: category,
    });

  if (loading) {
    return (
      <main className="product-details-page">
        <p>
          {t("productDetails.loading")}
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="product-details-page">
        <p role="alert">
          {error === "notFound"
            ? t("productDetails.notFound")
            : t("productDetails.loadError")}
        </p>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-details-page">
        <p>
          {t("productDetails.notFound")}
        </p>
      </main>
    );
  }

  const savedToWishlist =
    isInWishlist(product._id);

  // Use Arabic product content when Arabic is selected.
  // Fall back to English if Arabic content has not been added yet.
  const isArabic =
    i18n.language?.startsWith("ar");

  const productName =
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  const productDescription =
    isArabic && product.descriptionAr?.trim()
      ? product.descriptionAr
      : product.description;

  return (
    <main className="product-details-page">
      <div className="product-details-grid">
        {/* Product image */}
        <div className="product-details-image">
          {product.images?.[0] ? (
            <img
              src={product.images[0]}
              alt={productName}
            />
          ) : (
            <div className="product-image-placeholder">
              {t("common.productImage")}
            </div>
          )}
        </div>

        {/* Product information */}
        <div className="product-details-info">
          <p className="product-category">
            {getCategoryLabel(
              product.category
            )}
          </p>

          <h1>
            {productName}
          </h1>

          <p className="product-brand">
            {product.brand}
          </p>

          <div className="product-details-price">
            <strong>
              {t("common.qar")}{" "}
              {product.price}
            </strong>

            {product.compareAtPrice && (
              <span>
                {t("common.qar")}{" "}
                {product.compareAtPrice}
              </span>
            )}
          </div>

          <p className="product-details-description">
            {productDescription}
          </p>

          {/* Stock information */}
          <p className="stock-status">
            {availableStock > 0
              ? t(
                  "productDetails.available",
                  {
                    count:
                      availableStock,
                  }
                )
              : t(
                  "common.outOfStock"
                )}
          </p>

          {/* Quantity selector */}
          <div className="quantity-section">
            <label htmlFor="product-quantity">
              {t(
                "productDetails.quantity"
              )}
            </label>

            <select
              id="product-quantity"
              value={
                remainingStock > 0
                  ? selectedQuantity
                  : 0
              }
              onChange={(event) =>
                setQuantity(
                  Number(
                    event.target.value
                  )
                )
              }
              disabled={
                remainingStock <= 0
              }
            >
              {remainingStock <= 0 ? (
                <option value={0}>
                  {t(
                    "productDetails.noneAvailable"
                  )}
                </option>
              ) : (
                Array.from(
                  {
                    length:
                      remainingStock,
                  },
                  (_, index) =>
                    index + 1
                ).map((number) => (
                  <option
                    key={number}
                    value={number}
                  >
                    {number}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Add to Cart */}
          <button
            type="button"
            className="product-details-cart-btn"
            onClick={handleAddToCart}
            disabled={remainingStock <= 0}
          >
            {addedToCart
              ? t("common.addedToCart")
              : availableStock <= 0
                ? t("common.outOfStock")
                : remainingStock <= 0
                  ? t("common.maxInCart")
                  : t("common.addToCart")}
          </button>

          {addedToCart && (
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
    </main>
  );
}

export default ProductDetails;