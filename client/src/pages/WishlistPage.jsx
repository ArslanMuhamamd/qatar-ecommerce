
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useCart } from "../context/CartContext.jsx";

function WishlistPage() {
  const { wishlistItems, toggleWishlist } = useWishlist();
  const [refreshKey, setRefreshKey] = useState(0);

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const [activeProducts, setActiveProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch current product information from MongoDB
  
useEffect(() => {
  let controller;

  const fetchProducts = async () => {
    // Cancel an earlier request if it's still running
    controller?.abort();
    controller = new AbortController();

    const currentController = controller;

    try {
      const response = await fetch(
        "http://localhost:5000/api/products",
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
        throw new Error("Invalid product data received.");
      }

      if (!currentController.signal.aborted) {
        setActiveProducts(data);
        setError("");
      }
    } catch (err) {
      if (!currentController.signal.aborted) {
        setError(err.message);
      }
    } finally {
      if (!currentController.signal.aborted) {
        setLoading(false);
      }
    }
  };

  // Refresh when the customer returns to this tab
  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      fetchProducts();
    }
  };

  // Fetch when the Wishlist page first opens
  fetchProducts();

  document.addEventListener(
    "visibilitychange",
    handleVisibilityChange
  );

  // Clean up when leaving the Wishlist page
  return () => {
    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    controller?.abort();
  };
}, [refreshKey]);


  // Add a verified product to the cart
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

  return (
    <main className="wishlist-page">
      <section className="products-section">
        <div className="section-heading">
  <div>
    <p className="section-eyebrow">
      YOUR FAVORITES
    </p>

    <h1>My Wishlist</h1>

    <p>
      {wishlistItems.length} saved product
      {wishlistItems.length === 1 ? "" : "s"}
    </p>
  </div>

  {wishlistItems.length > 0 && (
    <button
      type="button"
      className="wishlist-refresh-btn"
      disabled={loading}
      onClick={() => {
        setError("");
        setLoading(true);
        setRefreshKey((current) => current + 1);
      }}
    >
      {loading ? "Refreshing..." : "Refresh Wishlist"}
    </button>
  )}
</div>

        {wishlistItems.length === 0 ? (
          <div className="wishlist-empty">
            <p>Your wishlist is empty.</p>

            <Link to="/products">
              Browse Products
            </Link>
          </div>
        ) : (
          <>
            {loading && (
              <p>
                Checking current prices and availability...
              </p>
            )}

            {error && (
              <p className="wishlist-error" role="alert">
                {error} Please refresh the page to try
                again. You can still remove saved products.
              </p>
            )}

            {!loading && (
              <div className="product-grid">
                {wishlistItems.map((savedProduct) => {
                  // The public API returns active products only
                  const currentProduct = error
                    ? null
                    : activeProducts.find(
                        (item) =>
                          item._id === savedProduct._id
                      );

                  // Use current information when available
                  const product =
                    currentProduct || savedProduct;

                  const stock = currentProduct
                    ? Number(currentProduct.stock) || 0
                    : 0;

                  const existingItem = cartItems.find(
                    (item) =>
                      item._id === savedProduct._id
                  );

                  const quantityInCart =
                    Number(existingItem?.quantity) || 0;

                  const canAddToCart =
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

                        {currentProduct ? (
                          <Link
                            to={`/products/${currentProduct.slug}`}
                          >
                            <h3>{currentProduct.name}</h3>
                          </Link>
                        ) : (
                          <h3>{savedProduct.name}</h3>
                        )}

                        <p className="product-brand">
                          {product.brand}
                        </p>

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
