
import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import Header from "./components/Header";
import Hero from "./components/Hero";
import Categories from "./components/Categories";
import ProductDetails from "./pages/ProductDetails";
import CategoryPage from "./pages/CategoryPage";
import { useCart } from "./context/CartContext.jsx";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import AdminOrderDetailsPage from "./pages/AdminOrderDetailsPage";
import AdminProductsPage from "./pages/AdminProductsPage";
import AdminAddProductPage from "./pages/AdminAddProductPage";
import AdminEditProductPage from "./pages/AdminEditProductPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import SearchResultsPage from "./pages/SearchResultsPage";
import AllProductsPage from "./pages/AllProductsPage";
import WishlistPage from "./pages/WishlistPage";
import { useWishlist } from "./context/WishlistContext.jsx";

// Use the API address from client/.env.local.
// The fallback keeps local development working.
const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

function App() {
  const location = useLocation();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const {
    toggleWishlist,
    isInWishlist,
  } = useWishlist();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleAddToCart = (product) => {
    const existingItem = cartItems.find(
      (item) => item._id === product._id
    );

    const quantityInCart =
      Number(existingItem?.quantity) || 0;

    const availableStock =
      Number(product.stock) || 0;

    if (
      availableStock <= 0 ||
      quantityInCart >= availableStock
    ) {
      return;
    }

    addToCart(product);
    showCartNotice("Added to Cart!");
  };

  // Fetch active products using the configurable API URL.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information received"
          );
        }

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load products"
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
  }, [location.pathname]);

  return (
    <>
      <Header />

      <Routes>
        {/* Homepage */}
        <Route
          path="/"
          element={
            <>
              <Hero />

              <Categories />

              <main>
                <section className="products-section">
                  <div className="section-heading">
                    <div>
                      <p className="section-eyebrow">
                        OUR COLLECTION
                      </p>

                      <h2>Featured Products</h2>
                    </div>

                    <Link
                      to="/products"
                      className="view-all-btn"
                    >
                      View All
                    </Link>
                  </div>

                  {loading && (
                    <p>Loading products...</p>
                  )}

                  {error && (
                    <p>{error}</p>
                  )}

                  {!loading &&
                    !error &&
                    products.length === 0 && (
                      <p>
                        No products available yet.
                      </p>
                    )}

                  <div className="product-grid">
                    {!loading &&
                      !error &&
                      products.map((product) => {
                        const existingItem =
                          cartItems.find(
                            (item) =>
                              item._id ===
                              product._id
                          );

                        const quantityInCart =
                          Number(
                            existingItem?.quantity
                          ) || 0;

                        const stock =
                          Number(product.stock) || 0;

                        const outOfStock =
                          stock <= 0;

                        const maxInCart =
                          quantityInCart >= stock;

                        return (
                          <div
                            className="product-card"
                            key={product._id}
                          >
                            <Link
                              to={`/products/${product.slug}`}
                            >
                              <div className="product-image-wrapper">
                                {product.images &&
                                product.images.length >
                                  0 ? (
                                  <img
                                    src={
                                      product.images[0]
                                    }
                                    alt={product.name}
                                    className="product-image"
                                  />
                                ) : (
                                  <div className="product-image-placeholder">
                                    Product Image
                                  </div>
                                )}
                              </div>
                            </Link>

                            <div className="product-info">
                              <p className="product-category">
                                {product.category}
                              </p>

                              <Link
                                to={`/products/${product.slug}`}
                              >
                                <h3>
                                  {product.name}
                                </h3>
                              </Link>

                              <p className="product-brand">
                                {product.brand}
                              </p>

                              <div className="product-price">
                                <strong>
                                  QAR {product.price}
                                </strong>

                                {product.compareAtPrice && (
                                  <span>
                                    QAR{" "}
                                    {
                                      product.compareAtPrice
                                    }
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                className="add-cart-btn"
                                disabled={
                                  outOfStock ||
                                  maxInCart
                                }
                                onClick={() =>
                                  handleAddToCart(
                                    product
                                  )
                                }
                              >
                                {outOfStock
                                  ? "Out of Stock"
                                  : maxInCart
                                    ? "Max in Cart"
                                    : "Add to Cart"}
                              </button>

                              <button
                                type="button"
                                className={`wishlist-toggle-btn ${
                                  isInWishlist(
                                    product._id
                                  )
                                    ? "is-saved"
                                    : ""
                                }`}
                                aria-pressed={isInWishlist(
                                  product._id
                                )}
                                onClick={() =>
                                  toggleWishlist(
                                    product
                                  )
                                }
                              >
                                {isInWishlist(
                                  product._id
                                )
                                  ? "♥ Remove from Wishlist"
                                  : "♡ Add to Wishlist"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </section>
              </main>
            </>
          }
        />

        {/* Customer pages */}
        <Route
          path="/products/:slug"
          element={<ProductDetails />}
        />

        <Route
          path="/category/:category"
          element={<CategoryPage />}
        />

        <Route
          path="/cart"
          element={<CartPage />}
        />

        <Route
          path="/checkout"
          element={<CheckoutPage />}
        />

        <Route
          path="/order-success/:orderId"
          element={<OrderSuccessPage />}
        />

        <Route
          path="/search"
          element={<SearchResultsPage />}
        />

        <Route
          path="/products"
          element={<AllProductsPage />}
        />

        <Route
          path="/wishlist"
          element={<WishlistPage />}
        />

        {/* Admin login */}
        <Route
          path="/admin/login"
          element={<AdminLoginPage />}
        />

        {/* Admin orders */}
        <Route
          path="/admin/orders"
          element={
            <ProtectedAdminRoute>
              <AdminOrdersPage />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/orders/:orderId"
          element={
            <ProtectedAdminRoute>
              <AdminOrderDetailsPage />
            </ProtectedAdminRoute>
          }
        />

        {/* Admin products */}
        <Route
          path="/admin/products"
          element={
            <ProtectedAdminRoute>
              <AdminProductsPage />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/products/new"
          element={
            <ProtectedAdminRoute>
              <AdminAddProductPage />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/products/:productId/edit"
          element={
            <ProtectedAdminRoute>
              <AdminEditProductPage />
            </ProtectedAdminRoute>
          }
        />

        {/* Admin dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminDashboardPage />
            </ProtectedAdminRoute>
          }
        />
      </Routes>
    </>
  );
}

export default App;
