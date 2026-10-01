import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";


function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  const [searchParams] = useSearchParams();

const productFilter = searchParams.get("filter");

const visibleProducts = products.filter((product) => {
  if (productFilter === "active") {
    return product.isActive;
  }

  if (productFilter === "low-stock") {
    return product.isActive && product.stock <= 10;
  }

  return true;
});

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const token = localStorage.getItem("adminToken");

const response = await fetch(
  "http://localhost:5000/api/products/admin/all",
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch products"
          );
        }

        setProducts(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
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
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="admin-products-page">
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

      {(productFilter === "active" ||
  productFilter === "low-stock") && (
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

      {visibleProducts.length === 0 ? (
  <p>No products found for this filter.</p>
      ) : (
        <div className="admin-products-list">
          {visibleProducts.map((product) => (
            <Link
                to={`/admin/products/${product._id}/edit`}
                className="admin-product-card"
                key={product._id}
  >


              <img
                src={
                  product.images?.[0] ||
                  "/placeholder.jpg"
                }
                alt={product.name}
              />

              <div>
                <span>Product</span>
                <strong>{product.name}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{product.category}</strong>
              </div>

              <div>
                <span>Price</span>
                <strong>
                  QAR {product.price}
                </strong>
              </div>

              <div>
                <span>Stock</span>
                <strong>{product.stock}</strong>
              </div>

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