import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function CheckoutPage() {
  const {
    cartItems,
    cartSubtotal,
    clearCart,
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

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (cartItems.length === 0) {
      setSubmitError("Your cart is empty.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");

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

                  <option value="Doha">
                    Doha
                  </option>

                  <option value="Al Rayyan">
                    Al Rayyan
                  </option>

                  <option value="Lusail">
                    Lusail
                  </option>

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

                  <option value="Other">
                    Other
                  </option>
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
                <p>
                  Pay when your order arrives.
                </p>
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
            {cartItems.map((item) => (
              <div
                className="checkout-product"
                key={item._id}
              >
                <div>
                  <strong>{item.name}</strong>
                  <p>Qty: {item.quantity}</p>
                </div>

                <span>
                  QAR {item.price * item.quantity}
                </span>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>
              QAR {cartSubtotal}
            </strong>
          </div>

          <div className="summary-row">
            <span>Delivery</span>
            <span>To be calculated</span>
          </div>

          <div className="summary-total">
            <span>Total</span>
            <strong>
              QAR {cartSubtotal}
            </strong>
          </div>

          {submitError && (
            <p className="checkout-error">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            className="place-order-btn"
            disabled={submitting}
          >
            {submitting
              ? "Placing Order..."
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