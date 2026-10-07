import {
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function AllProductsPage() {
  const { t, i18n } = useTranslation();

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

  const [addedProductId, setAddedProductId] =
    useState(null);

  const [sortOrder, setSortOrder] =
    useState("default");

  const [
    selectedCategory,
    setSelectedCategory,
  ] = useState("all");

  const [minPrice, setMinPrice] =
    useState("");

  const [maxPrice, setMaxPrice] =
    useState("");

  const [inStockOnly, setInStockOnly] =
    useState(false);

  const [currentPage, setCurrentPage] =
    useState(1);

  const productsGridRef = useRef(null);

  // Current store language.
  const isArabic =
    i18n.language?.startsWith("ar");

  // Use Arabic product name when available.
  // Otherwise fall back to English.
  const getProductName = (product) =>
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  // Fetch active products.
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
            "Failed to load products"
          );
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
      } catch (err) {
        if (
          !controller.signal.aborted &&
          err.name !== "AbortError"
        ) {
          setError("load-error");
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

  // Add a product without exceeding stock.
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

    showCartNotice(
      t("common.addedToCart")
    );

    // Show clear feedback directly on the product card.
    setAddedProductId(product._id);

    window.setTimeout(() => {
      setAddedProductId((currentId) =>
        currentId === product._id
          ? null
          : currentId
      );
    }, 2000);
  };

  // Validate price range.
  const invalidPriceRange =
    minPrice !== "" &&
    maxPrice !== "" &&
    Number(minPrice) >
      Number(maxPrice);

  const negativePrice =
    (minPrice !== "" &&
      Number(minPrice) < 0) ||
    (maxPrice !== "" &&
      Number(maxPrice) < 0);

  // Apply filters.
  const filteredProducts =
    products.filter((product) => {
      const price =
        Number(product.price);

      const matchesCategory =
        selectedCategory === "all" ||
        product.category ===
          selectedCategory;

      const matchesMinPrice =
        minPrice === "" ||
        price >= Number(minPrice);

      const matchesMaxPrice =
        maxPrice === "" ||
        price <= Number(maxPrice);

      const matchesStock =
        !inStockOnly ||
        Number(product.stock) > 0;

      return (
        !invalidPriceRange &&
        !negativePrice &&
        matchesCategory &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesStock
      );
    });

  // Sort filtered products.
  const sortedProducts = [
    ...filteredProducts,
  ].sort((a, b) => {
    if (sortOrder === "price-low") {
      return (
        Number(a.price) -
        Number(b.price)
      );
    }

    if (sortOrder === "price-high") {
      return (
        Number(b.price) -
        Number(a.price)
      );
    }

    if (sortOrder === "name-az") {
      return getProductName(a).localeCompare(
        getProductName(b),
        isArabic ? "ar" : "en",
        {
          sensitivity: "base",
        }
      );
    }

    if (sortOrder === "name-za") {
      return getProductName(b).localeCompare(
        getProductName(a),
        isArabic ? "ar" : "en",
        {
          sensitivity: "base",
        }
      );
    }

    if (sortOrder === "newest") {
      return (
        new Date(
          b.createdAt
        ).getTime() -
        new Date(
          a.createdAt
        ).getTime()
      );
    }

    if (sortOrder === "oldest") {
      return (
        new Date(
          a.createdAt
        ).getTime() -
        new Date(
          b.createdAt
        ).getTime()
      );
    }

    return 0;
  });

  // Pagination.
  const productsPerPage = 6;

  const totalPages = Math.max(
    1,
    Math.ceil(
      sortedProducts.length /
        productsPerPage
    )
  );

  const safePage = Math.min(
    currentPage,
    totalPages
  );

  const paginatedProducts =
    sortedProducts.slice(
      (safePage - 1) *
        productsPerPage,
      safePage * productsPerPage
    );

  const goToPage = (pageNumber) => {
    const nextPage = Math.max(
      1,
      Math.min(
        pageNumber,
        totalPages
      )
    );

    if (nextPage === safePage) {
      return;
    }

    setCurrentPage(nextPage);

    productsGridRef.current?.scrollIntoView(
      {
        behavior: "smooth",
        block: "start",
      }
    );
  };

  // Reset filters and sorting.
  const resetFilters = () => {
    setSelectedCategory("all");
    setSortOrder("default");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setCurrentPage(1);
  };

  // Return to page one whenever filters change.
  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCategory,
    sortOrder,
    minPrice,
    maxPrice,
    inStockOnly,
  ]);

  const filtersAreActive =
    selectedCategory !== "all" ||
    sortOrder !== "default" ||
    minPrice !== "" ||
    maxPrice !== "" ||
    inStockOnly;

  const availableProductsText =
    filteredProducts.length === 1
      ? t(
          "allProducts.productAvailable"
        )
      : t(
          "allProducts.productsAvailable"
        );

  const getCategoryLabel = (
    category
  ) =>
    t(
      `categoryNames.${category}`,
      {
        defaultValue: category,
      }
    );

  return (
    <main>
      <section className="products-section">
        {/* Page heading */}
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              {t(
                "allProducts.eyebrow"
              )}
            </p>

            <h1>
              {t(
                "allProducts.heading"
              )}
            </h1>

            {!loading && !error && (
              <p>
                {
                  filteredProducts.length
                }{" "}
                {
                  availableProductsText
                }
              </p>
            )}
          </div>
        </div>

        {/* Filters and sorting */}
        <div className="products-sort-bar">
          <label htmlFor="product-category-filter">
            {t(
              "allProducts.category"
            )}
          </label>

          <select
            id="product-category-filter"
            value={
              selectedCategory
            }
            onChange={(event) =>
              setSelectedCategory(
                event.target.value
              )
            }
          >
            <option value="all">
              {t(
                "allProducts.allCategories"
              )}
            </option>

            <option value="perfumes">
              {t(
                "categoryNames.perfumes"
              )}
            </option>

            <option value="flowers">
              {t(
                "categoryNames.flowers"
              )}
            </option>

            <option value="beauty">
              {t(
                "categoryNames.beauty"
              )}
            </option>

            <option value="gifts">
              {t(
                "categoryNames.gifts"
              )}
            </option>

            <option value="toys">
              {t(
                "categoryNames.toys"
              )}
            </option>

            <option value="mobile-accessories">
              {t(
                "categoryNames.mobile-accessories"
              )}
            </option>
          </select>

          <label htmlFor="product-sort">
            {t(
              "allProducts.sortBy"
            )}
          </label>

          <select
            id="product-sort"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(
                event.target.value
              )
            }
          >
            <option value="default">
              {t(
                "allProducts.defaultSort"
              )}
            </option>

            <option value="price-low">
              {t(
                "allProducts.priceLowHigh"
              )}
            </option>

            <option value="price-high">
              {t(
                "allProducts.priceHighLow"
              )}
            </option>

            <option value="name-az">
              {t(
                "allProducts.nameAZ"
              )}
            </option>

            <option value="name-za">
              {t(
                "allProducts.nameZA"
              )}
            </option>

            <option value="newest">
              {t(
                "allProducts.newest"
              )}
            </option>

            <option value="oldest">
              {t(
                "allProducts.oldest"
              )}
            </option>
          </select>

          {/* Price range */}
          <div className="products-price-filter">
            <label htmlFor="min-price">
              {t(
                "allProducts.minQar"
              )}
            </label>

            <input
              id="min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder={t(
                "allProducts.minPlaceholder"
              )}
              value={minPrice}
              onChange={(event) =>
                setMinPrice(
                  event.target.value
                )
              }
            />

            <label htmlFor="max-price">
              {t(
                "allProducts.maxQar"
              )}
            </label>

            <input
              id="max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder={t(
                "allProducts.maxPlaceholder"
              )}
              value={maxPrice}
              onChange={(event) =>
                setMaxPrice(
                  event.target.value
                )
              }
            />
          </div>

          {/* Stock filter */}
          <label className="products-stock-filter">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(event) =>
                setInStockOnly(
                  event.target.checked
                )
              }
            />

            {t(
              "allProducts.inStockOnly"
            )}
          </label>

          {/* Reset filters */}
          {filtersAreActive && (
            <button
              type="button"
              className="products-reset-btn"
              onClick={resetFilters}
            >
              {t(
                "allProducts.resetFilters"
              )}
            </button>
          )}
        </div>

        {/* Loading and API errors */}
        {loading && (
          <p>
            {t(
              "allProducts.loadingProducts"
            )}
          </p>
        )}

        {error && (
          <p role="alert">
            {t(
              "allProducts.loadError"
            )}
          </p>
        )}

        {/* Price validation */}
        {!loading &&
          !error &&
          negativePrice && (
            <p role="alert">
              {t(
                "allProducts.negativePrice"
              )}
            </p>
          )}

        {!loading &&
          !error &&
          !negativePrice &&
          invalidPriceRange && (
            <p role="alert">
              {t(
                "allProducts.invalidPriceRange"
              )}
            </p>
          )}

        {/* Empty inventory */}
        {!loading &&
          !error &&
          products.length === 0 && (
            <p>
              {t(
                "allProducts.noProducts"
              )}
            </p>
          )}

        {/* No matching products */}
        {!loading &&
          !error &&
          !negativePrice &&
          !invalidPriceRange &&
          products.length > 0 &&
          filteredProducts.length ===
            0 && (
            <p>
              {t(
                "allProducts.noMatches"
              )}
            </p>
          )}

        {/* Product grid */}
        {!loading && !error && (
          <div
            className="product-grid"
            ref={productsGridRef}
          >
            {paginatedProducts.map(
              (product) => {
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
                  Number(
                    product.stock
                  ) || 0;

                const outOfStock =
                  stock <= 0;

                const maxInCart =
                  !outOfStock &&
                  quantityInCart >=
                    stock;

                const savedToWishlist =
                  isInWishlist(
                    product._id
                  );

                const wasJustAdded =
                  addedProductId ===
                  product._id;

                const productName =
                  getProductName(
                    product
                  );

                return (
                  <div
                    className="product-card"
                    key={product._id}
                  >
                    {/* Product image */}
                    <Link
                      to={`/products/${product.slug}`}
                    >
                      <div className="product-image-wrapper">
                        {product
                          .images?.[0] ? (
                          <img
                            src={
                              product
                                .images[0]
                            }
                            alt={
                              productName
                            }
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

                    {/* Product information */}
                    <div className="product-info">
                      <p className="product-category">
                        {getCategoryLabel(
                          product.category
                        )}
                      </p>

                      <Link
                        to={`/products/${product.slug}`}
                      >
                        <h3>
                          {productName}
                        </h3>
                      </Link>

                      <p className="product-brand">
                        {product.brand}
                      </p>

                      {/* Product price */}
                      <div className="product-price">
                        <strong>
                          {t(
                            "common.qar"
                          )}{" "}
                          {product.price}
                        </strong>

                        {product.compareAtPrice && (
                          <span>
                            {t(
                              "common.qar"
                            )}{" "}
                            {
                              product.compareAtPrice
                            }
                          </span>
                        )}
                      </div>

                      {/* Stock */}
                      <p
                        style={{
                          margin:
                            "8px 0 14px",
                          fontWeight: 600,
                          color: outOfStock
                            ? "#d11a2a"
                            : "#b75c00",
                        }}
                      >
                        {outOfStock
                          ? t(
                              "common.outOfStock"
                            )
                          : t(
                              "search.inStock",
                              {
                                count:
                                  stock,
                              }
                            )}
                      </p>

                      {/* Add to Cart */}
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
                        {wasJustAdded
                          ? t(
                              "common.addedToCart"
                            )
                          : outOfStock
                            ? t(
                                "common.outOfStock"
                              )
                            : maxInCart
                              ? t(
                                  "common.maxInCart"
                                )
                              : t(
                                  "common.addToCart"
                                )}
                      </button>

                      {/* Local success feedback */}
                      {wasJustAdded && (
                        <p
                          role="status"
                          aria-live="polite"
                          style={{
                            margin:
                              "10px 0 0",
                            textAlign:
                              "center",
                            fontWeight: 600,
                            color:
                              "#159447",
                          }}
                        >
                          {t(
                            "common.addedToCart"
                          )}
                        </p>
                      )}

                      {/* Wishlist */}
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
                          ? t(
                              "common.removeWishlist"
                            )
                          : t(
                              "common.addWishlist"
                            )}
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}

        {/* Pagination */}
        {!loading &&
          !error &&
          sortedProducts.length >
            0 && (
            <nav
              className="products-pagination"
              aria-label={t(
                "allProducts.productPages"
              )}
            >
              <button
                type="button"
                disabled={
                  safePage === 1
                }
                onClick={() =>
                  goToPage(
                    safePage - 1
                  )
                }
              >
                {t(
                  "common.previous"
                )}
              </button>

              <div
                className="products-page-numbers"
                role="group"
                aria-label={t(
                  "allProducts.chooseProductPage"
                )}
              >
                {Array.from(
                  {
                    length:
                      totalPages,
                  },
                  (_, index) =>
                    index + 1
                ).map(
                  (pageNumber) => (
                    <button
                      key={
                        pageNumber
                      }
                      type="button"
                      className="products-page-number"
                      aria-label={`${t(
                        "allProducts.goToPage"
                      )} ${pageNumber}`}
                      aria-current={
                        safePage ===
                        pageNumber
                          ? "page"
                          : undefined
                      }
                      onClick={() =>
                        goToPage(
                          pageNumber
                        )
                      }
                    >
                      {
                        pageNumber
                      }
                    </button>
                  )
                )}
              </div>

              <span>
                {t(
                  "allProducts.page"
                )}{" "}
                {safePage}{" "}
                {t(
                  "allProducts.of"
                )}{" "}
                {totalPages}
              </span>

              <button
                type="button"
                disabled={
                  safePage ===
                  totalPages
                }
                onClick={() =>
                  goToPage(
                    safePage + 1
                  )
                }
              >
                {t(
                  "common.next"
                )}
              </button>
            </nav>
          )}
      </section>
    </main>
  );
}

export default AllProductsPage;