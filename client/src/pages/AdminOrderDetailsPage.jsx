import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

function AdminOrderDetailsPage() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] =
    useState("");

  const [selectedPaymentStatus, setSelectedPaymentStatus] =
    useState("");

  const [updatingStatus, setUpdatingStatus] =
    useState(false);

  const [updatingPaymentStatus, setUpdatingPaymentStatus] =
    useState(false);

  const [statusError, setStatusError] =
    useState("");

  const [paymentStatusError, setPaymentStatusError] =
    useState("");

    const [cancellingOrder, setCancellingOrder] =
  useState(false);

const [cancelError, setCancelError] =
  useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await fetch(
  `http://localhost:5000/api/orders/${orderId}`,
  {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
    },
  }
);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch order"
          );
        }

        setOrder(data);
        setSelectedStatus(data.orderStatus);
        setSelectedPaymentStatus(data.paymentStatus);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  const handleStatusUpdate = async () => {
    try {
      setUpdatingStatus(true);
      setStatusError("");


      const token = localStorage.getItem("adminToken");
      
      const response = await fetch(
        `http://localhost:5000/api/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderStatus: selectedStatus,
          }),
        })

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update order status"
        );
      }

      setOrder(data.order);
      setSelectedStatus(data.order.orderStatus);
    } catch (error) {
      setStatusError(error.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePaymentStatusUpdate = async () => {
    try {
      setUpdatingPaymentStatus(true);
      setPaymentStatusError("");

      const token = localStorage.getItem("adminToken");

      const response = await fetch(
        `http://localhost:5000/api/orders/${orderId}/payment-status`,
        {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          paymentStatus: selectedPaymentStatus,
        }),
      })

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update payment status"
        );
      }

      setOrder(data.order);

      setSelectedPaymentStatus(
        data.order.paymentStatus
      );
    } catch (error) {
      setPaymentStatusError(error.message);
    } finally {
      setUpdatingPaymentStatus(false);
    }
  };


  const handleCancelOrder = async () => {
  const confirmed = window.confirm(
    "Cancel this order? The product stock will be restored."
  );

  if (!confirmed) {
    return;
  }

  try {
    setCancellingOrder(true);
    setCancelError("");

    const token = localStorage.getItem("adminToken");
    const response = await fetch(
  `http://localhost:5000/api/orders/${orderId}/cancel`,
  {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to cancel order"
      );
    }

    setOrder(data.order);
  } catch (error) {
    setCancelError(error.message);
  } finally {
    setCancellingOrder(false);
  }
};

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

      <section className="admin-detail-card admin-status-card">
  <h2>Update Order Status</h2>

  {order.orderStatus === "cancelled" ? (
    <p>
      This order has been cancelled. Its stock has
      already been restored.
    </p>
  ) : (
    <div className="admin-status-controls">
      <select
        value={selectedStatus}
        onChange={(event) =>
          setSelectedStatus(event.target.value)
        }
        disabled={updatingStatus}
      >
        <option value="pending">
          Pending
        </option>

        <option value="confirmed">
          Confirmed
        </option>

        <option value="preparing">
          Preparing
        </option>

        <option value="out-for-delivery">
          Out for Delivery
        </option>

        <option value="delivered">
          Delivered
        </option>
      </select>

      <button
        type="button"
        onClick={handleStatusUpdate}
        disabled={
          updatingStatus ||
          selectedStatus === order.orderStatus
        }
      >
        {updatingStatus
          ? "Updating..."
          : "Update Status"}
      </button>
    </div>
  )}

  {statusError && (
    <p className="checkout-error">
      {statusError}
    </p>
  )}
</section>

      <section className="admin-detail-card admin-status-card">
        <h2>Update Payment Status</h2>

        <div className="admin-status-controls">
          <select
            value={selectedPaymentStatus}
            onChange={(event) =>
              setSelectedPaymentStatus(
                event.target.value
              )
            }
            disabled={updatingPaymentStatus}
          >
            <option value="pending">
              Pending
            </option>

            <option value="paid">
              Paid
            </option>

            <option value="failed">
              Failed
            </option>

            <option value="refunded">
              Refunded
            </option>
          </select>

          <button
            type="button"
            onClick={handlePaymentStatusUpdate}
            disabled={
              updatingPaymentStatus ||
              selectedPaymentStatus ===
                order.paymentStatus
            }
          >
            {updatingPaymentStatus
              ? "Updating..."
              : "Update Payment"}
          </button>
        </div>

        {paymentStatusError && (
          <p className="checkout-error">
            {paymentStatusError}
          </p>
        )}
      </section>

      <section className="admin-detail-card admin-cancel-card">
  <h2>Cancel Order</h2>

  {order.orderStatus === "cancelled" ? (
    <p>This order is already cancelled.</p>
  ) : order.orderStatus === "delivered" ? (
    <p>
      Delivered orders cannot be cancelled.
    </p>
  ) : (
    <>
      <p>
        Cancelling this order will restore the ordered
        quantity back into product stock.
      </p>

      <button
        type="button"
        className="admin-cancel-order-btn"
        onClick={handleCancelOrder}
        disabled={cancellingOrder}
      >
        {cancellingOrder
          ? "Cancelling..."
          : "Cancel Order"}
      </button>
    </>
  )}

  {cancelError && (
    <p className="checkout-error">
      {cancelError}
    </p>
  )}
</section>

      <section className="admin-detail-card admin-order-items">
        <h2>Items</h2>

        {order.items.map((item) => (
          <div
            className="admin-order-item"
            key={item.product}
          >
            <div>
              <strong>{item.name}</strong>
              <p>
                Quantity: {item.quantity}
              </p>
            </div>

            <span>
              QAR {item.price * item.quantity}
            </span>
          </div>
        ))}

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
      </section>
    </main>
  );
}

export default AdminOrderDetailsPage;