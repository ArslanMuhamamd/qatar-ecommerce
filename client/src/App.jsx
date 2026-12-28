import { lazy, Suspense, useEffect, useState } from "react";
import {
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useTranslation } from "react-i18next";

import "./Featured.css";
import OccasionShelf from "./components/OccasionShelf.jsx";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Categories from "./components/Categories";
import { useCart } from "./context/CartContext.jsx";
import { useWishlist } from "./context/WishlistContext.jsx";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import ProductRatingSummary from "./components/ProductRatingSummary.jsx";
import { OfferInvite, OfferLink, OfferNotice } from "./components/OfferInvite";
import FollowUs from "./components/FollowUs";

// Load secondary storefront pages only when needed.
const ProductDetails = lazy(() =>
  import("./pages/ProductDetails")
);

const CategoryPage = lazy(() =>
  import("./pages/CategoryPage")
);

const CartPage = lazy(() =>
  import("./pages/CartPage")
);

const CheckoutPage = lazy(() =>
  import("./pages/CheckoutPage")
);

const OrderSuccessPage = lazy(() =>
  import("./pages/OrderSuccessPage")
);

const TrackOrderPage = lazy(() =>
  import("./pages/TrackOrderPage")
);

const SearchResultsPage = lazy(() =>
  import("./pages/SearchResultsPage")
);

const AllProductsPage = lazy(() =>
  import("./pages/AllProductsPage")
);

const WishlistPage = lazy(() =>
  import("./pages/WishlistPage")
);

// Keep admin page code out of the initial storefront bundle.
const AdminLoginPage = lazy(() =>
  import("./pages/AdminLoginPage")
);

const AdminDashboardPage = lazy(() =>
  import("./pages/AdminDashboardPage")
);

const AdminOrdersPage = lazy(() =>
  import("./pages/AdminOrdersPage")
);

const AdminDeliveriesPage = lazy(() =>
  import("./pages/AdminDeliveriesPage")
);

const AdminCustomersPage = lazy(() =>
  import("./pages/AdminCustomersPage")
);

const AdminCampaignsPage = lazy(() =>
  import("./pages/AdminCampaignsPage")
);

const AdminOrderDetailsPage = lazy(() =>
  import("./pages/AdminOrderDetailsPage")
);

const AdminOccasionsPage = lazy(() => import("./pages/AdminOccasionsPage.jsx"));
const AdminProductsPage = lazy(() =>
  import("./pages/AdminProductsPage")
);

const AdminAddProductPage = lazy(() =>
  import("./pages/AdminAddProductPage")
);

const AdminEditProductPage = lazy(() =>
  import("./pages/AdminEditProductPage")
);

const AdminReviewsPage = lazy(() =>
  import("./pages/AdminReviewsPage")
);

const AdminCouponsPage = lazy(() =>
  import("./pages/AdminCouponsPage.jsx")
);

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const SUPPORT_EMAIL =
  "arslanmuhammad.dev@gmail.com";

const SUPPORT_WHATSAPP =
  "+974 71437270";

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
  const { t } = useTranslation();

  return (
    <main style={policyPageStyle}>
      <h1 style={policyTitleStyle}>
        {title}
      </h1>

      <p style={policyUpdatedStyle}>
        {t("policies.lastUpdated")}
      </p>

      {children}
    </main>
  );
}

function DeliveryPolicyPage() {
  const { t } = useTranslation();

  return (
    <PolicyLayout
      title={t("policies.delivery.title")}
    >
      <p>
        {t("policies.delivery.intro")}
      </p>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.delivery.timeTitle")}
        </h2>
        <p>
          {t("policies.delivery.timeText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.delivery.chargesTitle")}
        </h2>
        <p>
          {t("policies.delivery.dohaText")}
        </p>
        <p>
          {t("policies.delivery.otherAreasText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.delivery.detailsTitle")}
        </h2>
        <p>
          {t("policies.delivery.detailsText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.delivery.changesTitle")}
        </h2>
        <p>
          {t("policies.delivery.changesText")}
        </p>
      </section>
    </PolicyLayout>
  );
}

function ReturnsPolicyPage() {
  const { t } = useTranslation();

  return (
    <PolicyLayout
      title={t("policies.returns.title")}
    >
      <p>{t("policies.returns.intro")}</p>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.periodTitle")}
        </h2>
        <p>
          {t("policies.returns.periodText")}
        </p>
        <p>
          {t("policies.returns.conditionText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.sealedTitle")}
        </h2>
        <p>
          {t("policies.returns.sealedText1")}
        </p>
        <p>
          {t("policies.returns.sealedText2")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.perishableTitle")}
        </h2>
        <p>
          {t("policies.returns.perishableText1")}
        </p>
        <p>
          {t("policies.returns.perishableText2")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.damagedTitle")}
        </h2>
        <p>
          {t("policies.returns.damagedText1")}
        </p>
        <p>
          {t("policies.returns.damagedText2")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t(
            "policies.returns.returnConditionTitle"
          )}
        </h2>
        <p>
          {t(
            "policies.returns.returnConditionText"
          )}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.refundsTitle")}
        </h2>
        <p>
          {t("policies.returns.refundsText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.requestTitle")}
        </h2>
        <p>
          {t("policies.returns.requestText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.returns.rightsTitle")}
        </h2>
        <p>
          {t("policies.returns.rightsText")}
        </p>
      </section>
    </PolicyLayout>
  );
}

function PrivacyPolicyPage() {
  const { t } = useTranslation();

  return (
    <PolicyLayout
      title={t("policies.privacy.title")}
    >
      <p>{t("policies.privacy.intro")}</p>
      <OfferNotice />

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.collectTitle")}
        </h2>
        <p>
          {t("policies.privacy.collectText1")}
        </p>
        <p>
          {t("policies.privacy.collectText2")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.useTitle")}
        </h2>
        <p>
          {t("policies.privacy.useIntro")}
        </p>
        <ul>
          <li>{t("policies.privacy.use1")}</li>
          <li>{t("policies.privacy.use2")}</li>
          <li>{t("policies.privacy.use3")}</li>
          <li>{t("policies.privacy.use4")}</li>
          <li>{t("policies.privacy.use5")}</li>
          <li>{t("policies.privacy.use6")}</li>
          <li>{t("policies.privacy.use7")}</li>
        </ul>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.paymentTitle")}
        </h2>
        <p>
          {t("policies.privacy.paymentText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.sharingTitle")}
        </h2>
        <p>
          {t("policies.privacy.sharingText1")}
        </p>
        <p>
          {t("policies.privacy.sharingText2")}
        </p>
        <p>
          {t("policies.privacy.sharingText3")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.retentionTitle")}
        </h2>
        <p>
          {t("policies.privacy.retentionText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.securityTitle")}
        </h2>
        <p>
          {t("policies.privacy.securityText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.yourInfoTitle")}
        </h2>
        <p>
          {t("policies.privacy.yourInfoText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.thirdPartyTitle")}
        </h2>
        <p>
          {t("policies.privacy.thirdPartyText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.changesTitle")}
        </h2>
        <p>
          {t("policies.privacy.changesText")}
        </p>
      </section>

      <section style={policySectionStyle}>
        <h2>
          {t("policies.privacy.contactTitle")}
        </h2>
        <p>
          {t("policies.privacy.contactText")}
        </p>
      </section>
    </PolicyLayout>
  );
}

function TermsPage() {
  const { t } = useTranslation();

  return (
    <PolicyLayout
      title={t("policies.terms.title")}
    >
      <p>{t("policies.terms.intro")}</p>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.productsTitle")}</h2>
        <p>{t("policies.terms.productsText1")}</p>
        <p>{t("policies.terms.productsText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.availabilityTitle")}</h2>
        <p>{t("policies.terms.availabilityText1")}</p>
        <p>{t("policies.terms.availabilityText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.placingTitle")}</h2>
        <p>{t("policies.terms.placingText1")}</p>
        <p>{t("policies.terms.placingText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.pricesTitle")}</h2>
        <p>{t("policies.terms.pricesText1")}</p>
        <p>{t("policies.terms.pricesText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.paymentTitle")}</h2>
        <p>{t("policies.terms.paymentText1")}</p>
        <p>{t("policies.terms.paymentText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.deliveryTitle")}</h2>
        <p>{t("policies.terms.deliveryText1")}</p>
        <p>{t("policies.terms.deliveryText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.cancellationTitle")}</h2>
        <p>{t("policies.terms.cancellationText1")}</p>
        <p>{t("policies.terms.cancellationText2")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.returnsTitle")}</h2>
        <p>{t("policies.terms.returnsText")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.useTitle")}</h2>
        <p>{t("policies.terms.useText")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.availabilitySiteTitle")}</h2>
        <p>{t("policies.terms.availabilitySiteText")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.changesTitle")}</h2>
        <p>{t("policies.terms.changesText")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.lawTitle")}</h2>
        <p>{t("policies.terms.lawText")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("policies.terms.contactTitle")}</h2>
        <p>{t("policies.terms.contactText")}</p>
      </section>
    </PolicyLayout>
  );
}

function ContactPage() {
  const { t } = useTranslation();

  const whatsappMessage = encodeURIComponent(
    t("contactPage.whatsappMessage")
  );

  return (
    <PolicyLayout title={t("contactPage.title")}>
      <p>{t("contactPage.intro")}</p>

      <section style={policySectionStyle}>
        <h2>{t("contactPage.email")}</h2>
        <p>
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>
        <p>{t("contactPage.emailNote")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("contactPage.whatsappPhone")}</h2>
        <p>
          <a
            href={`https://wa.me/97471437270?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {SUPPORT_WHATSAPP}
          </a>
        </p>
        <p>{t("contactPage.whatsappNote")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("contactPage.orderSupport")}</h2>
        <p>{t("contactPage.orderSupportText")}</p>
      </section>

      <section style={policySectionStyle}>
        <h2>{t("contactPage.responseTimes")}</h2>
        <p>{t("contactPage.responseText")}</p>
      </section>
    </PolicyLayout>
  );
}

function SiteFooter() {
  const { t } = useTranslation();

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
            {t("footer.deliveryPolicy")}
          </Link>

          <Link to="/returns-refunds">
            {t("footer.returnsRefunds")}
          </Link>

          <OfferLink />
          <Link to="/privacy-policy">
            {t("footer.privacyPolicy")}
          </Link>

          <Link to="/terms">
            {t("footer.terms")}
          </Link>

          <Link to="/contact">
            {t("footer.contact")}
          </Link>
        </div>

        <p>
          {t("footer.copyright", {
            year: new Date().getFullYear(),
          })}
        </p>
      </div>
    </footer>
  );
}

function NotFoundPage() {
  const { t } = useTranslation();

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

      <h1>{t("notFound.title")}</h1>

      <p
        style={{
          margin: "18px auto 28px",
          maxWidth: "520px",
          lineHeight: "1.7",
        }}
      >
        {t("notFound.message")}
      </p>

      <Link to="/" className="view-all-btn">
        {t("notFound.backHome")}
      </Link>
    </main>
  );
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  // Check which language is currently selected.
  const isArabic =
    i18n.language?.startsWith("ar");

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

  // Show only products marked Featured by admin.
  const featuredProducts = products.filter(
    (product) => product.isFeatured === true
  );

  const isAdminRoute =
    location.pathname.startsWith("/admin");

  const handleAddToCart = (product) => {
    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    const availableStock =
      Number(product.stock) || 0;

    const hasAvailableVariant =
      !hasVariants ||
      product.variants.some(
        (variant) => Number(variant.stock) > 0
      );

    if (availableStock <= 0 || !hasAvailableVariant) {
      return;
    }

    if (hasVariants) {
      navigate(`/products/${product.slug}`);
      return;
    }

    const existingItem = cartItems.find(
      (item) => item._id === product._id
    );

    const quantityInCart =
      Number(existingItem?.quantity) || 0;

    if (quantityInCart >= availableStock) {
      return;
    }

    const result = addToCart(product);

    if (result === false) {
      return;
    }

    showCartNotice(t("common.addedToCart"));
  };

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
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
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
      {(!isAdminRoute || location.pathname === "/admin/login") && <Header />}

      {/* Lazy-loaded routes with bilingual fallback. */}
      <Suspense
        fallback={
          <main role="status" aria-live="polite">
            {isArabic ? "جارٍ التحميل..." : "Loading..."}
          </main>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero />
                <Categories />

                <main>
                  {!loading && !error && <OccasionShelf products={products} arabic={isArabic} />}
                  <section className="products-section ms-featured">
                    <div className="section-heading">
                      <div>
                        <p className="section-eyebrow">
                          {t("home.collection")}
                        </p>

                        <h2>
                          {t("home.featuredProducts")}
                        </h2>
                      </div>

                      <Link
                        to="/products"
                        className="view-all-btn"
                      >
                        {t("home.viewAll")}
                      </Link>
                    </div>

                    {loading && (
                      <p>
                        {t("home.loadingProducts")}
                      </p>
                    )}

                    {error && (
                      <p>
                        {t("allProducts.loadError")}
                      </p>
                    )}

                    {!loading &&
                      !error &&
                      featuredProducts.length === 0 && (
                        <p>
                          {t("home.noProducts")}
                        </p>
                      )}

                    <div className="product-grid">
                      {!loading &&
                        !error &&
                        featuredProducts.map((product) => {
                          // Use Arabic name when available;
                          // otherwise display the English name.
                          const productName =
                            isArabic &&
                            product.nameAr?.trim()
                              ? product.nameAr
                              : product.name;

                          const hasVariants =
                            Array.isArray(
                              product.variants
                            ) &&
                            product.variants.length > 0;

                          const existingItem =
                            !hasVariants
                              ? cartItems.find(
                                  (item) =>
                                    item._id === product._id
                                )
                              : null;

                          const quantityInCart =
                            Number(
                              existingItem?.quantity
                            ) || 0;

                          const stock =
                            Number(product.stock) || 0;

                          const hasAvailableVariant =
                            !hasVariants ||
                            product.variants.some(
                              (variant) =>
                                Number(variant.stock) > 0
                            );

                          const outOfStock =
                            stock <= 0 ||
                            !hasAvailableVariant;

                          const maxInCart =
                            !hasVariants &&
                            quantityInCart >= stock;

                          const onSale = Number(product.compareAtPrice) > Number(product.price);
                          const discount = onSale
                            ? Math.floor(100 * (product.compareAtPrice - product.price) / product.compareAtPrice)
                            : 0;
                          const saved = isInWishlist(product._id);

                          return (
                            <div
                              className="product-card"
                              key={product._id}
                            >
                              <button
                                type="button"
                                className="ms-heart"
                                aria-pressed={saved}
                                aria-label={`${t(saved ? "common.removeWishlist" : "common.addWishlist")} — ${productName}`}
                                onClick={() => toggleWishlist(product)}
                              >
                                <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"
                                  stroke="currentColor" strokeWidth="1.8" fill={saved ? "currentColor" : "none"}>
                                  <path d="M12 21 3.5 12C-2 5 6-1 12 6 18-1 26 5 20.5 12Z" />
                                </svg>
                              </button>
                              {outOfStock ? (
                                <span className="ms-tag sold">{t("common.outOfStock")}</span>
                              ) : discount > 0 ? (
                                <span className="ms-tag"><bdi dir="ltr">−{discount}%</bdi></span>
                              ) : null}
                              <Link
                                to={`/products/${product.slug}`}
                              >
                                <div className="product-image-wrapper">
                                  {product.images?.length >
                                  0 ? (
                                    <img
                                      src={
                                        product.images[0]
                                      }
                                      alt={productName}
                                      className="product-image"
                                    />
                                  ) : (
                                    <div className="product-image-placeholder">
                                      {t(
                                        "common.productImage"
                                      )}
                                    </div>
                                  )}
                                </div>
                              </Link>

                              <div className="product-info">
                                <p className="product-category">
                                  {t(
                                    `categoryNames.${product.category}`,
                                    {
                                      defaultValue:
                                        product.category,
                                    }
                                  )}
                                </p>

                                <Link
                                  to={`/products/${product.slug}`}
                                >
                                  <h3>
                                    {productName}
                                  </h3>
                                </Link>

                                {/* Approved customer ratings */}
                                <ProductRatingSummary
                                  productId={
                                    product._id
                                  }
                                />

                                {product.brand && <p className="product-brand">{product.brand}</p>}
                                {!outOfStock && !hasVariants && stock <= 3 && (
                                  <p className="ms-stock">
                                    {isArabic ? `المتبقي: ${stock}` : `Only ${stock} left`}
                                  </p>
                                )}

                                <div className="product-price">
                                  <strong>
                                    {t("common.qar")}{" "}
                                    {product.price}
                                  </strong>

                                  {onSale && (
                                    <span>
                                      {t("common.qar")}{" "}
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
                                    ? t(
                                        "common.outOfStock"
                                      )
                                    : hasVariants
                                      ? t(
                                          "common.chooseOptions",
                                          {
                                            defaultValue:
                                              isArabic
                                                ? "اختر الخيارات"
                                                : "Choose Options",
                                          }
                                        )
                                      : maxInCart
                                        ? t(
                                            "common.maxInCart"
                                          )
                                        : t(
                                            "common.addToCart"
                                          )}
                                </button>

                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </section>
                  <OfferInvite />
                  <FollowUs />
                </main>
              </>
            }
          />

          <Route
            path="/products/:slug"
            element={<ProductDetails products={products} />}
          />

          <Route path="/occasion/:occasion" element={<CategoryPage />} />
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
            path="/track-order"
            element={<TrackOrderPage />}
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
            path="/admin/deliveries"
            element={
              <ProtectedAdminRoute>
                <AdminDeliveriesPage />
              </ProtectedAdminRoute>
            }
          />

          <Route
            path="/admin/customers"
            element={
              <ProtectedAdminRoute>
                <AdminCustomersPage />
              </ProtectedAdminRoute>
            }
          />

          <Route
            path="/admin/campaigns"
            element={
              <ProtectedAdminRoute>
                <AdminCampaignsPage />
              </ProtectedAdminRoute>
            }
          />

          <Route
            path="/admin/reviews"
            element={
              <ProtectedAdminRoute>
                <AdminReviewsPage />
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

          <Route path="/admin/occasions" element={
            <ProtectedAdminRoute><AdminOccasionsPage /></ProtectedAdminRoute>
          } />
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
            path="/admin/coupons"
            element={
              <ProtectedAdminRoute>
                <AdminCouponsPage />
              </ProtectedAdminRoute>
            }
          />

          <Route
            path="*"
            element={<NotFoundPage />}
          />
        </Routes>
      </Suspense>

      {!isAdminRoute && <SiteFooter />}
    </>
  );
}

export default App;