
import { useOccasions } from "../useOccasions.js";
import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";

import "./AdminInventory.css";

const price = amount => `QAR ${Number(amount).toFixed(2)}`;
const categoryLabel = value => String(value || "Uncategorized").replace(/[-_]/g, " ");
const filters = [
  ["", "All products", () => true],
  ["active", "Active", product => product.isActive],
  ["inactive", "Inactive", product => !product.isActive],
  ["featured", "Featured", product => product.isFeatured],
  // Match the dashboard's restock list, including sold-out items.
  ["low-stock", "Restock (0–5)", product => product.isActive && Number(product.stock) <= 5],
  ["out-of-stock", "Out of stock", product => product.isActive && Number(product.stock) <= 0],
];

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function AdminProductsPage() {
  const occasions = useOccasions(true);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const category = params.get("category") || "";
  const [scope, , matchesScope] = filters.find(([key]) => key === params.get("filter")) || filters[0];
  const change = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const categories = [...new Set(products.map(item => item.category).filter(Boolean))].sort();
  const term = query.trim().toLowerCase();
  const matches = products.filter(item =>
    (!category || item.category === category) &&
    [item.name, item.nameAr, item.brand,
      ...occasions.filter(([id]) => item.occasions?.includes(id)).flatMap(([,en,ar]) => [en,ar])].some(value =>
      String(value || "").toLowerCase().includes(term)
    )
  );
  const visibleProducts = matches.filter(matchesScope);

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

  return (
    <main className="ms-inventory">
      <div className="mi-heading">
        <div><small>MARSA SELECT / ADMIN</small><h1>Products</h1></div>
        <Link to="/admin/products/new">+ Add product</Link>
      </div>

      <div className="mi-tools">
        <label>Find a product
          <input type="search" value={query} placeholder="Name, brand or occasion"
            onChange={event => change("q", event.target.value)} />
        </label>
        <label>Category
          <select value={category} onChange={event => change("category", event.target.value)}>
            <option value="">All categories</option>
            {categories.map(value => <option key={value} value={value}>{categoryLabel(value)}</option>)}
          </select>
        </label>
        <button type="button" disabled={!query && !category && !scope}
          onClick={() => setParams({}, { replace: true })}>Reset</button>
        <div role="group" aria-label="Product filters" className="mi-tabs">
          {filters.map(([key, label, predicate]) => (
            <button type="button" key={key} aria-pressed={scope === key}
              onClick={() => change("filter", key)}>
              {label} <span>{matches.filter(predicate).length}</span>
            </button>
          ))}
        </div>
      </div>

      <p role="status">{visibleProducts.length} of {products.length} products · Restock and out-of-stock filters include active products only.</p>
      {!visibleProducts.length && <p className="mi-empty">
        {products.length ? "No matches. Try another search or reset the filters." : "Add your first product to start the catalog."}
      </p>}
      {visibleProducts.map(product => {
        const stock = Number(product.stock);
        const soldOut = stock <= 0;
        const sale = Number(product.compareAtPrice) > Number(product.price);
        return (
          <Link className="mi-row" key={product._id} to={`/admin/products/${product._id}/edit`}>
            <div className="mi-product">
              <div className="mi-thumb" aria-hidden="true">
                <span>—</span>
                {product.images?.[0] && <img src={product.images[0]} alt="" loading="lazy"
                  onError={event => { event.currentTarget.hidden = true; }} />}
              </div>
              <div>
                <small>{categoryLabel(product.category)}</small>
                <strong dir="auto">{product.name}</strong>
                {product.brand && <div className="mi-brand">{product.brand}</div>}
              </div>
            </div>
            <div><small>Price</small>
              <strong>{price(product.price)}</strong>
              {sale && <del>{price(product.compareAtPrice)}</del>}
            </div>
            <div><small>Stock</small>
              <span className="mi-badge" data-tone={soldOut ? "red" : stock <= 5 ? "gold" : "green"}>
                {soldOut ? "Out of stock" : stock <= 5 ? `Low · ${stock} left` : `${stock} in stock`}
              </span>
            </div>
            <div className="mi-visibility"><small>Status</small>
              <span className="mi-badge" data-tone={product.isActive ? "green" : "gray"}>
                {product.isActive ? "Active" : "Inactive"}
              </span>
              {product.isFeatured && <span className="mi-featured">Featured</span>}
            </div>
            <span className="mi-edit">Edit →</span>
          </Link>
        );
      })}
    </main>
  );
}

export default AdminProductsPage;
