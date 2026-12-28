import DeliverySettings from "./DeliverySettings";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { board, shiftDay } from "./deliveryBoard.mjs";
import "./AdminOrders.css";
import "./AdminDeliveries.css";

const api = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
const dateLabel = (day, options) => new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", {
  timeZone: "Asia/Qatar", ...options,
});
const normalize = value => String(value ?? "").trim().toLowerCase()
  .replace(/[٠-٩]/g, n => String(n.charCodeAt(0) - 1632));

export default function AdminDeliveriesPage() {
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("adminToken");
        if (!token) throw new Error("Please sign in again.");
        const response = await fetch(api + "/api/orders", {
          signal: controller.signal, cache: "no-store",
          headers: { Authorization: "Bearer " + token },
        });
        if (!response.ok) throw new Error("Unable to load deliveries. Check your session and retry.");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid order list.");
        if (!controller.signal.aborted) { setOrders(data); setNow(Date.now()); }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [refresh]);

  const { today, tomorrow, rows } = board(orders, now);
  const groups = {
    "All open": rows, Today: rows.filter(r => r.day === today),
    Tomorrow: rows.filter(r => r.day === tomorrow),
    Upcoming: rows.filter(r => r.day > today),
    Overdue: rows.filter(r => r.overdue),
    Standard: rows.filter(r => !r.day),
    "Payment hold": rows.filter(r => r.hold),
  };
  const view = params.get("view") || "All open";
  const offset = Math.max(-520, Math.min(520, parseInt(params.get("week"), 10) || 0));
  const week = Array.from({length: 7}, (_, i) => shiftDay(today, offset * 7 + i));
  const selected = week.includes(view);
  const list = selected ? rows.filter(r => r.day === view) :
    Object.hasOwn(groups, view) ? groups[view] : rows;
  const term = normalize(query).replace(/^#/, "");
  const visible = list.filter(({order:o}) => [o.orderNumber, o.customer?.fullName, o.gift?.recipient, o.delivery?.area]
    .some(value => normalize(value).includes(term)));
  function choose(next, weekNumber = offset) {
    setParams({ view: next, week: String(weekNumber) }, { replace: true });
  }
  function move(delta) {
    const next = offset + delta;
    choose(selected ? shiftDay(view, delta*7) : view, next);
  }

  return <main className="ms-orders md-board">
    <div className="mao-title">
      <div><small>MARSA SELECT / ADMIN</small><h1>Deliveries</h1></div>
      <button disabled={loading} onClick={() => setRefresh(n => n + 1)}>Refresh deliveries</button>
    </div>
    <DeliverySettings api={api} />
    {loading ? <p role="status">Loading deliveries…</p> : error ? <p role="alert">{error}</p> : <>
      <p>Open orders · Requested times in Qatar · {dateLabel(today, {dateStyle:"long"})}</p>
      <div className="md-groups" aria-label="Delivery filters" role="group">
        {Object.entries(groups).map(([name, items]) => <button key={name} aria-pressed={view === name}
          onClick={() => choose(name,0)}>{name}<strong>{items.length}</strong></button>)}
      </div>
      <section className="md-calendar" aria-label="Delivery calendar">
        <div className="md-head">
          <button aria-label="Previous week" disabled={offset <= -520} onClick={() => move(-1)}>←</button>
          <strong>{dateLabel(week[0],{day:"numeric",month:"short"})} – {dateLabel(week[6],{dateStyle:"medium"})}</strong>
          <button aria-label="Next week" disabled={offset >= 520} onClick={() => move(1)}>→</button>
        </div>
        <div className="md-days">
          {week.map(day => {
            const count = rows.filter(r => r.day === day).length;
            return <button key={day} aria-pressed={view === day} aria-current={day === today ? "date" : undefined}
              onClick={() => choose(day)}>
              {dateLabel(day,{weekday:"short"})}<strong>{day.slice(-2)}</strong>
              <span>{count}<span className="md-word"> {count === 1 ? "order" : "orders"}</span></span>
            </button>;
          })}
        </div>
      </section>
      <div className="md-search">
        <label>Find a delivery<input type="search" value={query} placeholder="Order number, buyer, recipient or area"
          onChange={e => setQuery(e.target.value)} /></label>
        <button onClick={() => { setQuery(""); choose("All open",0); }}>Reset</button>
      </div>
      <p role="status">{visible.length} of {list.length} · {selected ? dateLabel(view,{dateStyle:"full"}) : Object.hasOwn(groups,view) ? view : "All open"} · Earliest request first</p>
      <div className="mao-list">
        {!visible.length && <div className="mao-empty">{query ? "No matching deliveries." : "No open deliveries in this view."}</div>}
        {visible.map(({order:o, day, start, end, overdue, active, hold}) =>
          <Link className="mao-item" key={o._id} to={"/admin/orders/" + o._id}>
            <div><small>Requested</small><strong>{day ? start + "–" + end : "Standard"}</strong>
              {day && <span>{dateLabel(day,{dateStyle:"medium"})}</span>}
              {overdue ? <b data-state="failed">Overdue</b> : active && <b data-state="paid">Current window</b>}</div>
            <div><small>Deliver to</small><strong dir="auto">{o.gift?.recipient || o.customer?.fullName}</strong>
              <span>{o.delivery?.area}{o.gift && " · Gift"}</span></div>
            <div><small>Order</small><strong>#{o.orderNumber || o._id}</strong><span>{o.orderStatus.replaceAll("-"," ")}</span></div>
            <div><small>Payment</small><b data-state={hold ? "failed" : o.paymentStatus}>{hold ? "Hold · Verify transfer" : o.paymentStatus}</b>
              <span>{o.paymentMethod === "cod" ? "Cash on delivery" : o.paymentMethod === "bank_transfer" ? "Bank transfer" : "Online"}</span></div>
            <span className="mao-open">→</span>
          </Link>)}
      </div>
    </>}
  </main>;
}
