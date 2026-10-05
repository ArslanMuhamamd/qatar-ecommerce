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

// We will replace these with your real customer-support details
// before pushing this change to the live website.
const SUPPORT_EMAIL = "arslanmuhammad.dev@gmail.com";
const SUPPORT_WHATSAPP = "+974 71437270";

const policyPageStyle = {
  maxWidth: "900px",
  margin: "0 auto",
  padding: "48px 20px 72px",
  lineHeight: "1.75",
};

const policyTitleStyle = {
  marginBottom: "10px",
};

const policyUpdatedStyle = {
  marginBottom: "32px",
  opacity: 0.7,
};

const policySectionStyle = {
  marginTop: "30px",
};

function PolicyLayout({ title, children }) {
  return (
    <main style={policyPageStyle}>
      <h1 style={policyTitleStyle}>{title}</h1>

      <p style={policyUpdatedStyle}>
        Last updated: October 2026
      </p>

      {children}
    </main>
  );
}

function DeliveryPolicyPage() {
  return (
    <PolicyLayout title="Delivery Policy">
      <p>
        QatarStore currently provides delivery within Qatar.
        Available delivery areas and any applicable delivery
        charges are shown during checkout before an order is
        placed.
      </p>

      <section style={policySectionStyle}>
        <h2>Delivery charges</h2>
        <p>
          Delivery charges are calculated according to the
          delivery area selected at checkout. The complete
          order total is displayed before you confirm your
          order.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Delivery details</h2>
        <p>
          Customers are responsible for providing an accurate
          name, phone number, delivery area and address. We may
          contact you to confirm delivery information before
          dispatching an order.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Delivery timing</h2>
        <p>
          Delivery timing may vary depending on the delivery
          location, product availability and other operational
          circumstances. Delivery arrangements may be confirmed
          with the customer after the order is received.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Order changes</h2>
        <p>
          If you need to change your delivery information,
          please contact us as soon as possible. Changes may not
          be possible once an order has been prepared or
          dispatched.
        </p>
      </section>
    </PolicyLayout>
  );
}

function ReturnsPolicyPage() {
  return (
    <PolicyLayout title="Returns & Refunds Policy">
      <p>
        We want customers to receive the correct products in
        good condition. If there is a problem with your order,
        please contact us as soon as possible after receiving
        it.
      </p>

      <section style={policySectionStyle}>
        <h2>Damaged or incorrect items</h2>
        <p>
          If you receive an incorrect or damaged product,
          contact us promptly with your order information and,
          where appropriate, photographs showing the issue. We
          will review the matter and explain the available
          solution.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Return eligibility</h2>
        <p>
          Return eligibility may depend on the type of product,
          its condition, whether it has been opened or used, and
          any applicable consumer-protection requirements.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Refunds</h2>
        <p>
          Where a refund is approved, we will communicate the
          refund method and any necessary next steps directly
          with the customer.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Your legal rights</h2>
        <p>
          Nothing in this policy is intended to limit any
          consumer rights that apply under the laws and
          regulations of Qatar.
        </p>
      </section>
    </PolicyLayout>
  );
}

function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Privacy Policy">
      <p>
        This Privacy Policy explains how QatarStore handles
        information provided by customers when they browse the
        website or place an order.
      </p>

      <section style={policySectionStyle}>
        <h2>Information we collect</h2>
        <p>
          When you place an order, we may collect information
          such as your name, phone number, delivery address,
          delivery area, order details and any delivery notes
          you provide.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>How we use information</h2>
        <p>
          Customer information may be used to process orders,
          arrange delivery, provide customer support, maintain
          store security and operate the website.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Service providers</h2>
        <p>
          Information may be processed using service providers
          that support the operation of our website, database,
          hosting or delivery services where necessary to
          provide the requested service.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Data security</h2>
        <p>
          We take reasonable measures to protect customer
          information. However, no internet service or data
          storage system can guarantee absolute security.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Your information</h2>
        <p>
          Customers may contact us regarding questions about
          their personal information, including requests for
          correction or other requests available under
          applicable law.
        </p>
      </section>
    </PolicyLayout>
  );
}

function TermsPage() {
  return (
    <PolicyLayout title="Terms & Conditions">
      <p>
        These terms apply when using QatarStore and placing
        orders through the website.
      </p>

      <section style={policySectionStyle}>
        <h2>Products and availability</h2>
        <p>
          We aim to display accurate product descriptions,
          prices and stock information. Product availability
          may change, and an order may be cancelled if an item
          becomes unavailable or if there is an obvious pricing
          or product-information error.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Orders</h2>
        <p>
          Customers must provide accurate contact and delivery
          information when placing an order. We may contact you
          when necessary to verify or complete an order.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Payment</h2>
        <p>
          QatarStore currently supports Cash on Delivery where
          available. Online payment options are not currently
          enabled unless they are clearly shown as available on
          the website.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Cancellations</h2>
        <p>
          An order may be cancelled when necessary because of
          stock availability, incorrect delivery information,
          operational issues or other legitimate reasons. If
          possible, customers should contact us promptly when
          requesting a cancellation.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Acceptable use</h2>
        <p>
          The website must not be used for unlawful activity,
          fraudulent orders, interference with the website or
          misuse of its services.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Applicable rights</h2>
        <p>
          These terms do not remove any rights provided to
          consumers under applicable laws and regulations in
          Qatar.
        </p>
      </section>
    </PolicyLayout>
  );
}

function ContactPage() {
  return (
    <PolicyLayout title="Contact Us">
      <p>
        Need help with an order, delivery or product? Our
        customer-support details will be listed here.
      </p>

      <section style={policySectionStyle}>
        <h2>Email</h2>

        {SUPPORT_EMAIL ? (
          <p>
            <a href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
        ) : (
          <p>
            Customer-support email will be added before public
            launch.
          </p>
        )}
      </section>

      <section style={policySectionStyle}>
        <h2>WhatsApp / Phone</h2>

        {SUPPORT_WHATSAPP ? (
  <p>
    <a
      href="https://wa.me/97471437270"
      target="_blank"
      rel="noopener noreferrer"
    >
      {SUPPORT_WHATSAPP}
    </a>
  </p>
) : (
  <p>
    Customer-support WhatsApp or phone number will be
    added before public launch.
  </p>
)}
      </section>

      <section style={policySectionStyle}>
        <h2>Order support</h2>
        <p>
          When contacting us about an existing order, please
          have your order number available so we can assist you
          more efficiently.
        </p>
      </section>
    </PolicyLayout>
  );
}

function SiteFooter() {
  const footerStyle = {
    borderTop: "1px solid #e5e5e5",
    padding: "32px 20px",
    marginTop: "40px",
  };

  const footerInnerStyle = {
    maxWidth: "1100px",
    margin: "0 auto",
  };

  const footerLinksStyle = {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px 22px",
    marginBottom: "18px",
  };

  return (
    <footer style={footerStyle}>
      <div style={footerInnerStyle}>
        <div style={footerLinksStyle}>
          <Link to="/delivery-policy">
            Delivery Policy
          </Link>

          <Link to="/returns-refunds">
            Returns & Refunds
          </Link>

          <Link to="/privacy-policy">
            Privacy Policy
          </Link>

          <Link to="/terms">
            Terms & Conditions
          </Link>

          <Link to="/contact">
            Contact Us
          </Link>
        </div>

        <p>
          © {new Date().getFullYear()} QatarStore. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
}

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

  const isAdminRoute =
    location.pathname.startsWith("/admin");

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

        {/* Store information and policy pages */}
        <Route
          path="/delivery-policy"
          element={<DeliveryPolicyPage />}
        />

        <Route
          path="/returns-refunds"
          element={<ReturnsPolicyPage />}
        />

        <Route
          path="/privacy-policy"
          element={<PrivacyPolicyPage />}
        />

        <Route
          path="/terms"
          element={<TermsPage />}
        />

        <Route
          path="/contact"
          element={<ContactPage />}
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

      {!isAdminRoute && <SiteFooter />}
    </>
  );
}

export default App;