import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function CartPage() {
  const { t } = useTranslation();

  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    syncCartProducts,
  } = useCart();

  const [currentProducts, setCurrentProducts] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Check current prices and stock when the cart opens,
  // when Refresh Cart is clicked, and when the customer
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
            "Could not check current prices and stock."
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information received."
          );
        }

        if (!currentController.signal.aborted) {
          setCurrentProducts(data);
          syncCartProducts(data);
        }
      } catch (err) {
        if (
          !currentController.signal.aborted &&
          err.name !== "AbortError"
        ) {
          setError("refresh-error");
        }
      } finally {
        if (!currentController.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (cartItems.length > 0) {
      fetchProducts();
    } else {
      setLoading(false);
    }

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        cartItems.length > 0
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
  }, [
    cartItems.length,
    refreshKey,
    syncCartProducts,
  ]);

  // Match saved cart items to current active products.
  const productsById = useMemo(
    () =>
      new Map(
        currentProducts.map((product) => [
          product._id,
          product,
        ])
      ),
    [currentProducts]
  );

  const cartRows = cartItems.map((item) => ({
    item,
    currentProduct: productsById.get(item._id),
  }));

  const verified = !loading && !error;

  // Calculate subtotal using current database prices.
  const currentSubtotal = cartRows.reduce(
    (total, { item, currentProduct }) => {
      if (!currentProduct) {
        return total;
      }

      return (
        total +
        Number(currentProduct.price) *
          Number(item.quantity)
      );
    },
    0
  );

  // Every item must be active and have enough stock.
  const canCheckout =
    verified &&
    cartRows.length > 0 &&
    cartRows.every(({ item, currentProduct }) => {
      if (!currentProduct) {
        return false;
      }

      const stock =
        Number(currentProduct.stock) || 0;

      const quantity = Number(item.quantity);

      return (
        stock > 0 &&
        Number.isInteger(quantity) &&
        quantity > 0 &&
        quantity <= stock
      );
    });

  const getCategoryLabel = (category) =>
    t(`categoryNames.${category}`, {
      defaultValue: category,
    });

  if (cartItems.length === 0) {
    return (
      <main className="cart-page">
        <div className="empty-cart">
          <h1>
            {t("cart.yourCart")}
          </h1>

          <p>
            {t("cart.emptyCart")}
          </p>

          <Link
            to="/"
            className="continue-shopping-btn"
          >
            {t("common.continueShopping")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <div className="cart-heading">
        <div>
          <p className="section-eyebrow">
            {t("cart.eyebrow")}
          </p>

          <h1>
            {t("cart.shoppingCart")}
          </h1>
        </div>

        <button
          type="button"
          className="clear-cart-btn"
          onClick={clearCart}
        >
          {t("cart.clearCart")}
        </button>
      </div>

      {loading && (
        <p>
          {t("cart.checkingAvailability")}
        </p>
      )}

      {error && (
        <p role="alert">
          {t("cart.refreshError")}
        </p>
      )}

      <button
        type="button"
        className="cart-refresh-btn"
        disabled={loading}
        onClick={() =>
          setRefreshKey(
            (current) => current + 1
          )
        }
      >
        {loading
          ? t("cart.checking")
          : t("cart.refreshCart")}
      </button>

      <div className="cart-layout">
        <div className="cart-items">
          {cartRows.map(
            ({ item, currentProduct }) => {
              // Use the live product when available.
              // Keep saved details for inactive products
              // so customers can still remove them.
              const product =
                currentProduct || item;

              const stock = currentProduct
                ? Number(
                    currentProduct.stock
                  ) || 0
                : 0;

              const quantity =
                Number(item.quantity);

              const unavailable =
                verified && !currentProduct;

              const outOfStock =
                verified &&
                Boolean(currentProduct) &&
                stock <= 0;

              const insufficientStock =
                verified &&
                Boolean(currentProduct) &&
                stock > 0 &&
                quantity > stock;

              const productImage = (
                <div className="cart-item-image">
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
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
                  className="cart-item"
                  key={item._id}
                >
                  {/* Product image */}
                  {verified &&
                  currentProduct ? (
                    <Link
                      to={`/products/${currentProduct.slug}`}
                      className="cart-item-image"
                    >
                      {product.images?.[0] ? (
                        <img
                          src={
                            product.images[0]
                          }
                          alt={product.name}
                        />
                      ) : (
                        <div className="product-image-placeholder">
                          {t(
                            "common.productImage"
                          )}
                        </div>
                      )}
                    </Link>
                  ) : (
                    productImage
                  )}

                  {/* Product information */}
                  <div className="cart-item-info">
                    <p className="product-category">
                      {getCategoryLabel(
                        product.category
                      )}
                    </p>

                    {verified &&
                    currentProduct ? (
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
                      <h3>{item.name}</h3>
                    )}

                    <p className="product-brand">
                      {product.brand}
                    </p>

                    {/* Current price */}
                    {verified &&
                    currentProduct ? (
                      <p className="cart-item-price">
                        {t("common.qar")}{" "}
                        {Number(
                          currentProduct.price
                        ).toFixed(2)}
                      </p>
                    ) : (
                      <p className="cart-item-price">
                        {error
                          ? t(
                              "cart.priceNotVerified"
                            )
                          : loading
                            ? t(
                                "cart.checkingPrice"
                              )
                            : t(
                                "cart.priceUnavailable"
                              )}
                      </p>
                    )}

                    {/* Availability warnings */}
                    {unavailable && (
                      <p className="cart-item-warning">
                        {t(
                          "cart.unavailable"
                        )}
                      </p>
                    )}

                    {outOfStock && (
                      <p className="cart-item-warning">
                        {t(
                          "cart.outOfStockMessage"
                        )}
                      </p>
                    )}

                    {insufficientStock && (
                      <p className="cart-item-warning">
                        {stock}{" "}
                        {t(
                          "cart.onlyAvailable"
                        )}
                      </p>
                    )}

                    {verified &&
                      currentProduct &&
                      stock > 0 && (
                        <p>
                          {stock}{" "}
                          {t(
                            "cart.currentlyInStock"
                          )}
                        </p>
                      )}

                    {/* Quantity controls */}
                    <div className="cart-quantity">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(
                            item._id,
                            quantity - 1
                          )
                        }
                        disabled={
                          !verified ||
                          !currentProduct ||
                          stock <= 0 ||
                          quantity <= 1
                        }
                        aria-label={t(
                          "cart.decreaseQuantity"
                        )}
                      >
                        −
                      </button>

                      <span>
                        {quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(
                            item._id,
                            quantity + 1
                          )
                        }
                        disabled={
                          !verified ||
                          !currentProduct ||
                          stock <= 0 ||
                          quantity >= stock
                        }
                        aria-label={t(
                          "cart.increaseQuantity"
                        )}
                      >
                        +
                      </button>
                    </div>

                    {/* Remove item */}
                    <button
                      type="button"
                      className="remove-cart-item"
                      onClick={() =>
                        removeFromCart(
                          item._id
                        )
                      }
                    >
                      {t("common.remove")}
                    </button>
                  </div>

                  {/* Product line total */}
                  <div className="cart-item-total">
                    {verified &&
                    currentProduct
                      ? `${t(
                          "common.qar"
                        )} ${(
                          Number(
                            currentProduct.price
                          ) * quantity
                        ).toFixed(2)}`
                      : "—"}
                  </div>
                </div>
              );
            }
          )}
        </div>

        {/* Order summary */}
        <aside className="cart-summary">
          <h2>
            {t("cart.orderSummary")}
          </h2>

          <div className="summary-row">
            <span>
              {t(
                "cart.subtotalActive"
              )}
            </span>

            <strong>
              {verified
                ? `${t(
                    "common.qar"
                  )} ${currentSubtotal.toFixed(
                    2
                  )}`
                : t("cart.checking")}
            </strong>
          </div>

          <div className="summary-row">
            <span>
              {t("cart.delivery")}
            </span>

            <span>
              {t(
                "cart.calculatedCheckout"
              )}
            </span>
          </div>

          <div className="summary-total">
            <span>
              {t("cart.subtotal")}
            </span>

            <strong>
              {verified
                ? `${t(
                    "common.qar"
                  )} ${currentSubtotal.toFixed(
                    2
                  )}`
                : "—"}
            </strong>
          </div>

          {!canCheckout &&
            verified && (
              <p
                role="alert"
                className="cart-item-warning"
              >
                {t(
                  "cart.checkoutWarning"
                )}
              </p>
            )}

          {canCheckout ? (
            <Link
              to="/checkout"
              className="checkout-btn"
            >
              {t(
                "cart.proceedCheckout"
              )}
            </Link>
          ) : (
            <span
              className="checkout-btn"
              aria-disabled="true"
            >
              {t(
                "cart.proceedCheckout"
              )}
            </span>
          )}

          <Link
            to="/"
            className="continue-shopping-link"
          >
            {t(
              "common.continueShopping"
            )}
          </Link>
        </aside>
      </div>
    </main>
  );
}

export default CartPage;