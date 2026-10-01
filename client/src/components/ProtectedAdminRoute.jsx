import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

function ProtectedAdminRoute({ children }) {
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

  return children;
}

export default ProtectedAdminRoute;