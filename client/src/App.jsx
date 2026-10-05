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
        QatarStore currently provides delivery across Qatar.
        Available delivery charges are shown during checkout
        before an order is placed.
      </p>

      <section style={policySectionStyle}>
        <h2>Delivery time</h2>
        <p>
          Orders are normally delivered within 1–2 days.
          Delivery times may vary depending on product
          availability, delivery location and other operational
          circumstances.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Delivery charges</h2>
        <p>
          Delivery within Doha is currently free of charge.
          Delivery charges may change in the future, and the
          applicable fee shown at checkout will apply to the
          order.
        </p>

        <p>
          For other areas in Qatar, the applicable delivery fee
          is calculated and displayed during checkout before
          the order is confirmed.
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
        We want every QatarStore order to arrive correctly and
        in good condition. The following policy applies in
        addition to any rights available to customers under
        applicable consumer-protection laws in Qatar.
      </p>

      <section style={policySectionStyle}>
        <h2>7-day return period</h2>
        <p>
          For eligible non-perishable products, customers may
          request a return within 7 days of delivery.
        </p>

        <p>
          To qualify for a change-of-mind return, the product
          must be unused, unopened, in its original condition
          and, where applicable, in its original packaging.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Perfumes and sealed products</h2>
        <p>
          Perfumes, cosmetics and other sealed products may be
          returned for a change of mind only if they remain
          unopened, unused and in their original condition.
        </p>

        <p>
          Once a seal has been broken or the product has been
          used, we normally cannot accept a change-of-mind
          return.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Flowers and perishable products</h2>
        <p>
          Flowers, fresh products, perishable goods and
          customized arrangements are normally not eligible for
          change-of-mind returns because of their nature.
        </p>

        <p>
          This does not affect your rights if the item arrives
          damaged, defective, incorrect or materially different
          from what was ordered.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Damaged, defective or incorrect items</h2>
        <p>
          If an item arrives damaged, defective or incorrect,
          please contact us as soon as possible. Where
          reasonably possible, we recommend contacting us
          within 24 hours of delivery and providing your order
          number and clear photographs of the issue.
        </p>

        <p>
          After reviewing the issue, we may provide an
          appropriate replacement, exchange, refund or other
          remedy in accordance with the circumstances and
          applicable law.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Return condition</h2>
        <p>
          Products returned for reasons other than a defect or
          error must be in a resalable condition. We may decline
          a change-of-mind return where a product has been used,
          damaged after delivery, altered or returned without
          its original packaging where that packaging is
          necessary to resell the item.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Refunds</h2>
        <p>
          Once a return or refund request has been reviewed and
          approved, we will agree the appropriate refund method
          with the customer. For Cash on Delivery orders, the
          refund may be arranged by an appropriate cash or
          electronic transfer method.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>How to request a return</h2>
        <p>
          Contact QatarStore using the email or WhatsApp details
          shown on our Contact page. Please provide your order
          number and a brief explanation of the reason for the
          return.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Consumer rights</h2>
        <p>
          Nothing in this policy is intended to exclude or limit
          any rights or remedies available to consumers under
          the laws and regulations of Qatar.
        </p>
      </section>
    </PolicyLayout>
  );
}

function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Privacy Policy">
      <p>
        This Privacy Policy explains how QatarStore collects,
        uses and protects information when customers browse our
        website, contact us or place an order.
      </p>

      <section style={policySectionStyle}>
        <h2>Information we collect</h2>
        <p>
          When you place an order, we may collect information
          including your name, phone number, delivery address,
          delivery area, order details and any delivery notes
          you choose to provide.
        </p>

        <p>
          If you contact us by email, WhatsApp or another
          support channel, we may also receive the information
          you provide as part of that communication.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>How we use your information</h2>
        <p>
          We may use customer information to:
        </p>

        <ul>
          <li>Process and manage orders.</li>
          <li>Arrange and complete deliveries.</li>
          <li>Contact customers about their orders.</li>
          <li>Provide customer support.</li>
          <li>Handle returns, refunds or complaints.</li>
          <li>
            Maintain the security and proper operation of the
            website.
          </li>
          <li>
            Meet applicable legal or regulatory obligations.
          </li>
        </ul>
      </section>

      <section style={policySectionStyle}>
        <h2>Payment information</h2>
        <p>
          QatarStore currently offers Cash on Delivery. Online
          card payments are not currently enabled, and we do
          not ask customers to enter card details through the
          website.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Sharing of information</h2>
        <p>
          We do not sell customer personal information.
        </p>

        <p>
          We may share information where reasonably necessary
          with service providers involved in operating the
          website, storing information, processing orders,
          providing technical services or completing
          deliveries.
        </p>

        <p>
          We may also disclose information where required by
          applicable law or a lawful request from an
          appropriate authority.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Data retention</h2>
        <p>
          We may retain order and customer information for as
          long as reasonably necessary to operate the store,
          provide customer support, maintain business records
          and meet applicable legal or regulatory
          requirements.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Data security</h2>
        <p>
          We use reasonable technical and organizational
          measures to protect customer information. However,
          no internet service, transmission method or storage
          system can guarantee absolute security.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Your information</h2>
        <p>
          If you believe information you provided to us is
          incorrect, or if you have a question or request
          concerning your personal information, please contact
          us using the details on our Contact page.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Third-party services</h2>
        <p>
          QatarStore uses third-party technology and hosting
          services to operate the website and store business
          data. Those services may process information as
          necessary to provide their services to us.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Changes to this policy</h2>
        <p>
          We may update this Privacy Policy when our services,
          technology or legal requirements change. The latest
          version will be published on this page.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Contact us</h2>
        <p>
          For privacy-related questions, contact QatarStore
          through the email or WhatsApp details shown on our
          Contact page.
        </p>
      </section>
    </PolicyLayout>
  );
}

function TermsPage() {
  return (
    <PolicyLayout title="Terms & Conditions">
      <p>
        These Terms & Conditions apply to the use of QatarStore
        and to orders placed through our website. By using the
        website or placing an order, you agree to these terms.
      </p>

      <section style={policySectionStyle}>
        <h2>Products and information</h2>
        <p>
          We aim to provide accurate product descriptions,
          images, prices and stock information. Product colours
          and appearance may vary slightly depending on the
          device or screen used to view the website.
        </p>

        <p>
          We may correct an obvious error in a product
          description, price or other information when
          necessary.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Product availability</h2>
        <p>
          All products are subject to availability. Although
          our website tracks stock levels, an item may become
          unavailable before an order can be completed or
          fulfilled.
        </p>

        <p>
          If an ordered product is unavailable, we may contact
          the customer to discuss an alternative or cancel the
          affected item or order.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Placing an order</h2>
        <p>
          Customers must provide accurate and complete
          information when placing an order, including their
          name, phone number, delivery area and delivery
          address.
        </p>

        <p>
          After an order is submitted, QatarStore may contact
          the customer when necessary to confirm the order,
          delivery details or other relevant information.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Prices</h2>
        <p>
          Product prices are displayed in Qatari Riyals (QAR).
          Any applicable delivery fee is shown during checkout
          before the customer confirms the order.
        </p>

        <p>
          Prices and delivery charges may be updated from time
          to time. The amounts displayed at checkout when the
          order is placed will apply to that order, subject to
          the correction of any obvious pricing error.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Payment</h2>
        <p>
          QatarStore currently accepts Cash on Delivery where
          available.
        </p>

        <p>
          Online card payments are not currently enabled.
          Customers should not provide payment-card details by
          email, WhatsApp, delivery notes or other website
          fields.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Delivery</h2>
        <p>
          QatarStore provides delivery across Qatar. Delivery
          times and charges are described in our Delivery
          Policy and are subject to the delivery information
          provided by the customer.
        </p>

        <p>
          Customers are responsible for ensuring that someone
          can receive the order at the provided delivery
          address.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Order cancellation</h2>
        <p>
          If you need to cancel an order, please contact us as
          soon as possible. We will try to accommodate the
          request, but cancellation may not always be possible
          once an order has been prepared or dispatched.
        </p>

        <p>
          QatarStore may also cancel an order where reasonably
          necessary because of stock availability, incorrect
          information, suspected fraudulent activity,
          operational difficulties or an obvious pricing or
          product-information error.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Returns and refunds</h2>
        <p>
          Returns and refunds are handled according to our
          Returns & Refunds Policy. Some products, including
          certain opened, perishable or customized items, may
          have different return conditions because of their
          nature.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Website use</h2>
        <p>
          You must not misuse the website, attempt unauthorized
          access, interfere with its operation, submit
          fraudulent orders or use the website for unlawful
          purposes.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Website availability</h2>
        <p>
          We aim to keep QatarStore available and functioning
          correctly, but we cannot guarantee that the website
          will always operate without interruption or technical
          problems.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Changes to these terms</h2>
        <p>
          We may update these Terms & Conditions when our
          products, services, policies or operating
          requirements change. The latest version will be
          published on this page.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Applicable law</h2>
        <p>
          These Terms & Conditions are intended to operate in
          accordance with the applicable laws and regulations
          of the State of Qatar. Nothing in these terms is
          intended to limit rights provided to consumers under
          applicable law.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Contact us</h2>
        <p>
          If you have questions about these terms or an order,
          contact QatarStore using the email or WhatsApp
          details available on our Contact page.
        </p>
      </section>
    </PolicyLayout>
  );
}

function ContactPage() {
  const whatsappMessage = encodeURIComponent(
    "Hello QatarStore, I need help with my order."
  );

  return (
    <PolicyLayout title="Contact Us">
      <p>
        Need help with an order, delivery or product? You can
        contact QatarStore by email or WhatsApp using the
        details below.
      </p>

      <section style={policySectionStyle}>
        <h2>Email</h2>

        <p>
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>

        <p>
          Please include your order number when contacting us
          about an existing order.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>WhatsApp / Phone</h2>

        <p>
          <a
            href={`https://wa.me/97471437270?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {SUPPORT_WHATSAPP}
          </a>
        </p>

        <p>
          Click the number above to start a WhatsApp
          conversation with QatarStore.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Order support</h2>

        <p>
          When contacting us about an existing order, please
          have your order number available so we can assist you
          more efficiently.
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>Response times</h2>

        <p>
          We aim to respond to customer-support messages as
          soon as reasonably possible. Response times may vary
          during busy periods.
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

function NotFoundPage() {
  return (
    <main
      style={{
        maxWidth: "800px",
        margin: "0 auto",
        padding: "80px 20px",
        textAlign: "center",
      }}
    >
      <p
        style={{
          fontSize: "14px",
          fontWeight: "600",
          letterSpacing: "0.12em",
          marginBottom: "12px",
        }}
      >
        404
      </p>

      <h1>Page Not Found</h1>

      <p
        style={{
          margin: "18px auto 28px",
          maxWidth: "520px",
          lineHeight: "1.7",
        }}
      >
        Sorry, the page you are looking for does not exist or
        may have been moved.
      </p>

      <Link
        to="/"
        className="view-all-btn"
      >
        Back to Home
      </Link>
    </main>
  );
}

function App() {
  const location = useLocation();

    // Scroll to the top whenever the customer opens a new page.
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, [location.pathname]);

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

        {/* Page not found */}
        <Route
          path="*"
          element={<NotFoundPage />}
        />

      </Routes>

      {!isAdminRoute && <SiteFooter />}
    </>
  );
}

export default App;