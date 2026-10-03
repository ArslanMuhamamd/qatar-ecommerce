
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

function ProtectedAdminRoute({ children }) {
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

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

  // Clear the admin session when logging out.
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");

    setAuthorized(false);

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

            <Link to="/admin/products">
              Products
            </Link>
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="admin-logout-btn"
        >
          Logout
        </button>
      </div>

      {/* Display the protected Admin page */}
      {children}
    </>
  );
}

export default ProtectedAdminRoute;
