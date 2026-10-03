
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function CartPage() {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    syncCartProducts,
  } = useCart();

  const [currentProducts, setCurrentProducts] = useState([]);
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
        if (!currentController.signal.aborted) {
          setError(
            err.message ||
              "Could not refresh your cart."
          );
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

  // Calculate the subtotal using current database prices.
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

  if (cartItems.length === 0) {
    return (
      <main className="cart-page">
        <div className="empty-cart">
          <h1>Your Cart</h1>

          <p>Your cart is currently empty.</p>

          <Link
            to="/"
            className="continue-shopping-btn"
          >
            Continue Shopping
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
            YOUR ORDER
          </p>

          <h1>Shopping Cart</h1>
        </div>

        <button
          type="button"
          className="clear-cart-btn"
          onClick={clearCart}
        >
          Clear Cart
        </button>
      </div>

      {loading && (
        <p>
          Checking current prices and availability...
        </p>
      )}

      {error && (
        <p role="alert">
          {error} Please try refreshing your cart.
        </p>
      )}

      <button
        type="button"
        className="cart-refresh-btn"
        disabled={loading}
        onClick={() =>
          setRefreshKey((current) => current + 1)
        }
      >
        {loading ? "Checking..." : "Refresh Cart"}
      </button>

      <div className="cart-layout">
        <div className="cart-items">
          {cartRows.map(({ item, currentProduct }) => {
            // Use the live product when available.
            // Keep saved details for inactive products
            // so customers can still remove them.
            const product = currentProduct || item;

            const stock = currentProduct
              ? Number(currentProduct.stock) || 0
              : 0;

            const quantity = Number(item.quantity);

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
                    Product Image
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
                {verified && currentProduct ? (
                  <Link
                    to={`/products/${currentProduct.slug}`}
                    className="cart-item-image"
                  >
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                      />
                    ) : (
                      <div className="product-image-placeholder">
                        Product Image
                      </div>
                    )}
                  </Link>
                ) : (
                  productImage
                )}

                {/* Product information */}
                <div className="cart-item-info">
                  <p className="product-category">
                    {product.category}
                  </p>

                  {verified && currentProduct ? (
                    <Link
                      to={`/products/${currentProduct.slug}`}
                    >
                      <h3>
                        {currentProduct.name}
                      </h3>
                    </Link>
                  ) : (
                    <h3>{item.name}</h3>
                  )}

                  <p className="product-brand">
                    {product.brand}
                  </p>

                  {/* Current price */}
                  {verified && currentProduct ? (
                    <p className="cart-item-price">
                      QAR{" "}
                      {Number(
                        currentProduct.price
                      ).toFixed(2)}
                    </p>
                  ) : (
                    <p className="cart-item-price">
                      {error
                        ? "Price could not be verified"
                        : loading
                          ? "Checking price..."
                          : "Price unavailable"}
                    </p>
                  )}

                  {/* Availability warnings */}
                  {unavailable && (
                    <p className="cart-item-warning">
                      Unavailable — this product may
                      be inactive or deleted.
                    </p>
                  )}

                  {outOfStock && (
                    <p className="cart-item-warning">
                      Out of stock. Please remove
                      this product.
                    </p>
                  )}

                  {insufficientStock && (
                    <p className="cart-item-warning">
                      Only {stock} available. Please
                      reduce your quantity.
                    </p>
                  )}

                  {verified &&
                    currentProduct &&
                    stock > 0 && (
                      <p>
                        {stock} currently in stock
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
                    >
                      −
                    </button>

                    <span>{quantity}</span>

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
                    >
                      +
                    </button>
                  </div>

                  {/* Remove item */}
                  <button
                    type="button"
                    className="remove-cart-item"
                    onClick={() =>
                      removeFromCart(item._id)
                    }
                  >
                    Remove
                  </button>
                </div>

                {/* Product line total */}
                <div className="cart-item-total">
                  {verified && currentProduct
                    ? `QAR ${(
                        Number(
                          currentProduct.price
                        ) * quantity
                      ).toFixed(2)}`
                    : "—"}
                </div>
              </div>
            );
          })}
        </div>

        {/* Order summary */}
        <aside className="cart-summary">
          <h2>Order Summary</h2>

          <div className="summary-row">
            <span>
              Subtotal of active products
            </span>

            <strong>
              {verified
                ? `QAR ${currentSubtotal.toFixed(2)}`
                : "Checking..."}
            </strong>
          </div>

          <div className="summary-row">
            <span>Delivery</span>

            <span>
              Calculated at checkout
            </span>
          </div>

          <div className="summary-total">
            <span>Subtotal</span>

            <strong>
              {verified
                ? `QAR ${currentSubtotal.toFixed(2)}`
                : "—"}
            </strong>
          </div>

          {!canCheckout && verified && (
            <p
              role="alert"
              className="cart-item-warning"
            >
              Please remove unavailable products
              or adjust quantities before checkout.
            </p>
          )}

          {canCheckout ? (
            <Link
              to="/checkout"
              className="checkout-btn"
            >
              Proceed to Checkout
            </Link>
          ) : (
            <span
              className="checkout-btn"
              aria-disabled="true"
            >
              Proceed to Checkout
            </span>
          )}

          <Link
            to="/"
            className="continue-shopping-link"
          >
            Continue Shopping
          </Link>
        </aside>
      </div>
    </main>
  );
}

export default CartPage;
