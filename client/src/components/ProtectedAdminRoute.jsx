
import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const NOTIFICATION_REFRESH_INTERVAL = 30000;

function ProtectedAdminRoute({ children }) {
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [connectionError, setConnectionError] =
    useState("");
  const [retryKey, setRetryKey] = useState(0);

  // Pending orders shown in the notification bell.
  const [
    pendingOrderCount,
    setPendingOrderCount,
  ] = useState(null);

  // Verify the admin token before displaying protected pages.
  useEffect(() => {
    const controller = new AbortController();

    const verifyAdmin = async () => {
      setChecking(true);
      setConnectionError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        setAuthorized(false);
        setChecking(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/admin/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        // Expired or invalid admin credentials.
        if (
          response.status === 401 ||
          response.status === 403
        ) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminUser");

          setAuthorized(false);
          return;
        }

        if (!response.ok) {
          throw new Error(
            "Could not verify admin access."
          );
        }

        if (!controller.signal.aborted) {
          setAuthorized(true);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          // A network error should not delete a valid token.
          setAuthorized(false);
          setConnectionError(
            error.message ||
              "Could not connect to the backend."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setChecking(false);
        }
      }
    };

    verifyAdmin();

    return () => {
      controller.abort();
    };
  }, [retryKey]);

  // Check pending orders automatically while an admin page is open.
  useEffect(() => {
    if (!authorized) {
      setPendingOrderCount(null);
      return;
    }

    const controller = new AbortController();
    let requestInProgress = false;

    const fetchPendingOrders = async () => {
      if (
        requestInProgress ||
        controller.signal.aborted
      ) {
        return;
      }

      requestInProgress = true;

      try {
        const token = localStorage.getItem("adminToken");

        if (!token) {
          setPendingOrderCount(null);
          return;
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

        if (!response.ok) {
          // Keep the previous count if a refresh fails.
          return;
        }

        const ordersData = await response.json();

        if (!Array.isArray(ordersData)) {
          return;
        }

        const count = ordersData.filter(
          (order) =>
            order.orderStatus === "pending"
        ).length;

        if (!controller.signal.aborted) {
          setPendingOrderCount(count);
        }
      } catch (error) {
        // Temporary connection errors should not
        // interrupt the Admin Panel.
        if (!controller.signal.aborted) {
          console.warn(
            "Could not refresh pending order notifications:",
            error.message
          );
        }
      } finally {
        requestInProgress = false;
      }
    };

    // Check immediately when the page opens.
    fetchPendingOrders();

    // Then check every 30 seconds.
    const intervalId = setInterval(
      fetchPendingOrders,
      NOTIFICATION_REFRESH_INTERVAL
    );

    return () => {
      clearInterval(intervalId);
      controller.abort();
    };
  }, [authorized]);

  // Clear the admin session when logging out.
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");

    setAuthorized(false);
    setPendingOrderCount(null);

    navigate("/admin/login", {
      replace: true,
    });
  };

  if (checking) {
    return (
      <main className="admin-orders-page">
        <p>Checking admin access...</p>
      </main>
    );
  }

  // Allow retrying when the backend is temporarily unavailable.
  if (connectionError) {
    return (
      <main className="admin-orders-page">
        <h1>Admin connection error</h1>

        <p role="alert">{connectionError}</p>

        <button
          type="button"
          className="admin-login-btn"
          onClick={() =>
            setRetryKey((current) => current + 1)
          }
        >
          Try Again
        </button>
      </main>
    );
  }

  // Redirect visitors without a valid admin token.
  if (!authorized) {
    return (
      <Navigate
        to="/admin/login"
        replace
      />
    );
  }

  return (
    <>
      {/* Admin navigation toolbar */}
      <div className="admin-toolbar-inner">
        <div className="admin-toolbar-left">
          <strong>Admin Panel</strong>


        <nav className="admin-toolbar-nav">
          <Link to="/admin">
            Dashboard
          </Link>

          <Link to="/admin/orders">
            Orders
          </Link>

          <Link to="/admin/reviews">
            ⭐ Reviews
          </Link>

          <Link to="/admin/coupons">
            🎟️ Coupons
          </Link>

          <Link to="/admin/products">
            Products
          </Link>
        </nav>

        </div>

        {/* Notification bell and logout */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <Link
            to="/admin/orders?status=pending"
            aria-label={
              pendingOrderCount === null
                ? "Pending orders, checking"
                : `${pendingOrderCount} pending ${
                    pendingOrderCount === 1
                      ? "order"
                      : "orders"
                  }`
            }
            title={
              pendingOrderCount === null
                ? "Checking pending orders..."
                : `${pendingOrderCount} pending orders`
            }
            style={{
              position: "relative",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              textDecoration: "none",
              color: "inherit",
              flexShrink: 0,
              fontSize: "24px",
            }}
          >
            <span aria-hidden="true">🔔</span>

            {pendingOrderCount > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-4px",
                  right: "-6px",
                  backgroundColor: "#dc2626",
                  color: "#ffffff",
                  borderRadius: "999px",
                  minWidth: "20px",
                  height: "20px",
                  padding: "0 5px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "11px",
                  fontWeight: "700",
                  lineHeight: 1,
                }}
              >
                {pendingOrderCount > 99
                  ? "99+"
                  : pendingOrderCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="admin-logout-btn"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Display the protected Admin page */}
      {children}
    </>
  );
}

export default ProtectedAdminRoute;
