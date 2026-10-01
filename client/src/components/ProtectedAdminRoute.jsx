import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

function ProtectedAdminRoute({ children }) {
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const verifyAdmin = async () => {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        setAuthorized(false);
        setChecking(false);
        return;
      }

      try {
        const response = await fetch(
          "http://localhost:5000/api/admin/auth/me",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unauthorized");
        }

        setAuthorized(true);
      } catch {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");

        setAuthorized(false);
      } finally {
        setChecking(false);
      }
    };

    verifyAdmin();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");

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

      {children}
    </>
  );
}

export default ProtectedAdminRoute;