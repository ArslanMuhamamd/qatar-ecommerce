
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import OrderDocuments, { OrderLines, OrderTotals } from "./OrderDocuments.jsx";
import "./AdminOrder.css";
import OrderMessages from "./OrderMessages.jsx";
import { contactNumber } from "./orderMessages.mjs";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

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

  return (
    <section className="od-box">
      <h2>Order history</h2>
      <ol className="od-history">
        {history.map((entry, index) => (
          <li key={index}>
            <strong>{ORDER_STATUS_LABELS[entry.status] || entry.status}</strong>
            <span>{orderDate(entry.changedAt)}{entry.changedBy && ` · ${entry.changedBy}`}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function orderDate(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Time not recorded";
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Qatar", dateStyle: "medium", timeStyle: "short",
  });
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

    const verify = order.paymentMethod === "bank_transfer" && selectedPaymentStatus === "paid";
    if (verify && !window.confirm(
      `Have you verified that QAR ${Number(order.total).toFixed(2)} for order #${order.orderNumber} has reached your bank account? Confirming releases the gift for preparation.`
    )) return;
    if (order.paymentMethod === "bank_transfer" && selectedPaymentStatus === "refunded" &&
        !window.confirm("Have you already returned the funds? This only records the refund.")) return;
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
            ...(verify ? { transferVerified: true } : {}),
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
      confirmationMessage + (order.paymentMethod === "bank_transfer" && order.paymentStatus === "paid"
        ? " This does not return funds. Arrange the refund manually and record it here." : "")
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

  const transfer = order.paymentMethod === "bank_transfer";
  const hold = transfer && order.paymentStatus !== "paid";
  const awaiting = transfer && order.orderStatus === "pending" &&
    ["pending", "failed"].includes(order.paymentStatus);
  const refundable = transfer && order.paymentStatus === "paid" &&
    ["cancelled", "delivered"].includes(order.orderStatus);
  const phone = contactNumber(order.customer?.phone);
  const date = orderDate(order.createdAt);
  const status = ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus;
  return (
    <main className="ms-order">
      <Link to="/admin/orders">← Back to orders</Link>
      <div className="od-heading">
        <div>
          <h1>Order {order.orderNumber ? `#${order.orderNumber}` : order._id}</h1>
          <p>{date} · Qatar time</p>
        </div>
        <div className="od-tags">
          <strong data-state={order.orderStatus}>{status}</strong>
          <strong data-state={order.paymentStatus}>{order.paymentStatus}</strong>
        </div>
      </div>
      {order.gift && <section className="od-box">
        <h2>Gift delivery</h2>
        {transfer && order.orderStatus !== "cancelled" && (
          <p role="status"><strong>{awaiting
            ? "Hold for bank transfer. Share account details privately with the buyer. Verify the full amount in your bank before marking Paid."
            : hold ? "Do not dispatch or collect cash." : "Prepaid · Do not collect from the recipient."}</strong></p>
        )}
        <strong>Include the gift receipt only. Keep priced documents for the buyer.</strong>
        <p>Recipient · <bdi>{order.gift.recipient}</bdi> · {order.gift.phone}</p>
        {order.gift.message && <p dir="auto">{order.gift.message}</p>}
        {contactNumber(order.gift.phone) && <div className="od-links">
          <a href={`tel:+${contactNumber(order.gift.phone)}`}>Call recipient</a>
        </div>}
      </section>}
      <OrderDocuments order={order} date={date} busy={busy} status={status} />
      <OrderMessages order={order} busy={busy}
        key={[order._id, order.orderStatus, order.paymentStatus, phone, order.gift?.phone].join(":")} />
      <div className="od-layout">
        <div>
          <section className="od-box">
            <div className="od-heading">
              <h2>Order items</h2>
              <span>{order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod === "bank_transfer" ? "Bank transfer" : "Online payment"}</span>
            </div>
            <OrderLines order={order} kind="screen" />
            <OrderTotals order={order} />
          </section>
          <div className="od-pair">
            <section className="od-box">
              <h2>{order.gift ? "Buyer" : "Customer"}</h2>
              <strong dir="auto">{order.customer?.fullName}</strong>
              <p dir="ltr">{order.customer?.phone}</p>
              <p>{order.customer?.email}</p>
              {phone && <div className="od-links">
                <a href={`tel:+${phone}`}>Call</a>
                <a href="#order-messages" onClick={() => {
                  const panel = document.getElementById("order-messages");
                  if (panel) panel.open = true;
                }}>View drafts ↑</a>
              </div>}
            </section>
            <section className="od-box">
              <h2>Delivery</h2>
              {order.delivery?.requestedWindow && <p><strong>Requested · {order.delivery.requestedWindow} (Qatar)</strong></p>}
              <strong dir="auto">{order.delivery?.area}</strong>
              <p dir="auto">{order.delivery?.address}</p>
              {order.delivery?.notes && <p dir="auto">{order.delivery.notes}</p>}
            </section>
          </div>
          <AdminOrderStatusHistory order={order} />
        </div>
        <div>
      {/* Update order status */}
      <section className="od-box">
        <h2>Order status</h2>

        {order.orderStatus === "cancelled" ? (
          <p>
            This order has been cancelled. Its stock
            has already been restored.
          </p>
        ) : hold ? (
          <p>Fulfilment locked until bank payment is verified.</p>
        ) : (
          <div className="od-controls">
            <select aria-label="Order status"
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
      <section className="od-box">
        <h2>Payment status</h2>
        {transfer && <p>Bank transfer · {order.paymentStatus}</p>}
        {transfer && !awaiting && !refundable && order.paymentStatus === "paid" &&
          <p>To record a refund before delivery, cancel the order first.</p>}

        <div className="od-controls">
          <select aria-label="Payment status"
            value={selectedPaymentStatus}
            onChange={(event) =>
              setSelectedPaymentStatus(
                event.target.value
              )
            }
            disabled={busy || (transfer && !awaiting && !refundable)}
          >
            <option disabled={transfer && !awaiting} value="pending">
              Pending
            </option>

            <option disabled={transfer && !awaiting} value="paid">
              Paid
            </option>

            <option disabled={transfer && !awaiting} value="failed">
              Failed
            </option>

            <option disabled={transfer && !refundable} value="refunded">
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
      <section className="od-box od-danger">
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

        </div>
      </div>
    </main>
  );
}

export default AdminOrderDetailsPage;
