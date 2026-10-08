
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const REFRESH_INTERVAL = 30000; // 30 seconds

function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");

  // IDs of orders that arrived while the dashboard was open.
  const [newArrivalIds, setNewArrivalIds] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    let requestInProgress = false;
    let seenOrderIds = null;

    const fetchDashboardData = async (initialLoad = false) => {
      if (requestInProgress) return;

      requestInProgress = true;

      if (initialLoad) {
        setLoading(true);
        setError("");
      } else {
        setRefreshError("");
      }

      try {
        const token = localStorage.getItem("adminToken");

        if (!token) {
          throw new Error(
            "Admin session not found. Please sign in again."
          );
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        // Orders are refreshed every 30 seconds.
        const ordersRequest = fetch(`${API_URL}/api/orders`, {
          headers,
          signal: controller.signal,
          cache: "no-store",
        });

        // Products only need to load when opening the dashboard.
        const productsRequest = initialLoad
          ? fetch(`${API_URL}/api/products/admin/all`, {
              headers,
              signal: controller.signal,
              cache: "no-store",
            })
          : Promise.resolve(null);

        const [ordersResponse, productsResponse] =
          await Promise.all([
            ordersRequest,
            productsRequest,
          ]);

        const ordersData = await ordersResponse.json();

        const productsData = initialLoad
          ? await productsResponse.json()
          : null;

        if (!ordersResponse.ok) {
          throw new Error(
            ordersData.message || "Failed to fetch orders"
          );
        }

        if (initialLoad && !productsResponse.ok) {
          throw new Error(
            productsData.message || "Failed to fetch products"
          );
        }

        if (
          !Array.isArray(ordersData) ||
          (initialLoad && !Array.isArray(productsData))
        ) {
          throw new Error(
            "Invalid dashboard information received."
          );
        }

        if (controller.signal.aborted) return;

        // Detect orders placed after the dashboard was opened.
        if (seenOrderIds !== null) {
          const newlyArrived = ordersData
            .filter(
              (order) =>
                order.orderStatus === "pending" &&
                !seenOrderIds.has(String(order._id))
            )
            .map((order) => String(order._id));

          if (newlyArrived.length > 0) {
            setNewArrivalIds((previous) => [
              ...new Set([...previous, ...newlyArrived]),
            ]);
          }
        }

        seenOrderIds = new Set(
          ordersData.map((order) => String(order._id))
        );

        setOrders(ordersData);

        if (initialLoad) {
          setProducts(productsData);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          const message =
            fetchError.message ||
            "Could not load the dashboard.";

          if (initialLoad) {
            setError(message);
          } else {
            setRefreshError(message);
          }
        }
      } finally {
        requestInProgress = false;

        if (initialLoad && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData(true);

    const interval = setInterval(() => {
      fetchDashboardData(false);
    }, REFRESH_INTERVAL);

    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, []);

  if (loading) {
    return (
      <main className="admin-dashboard-page">
        <p>Loading dashboard...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="admin-dashboard-page">
        <h1>Dashboard</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  // Dashboard statistics.
  const pendingOrderList = orders
    .filter((order) => order.orderStatus === "pending")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  const pendingOrders = pendingOrderList.length;

  const newPendingArrivals = pendingOrderList.filter((order) =>
    newArrivalIds.includes(String(order._id))
  ).length;

  const activeProducts = products.filter(
    (product) => product.isActive
  ).length;

  // Keep the existing threshold: 5 units or fewer.
  const lowStockProducts = products
    .filter(
      (product) =>
        product.isActive &&
        Number(product.stock) <= 5
    )
    .sort(
      (a, b) =>
        Number(a.stock) - Number(b.stock)
    );

  // Show the five most recent orders.
  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  return (
    <main className="admin-dashboard-page">
      {/* Dashboard heading */}
      <div className="admin-dashboard-heading">
        <p className="section-eyebrow">ADMIN</p>
        <h1>Dashboard</h1>
        <p>Overview of your store.</p>
      </div>

      {/* New order notifications */}
      {pendingOrders > 0 && (
        <section
          aria-label="New order notifications"
          className="admin-recent-orders"
          style={{
            marginBottom: "24px",
            padding: "20px",
            background: "#fffbeb",
            border: "1px solid #fcd34d",
            borderRadius: "12px",
          }}
        >
          <div className="admin-recent-orders-heading">
            <h2 style={{ color: "#92400e" }}>
              🔔 New Orders ({pendingOrders})
            </h2>

            <Link to="/admin/orders?status=pending">
              Review Orders →
            </Link>
          </div>

          <p
            role="status"
            aria-live="polite"
            style={{
              color: "#92400e",
              marginTop: "12px",
              marginBottom: "16px",
            }}
          >
            {newPendingArrivals > 0
              ? `🔔 ${newPendingArrivals} new ${
                  newPendingArrivals === 1
                    ? "order has"
                    : "orders have"
                } arrived!`
              : `You have ${pendingOrders} ${
                  pendingOrders === 1
                    ? "order"
                    : "orders"
                } awaiting confirmation.`}
          </p>

          <div className="admin-recent-orders-list">
            {pendingOrderList.slice(0, 3).map((order) => {
              const justArrived = newArrivalIds.includes(
                String(order._id)
              );

              return (
                <Link
                  key={order._id}
                  to={`/admin/orders/${order._id}`}
                  className="admin-recent-order"
                >
                  <div>
                    <strong>
                      {justArrived
                        ? "🔔 New order received!"
                        : "Order awaiting confirmation"}
                    </strong>

                    <span>
                      {order.customer?.fullName ||
                        "Customer"}
                    </span>

                    <span>
                      {new Date(
                        order.createdAt
                      ).toLocaleString("en-GB")}
                    </span>
                  </div>

                  <div>
                    <strong>
                      QAR {Number(order.total).toFixed(2)}
                    </strong>

                    <span>Pending · View Order →</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {pendingOrders > 3 && (
            <p style={{ marginTop: "12px" }}>
              <Link to="/admin/orders?status=pending">
                View all {pendingOrders} pending orders →
              </Link>
            </p>
          )}

          <p
            style={{
              fontSize: "13px",
              color: "#92400e",
              marginTop: "12px",
            }}
          >
            Automatically checks for new orders every
            30 seconds.
          </p>
        </section>
      )}

      {refreshError && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          Unable to check for new orders: {refreshError}
        </p>
      )}

      {/* Statistics cards */}
      <div className="admin-dashboard-grid">
        <Link
          to="/admin/orders"
          className="admin-dashboard-card"
        >
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </Link>

        <Link
          to="/admin/orders?status=pending"
          className="admin-dashboard-card"
        >
          <span>Pending Orders</span>
          <strong>{pendingOrders}</strong>
        </Link>

        <Link
          to="/admin/products"
          className="admin-dashboard-card"
        >
          <span>Total Products</span>
          <strong>{products.length}</strong>
        </Link>

        <Link
          to="/admin/products?filter=active"
          className="admin-dashboard-card"
        >
          <span>Active Products</span>
          <strong>{activeProducts}</strong>
        </Link>

        <Link
          to="/admin/products?filter=low-stock"
          className="admin-dashboard-card"
        >
          <span>Low Stock</span>
          <strong>{lowStockProducts.length}</strong>
        </Link>
      </div>

      {/* Recent Orders */}
      <section className="admin-recent-orders">
        <div className="admin-recent-orders-heading">
          <h2>Recent Orders</h2>

          <Link to="/admin/orders">
            View All Orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p>No orders yet.</p>
        ) : (
          <div className="admin-recent-orders-list">
            {recentOrders.map((order) => (
              <Link
                key={order._id}
                to={`/admin/orders/${order._id}`}
                className="admin-recent-order"
              >
                <div>
                  <strong>
                    {order.customer.fullName}
                  </strong>

                  <span>
                    {new Date(
                      order.createdAt
                    ).toLocaleDateString("en-GB")}
                  </span>
                </div>

                <div>
                  <strong>
                    QAR{" "}
                    {Number(order.total).toFixed(2)}
                  </strong>

                  <span>{order.orderStatus}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Low-stock products */}
      <section className="admin-low-stock">
        <h2>Products Needing Restock</h2>

        {lowStockProducts.length === 0 ? (
          <p>
            All active products have sufficient stock.
          </p>
        ) : (
          <div className="admin-low-stock-list">
            {lowStockProducts.map((product) => (
              <Link
                key={product._id}
                to={`/admin/products/${product._id}/edit`}
                className="admin-low-stock-item"
              >
                <span>{product.name}</span>

                <strong>
                  {Number(product.stock) === 0
                    ? "Out of stock"
                    : `${product.stock} left`}
                </strong>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboardPage;
