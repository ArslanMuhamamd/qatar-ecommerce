import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

function OrderSuccessPage() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError("");

        const confirmationToken = sessionStorage.getItem(
  `orderConfirmationToken:${orderId}`
);

if (!confirmationToken) {
  throw new Error(
    "Order confirmation is no longer available."
  );
}

const response = await fetch(
  `http://localhost:5000/api/orders/${orderId}/confirmation`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      confirmationToken,
    }),
  }
);

const data = await response.json();

if (!response.ok) {
  throw new Error(
    data.message || "Failed to fetch order"
  );

        }

        setOrder(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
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

  if (error) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <h1>Order not found</h1>

          <p className="order-success-message">
            {error}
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
        <div className="success-icon">
          ✓
        </div>

        <p className="section-eyebrow">
          ORDER CONFIRMED
        </p>

        <h1>
          Thank you for your order!
        </h1>

        <p className="order-success-message">
          Hi {order.customer.fullName}, your order has
          been received successfully. We’ll prepare it
          for delivery.
        </p>

        <div className="order-number">
          <span>Order ID</span>
          <strong>{order._id}</strong>
        </div>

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
            <strong>{order.delivery.area}</strong>
          </div>
        </div>

        <div className="order-success-items">
          <h2>Order Items</h2>

          {order.items.map((item) => (
            <div
              className="checkout-product"
              key={item.product}
            >
              <div>
                <strong>{item.name}</strong>
                <p>
                  Qty: {item.quantity}
                </p>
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
            QAR {order.subtotal}
          </strong>
        </div>

        <div className="summary-row">
          <span>Delivery</span>
          <strong>
            QAR {order.deliveryFee}
          </strong>
        </div>

        <div className="summary-total">
          <span>Total</span>
          <strong>
            QAR {order.total}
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