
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

function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();
  const productFilter = searchParams.get("filter");

  // Preserve the existing Admin Products filters.
  const visibleProducts = products.filter((product) => {
    if (productFilter === "active") {
      return product.isActive;
    }

    if (productFilter === "low-stock") {
      return (
        product.isActive &&
        Number(product.stock) <= 10
      );
    }

    return true;
  });

  // Load all products, including inactive products,
  // using the protected Admin API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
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
          `${API_URL}/api/products/admin/all`,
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
            data.message ||
              "Failed to fetch products"
          );
        }

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information received."
          );
        }

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load products."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      controller.abort();
    };
  }, []);

  if (loading) {
    return (
      <main className="admin-products-page">
        <h1>Products</h1>

        <p>Loading products...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="admin-products-page">
        <h1>Products</h1>

        <p role="alert">{error}</p>
      </main>
    );
  }

  const filterIsActive =
    productFilter === "active" ||
    productFilter === "low-stock";

  return (
    <main className="admin-products-page">
      {/* Page heading */}
      <div className="admin-products-heading">
        <div>
          <p className="section-eyebrow">
            ADMIN
          </p>

          <h1>Products</h1>

          <p>
            {products.length} product
            {products.length === 1 ? "" : "s"} found
          </p>
        </div>

        <Link
          to="/admin/products/new"
          className="admin-add-product-btn"
        >
          Add Product
        </Link>
      </div>

      {/* Active Products and Low Stock filters */}
      {filterIsActive && (
        <div className="admin-filter-bar">
          <span>
            Showing:{" "}
            {productFilter === "active"
              ? "Active Products"
              : "Low Stock Products"}
          </span>

          <Link to="/admin/products">
            Show All Products
          </Link>
        </div>
      )}

      {/* Empty product list */}
      {visibleProducts.length === 0 ? (
        <p>
          {filterIsActive
            ? "No products found for this filter."
            : "No products found."}
        </p>
      ) : (
        /* Product list */
        <div className="admin-products-list">
          {visibleProducts.map((product) => (
            <Link
              to={`/admin/products/${product._id}/edit`}
              className="admin-product-card"
              key={product._id}
            >
              {/* Product image */}
              <img
                src={
                  product.images?.[0] ||
                  "/placeholder.jpg"
                }
                alt={product.name}
              />

              {/* Product name */}
              <div>
                <span>Product</span>

                <strong>
                  {product.name}
                </strong>
              </div>

              {/* Category */}
              <div>
                <span>Category</span>

                <strong>
                  {product.category}
                </strong>
              </div>

              {/* Price */}
              <div>
                <span>Price</span>

                <strong>
                  QAR{" "}
                  {Number(product.price).toFixed(2)}
                </strong>
              </div>

              {/* Stock */}
              <div>
                <span>Stock</span>

                <strong>
                  {product.stock}
                </strong>
              </div>

              {/* Active or inactive status */}
              <div>
                <span>Status</span>

                <strong>
                  {product.isActive
                    ? "Active"
                    : "Inactive"}
                </strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

export default AdminProductsPage;
