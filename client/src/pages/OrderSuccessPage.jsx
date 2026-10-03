
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const formatPrice = (amount) =>
  `QAR ${Number(amount).toFixed(2)}`;

function OrderSuccessPage() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve the order using its private confirmation token.
  useEffect(() => {
    const controller = new AbortController();

    const fetchOrder = async () => {
      setLoading(true);
      setError("");
      setOrder(null);

      try {
        const confirmationToken =
          sessionStorage.getItem(
            `orderConfirmationToken:${orderId}`
          );

        if (!confirmationToken) {
          throw new Error(
            "Order confirmation is no longer available."
          );
        }

        const response = await fetch(
          `${API_URL}/api/orders/${encodeURIComponent(
            orderId
          )}/confirmation`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              confirmationToken,
            }),
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message ||
              "Failed to fetch order confirmation."
          );
        }

        if (!controller.signal.aborted) {
          setOrder(data);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load order confirmation."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchOrder();

    return () => {
      controller.abort();
    };
  }, [orderId]);

  if (loading) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <p>Loading order details...</p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <h1>Order confirmation unavailable</h1>

          <p className="order-success-message">
            {error ||
              "Could not load order confirmation."}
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
    <main className="order-success-page">
      <div className="order-success-card">
        {/* Confirmation heading */}
        <div className="success-icon">
          ✓
        </div>

        <p className="section-eyebrow">
          ORDER CONFIRMED
        </p>

        <h1>Thank you for your order!</h1>

        <p className="order-success-message">
          Hi {order.customer.fullName}, your order
          has been received successfully. We’ll
          prepare it for delivery.
        </p>

        {/* Order number */}
        <div className="order-number">
          <span>Order ID</span>
          <strong>{order._id}</strong>
        </div>

        {/* Order details */}
        <div className="order-success-details">
          <div className="summary-row">
            <span>Order Status</span>
            <strong>{order.orderStatus}</strong>
          </div>

          <div className="summary-row">
            <span>Payment Method</span>
            <strong>
              {order.paymentMethod === "cod"
                ? "Cash on Delivery"
                : "Online Payment"}
            </strong>
          </div>

          <div className="summary-row">
            <span>Delivery Area</span>
            <strong>
              {order.delivery.area}
            </strong>
          </div>
        </div>

        {/* Ordered products */}
        <div className="order-success-items">
          <h2>Order Items</h2>

          {order.items.map((item, index) => (
            <div
              className="checkout-product"
              key={`${item.product}-${index}`}
            >
              <div>
                <strong>{item.name}</strong>

                <p>
                  Qty: {item.quantity}
                </p>
              </div>

              <span>
                {formatPrice(
                  Number(item.price) *
                    Number(item.quantity)
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Order totals */}
        <div className="summary-row">
          <span>Subtotal</span>

          <strong>
            {formatPrice(order.subtotal)}
          </strong>
        </div>

        <div className="summary-row">
          <span>Delivery</span>

          <strong>
            {Number(order.deliveryFee) === 0
              ? "Free (QAR 0.00)"
              : formatPrice(order.deliveryFee)}
          </strong>
        </div>

        <div className="summary-total">
          <span>Total</span>

          <strong>
            {formatPrice(order.total)}
          </strong>
        </div>

        <p className="order-success-note">
          Keep this order ID for your reference.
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

export default OrderSuccessPage;
