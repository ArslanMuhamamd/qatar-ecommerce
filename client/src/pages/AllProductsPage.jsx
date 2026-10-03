
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// API address from client/.env.local
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function AllProductsPage() {
  const { addToCart, cartItems, showCartNotice } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters, sorting and pagination
  const [sortOrder, setSortOrder] = useState("default");
  const [selectedCategory, setSelectedCategory] =
    useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const productsGridRef = useRef(null);

  // Fetch active products from the configured backend.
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
          throw new Error("Failed to load products");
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
        if (!controller.signal.aborted) {
          setError(
            err.message || "Could not load products"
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
    showCartNotice("Added to Cart!");
  };

  // Validate the entered price range.
  const invalidPriceRange =
    minPrice !== "" &&
    maxPrice !== "" &&
    Number(minPrice) > Number(maxPrice);

  const negativePrice =
    (minPrice !== "" && Number(minPrice) < 0) ||
    (maxPrice !== "" && Number(maxPrice) < 0);

  // Apply all product filters.
  const filteredProducts = products.filter((product) => {
    const price = Number(product.price);

    const matchesCategory =
      selectedCategory === "all" ||
      product.category === selectedCategory;

    const matchesMinPrice =
      minPrice === "" || price >= Number(minPrice);

    const matchesMaxPrice =
      maxPrice === "" || price <= Number(maxPrice);

    const matchesStock =
      !inStockOnly || Number(product.stock) > 0;

    return (
      !invalidPriceRange &&
      !negativePrice &&
      matchesCategory &&
      matchesMinPrice &&
      matchesMaxPrice &&
      matchesStock
    );
  });

  // Sort the filtered products.
  const sortedProducts = [...filteredProducts].sort(
    (a, b) => {
      if (sortOrder === "price-low") {
        return Number(a.price) - Number(b.price);
      }

      if (sortOrder === "price-high") {
        return Number(b.price) - Number(a.price);
      }

      if (sortOrder === "name-az") {
        return a.name.localeCompare(b.name, "en", {
          sensitivity: "base",
        });
      }

      if (sortOrder === "name-za") {
        return b.name.localeCompare(a.name, "en", {
          sensitivity: "base",
        });
      }

      if (sortOrder === "newest") {
        return (
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
        );
      }

      if (sortOrder === "oldest") {
        return (
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime()
        );
      }

      return 0;
    }
  );

  // Display six products per page.
  const productsPerPage = 6;

  const totalPages = Math.max(
    1,
    Math.ceil(sortedProducts.length / productsPerPage)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = sortedProducts.slice(
    (safePage - 1) * productsPerPage,
    safePage * productsPerPage
  );

  const goToPage = (pageNumber) => {
    const nextPage = Math.max(
      1,
      Math.min(pageNumber, totalPages)
    );

    if (nextPage === safePage) {
      return;
    }

    setCurrentPage(nextPage);

    productsGridRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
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

  return (
    <main>
      <section className="products-section">
        {/* Page heading */}
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              EXPLORE OUR STORE
            </p>

            <h1>All Products</h1>

            {!loading && !error && (
              <p>
                {filteredProducts.length} product
                {filteredProducts.length === 1
                  ? ""
                  : "s"}{" "}
                available
              </p>
            )}
          </div>
        </div>

        {/* Filters and sorting */}
        <div className="products-sort-bar">
          <label htmlFor="product-category-filter">
            Category:
          </label>

          <select
            id="product-category-filter"
            value={selectedCategory}
            onChange={(event) =>
              setSelectedCategory(event.target.value)
            }
          >
            <option value="all">
              All Categories
            </option>

            <option value="perfumes">
              Perfumes
            </option>

            <option value="flowers">
              Flowers
            </option>

            <option value="beauty">
              Beauty
            </option>

            <option value="gifts">
              Gifts
            </option>

            <option value="toys">
              Toys
            </option>

            <option value="mobile-accessories">
              Mobile Accessories
            </option>
          </select>

          <label htmlFor="product-sort">
            Sort by:
          </label>

          <select
            id="product-sort"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value)
            }
          >
            <option value="default">
              Default
            </option>

            <option value="price-low">
              Price: Low to High
            </option>

            <option value="price-high">
              Price: High to Low
            </option>

            <option value="name-az">
              Name: A to Z
            </option>

            <option value="name-za">
              Name: Z to A
            </option>

            <option value="newest">
              Newest Arrivals
            </option>

            <option value="oldest">
              Oldest First
            </option>
          </select>

          {/* Price range */}
          <div className="products-price-filter">
            <label htmlFor="min-price">
              Min QAR
            </label>

            <input
              id="min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="Min"
              value={minPrice}
              onChange={(event) =>
                setMinPrice(event.target.value)
              }
            />

            <label htmlFor="max-price">
              Max QAR
            </label>

            <input
              id="max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="Max"
              value={maxPrice}
              onChange={(event) =>
                setMaxPrice(event.target.value)
              }
            />
          </div>

          {/* Stock filter */}
          <label className="products-stock-filter">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(event) =>
                setInStockOnly(event.target.checked)
              }
            />

            In Stock Only
          </label>

          {/* Reset filters */}
          {filtersAreActive && (
            <button
              type="button"
              className="products-reset-btn"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Loading and API errors */}
        {loading && (
          <p>Loading products...</p>
        )}

        {error && (
          <p role="alert">{error}</p>
        )}

        {/* Price validation */}
        {!loading &&
          !error &&
          negativePrice && (
            <p role="alert">
              Prices cannot be negative.
            </p>
          )}

        {!loading &&
          !error &&
          !negativePrice &&
          invalidPriceRange && (
            <p role="alert">
              Minimum price cannot exceed maximum
              price.
            </p>
          )}

        {/* Empty inventory */}
        {!loading &&
          !error &&
          products.length === 0 && (
            <p>No products available yet.</p>
          )}

        {/* No matching products */}
        {!loading &&
          !error &&
          !negativePrice &&
          !invalidPriceRange &&
          products.length > 0 &&
          filteredProducts.length === 0 && (
            <p>
              No products match your filters.
            </p>
          )}

        {/* Product grid */}
        {!loading && !error && (
          <div
            className="product-grid"
            ref={productsGridRef}
          >
            {paginatedProducts.map((product) => {
              const quantityInCart =
                Number(
                  cartItems.find(
                    (item) =>
                      item._id === product._id
                  )?.quantity
                ) || 0;

              const stock =
                Number(product.stock) || 0;

              const outOfStock = stock <= 0;

              const maxInCart =
                quantityInCart >= stock;

              const savedToWishlist =
                isInWishlist(product._id);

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
                      {product.images?.[0] ? (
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

                  {/* Product information */}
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

                    {/* Product price */}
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

                    {/* Add to Cart */}
                    <button
                      type="button"
                      className="add-cart-btn"
                      disabled={
                        outOfStock || maxInCart
                      }
                      onClick={() =>
                        handleAddToCart(product)
                      }
                    >
                      {outOfStock
                        ? "Out of Stock"
                        : maxInCart
                          ? "Max in Cart"
                          : "Add to Cart"}
                    </button>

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
                        toggleWishlist(product)
                      }
                    >
                      {savedToWishlist
                        ? "♥ Remove from Wishlist"
                        : "♡ Add to Wishlist"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading &&
          !error &&
          sortedProducts.length > 0 && (
            <nav
              className="products-pagination"
              aria-label="Product pages"
            >
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() =>
                  goToPage(safePage - 1)
                }
              >
                Previous
              </button>

              <div
                className="products-page-numbers"
                role="group"
                aria-label="Choose product page"
              >
                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    className="products-page-number"
                    aria-label={`Go to page ${pageNumber}`}
                    aria-current={
                      safePage === pageNumber
                        ? "page"
                        : undefined
                    }
                    onClick={() =>
                      goToPage(pageNumber)
                    }
                  >
                    {pageNumber}
                  </button>
                ))}
              </div>

              <span>
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={
                  safePage === totalPages
                }
                onClick={() =>
                  goToPage(safePage + 1)
                }
              >
                Next
              </button>
            </nav>
          )}
      </section>
    </main>
  );
}

export default AllProductsPage;
