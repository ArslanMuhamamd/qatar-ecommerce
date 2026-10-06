import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const translations = {
  en: {
    eyebrow: "SHOP CATEGORY",
    loading: "Loading products...",
    loadError: "Could not load products.",
    noProducts:
      "No products available in this category yet.",
    productImage: "Product Image",

    addToCart: "Add to Cart",
    addedToCart: "Added to Cart!",
    outOfStock: "Out of Stock",
    maxInCart: "Max in Cart",

    addWishlist: "♡ Add to Wishlist",
    removeWishlist: "♥ Remove from Wishlist",
  },

  ar: {
    eyebrow: "تسوق حسب الفئة",
    loading: "جاري تحميل المنتجات...",
    loadError: "تعذر تحميل المنتجات.",
    noProducts:
      "لا توجد منتجات متاحة في هذه الفئة حالياً.",
    productImage: "صورة المنتج",

    addToCart: "أضف إلى السلة",
    addedToCart: "تمت الإضافة إلى السلة!",
    outOfStock: "غير متوفر",
    maxInCart: "الحد الأقصى في السلة",

    addWishlist: "♡ أضف إلى المفضلة",
    removeWishlist: "♥ إزالة من المفضلة",
  },
};

const categoryLabels = {
  perfumes: {
    en: "Perfumes",
    ar: "العطور",
  },

  flowers: {
    en: "Flowers",
    ar: "الزهور",
  },

  beauty: {
    en: "Beauty",
    ar: "الجمال",
  },

  gifts: {
    en: "Gifts",
    ar: "الهدايا",
  },

  toys: {
    en: "Toys",
    ar: "الألعاب",
  },

  "mobile-accessories": {
    en: "Mobile Accessories",
    ar: "إكسسوارات الجوال",
  },
};

function CategoryPage() {
  const { category } = useParams();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const {
    toggleWishlist,
    isInWishlist,
  } = useWishlist();

  const [language, setLanguage] = useState(() => {
    const savedLanguage =
      localStorage.getItem("qatarstore-language");

    return savedLanguage === "ar" ? "ar" : "en";
  });

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const t = translations[language];

  // Listen for the language switch from Header.
  useEffect(() => {
    const handleLanguageChange = (event) => {
      setLanguage(
        event.detail === "ar" ? "ar" : "en"
      );
    };

    window.addEventListener(
      "qatarstore-language-change",
      handleLanguageChange
    );

    return () => {
      window.removeEventListener(
        "qatarstore-language-change",
        handleLanguageChange
      );
    };
  }, []);

  // Add products without exceeding available stock.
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
    showCartNotice(t.addedToCart);
  };

  // Fetch active products whenever the category changes.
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
          throw new Error(
            "Failed to fetch products"
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information received"
          );
        }

        const filteredProducts =
          data.filter(
            (product) =>
              product.category === category
          );

        if (!controller.signal.aborted) {
          setProducts(filteredProducts);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError("load-error");
          setProducts([]);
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
  }, [category]);

  const getCategoryLabel = (categoryValue) => {
    if (categoryLabels[categoryValue]) {
      return categoryLabels[categoryValue][language];
    }

    if (language === "ar") {
      return categoryValue || "";
    }

    return (categoryValue || "")
      .split("-")
      .map(
        (word) =>
          word.charAt(0).toUpperCase() +
          word.slice(1)
      )
      .join(" ");
  };

  const categoryTitle =
    getCategoryLabel(category);

  return (
    <main>
      <section className="products-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              {t.eyebrow}
            </p>

            <h1>{categoryTitle}</h1>
          </div>
        </div>

        {loading && (
          <p>{t.loading}</p>
        )}

        {error && (
          <p role="alert">
            {t.loadError}
          </p>
        )}

        {!loading &&
          !error &&
          products.length === 0 && (
            <p>
              {t.noProducts}
            </p>
          )}

        {!loading && !error && (
          <div className="product-grid">
            {products.map((product) => {
              const existingItem =
                cartItems.find(
                  (item) =>
                    item._id === product._id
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

              const savedToWishlist =
                isInWishlist(product._id);

              return (
                <div
                  className="product-card"
                  key={product._id}
                >
                  <Link
                    to={`/products/${product.slug}`}
                  >
                    <div className="product-image-wrapper">
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="product-image"
                        />
                      ) : (
                        <div className="product-image-placeholder">
                          {t.productImage}
                        </div>
                      )}
                    </div>
                  </Link>

                  <div className="product-info">
                    <p className="product-category">
                      {getCategoryLabel(
                        product.category
                      )}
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
                          QAR{" "}
                          {product.compareAtPrice}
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
                        ? t.outOfStock
                        : maxInCart
                          ? t.maxInCart
                          : t.addToCart}
                    </button>

                    <button
                      type="button"
                      className={`wishlist-toggle-btn ${
                        savedToWishlist
                          ? "is-saved"
                          : ""
                      }`}
                      aria-pressed={
                        savedToWishlist
                      }
                      onClick={() =>
                        toggleWishlist(
                          product
                        )
                      }
                    >
                      {savedToWishlist
                        ? t.removeWishlist
                        : t.addWishlist}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default CategoryPage;