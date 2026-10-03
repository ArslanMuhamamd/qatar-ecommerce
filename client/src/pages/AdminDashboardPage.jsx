
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load orders and products from protected Admin APIs.
  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboardData = async () => {
      setLoading(true);
      setError("");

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

        const [ordersResponse, productsResponse] =
          await Promise.all([
            fetch(`${API_URL}/api/orders`, {
              headers,
              signal: controller.signal,
              cache: "no-store",
            }),

            fetch(`${API_URL}/api/products/admin/all`, {
              headers,
              signal: controller.signal,
              cache: "no-store",
            }),
          ]);

        const ordersData = await ordersResponse.json();
        const productsData = await productsResponse.json();

        if (!ordersResponse.ok) {
          throw new Error(
            ordersData.message || "Failed to fetch orders"
          );
        }

        if (!productsResponse.ok) {
          throw new Error(
            productsData.message || "Failed to fetch products"
          );
        }

        if (
          !Array.isArray(ordersData) ||
          !Array.isArray(productsData)
        ) {
          throw new Error(
            "Invalid dashboard information received."
          );
        }

        if (!controller.signal.aborted) {
          setOrders(ordersData);
          setProducts(productsData);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load the dashboard."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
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
  const pendingOrders = orders.filter(
    (order) => order.orderStatus === "pending"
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
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Dashboard</h1>

        <p>Overview of your store.</p>
      </div>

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

                  <span>
                    {order.orderStatus}
                  </span>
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
                <span>
                  {product.name}
                </span>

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
