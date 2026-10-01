import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        const [ordersResponse, productsResponse] =
          await Promise.all([
            fetch("http://localhost:5000/api/orders", {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),

            fetch(
              "http://localhost:5000/api/products/admin/all",
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            ),
          ]);

        const ordersData =
          await ordersResponse.json();

        const productsData =
          await productsResponse.json();

        if (!ordersResponse.ok) {
          throw new Error(
            ordersData.message ||
              "Failed to fetch orders"
          );
        }

        if (!productsResponse.ok) {
          throw new Error(
            productsData.message ||
              "Failed to fetch products"
          );
        }

        setOrders(ordersData);
        setProducts(productsData);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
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
        <p>{error}</p>
      </main>
    );
  }

  const pendingOrders = orders.filter(
    (order) => order.orderStatus === "pending"
  ).length;

  const activeProducts = products.filter(
    (product) => product.isActive
  ).length;

  const lowStockProducts = products
  .filter(
    (product) =>
      product.isActive && product.stock <= 5
  )
  .sort((a, b) => a.stock - b.stock);

  return (
    <main className="admin-dashboard-page">
      <div className="admin-dashboard-heading">
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Dashboard</h1>

        <p>
          Overview of your store.
        </p>
      </div>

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

        <section className="admin-recent-orders">
  <div className="admin-recent-orders-heading">
    <h2>Recent Orders</h2>

    <Link to="/admin/orders">
      View All Orders
    </Link>
  </div>

  {orders.length === 0 ? (
    <p>No orders yet.</p>
  ) : (
    <div className="admin-recent-orders-list">
      {orders.slice(0, 5).map((order) => (
        <Link
          key={order._id}
          to={`/admin/orders/${order._id}`}
          className="admin-recent-order"
        >
          <div>
            <strong>{order.customer.fullName}</strong>
            <span>
              {new Date(order.createdAt).toLocaleDateString("en-GB")}
            </span>
          </div>

          <div>
            <strong>QAR {order.total.toFixed(2)}</strong>
            <span>{order.orderStatus}</span>
          </div>
        </Link>
      ))}
    </div>
  )}
</section>
        <section className="admin-low-stock">
  <h2>Products Needing Restock</h2>

  {lowStockProducts.length === 0 ? (
    <p>All active products have sufficient stock.</p>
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
            {product.stock === 0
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