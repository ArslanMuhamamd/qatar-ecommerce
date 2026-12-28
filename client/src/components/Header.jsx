
import { useRef, useEffect, useMemo, useState } from "react";
import { useLocation, NavLink, Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import "./MarsaHeader.css";
import "./MobileNav.css";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// Common English and Arabic search terms.
// Category names are also loaded from your translations.
const SEARCH_CATEGORIES = [
  {
    slug: "perfumes",
    keywords: [
      "perfume",
      "perfumes",
      "fragrance",
      "عطر",
      "عطور",
    ],
  },
  {
    slug: "flowers",
    keywords: [
      "flower",
      "flowers",
      "rose",
      "roses",
      "bouquet",
      "ورد",
      "ورود",
      "زهور",
    ],
  },
  {
    slug: "beauty",
    keywords: [
      "beauty",
      "cosmetics",
      "makeup",
      "مكياج",
      "تجميل",
    ],
  },
  {
    slug: "gifts",
    keywords: [
      "gift",
      "gifts",
      "present",
      "هدايا",
      "هدية",
    ],
  },
  {
    slug: "toys",
    keywords: [
      "toy",
      "toys",
      "game",
      "games",
      "العاب",
      "لعبة",
    ],
  },
  {
    slug: "mobile-accessories",
    keywords: [
      "mobile",
      "phone",
      "case",
      "charger",
      "accessories",
      "اكسسوارات",
      "جوال",
      "هاتف",
      "شاحن",
    ],
  },
];

// Normalize English and Arabic before comparing words.
function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Calculate how many character edits separate two words.
// This helps recognize spelling mistakes such as "flwers".
function getEditDistance(first, second) {
  if (first === second) {
    return 0;
  }

  const previous = Array.from(
    { length: second.length + 1 },
    (_, index) => index
  );

  for (let i = 1; i <= first.length; i += 1) {
    const current = [i];

    for (let j = 1; j <= second.length; j += 1) {
      const cost =
        first[i - 1] === second[j - 1] ? 0 : 1;

      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost
      );
    }

    for (let j = 0; j < current.length; j += 1) {
      previous[j] = current[j];
    }
  }

  return previous[second.length];
}

// Lower scores mean better search matches.
function getMatchScore(searchText, candidates) {
  const query = normalizeSearchText(searchText);

  if (!query) {
    return Infinity;
  }

  let bestScore = Infinity;

  for (const candidate of candidates) {
    const value = normalizeSearchText(candidate);

    if (!value) {
      continue;
    }

    if (value === query) {
      return 0;
    }

    if (value.startsWith(query)) {
      bestScore = Math.min(bestScore, 1);
      continue;
    }

    if (value.includes(query)) {
      bestScore = Math.min(bestScore, 2);
      continue;
    }

    const words = value.split(/\s+/).filter(Boolean);

    if (
      words.some((word) => word.startsWith(query))
    ) {
      bestScore = Math.min(bestScore, 3);
      continue;
    }

    // Avoid loose typo matching for very short queries.
    if (query.length < 3) {
      continue;
    }

    const allowedEdits =
      query.length >= 6 ? 2 : 1;

    for (const word of [value, ...words]) {
      if (
        Math.abs(word.length - query.length) >
        allowedEdits
      ) {
        continue;
      }

      const distance = getEditDistance(query, word);

      if (distance <= allowedEdits) {
        bestScore = Math.min(
          bestScore,
          4 + distance
        );
      }
    }
  }

  return bestScore;
}

function Header() {
  const menu = useRef(null);
  const {pathname} = useLocation();
  const dock = !/^\/(admin|checkout|order-success)(?:\/|$)/i.test(pathname);
  useEffect(()=>{ menu.current?.close(); },[pathname]);

  const { t, i18n } = useTranslation();

  const { cartCount, cartNotice } = useCart();
  const { wishlistCount } = useWishlist();

  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState([]);
  const [searchFocused, setSearchFocused] =
    useState(false);
  const [suggestionsOpen, setSuggestionsOpen] =
    useState(false);
  const [activeSuggestion, setActiveSuggestion] =
    useState(-1);

  const navigate = useNavigate();

  const isArabic =
    i18n.language?.startsWith("ar");

  // Load inventory once, when the customer first
  // uses the search field.
  useEffect(() => {
    if (!searchFocused) {
      return;
    }

    const controller = new AbortController();

    const loadProducts = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Could not load search suggestions."
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information."
          );
        }

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error.name !== "AbortError"
        ) {
          console.warn(
            "Product suggestions unavailable:",
            error.message
          );
        }
      }
    };

    loadProducts();

    return () => {
      controller.abort();
    };
  }, [searchFocused]);

  // Build suggestions from real products and categories.
  const suggestions = useMemo(() => {
    const query = searchTerm.trim();

    if (query.length < 2) {
      return [];
    }

    const results = [];

    const categoryDetails = SEARCH_CATEGORIES.map(
      (category) => {
        const englishName = i18n.t(
          `categoryNames.${category.slug}`,
          {
            lng: "en",
            defaultValue: category.slug,
          }
        );

        const arabicName = i18n.t(
          `categoryNames.${category.slug}`,
          {
            lng: "ar",
            defaultValue: category.slug,
          }
        );

        const displayName = i18n.t(
          `categoryNames.${category.slug}`,
          {
            defaultValue: category.slug,
          }
        );

        const searchTerms = [
          category.slug.replace(/-/g, " "),
          englishName,
          arabicName,
          ...category.keywords,
        ];

        const score = getMatchScore(
          query,
          searchTerms
        );

        return {
          ...category,
          displayName,
          searchTerms,
          score,
        };
      }
    );

    // Category suggestions.
    for (const category of categoryDetails) {
      if (!Number.isFinite(category.score)) {
        continue;
      }

      results.push({
        type: "category",
        id: category.slug,
        label: category.displayName,
        href: `/category/${category.slug}`,
        score: category.score,
      });
    }

    // Product suggestions from actual inventory.
    for (const product of products) {
      if (!product?._id || !product.slug) {
        continue;
      }

      const ownScore = getMatchScore(query, [
        product.name,
        product.nameAr,
        product.brand,
      ]);

      const productCategory = categoryDetails.find(
        (item) => item.slug === product.category
      );

      // A category search can also suggest products
      // belonging to that category.
      const categoryScore =
        productCategory &&
        Number.isFinite(productCategory.score)
          ? productCategory.score + 4
          : Infinity;

      const score = Math.min(
        ownScore,
        categoryScore
      );

      if (!Number.isFinite(score)) {
        continue;
      }

      const productName =
        isArabic && product.nameAr?.trim()
          ? product.nameAr
          : product.name;

      results.push({
        type: "product",
        id: product._id,
        label: productName,
        brand: product.brand || "",
        href: `/products/${product.slug}`,
        score,
      });
    }

    return results
      .sort((first, second) => {
        if (first.score !== second.score) {
          return first.score - second.score;
        }

        // Prefer categories when match quality is equal.
        if (first.type !== second.type) {
          return first.type === "category" ? -1 : 1;
        }

        return first.label.localeCompare(
          second.label,
          isArabic ? "ar" : "en"
        );
      })
      .slice(0, 6);
  }, [
    searchTerm,
    products,
    isArabic,
    i18n,
  ]);

  const showSuggestions =
    suggestionsOpen &&
    searchTerm.trim().length >= 2 &&
    suggestions.length > 0;

  const handleLanguageChange = () => {
    i18n.changeLanguage(
      isArabic ? "en" : "ar"
    );
  };

  const openSuggestion = (suggestion) => {
    setSearchTerm("");
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);

    navigate(suggestion.href);
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchTerm.trim();

    if (!query) {
      return;
    }

    setSuggestionsOpen(false);
    setActiveSuggestion(-1);

    navigate(
      `/search?q=${encodeURIComponent(query)}`
    );
  };

  // Arrow keys navigate suggestions without
  // leaving the search input.
  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveSuggestion(-1);
      return;
    }

    if (
      event.key === "ArrowDown" &&
      suggestions.length > 0
    ) {
      event.preventDefault();

      setSuggestionsOpen(true);
      setActiveSuggestion((previous) =>
        Math.min(
          previous + 1,
          suggestions.length - 1
        )
      );

      return;
    }

    if (
      event.key === "ArrowUp" &&
      suggestions.length > 0
    ) {
      event.preventDefault();

      setSuggestionsOpen(true);
      setActiveSuggestion((previous) =>
        Math.max(previous - 1, -1)
      );

      return;
    }

    if (
      event.key === "Enter" &&
      showSuggestions &&
      activeSuggestion >= 0 &&
      suggestions[activeSuggestion]
    ) {
      event.preventDefault();

      openSuggestion(
        suggestions[activeSuggestion]
      );
    }
  };

  const brand = (
    <Link to="/" className="marsa-brand">
      <img src="/marsa.webp" alt="" width="52" height="52" />
      <span lang={isArabic ? "ar" : "en"}>
        {isArabic ? "مرسى" : "MARSA"}
        <small>{isArabic ? "سيليكت" : "SELECT"}</small>
      </span>
    </Link>
  );

  if (/^\/checkout\/*$/i.test(pathname)) {
    return <header className="main-header ms-checkout-top">
      <div>
        <Link className="ms-return" to="/cart" aria-label={t("checkout.backToCart")}>
          <span aria-hidden="true">{isArabic ? "→" : "←"}</span>
          {isArabic ? "السلة" : "Cart"}
        </Link>
        {brand}
        <button type="button" onClick={handleLanguageChange} lang={isArabic ? "en" : "ar"}>
          {t("header.switchLanguage")}
        </button>
      </div>
    </header>;
  }

  const categories = <>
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
  </>;
  return (
    <>
      <div className="announcement-bar">
        {t("header.announcement")}
      </div>

      <header className="main-header">
        <div className="header-container">
          <button className="mar-open" type="button" aria-haspopup="dialog"
            aria-label={isArabic?"القائمة":"Menu"} onClick={()=>menu.current.showModal()}>
            <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 5h20M2 12h20M2 19h20"/></svg>
          </button>
          {brand}

          {/* Smart search with live suggestions */}
          <form
            className="search-box"
            onSubmit={handleSearch}
            role="search"
            style={{
              position: "relative",
            }}
          >
            <input
              type="search"
              placeholder={t(
                "header.searchPlaceholder"
              )}
              aria-label={t(
                "header.searchPlaceholder"
              )}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSuggestions}
              aria-controls={
                showSuggestions
                  ? "header-search-suggestions"
                  : undefined
              }
              aria-activedescendant={
                showSuggestions &&
                activeSuggestion >= 0
                  ? `header-suggestion-${activeSuggestion}`
                  : undefined
              }
              autoComplete="off"
              value={searchTerm}
              onFocus={() => {
                setSearchFocused(true);
                setSuggestionsOpen(true);
              }}
              onBlur={() => {
                setSuggestionsOpen(false);
                setActiveSuggestion(-1);
              }}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setSuggestionsOpen(true);
                setActiveSuggestion(-1);
              }}
              onKeyDown={handleSearchKeyDown}
            />

            <button type="submit">
              {t("header.search")}
            </button>

            {/* Autocomplete dropdown */}
            {showSuggestions && (
              <div
                id="header-search-suggestions"
                role="listbox"
                aria-label={
                  isArabic
                    ? "اقتراحات البحث"
                    : "Search suggestions"
                }
                style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  left: 0,
                  right: 0,
                  zIndex: 1000,
                  backgroundColor: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "10px",
                  boxShadow:
                    "0 10px 25px rgba(0,0,0,0.14)",
                  overflow: "hidden",
                  maxHeight: "360px",
                  overflowY: "auto",
                }}
              >
                {suggestions.map((suggestion, index) => {
                  const selected =
                    index === activeSuggestion;

                  return (
                    <button
                      key={`${suggestion.type}-${suggestion.id}`}
                      id={`header-suggestion-${index}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseDown={(event) => {
                        // Keep focus on the input until
                        // the suggestion is selected.
                        event.preventDefault();
                      }}
                      onMouseEnter={() => {
                        setActiveSuggestion(index);
                      }}
                      onClick={() => {
                        openSuggestion(suggestion);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        width: "100%",
                        padding: "12px 14px",
                        border: "none",
                        borderBottom:
                          "1px solid #f3f4f6",
                        borderRadius: 0,
                        backgroundColor: selected
                          ? "#fff2e4"
                          : "#ffffff",
                        color: "#111827",
                        textAlign: isArabic
                          ? "right"
                          : "left",
                        cursor: "pointer",
                        font: "inherit",
                        whiteSpace: "normal",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          fontSize: "20px",
                          flexShrink: 0,
                        }}
                      >
                        {suggestion.type === "category"
                          ? "📁"
                          : "🔎"}
                      </span>

                      <span
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "3px",
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <strong
                          style={{
                            fontSize: "14px",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {suggestion.label}
                        </strong>

                        <span
                          style={{
                            color: "#6b7280",
                            fontSize: "12px",
                          }}
                        >
                          {suggestion.type === "category"
                            ? isArabic
                              ? "قسم"
                              : "Category"
                            : (
                                isArabic
                                  ? "منتج"
                                  : "Product"
                              ) +
                              (suggestion.brand
                                ? ` · ${suggestion.brand}`
                                : "")}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </form>

          <div className="header-actions">
            {/* Language switcher */}
            <button
              type="button"
              onClick={handleLanguageChange}
              aria-label={isArabic ? "Switch to English" : "التبديل إلى العربية"}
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
              {t("header.cart")} ({cartCount})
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

      <nav className="main-nav"><div className="nav-container">{categories}</div></nav>
      <dialog className="mar-menu" ref={menu} aria-label={isArabic?"القائمة":"Menu"}>
        <button type="button" onClick={()=>menu.current.close()}>{isArabic?"إغلاق":"Close"} ×</button>
        <nav onClick={e=>{if(e.target.closest("a")) menu.current.close();}}>
          {categories}
          <Link to="/products">{isArabic?"جميع المنتجات":"All products"}</Link>
          <Link to="/track-order">{isArabic?"تتبع الطلب":"Track order"}</Link>
          <Link to="/wishlist">{t("header.wishlist")} ({wishlistCount})</Link>
          <Link to="/cart">{t("header.cart")} ({cartCount})</Link>
          <Link to="/contact">{t("footer.contact")}</Link>
        </nav>
      </dialog>
      {dock && <nav className="mar-dock" aria-label={isArabic?"التسوق":"Shopping"}>
        {[
          ["/",t("header.home"),"M3 10L12 3l9 7v11h-6v-7H9v7H3Z"],
          ["/products",isArabic?"تسوق":"Shop","M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
          ["/wishlist",isArabic?"المفضلة":"Wishlist","M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z",wishlistCount],
          ["/cart",t("header.cart"),"M2 3h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0M20 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0",cartCount],
          ["/track-order",isArabic?"تتبع":"Track","M3 5h12v12H8m-4 0H3V5m12 4h4l3 4v4h-2M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0"]
        ].map(([url,label,path,count])=><NavLink key={url} to={url} end>
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" aria-hidden="true"><path d={path}/></svg>
          {label}{count>0 && <b>{count>99?"99+":count}</b>}
        </NavLink>)}
      </nav>}
    </>
  );
}

export default Header;
