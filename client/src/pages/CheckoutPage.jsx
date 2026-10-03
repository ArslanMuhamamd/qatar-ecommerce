
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function CheckoutPage() {
  const {
    cartItems,
    clearCart,
    syncCartProducts,
  } = useCart();

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    area: "",
    address: "",
    notes: "",
    paymentMethod: "cod",
  });

  const [currentProducts, setCurrentProducts] = useState([]);
  const [checking, setChecking] = useState(true);
  const [checkError, setCheckError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Check current products when Checkout opens,
  // when the customer refreshes availability,
  // and when they return to this browser tab.
  useEffect(() => {
    if (cartItems.length === 0) {
      setChecking(false);
      return;
    }

    const controller = new AbortController();

    const fetchCurrentProducts = async () => {
      setChecking(true);
      setCheckError("");

      try {
        const response = await fetch(
          "http://localhost:5000/api/products",
          {
            signal: controller.signal,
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

        if (!controller.signal.aborted) {
          setCurrentProducts(data);
          syncCartProducts(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setCheckError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setChecking(false);
        }
      }
    };

    fetchCurrentProducts();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setRefreshKey((value) => value + 1);
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      controller.abort();

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [cartItems.length, refreshKey, syncCartProducts]);

  // Match saved cart items to current active products.
  const productsById = new Map(
    currentProducts.map((product) => [
      product._id,
      product,
    ])
  );

  const checkoutItems = cartItems.map((item) => ({
    savedItem: item,
    currentProduct: productsById.get(item._id),
  }));

  const productsVerified = !checking && !checkError;

  const allProductsAvailable =
    productsVerified &&
    checkoutItems.every(
      ({ currentProduct }) => Boolean(currentProduct)
    );

  const currentSubtotal = checkoutItems.reduce(
    (total, { savedItem, currentProduct }) => {
      if (!currentProduct) {
        return total;
      }

      return (
        total +
        Number(currentProduct.price) *
          Number(savedItem.quantity)
      );
    },
    0
  );

  const canPlaceOrder =
    productsVerified &&
    checkoutItems.length > 0 &&
    checkoutItems.every(
      ({ savedItem, currentProduct }) => {
        if (!currentProduct) {
          return false;
        }

        const quantity = Number(savedItem.quantity);
        const stock = Number(currentProduct.stock);

        return (
          Number.isInteger(quantity) &&
          quantity > 0 &&
          stock >= quantity
        );
      }
    );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    if (!canPlaceOrder) {
      setSubmitError(
        "Please check your cart and product availability before placing an order."
      );
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");

      // Check the database again immediately before
      // submitting the order.
      const productsResponse = await fetch(
        "http://localhost:5000/api/products",
        { cache: "no-store" }
      );

      if (!productsResponse.ok) {
        throw new Error(
          "Could not verify product availability. Please try again."
        );
      }

      const latestProducts =
        await productsResponse.json();

      if (!Array.isArray(latestProducts)) {
        throw new Error(
          "Invalid product information received."
        );
      }

      const latestById = new Map(
        latestProducts.map((product) => [
          product._id,
          product,
        ])
      );

      // Check whether any product has become unavailable
      // or no longer has enough stock.
      const invalidCart = cartItems.some((item) => {
        const product = latestById.get(item._id);
        const quantity = Number(item.quantity);

        return (
          !product ||
          !Number.isInteger(quantity) ||
          quantity <= 0 ||
          Number(product.stock) < quantity
        );
      });

      // Check whether a price has changed since the
      // customer last saw the Checkout summary.
      const priceChanged = cartItems.some((item) => {
        const displayedProduct =
          productsById.get(item._id);

        const latestProduct =
          latestById.get(item._id);

        return (
          displayedProduct &&
          latestProduct &&
          Number(displayedProduct.price) !==
            Number(latestProduct.price)
        );
      });

      // Update the displayed information and saved cart.
      setCurrentProducts(latestProducts);
      syncCartProducts(latestProducts);

      if (invalidCart) {
        setSubmitError(
          "Product availability has changed. Please return to your cart to adjust or remove affected products."
        );
        return;
      }

      if (priceChanged) {
        setSubmitError(
          "One or more prices have changed. Please review the updated total and click Place Order again."
        );
        return;
      }

      const orderData = {
        customer: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
        },

        delivery: {
          area: formData.area,
          address: formData.address.trim(),
          notes: formData.notes.trim(),
        },

        items: cartItems.map((item) => ({
          product: item._id,
          quantity: item.quantity,
        })),

        paymentMethod: formData.paymentMethod,
      };

      const response = await fetch(
        "http://localhost:5000/api/orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to place order"
        );
      }

      const orderId = data.order._id;

      sessionStorage.setItem(
        `orderConfirmationToken:${orderId}`,
        data.confirmationToken
      );

      clearCart();

      navigate(`/order-success/${orderId}`, {
        replace: true,
      });
    } catch (error) {
      setSubmitError(
        error.message || "Something went wrong"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <main className="checkout-page">
        <div className="empty-cart">
          <h1>Your cart is empty</h1>

          <p>
            Add some products before continuing to checkout.
          </p>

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
    <main className="checkout-page">
      <div className="checkout-heading">
        <p className="section-eyebrow">
          SECURE CHECKOUT
        </p>

        <h1>Checkout</h1>
      </div>

      <button
        type="button"
        className="cart-refresh-btn"
        disabled={checking || submitting}
        onClick={() =>
          setRefreshKey((value) => value + 1)
        }
      >
        {checking
          ? "Checking..."
          : "Refresh Availability"}
      </button>

      {checking && (
        <p>Checking current prices and stock...</p>
      )}

      {checkError && (
        <p className="checkout-error" role="alert">
          {checkError} Please try refreshing availability.
        </p>
      )}

      {productsVerified && !canPlaceOrder && (
        <p className="checkout-error" role="alert">
          Your cart contains an unavailable product or
          an invalid quantity. Please return to your cart
          before placing an order.
        </p>
      )}

      <form
        className="checkout-layout"
        onSubmit={handleSubmit}
      >
        <div className="checkout-form">
          {/* Contact Information */}
          <section className="checkout-section">
            <h2>Contact Information</h2>

            <div className="checkout-fields">
              <div className="form-group">
                <label htmlFor="fullName">
                  Full Name
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">
                  Phone Number
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+974 5555 5555"
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="email">
                  Email
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                />
              </div>
            </div>
          </section>

          {/* Delivery Information */}
          <section className="checkout-section">
            <h2>Delivery Information</h2>

            <div className="checkout-fields">
              <div className="form-group form-group-full">
                <label htmlFor="area">
                  Delivery Area
                </label>

                <select
                  id="area"
                  name="area"
                  value={formData.area}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    Select delivery area
                  </option>

                  <option value="Doha">Doha</option>
                  <option value="Al Rayyan">
                    Al Rayyan
                  </option>
                  <option value="Lusail">Lusail</option>
                  <option value="Al Wakrah">
                    Al Wakrah
                  </option>
                  <option value="Al Khor">
                    Al Khor
                  </option>
                  <option value="The Pearl">
                    The Pearl
                  </option>
                  <option value="West Bay">
                    West Bay
                  </option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="address">
                  Delivery Address
                </label>

                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Building, street, zone, landmark..."
                  rows="4"
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="notes">
                  Delivery Notes
                </label>

                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Optional delivery instructions"
                  rows="3"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="checkout-section">
            <h2>Payment Method</h2>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={
                  formData.paymentMethod === "cod"
                }
                onChange={handleChange}
              />

              <div>
                <strong>Cash on Delivery</strong>
                <p>Pay when your order arrives.</p>
              </div>
            </label>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="online"
                checked={
                  formData.paymentMethod === "online"
                }
                onChange={handleChange}
              />

              <div>
                <strong>Online Payment</strong>
                <p>
                  Online payment integration will be
                  added later.
                </p>
              </div>
            </label>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="checkout-summary">
          <h2>Order Summary</h2>

          <div className="checkout-products">
            {checkoutItems.map(
              ({ savedItem, currentProduct }) => {
                const quantity =
                  Number(savedItem.quantity);

                const stock = currentProduct
                  ? Number(currentProduct.stock)
                  : 0;

                return (
                  <div
                    className="checkout-product"
                    key={savedItem._id}
                  >
                    <div>
                      <strong>
                        {currentProduct?.name ||
                          savedItem.name}
                      </strong>

                      <p>Qty: {quantity}</p>

                      {productsVerified &&
                        !currentProduct && (
                          <p className="checkout-error">
                            Unavailable
                          </p>
                        )}

                      {productsVerified &&
                        currentProduct &&
                        stock < quantity && (
                          <p className="checkout-error">
                            Only {stock} available
                          </p>
                        )}
                    </div>

                    <span>
                      {productsVerified &&
                      currentProduct
                        ? `QAR ${(
                            Number(
                              currentProduct.price
                            ) * quantity
                          ).toFixed(2)}`
                        : "—"}
                    </span>
                  </div>
                );
              }
            )}
          </div>

          <div className="summary-row">
            <span>Subtotal</span>

            <strong>
              {allProductsAvailable
                ? `QAR ${currentSubtotal.toFixed(2)}`
                : "—"}
            </strong>
          </div>

          <div className="summary-row">
            <span>Delivery</span>
            <span>To be calculated</span>
          </div>

          <div className="summary-total">
            <span>Total before delivery</span>

            <strong>
              {allProductsAvailable
                ? `QAR ${currentSubtotal.toFixed(2)}`
                : "—"}
            </strong>
          </div>

          {submitError && (
            <p className="checkout-error" role="alert">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            className="place-order-btn"
            disabled={
              submitting ||
              checking ||
              !canPlaceOrder
            }
          >
            {submitting
              ? "Verifying and placing order..."
              : checking
                ? "Checking availability..."
                : "Place Order"}
          </button>

          <Link
            to="/cart"
            className="back-to-cart-link"
          >
            Back to Cart
          </Link>
        </aside>
      </form>
    </main>
  );
}

export default CheckoutPage;
