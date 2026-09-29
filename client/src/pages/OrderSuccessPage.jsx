import { Link, useParams } from "react-router-dom";

function OrderSuccessPage() {
  const { orderId } = useParams();

  return (
    <main className="order-success-page">
      <div className="order-success-card">
        <div className="success-icon">
          ✓
        </div>

        <p className="section-eyebrow">
          ORDER CONFIRMED
        </p>

        <h1>Thank you for your order!</h1>

        <p className="order-success-message">
          Your order has been received successfully.
          We’ll prepare it for delivery.
        </p>

        <div className="order-number">
          <span>Order ID</span>
          <strong>{orderId}</strong>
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