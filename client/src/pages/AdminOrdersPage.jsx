import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";




function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();

const showPendingOnly =
  searchParams.get("status") === "pending";

const visibleOrders = showPendingOnly
  ? orders.filter(
      (order) => order.orderStatus === "pending"
    )
  : orders;

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        const response = await fetch(
        "http://localhost:5000/api/orders",
        {
      headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch orders"
          );
        }

        setOrders(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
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
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="admin-orders-page">
      <div className="admin-orders-heading">
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Orders</h1>

        <p>
          {visibleOrders.length} order
          {visibleOrders.length === 1 ? "" : "s"} found
        </p>
      </div>

      {showPendingOnly && (
  <div className="admin-filter-bar">
    <span>Showing: Pending Orders</span>
    <Link to="/admin/orders">Show All Orders</Link>
  </div>
)}

      {orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        <div className="admin-orders-list">
          {visibleOrders.map((order) => (
        <Link
            to={`/admin/orders/${order._id}`}
            className="admin-order-card"
            key={order._id}
  >
            
              <div>
                <span>Order ID</span>
                <strong>{order._id}</strong>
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
                  QAR {order.total}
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