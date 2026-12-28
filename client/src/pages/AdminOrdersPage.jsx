
import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";

import "./AdminOrders.css";

const stages = ["pending", "confirmed", "preparing", "out-for-delivery", "delivered", "cancelled"];
const payments = ["pending", "paid", "failed", "refunded"];
const label = value => value ? value[0].toUpperCase() + value.slice(1).replaceAll("-", " ") : "Unknown";
const normalize = value => String(value ?? "").toLowerCase()
  .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
  .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
  .trim();
const qatarTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Qatar", dateStyle: "medium", timeStyle: "short",
});

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const formatPrice = (amount) =>
  `QAR ${Number(amount || 0).toFixed(2)}`;

function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);
  const stage = searchParams.get("status") || "";
  const payment = searchParams.get("payment") || "";
  const term = normalize(query).replace(/^#/, "");
  const digits = term.replace(/[+()\s-]/g, "");
  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const visibleOrders = orders.filter(order => {
    if (stage && order.orderStatus !== stage) return false;
    if (payment && order.paymentStatus !== payment) return false;
    return !term || normalize(order.orderNumber ?? order._id).includes(term)
      || normalize(order.customer?.fullName).includes(term)
      || (/^\d+$/.test(digits) && normalize(order.customer?.phone).replace(/\D/g, "").includes(digits));
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Load orders from the protected backend API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const token =
          localStorage.getItem("adminToken");

        if (!token) {
          throw new Error(
            "Admin session not found. Please sign in again."
          );
        }

        const response = await fetch(
          `${API_URL}/api/orders`,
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
            data.message || "Failed to fetch orders"
          );
        }

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid order information received."
          );
        }

        if (!controller.signal.aborted) {
          setOrders(data);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError(
            fetchError.message ||
              "Could not load orders."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      controller.abort();
    };
  }, [refresh]);

  return (
    <main className="ms-orders">
      <div className="mao-title">
        <div>
          <small>MARSA SELECT / ADMIN</small>
          <h1>Orders</h1>
        </div>
        <button type="button" disabled={loading} onClick={() => setRefresh(n => n + 1)}>
          {loading ? "Loading…" : "Refresh orders"}
        </button>
      </div>
      <div className="mao-tools">
        <label>Find an order
          <input type="search" autoComplete="off" value={query}
            placeholder="Order number, name or phone"
            onChange={event => setQuery(event.target.value)} />
        </label>
        <label>Order status
          <select value={stage} onChange={event => updateFilter("status", event.target.value)}>
            <option value="">All statuses</option>
            {stages.map(value => <option key={value} value={value}>{label(value)}</option>)}
          </select>
        </label>
        <label>Payment status
          <select value={payment} onChange={event => updateFilter("payment", event.target.value)}>
            <option value="">All payments</option>
            {payments.map(value => <option key={value} value={value}>{label(value)}</option>)}
          </select>
        </label>
        <button type="button" disabled={!stage && !payment && !query}
          onClick={() => { setQuery(""); setSearchParams({}, { replace: true }); }}>
          Reset
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!loading && !error && <>
        <p role="status">{visibleOrders.length} of {orders.length} orders · Newest first · Qatar time</p>
        {!visibleOrders.length ? (
          <p className="mao-empty">{orders.length ? "No matching orders. Try a different search or reset the filters." : "No orders yet."}</p>
        ) : (
          <div className="mao-list">
            {visibleOrders.map(order => (
              <Link key={order._id} className="mao-item" to={`/admin/orders/${order._id}`}>
                <div>
                  <small>Order</small>
                  <strong>{order.orderNumber ? `#${order.orderNumber}` : order._id}</strong>
                  <span>{qatarTime.format(new Date(order.createdAt))}</span>
                </div>
                <div><small>Customer</small><strong>{order.customer?.fullName || "Customer"}</strong>
                  <span>{order.delivery?.area}{order.gift && " · Gift"}</span>
                  {order.delivery?.requestedWindow && <strong>Requested · {order.delivery.requestedWindow}</strong>}
                </div>
                <div><small>Order status</small><b data-state={order.orderStatus}>{label(order.orderStatus)}</b></div>
                <div><small>Payment</small><b data-state={order.paymentStatus}>{label(order.paymentStatus)}</b>
                  <span>{order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod === "bank_transfer" ? "Bank transfer" : "Online payment"}</span>
                </div>
                <div><small>Total</small><strong>{formatPrice(order.total)}</strong></div>
                <span className="mao-open" aria-hidden="true">→</span>
                {Number(order.discountAmount) > 0 && (
                  <div className="mao-discount">
                    <strong>{order.couponCode || "Discount"}</strong>
                    <span>Subtotal {formatPrice(order.subtotal)}</span>
                    <span>Discount −{formatPrice(order.discountAmount)}</span>
                    <span>Delivery {formatPrice(order.deliveryFee)}</span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </>}
    </main>
  );
}

export default AdminOrdersPage;
