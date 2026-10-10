
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

function Header() {
  const { t, i18n } = useTranslation();

  const { cartCount, cartNotice } = useCart();
  const { wishlistCount } = useWishlist();

  const [searchTerm, setSearchTerm] = useState("");

  const navigate = useNavigate();

  const isArabic = i18n.resolvedLanguage === "ar";

  const handleLanguageChange = () => {
    i18n.changeLanguage(
      isArabic ? "en" : "ar"
    );
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchTerm.trim();

    if (!query) {
      return;
    }

    navigate(
      `/search?q=${encodeURIComponent(query)}`
    );
  };

  const logoImage = null;

  return (
    <>
      <div className="announcement-bar">
        {t("header.announcement")}
      </div>

      <header className="main-header">
        <div className="header-container">
          <Link to="/" className="logo">
            {logoImage ? (
              <img
                src={logoImage}
                alt="QatarStore"
                className="logo-image"
              />
            ) : (
              <span>QatarStore</span>
            )}
          </Link>

          <form
            className="search-box"
            onSubmit={handleSearch}
          >
            <input
              type="search"
              placeholder={t(
                "header.searchPlaceholder"
              )}
              aria-label={t(
                "header.searchPlaceholder"
              )}
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value
                )
              }
            />

            <button type="submit">
              {t("header.search")}
            </button>
          </form>

          <div className="header-actions">
            {/* Language switcher */}
            <button
              type="button"
              onClick={handleLanguageChange}
              aria-label="Change language"
              style={{
                background: "transparent",
                border: "1px solid #d6d6d6",
                borderRadius: "6px",
                padding: "7px 10px",
                cursor: "pointer",
                font: "inherit",
              }}
            >
              {t("header.switchLanguage")}
            </button>

            {/* Account */}
            <span>
              {t("header.account")}
            </span>

            {/* Customer order tracking */}
            <Link
              to="/track-order"
              aria-label={
                isArabic
                  ? "تتبع الطلب"
                  : "Track Order"
              }
            >
              📦{" "}
              {isArabic
                ? "تتبع الطلب"
                : "Track Order"}
            </Link>

            {/* Wishlist */}
            <Link to="/wishlist">
              {t("header.wishlist")} (
              {wishlistCount})
            </Link>

            {/* Cart */}
            <Link to="/cart">
              {t("header.cart")} (
              {cartCount})
            </Link>

            {/* Cart notification */}
            {cartNotice && (
              <span
                className="header-cart-notice"
                role="status"
              >
                {cartNotice.message}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Category navigation */}
      <nav className="main-nav">
        <div className="nav-container">
          <Link to="/">
            {t("header.home")}
          </Link>

          <Link to="/category/perfumes">
            {t("header.perfumes")}
          </Link>

          <Link to="/category/flowers">
            {t("header.flowers")}
          </Link>

          <Link to="/category/beauty">
            {t("header.beauty")}
          </Link>

          <Link to="/category/gifts">
            {t("header.gifts")}
          </Link>

          <Link to="/category/toys">
            {t("header.toys")}
          </Link>

          <Link to="/category/mobile-accessories">
            {t("header.mobileAccessories")}
          </Link>
        </div>
      </nav>
    </>
  );
}

export default Header;
