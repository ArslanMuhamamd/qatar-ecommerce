
import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim();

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
  const [cartFeedback, setCartFeedback] = useState(null);

  // Load active products from the configured backend.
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

  // Search product names, brands, categories
  // and descriptions.
  const matchingProducts = query
    ? products.filter((product) => {
        const searchableText = [
          product.name,
          product.brand,
          product.category,
          product.description,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          query.toLowerCase()
        );
      })
    : [];

  // Add a product without exceeding its available stock.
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
      setCartFeedback({
        productId: product._id,
        message: "Maximum available stock reached",
        type: "warning",
      });

      return;
    }

    addToCart(product);
    showCartNotice("Added to Cart!");

    setCartFeedback({
      productId: product._id,
      message: "Added to Cart!",
      type: "success",
    });
  };

  if (loading) {
    return (
      <main className="search-results-page">
        <p>Loading products...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="search-results-page">
        <h1>Search Results</h1>

        <p role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main className="search-results-page">
      <h1>Search Results</h1>

      {!query ? (
        <p>
          Enter a product name in the search bar.
        </p>
      ) : (
        <>
          <p>
            {matchingProducts.length} result
            {matchingProducts.length === 1
              ? ""
              : "s"}{" "}
            for "{query}"
          </p>

          {matchingProducts.length === 0 ? (
            <p>No matching products found.</p>
          ) : (
            <div className="search-products-grid">
              {matchingProducts.map((product) => {
                const existingItem = cartItems.find(
                  (item) =>
                    item._id === product._id
                );

                const quantityInCart =
                  Number(
                    existingItem?.quantity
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
                    key={product._id}
                    className="search-product-card"
                  >
                    <Link
                      to={`/products/${product.slug}`}
                      className="search-product-link"
                    >
                      {product.images?.[0] && (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                        />
                      )}

                      <h2>{product.name}</h2>

                      <p>{product.brand}</p>

                      <strong>
                        QAR{" "}
                        {Number(
                          product.price
                        ).toFixed(2)}
                      </strong>

                      <p
                        className={
                          outOfStock
                            ? "search-stock-out"
                            : stock <= 10
                              ? "search-stock-low"
                              : "search-stock-available"
                        }
                      >
                        {outOfStock
                          ? "Out of stock"
                          : `${stock} in stock`}
                      </p>
                    </Link>

                    <button
                      type="button"
                      className="search-add-to-cart"
                      disabled={outOfStock}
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

                    {cartFeedback?.productId ===
                      product._id && (
                      <p
                        className={`search-cart-feedback ${cartFeedback.type}`}
                        role="status"
                      >
                        {cartFeedback.message}
                      </p>
                    )}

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
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default SearchResultsPage;
