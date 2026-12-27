
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import "./AdminOrders.css";
import "./AdminCustomers.css";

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

function AdminCustomersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState("all");
  const [refresh, setRefresh] = useState(0);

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

  const profiles = useMemo(() => buildProfiles(orders), [orders]);
  const term = normalize(query).replace(/^#/, "");
  const digits = term.replace(/[+()\s-]/g, "");
  const visible = profiles.filter(profile => {
    if (segment === "repeat" && profile.paid < 2) return false;
    if (segment === "first" && profile.paid !== 1) return false;
    if (segment === "none" && profile.paid !== 0) return false;
    return !term || normalize(profile.name).includes(term)
      || (/^\d+$/.test(digits) && profile.phone.includes(digits))
      || profile.orders.some(order => normalize(order.orderNumber ?? order._id).includes(term));
  });

  return (
    <main className="ms-orders ms-customers">
      <div className="mao-title">
        <div>
          <small>MARSA SELECT / ADMIN</small>
          <h1>Customers</h1>
        </div>
        <button type="button" disabled={loading} onClick={() => setRefresh(n => n + 1)}>
          {loading ? "Loading…" : "Refresh customers"}
        </button>
      </div>
      <p>Orders are grouped by checkout name and phone. Only paid, non-cancelled orders count toward spending and repeat purchases.</p>
      {error && <p role="alert">{error}</p>}
      {!loading && !error && <>
        <section className="mc-stats" aria-label="All customers">
          <div>Customer profiles<strong>{profiles.length}</strong></div>
          <div>Repeat buyers<strong>{profiles.filter(profile => profile.paid >= 2).length}</strong></div>
          <div>Collected revenue<strong>{formatPrice(profiles.reduce((sum, profile) => sum + profile.total, 0))}</strong></div>
        </section>
        <div className="mao-tools">
          <label>Find a customer
            <input type="search" autoComplete="off" value={query} placeholder="Name, phone or order number"
              onChange={event => setQuery(event.target.value)} />
          </label>
          <label>Purchase history
            <select value={segment} onChange={event => setSegment(event.target.value)}>
              <option value="all">All customers</option>
              <option value="repeat">Repeat buyers</option>
              <option value="first">One paid order</option>
              <option value="none">No paid orders</option>
            </select>
          </label>
          <button type="button" disabled={!query && segment === "all"}
            onClick={() => { setQuery(""); setSegment("all"); }}>Reset</button>
        </div>
        <p role="status">{visible.length} of {profiles.length} profiles · Latest order first · Qatar time</p>
        {!visible.length && <p className="mao-empty">{profiles.length ? "No matches. Try another search or reset the filters." : "Customer history will appear after the first order."}</p>}
        {visible.map(profile => (
          <details key={profile.orders[0]._id} className="mc-profile">
            <summary>
              <div><small>Customer</small><strong>{profile.name}</strong>
                <span>{profile.phone ? "•••• " + profile.phone.slice(-4) : "Phone unavailable"}</span>
              </div>
              <div><small>Last order</small>{qatarTime.format(new Date(profile.orders[0].createdAt))}</div>
              <div><small>Paid orders</small>{profile.paid} {profile.paid >= 2 && <b data-state="paid">Repeat</b>}</div>
              <div><small>Total paid</small><strong>{formatPrice(profile.total)}</strong></div>
            </summary>
            {profile.orders.map(order => (
              <Link className="mc-order" key={order._id} to={`/admin/orders/${order._id}`}>
                <div><strong>{order.orderNumber ? `#${order.orderNumber}` : order._id}</strong>
                  <span>{qatarTime.format(new Date(order.createdAt))}</span>
                  <span>{order.items?.map(item => `${item.name} × ${item.quantity}`).join(" · ")}</span>
                </div>
                <div>{label(order.orderStatus)} · {label(order.paymentStatus)}</div>
                <strong>{formatPrice(order.total)} →</strong>
              </Link>
            ))}
          </details>
        ))}
        <p>Purchase history does not indicate consent to promotional alerts.</p>
      </>}
    </main>
  );
}

// The protected orders endpoint returns newest orders first.
function buildProfiles(orders) {
  const groups = new Map();
  for (const order of orders) {
    const name = String(order.customer?.fullName || "").trim().replace(/\s+/g, " ");
    const number = normalize(order.customer?.phone).replace(/[+()\s-]/g, "");
    const local = number.replace(/^(?:00)?974(?=\d{8}$)/, "");
    const phone = /^\d{8}$/.test(local) ? "974" + local : "";
    const key = name && phone ? JSON.stringify([normalize(name), phone]) : order._id;
    if (!groups.has(key)) {
      groups.set(key, { name: name || "Guest", phone, orders: [], paid: 0, total: 0 });
    }
    const profile = groups.get(key);
    profile.orders.push(order);
    if (order.paymentStatus === "paid" && order.orderStatus !== "cancelled") {
      profile.paid++;
      profile.total += Number(order.total) || 0;
    }
  }
  return Array.from(groups.values());
}

export default AdminCustomersPage;
