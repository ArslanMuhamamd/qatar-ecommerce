
import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
} from "react-router-dom";

import "./AdminShell.css";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const NOTIFICATION_REFRESH_INTERVAL = 30000;

function ProtectedAdminRoute({ children }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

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
    <div className="ms-admin-shell">
      <aside className="ms-rail" aria-label="Store management">
        <div className="ms-rail-top">
          <Link to="/admin" className="ms-rail-brand" onClick={() => setMenuOpen(false)}>
            MARSA <small>SELECT</small>
          </Link>
          <Link className="ms-rail-bell" to="/admin/orders?status=pending"
            onClick={() => setMenuOpen(false)}
            aria-label={pendingOrderCount === null ? "Checking pending orders" : `${pendingOrderCount} pending orders`}
            title="Pending orders">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 10a7 7 0 0 1 14 0c0 4 2 6 2 7H3c0-1 2-3 2-7ZM10 20q2 3 4 0"/>
            </svg>
            {pendingOrderCount > 0 && <span>{pendingOrderCount > 99 ? "99+" : pendingOrderCount}</span>}
          </Link>
          <button type="button" className="ms-rail-toggle" aria-controls="ms-admin-menu"
            aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
        <div id="ms-admin-menu" data-open={menuOpen}>
          <nav aria-label="Admin">
            {[
              ["/admin", "Dashboard", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
              ["/admin/orders", "Orders", "M4 7h16l1 14H3zM8 9V6a4 4 0 0 1 8 0v3"],
              ["/admin/deliveries", "Deliveries", "M2 17V5h12v12H8m6-9h4l4 5v4h-2m-6 0h2M4 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0m12 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0"],
              ["/admin/customers", "Customers", "M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M17 4a4 4 0 0 1 0 8M19 14q3 1 3 6"],
              ["/admin/occasions", "Occasions", "M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8Q2 8 6 3q4-2 6 5Zm0 0q10 0 6-5-4-2-6 5Z"],
              ["/admin/social", "Social media", "M8 12l8-6M8 12l8 6M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
              ["/admin/products", "Products", "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"],
              ["/admin/reviews", "Reviews", "M12 2l3 6.5 7 1-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-1z"],
              ["/admin/campaigns", "Campaigns", "M3 9h5l12-5v16L8 15H3zM8 9v6M5 15l2 6h4l-2-5M22 10v4"],
              ["/admin/coupons", "Coupons", "M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 5v3m0 3v2m0 3v3"],
            ].map(([url, label, path]) => (
              <NavLink key={url} to={url} end={url === "/admin"} onClick={() => setMenuOpen(false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ms-rail-actions">
            <Link to="/">View storefront ↗</Link>
            <button type="button" onClick={handleLogout}>Log out</button>
          </div>
        </div>
      </aside>
      <div className="ms-admin-content">{children}</div>
    </div>
  );
}

export default ProtectedAdminRoute;
