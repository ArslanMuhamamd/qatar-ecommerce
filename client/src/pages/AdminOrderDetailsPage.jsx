
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const formatPrice = (amount) =>
  `QAR ${Number(amount || 0).toFixed(2)}`;


const ORDER_STATUS_LABELS = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  "out-for-delivery": "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function AdminOrderStatusHistory({ order }) {
  const history = Array.isArray(order.statusHistory)
    ? order.statusHistory
        .filter(
          (entry) =>
            entry &&
            ORDER_STATUS_LABELS[entry.status]
        )
        .map((entry) => ({
          status: entry.status,
          changedAt: entry.changedAt || null,
          changedBy: entry.changedBy || "",
        }))
    : [];

  // Older orders have no saved history.
  // Their creation date is still available.
  if (!history.some((entry) => entry.status === "pending")) {
    history.unshift({
      status: "pending",
      changedAt: order.createdAt || null,
      changedBy: "system",
    });
  }

  // Show the current status even for older orders,
  // without inventing the date it was reached.
  if (
    !history.some(
      (entry) => entry.status === order.orderStatus
    )
  ) {
    history.push({
      status: order.orderStatus,
      changedAt: null,
      changedBy: "",
    });
  }

  history.sort((a, b) => {
    if (!a.changedAt) return 1;
    if (!b.changedAt) return -1;

    return (
      new Date(a.changedAt).getTime() -
      new Date(b.changedAt).getTime()
    );
  });

  const formatDate = (value) => {
    if (!value) return "Time not recorded";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Time not recorded";
    }

    return new Intl.DateTimeFormat("en-QA", {
      timeZone: "Asia/Qatar",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  };

  return (
    <section
      className="admin-detail-card"
      style={{ marginBottom: "20px" }}
    >
      <h2>📦 Order Status History</h2>

      <p
        style={{
          color: "#6b7280",
          fontSize: "13px",
        }}
      >
        Status changes are shown in Qatar time.
      </p>

      <ol
        style={{
          listStyle: "none",
          padding: 0,
          margin: "16px 0 0",
        }}
      >
        {history.map((entry, index) => {
          const cancelled =
            entry.status === "cancelled";

          return (
            <li
              key={`${entry.status}-${index}`}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "14px",
                padding: "14px 0",
                borderBottom:
                  "1px solid #e5e7eb",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "32px",
                  height: "32px",
                  flexShrink: 0,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: cancelled
                    ? "#b91c1c"
                    : "#0f766e",
                  color: "#ffffff",
                  fontWeight: 700,
                }}
              >
                {cancelled ? "×" : "✓"}
              </span>

              <div>
                <strong
                  style={{
                    color: cancelled
                      ? "#991b1b"
                      : "#115e59",
                  }}
                >
                  {ORDER_STATUS_LABELS[entry.status]}
                </strong>

                <div
                  style={{
                    color: "#6b7280",
                    fontSize: "13px",
                    marginTop: "4px",
                  }}
                >
                  {formatDate(entry.changedAt)}
                </div>

                {entry.changedBy && (
                  <div
                    style={{
                      color: "#6b7280",
                      fontSize: "12px",
                      marginTop: "3px",
                    }}
                  >
                    Updated by: {entry.changedBy}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}


function AdminOrderDetailsPage() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] =
    useState("");

  const [
    selectedPaymentStatus,
    setSelectedPaymentStatus,
  ] = useState("");

  const [updatingStatus, setUpdatingStatus] =
    useState(false);

  const [
    updatingPaymentStatus,
    setUpdatingPaymentStatus,
  ] = useState(false);

  const [cancellingOrder, setCancellingOrder] =
    useState(false);

  const [statusError, setStatusError] =
    useState("");

  const [
    paymentStatusError,
    setPaymentStatusError,
  ] = useState("");

  const [cancelError, setCancelError] =
    useState("");

  // Retrieve the admin token for protected requests.
  const getAdminToken = () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      throw new Error(
        "Admin session not found. Please sign in again."
      );
    }

    return token;
  };

  // Load the order from the protected backend API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchOrder = async () => {
      setLoading(true);
      setError("");
      setOrder(null);

      try {
        const token = getAdminToken();

        const response = await fetch(
          `${API_URL}/api/orders/${encodeURIComponent(
            orderId
          )}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch order"
          );
        }

        if (!controller.signal.aborted) {
          setOrder(data);
          setSelectedStatus(data.orderStatus);
          setSelectedPaymentStatus(
            data.paymentStatus
          );
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError(
            fetchError.message ||
              "Could not load order details."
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

  // Update the order status.
  const handleStatusUpdate = async () => {
    if (
      updatingStatus ||
      updatingPaymentStatus ||
      cancellingOrder
    ) {
      return;
    }

    try {
      setUpdatingStatus(true);
      setStatusError("");

      const token = getAdminToken();

      const response = await fetch(
        `${API_URL}/api/orders/${encodeURIComponent(
          orderId
        )}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderStatus: selectedStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update order status"
        );
      }

      setOrder(data.order);
      setSelectedStatus(data.order.orderStatus);
      setSelectedPaymentStatus(
        data.order.paymentStatus
      );
    } catch (updateError) {
      setStatusError(
        updateError.message ||
          "Could not update order status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Update the payment status.
  const handlePaymentStatusUpdate = async () => {
    if (
      updatingStatus ||
      updatingPaymentStatus ||
      cancellingOrder
    ) {
      return;
    }

    try {
      setUpdatingPaymentStatus(true);
      setPaymentStatusError("");

      const token = getAdminToken();

      const response = await fetch(
        `${API_URL}/api/orders/${encodeURIComponent(
          orderId
        )}/payment-status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            paymentStatus: selectedPaymentStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update payment status"
        );
      }

      setOrder(data.order);
      setSelectedStatus(data.order.orderStatus);
      setSelectedPaymentStatus(
        data.order.paymentStatus
      );
    } catch (updateError) {
      setPaymentStatusError(
        updateError.message ||
          "Could not update payment status."
      );
    } finally {
      setUpdatingPaymentStatus(false);
    }
  };

  // Cancel an order through the backend.
  // The backend restores stock and releases coupon
  // usage inside the same MongoDB transaction.
  const handleCancelOrder = async () => {
    if (
      updatingStatus ||
      updatingPaymentStatus ||
      cancellingOrder
    ) {
      return;
    }

    const hasCoupon = Boolean(order?.coupon);

    const confirmationMessage = hasCoupon
      ? "Cancel this order? Product stock and the coupon use will be restored."
      : "Cancel this order? The product stock will be restored.";

    const confirmed = window.confirm(
      confirmationMessage
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingOrder(true);
      setCancelError("");

      const token = getAdminToken();

      const response = await fetch(
        `${API_URL}/api/orders/${encodeURIComponent(
          orderId
        )}/cancel`,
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
      setSelectedStatus(data.order.orderStatus);
      setSelectedPaymentStatus(
        data.order.paymentStatus
      );
    } catch (cancelOrderError) {
      setCancelError(
        cancelOrderError.message ||
          "Could not cancel the order."
      );
    } finally {
      setCancellingOrder(false);
    }
  };

  const busy =
    updatingStatus ||
    updatingPaymentStatus ||
    cancellingOrder;

  if (loading) {
    return (
      <main className="admin-order-details-page">
        <p>Loading order...</p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="admin-order-details-page">
        <h1>Order not found</h1>

        <p role="alert">
          {error || "Could not load order details."}
        </p>

        <Link to="/admin/orders">
          Back to Orders
        </Link>
      </main>
    );
  }

  // Older orders may not have coupon information.
  const couponCode =
    typeof order.couponCode === "string"
      ? order.couponCode.trim()
      : "";

  const discountAmount =
    Number(order.discountAmount) || 0;

  const hasDiscount =
    Number.isFinite(discountAmount) &&
    discountAmount > 0;

  return (
    <main className="admin-order-details-page">
      {/* Back navigation */}
      <Link
        to="/admin/orders"
        className="back-to-orders-link"
      >
        ← Back to Orders
      </Link>

      {/* Page heading */}
      <div className="admin-order-details-heading">
        <p className="section-eyebrow">
          ADMIN ORDER
        </p>

        <h1>Order Details</h1>

        <p>{order._id}</p>
      </div>

      {/* Customer, delivery and order information */}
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
            {order.customer.email ||
              "Not provided"}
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

          {/* Show coupon information when applicable */}
          {hasDiscount && (
            <p>
              <strong>Coupon:</strong>{" "}
              {couponCode || "Applied"}
            </p>
          )}
        </section>
      </div>

          {/* Recorded order status timeline */}
<AdminOrderStatusHistory order={order} />

      {/* Update order status */}
      <section className="admin-detail-card admin-status-card">
        <h2>Update Order Status</h2>

        {order.orderStatus === "cancelled" ? (
          <p>
            This order has been cancelled. Its stock
            has already been restored.
          </p>
        ) : (
          <div className="admin-status-controls">
            <select
              value={selectedStatus}
              onChange={(event) =>
                setSelectedStatus(
                  event.target.value
                )
              }
              disabled={busy}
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
                busy ||
                selectedStatus ===
                  order.orderStatus
              }
            >
              {updatingStatus
                ? "Updating..."
                : "Update Status"}
            </button>
          </div>
        )}

        {statusError && (
          <p
            className="checkout-error"
            role="alert"
          >
            {statusError}
          </p>
        )}
      </section>

      {/* Update payment status */}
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
            disabled={busy}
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
              busy ||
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
          <p
            className="checkout-error"
            role="alert"
          >
            {paymentStatusError}
          </p>
        )}
      </section>

      {/* Cancel order */}
      <section className="admin-detail-card admin-cancel-card">
        <h2>Cancel Order</h2>

        {order.orderStatus === "cancelled" ? (
          <p>
            This order is already cancelled.
          </p>
        ) : order.orderStatus === "delivered" ? (
          <p>
            Delivered orders cannot be cancelled.
          </p>
        ) : (
          <>
            <p>
              Cancelling this order will restore
              the ordered quantity back into
              product stock.
              {order.coupon &&
                " The coupon use will also be restored."}
            </p>

            <button
              type="button"
              className="admin-cancel-order-btn"
              onClick={handleCancelOrder}
              disabled={busy}
            >
              {cancellingOrder
                ? "Cancelling..."
                : "Cancel Order"}
            </button>
          </>
        )}

        {cancelError && (
          <p
            className="checkout-error"
            role="alert"
          >
            {cancelError}
          </p>
        )}
      </section>

      {/* Order items and totals */}
      <section className="admin-detail-card admin-order-items">
        <h2>Items</h2>

        {order.items.map((item, index) => (
          <div
            className="admin-order-item"
            key={`${item.product}-${index}`}
          >
            <div>
              <strong>{item.name}</strong>

              <p>
                Quantity: {item.quantity}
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

        {/* Product subtotal */}
        <div className="summary-row">
          <span>Subtotal</span>

          <strong>
            {formatPrice(order.subtotal)}
          </strong>
        </div>

        {/* Applied coupon and discount */}
        {hasDiscount && (
          <div className="summary-row">
            <span>
              🎟️ Discount
              {couponCode
                ? ` (${couponCode})`
                : ""}
            </span>

            <strong
              style={{
                color: "#047857",
              }}
            >
              −{formatPrice(discountAmount)}
            </strong>
          </div>
        )}

        {/* Delivery fee */}
        <div className="summary-row">
          <span>Delivery</span>

          <strong>
            {Number(order.deliveryFee) === 0
              ? "Free (QAR 0.00)"
              : formatPrice(order.deliveryFee)}
          </strong>
        </div>

        {/* Final total from the backend */}
        <div className="summary-total">
          <span>
            {order.paymentMethod === "cod" &&
            order.paymentStatus !== "paid" &&
            order.orderStatus !== "cancelled"
              ? "Total / COD Amount"
              : "Total"}
          </span>

          <strong>
            {formatPrice(order.total)}
          </strong>
        </div>

        {hasDiscount && (
          <p
            style={{
              marginTop: "12px",
              fontSize: "13px",
              color: "#4b5563",
            }}
          >
            The discount has already been
            deducted from the final total.
            Do not deduct it again.
          </p>
        )}
      </section>
    </main>
  );
}

export default AdminOrderDetailsPage;
