
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useCart } from "../context/CartContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function WishlistPage() {
  const { wishlistItems, toggleWishlist } = useWishlist();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const [activeProducts, setActiveProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Check current product prices and availability when
  // Wishlist opens, Refresh is clicked, or the customer
  // returns to this browser tab.
  useEffect(() => {
    let controller;

    const fetchProducts = async () => {
      // Cancel any previous request still running.
      controller?.abort();
      controller = new AbortController();

      const currentController = controller;

      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: currentController.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Could not load current product information."
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product data received."
          );
        }

        if (!currentController.signal.aborted) {
          setActiveProducts(data);
        }
      } catch (err) {
        if (!currentController.signal.aborted) {
          setError(
            err.message ||
              "Could not check product availability."
          );

          setActiveProducts([]);
        }
      } finally {
        if (!currentController.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchProducts();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      controller?.abort();
    };
  }, [refreshKey]);

  // Add a product only after checking current stock.
  const handleAddToCart = (product) => {
    if (loading || error || !product) {
      return;
    }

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

  const handleRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  return (
    <main className="wishlist-page">
      <section className="products-section">
        {/* Page heading */}
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              YOUR FAVORITES
            </p>

            <h1>My Wishlist</h1>

            <p>
              {wishlistItems.length} saved product
              {wishlistItems.length === 1
                ? ""
                : "s"}
            </p>
          </div>

          {wishlistItems.length > 0 && (
            <button
              type="button"
              className="wishlist-refresh-btn"
              disabled={loading}
              onClick={handleRefresh}
            >
              {loading
                ? "Refreshing..."
                : "Refresh Wishlist"}
            </button>
          )}
        </div>

        {/* Empty wishlist */}
        {wishlistItems.length === 0 ? (
          <div className="wishlist-empty">
            <p>Your wishlist is empty.</p>

            <Link to="/products">
              Browse Products
            </Link>
          </div>
        ) : (
          <>
            {/* Loading state */}
            {loading && (
              <p>
                Checking current prices and
                availability...
              </p>
            )}

            {/* API error */}
            {error && (
              <p
                className="wishlist-error"
                role="alert"
              >
                {error} Please refresh your wishlist
                to try again. You can still remove
                saved products.
              </p>
            )}

            {/* Saved products */}
            {!loading && (
              <div className="product-grid">
                {wishlistItems.map((savedProduct) => {
                  // The public API only returns active products.
                  const currentProduct = error
                    ? null
                    : activeProducts.find(
                        (item) =>
                          item._id ===
                          savedProduct._id
                      );

                  // Preserve saved details when a product
                  // becomes inactive or unavailable.
                  const product =
                    currentProduct || savedProduct;

                  const stock = currentProduct
                    ? Number(
                        currentProduct.stock
                      ) || 0
                    : 0;

                  const existingItem = cartItems.find(
                    (item) =>
                      item._id ===
                      savedProduct._id
                  );

                  const quantityInCart =
                    Number(
                      existingItem?.quantity
                    ) || 0;

                  const canAddToCart =
                    !error &&
                    Boolean(currentProduct) &&
                    stock > 0 &&
                    quantityInCart < stock;

                  const productImage = (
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
                  );

                  return (
                    <div
                      className="product-card"
                      key={savedProduct._id}
                    >
                      {/* Product image */}
                      {currentProduct ? (
                        <Link
                          to={`/products/${currentProduct.slug}`}
                        >
                          {productImage}
                        </Link>
                      ) : (
                        productImage
                      )}

                      <div className="product-info">
                        <p className="product-category">
                          {product.category}
                        </p>

                        {/* Product name */}
                        {currentProduct ? (
                          <Link
                            to={`/products/${currentProduct.slug}`}
                          >
                            <h3>
                              {currentProduct.name}
                            </h3>
                          </Link>
                        ) : (
                          <h3>
                            {savedProduct.name}
                          </h3>
                        )}

                        <p className="product-brand">
                          {product.brand}
                        </p>

                        {/* Verified price and stock */}
                        {currentProduct ? (
                          <>
                            <div className="product-price">
                              <strong>
                                QAR{" "}
                                {Number(
                                  currentProduct.price
                                ).toFixed(2)}
                              </strong>
                            </div>

                            <p className="wishlist-stock">
                              {stock > 0
                                ? `${stock} in stock`
                                : "Out of stock"}
                            </p>
                          </>
                        ) : (
                          <p className="wishlist-unavailable">
                            {error
                              ? "Availability could not be checked"
                              : "Unavailable"}
                          </p>
                        )}

                        {/* Add to Cart */}
                        <button
                          type="button"
                          className="add-cart-btn"
                          disabled={!canAddToCart}
                          onClick={() =>
                            handleAddToCart(
                              currentProduct
                            )
                          }
                        >
                          {error
                            ? "Availability Unknown"
                            : !currentProduct
                              ? "Unavailable"
                              : stock <= 0
                                ? "Out of Stock"
                                : quantityInCart >= stock
                                  ? "Max in Cart"
                                  : "Add to Cart"}
                        </button>

                        {/* Remove from Wishlist */}
                        <button
                          type="button"
                          className="wishlist-remove-btn"
                          onClick={() =>
                            toggleWishlist(
                              savedProduct
                            )
                          }
                        >
                          Remove from Wishlist
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default WishlistPage;
