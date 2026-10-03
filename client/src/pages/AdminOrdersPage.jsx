
import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();

  const showPendingOnly =
    searchParams.get("status") === "pending";

  // Filter orders when the Pending Orders card is clicked.
  const visibleOrders = showPendingOnly
    ? orders.filter(
        (order) => order.orderStatus === "pending"
      )
    : orders;

  // Load orders from the protected backend API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("adminToken");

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
        if (!controller.signal.aborted) {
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
  }, []);

  if (loading) {
    return (
      <main className="admin-orders-page">
        <h1>Orders</h1>

        <p>Loading orders...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="admin-orders-page">
        <h1>Orders</h1>

        <p role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main className="admin-orders-page">
      {/* Page heading */}
      <div className="admin-orders-heading">
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Orders</h1>

        <p>
          {visibleOrders.length} order
          {visibleOrders.length === 1 ? "" : "s"}{" "}
          found
        </p>
      </div>

      {/* Pending Orders filter */}
      {showPendingOnly && (
        <div className="admin-filter-bar">
          <span>
            Showing: Pending Orders
          </span>

          <Link to="/admin/orders">
            Show All Orders
          </Link>
        </div>
      )}

      {/* Empty orders message */}
      {visibleOrders.length === 0 ? (
        <p>
          {showPendingOnly
            ? "No pending orders found."
            : "No orders found."}
        </p>
      ) : (
        /* Order list */
        <div className="admin-orders-list">
          {visibleOrders.map((order) => (
            <Link
              to={`/admin/orders/${order._id}`}
              className="admin-order-card"
              key={order._id}
            >
              <div>
                <span>Order ID</span>

                <strong>
                  {order._id}
                </strong>
              </div>

              <div>
                <span>Customer</span>

                <strong>
                  {order.customer.fullName}
                </strong>
              </div>

              <div>
                <span>Total</span>

                <strong>
                  QAR{" "}
                  {Number(order.total).toFixed(2)}
                </strong>
              </div>

              <div>
                <span>Payment</span>

                <strong>
                  {order.paymentMethod === "cod"
                    ? "Cash on Delivery"
                    : "Online Payment"}
                </strong>
              </div>

              <div>
                <span>Status</span>

                <strong>
                  {order.orderStatus}
                </strong>
              </div>

              <div>
                <span>Date</span>

                <strong>
                  {new Date(
                    order.createdAt
                  ).toLocaleString()}
                </strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

export default AdminOrdersPage;
