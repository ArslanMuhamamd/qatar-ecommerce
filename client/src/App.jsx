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


function App() {

  const location = useLocation()

 const {
  addToCart,
  cartItems,
  showCartNotice,
} = useCart();

  const { toggleWishlist, isInWishlist } = useWishlist();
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

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();
        setProducts(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [location.pathname]);

  return (
    <>
      <Header />

      <Routes>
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

                    <Link to="/products" className="view-all-btn">
                      View All
                    </Link>
                  </div>

                  {loading && <p>Loading products...</p>}

                  {error && <p>{error}</p>}

                  {!loading &&
                    !error &&
                    products.length === 0 && (
                      <p>No products available yet.</p>
                    )}

                  <div className="product-grid">
                    {products.map((product) => (
                      <div
                        className="product-card"
                        key={product._id}
                      >
                        <Link
                          to={`/products/${product.slug}`}
                        >
                          <div className="product-image-wrapper">
                            {product.images &&
                            product.images.length > 0 ? (
                              <img
                                src={product.images[0]}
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
                            <h3>{product.name}</h3>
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
                                QAR {product.compareAtPrice}
                              </span>
                            )}
                          </div>

                          <button
                type="button"
                className="add-cart-btn"
                disabled={
                  Number(product.stock) <= 0 ||
                  (cartItems.find(
                    (item) => item._id === product._id
                  )?.quantity || 0) >= Number(product.stock)
                }
                onClick={() => handleAddToCart(product)}
              >
                {Number(product.stock) <= 0
                  ? "Out of Stock"
                  : (cartItems.find(
                      (item) => item._id === product._id
                    )?.quantity || 0) >= Number(product.stock)
                    ? "Max in Cart"
                    : "Add to Cart"}

                    

              </button>



        <button
          type="button"
          className={`wishlist-toggle-btn ${
            isInWishlist(product._id) ? "is-saved" : ""
          }`}
          aria-pressed={isInWishlist(product._id)}
          onClick={() => toggleWishlist(product)}
        >
          {isInWishlist(product._id)
            ? "♥ Remove from Wishlist"
            : "♡ Add to Wishlist"}
        </button>


                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </main>
            </>
          }
        />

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
  path="/admin/login"
  element={<AdminLoginPage />}
/>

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

<Route
  path="/admin"
  element={
    <ProtectedAdminRoute>
      <AdminDashboardPage />
    </ProtectedAdminRoute>
  }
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

      </Routes>
    </>
  );
}

export default App;