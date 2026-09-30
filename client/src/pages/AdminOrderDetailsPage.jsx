import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

function AdminOrderDetailsPage() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/orders/${orderId}`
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
      <main className="admin-order-details-page">
        <p>Loading order...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="admin-order-details-page">
        <h1>Order not found</h1>
        <p>{error}</p>

        <Link to="/admin/orders">
          Back to Orders
        </Link>
      </main>
    );
  }

  return (
    <main className="admin-order-details-page">
      <Link
        to="/admin/orders"
        className="back-to-orders-link"
      >
        ← Back to Orders
      </Link>

      <div className="admin-order-details-heading">
        <p className="section-eyebrow">
          ADMIN ORDER
        </p>

        <h1>Order Details</h1>

        <p>{order._id}</p>
      </div>

      <div className="admin-order-details-grid">
        <section className="admin-detail-card">
          <h2>Customer</h2>

          <p>
            <strong>Name:</strong>{" "}
            {order.customer.fullName}
          </p>

          <p>
            <strong>Phone:</strong>{" "}
            {order.customer.phone}
          </p>

          <p>
            <strong>Email:</strong>{" "}
            {order.customer.email || "Not provided"}
          </p>
        </section>

        <section className="admin-detail-card">
          <h2>Delivery</h2>

          <p>
            <strong>Area:</strong>{" "}
            {order.delivery.area}
          </p>

          <p>
            <strong>Address:</strong>{" "}
            {order.delivery.address}
          </p>

          <p>
            <strong>Notes:</strong>{" "}
            {order.delivery.notes || "None"}
          </p>
        </section>

        <section className="admin-detail-card">
          <h2>Order</h2>

          <p>
            <strong>Status:</strong>{" "}
            {order.orderStatus}
          </p>

          <p>
            <strong>Payment:</strong>{" "}
            {order.paymentMethod === "cod"
              ? "Cash on Delivery"
              : "Online Payment"}
          </p>

          <p>
            <strong>Payment Status:</strong>{" "}
            {order.paymentStatus}
          </p>

          <p>
            <strong>Date:</strong>{" "}
            {new Date(
              order.createdAt
            ).toLocaleString()}
          </p>
        </section>
      </div>

      <section className="admin-detail-card admin-order-items">
        <h2>Items</h2>

        {order.items.map((item) => (
          <div
            className="admin-order-item"
            key={item.product}
          >
            <div>
              <strong>{item.name}</strong>
              <p>Quantity: {item.quantity}</p>
            </div>

            <span>
              QAR {item.price * item.quantity}
            </span>
          </div>
        ))}

        <div className="summary-row">
          <span>Subtotal</span>
          <strong>QAR {order.subtotal}</strong>
        </div>

        <div className="summary-row">
          <span>Delivery</span>
          <strong>
            QAR {order.deliveryFee}
          </strong>
        </div>

        <div className="summary-total">
          <span>Total</span>
          <strong>QAR {order.total}</strong>
        </div>
      </section>
    </main>
  );
}

export default AdminOrderDetailsPage;