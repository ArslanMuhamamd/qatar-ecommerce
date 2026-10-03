
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function ProductDetails() {
  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const {
    toggleWishlist,
    isInWishlist,
  } = useWishlist();

  const { slug } = useParams();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

  // Load the current product using the configured API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      setLoading(true);
      setError("");
      setProduct(null);
      setQuantity(1);

      try {
        const response = await fetch(
          `${API_URL}/api/products/slug/${encodeURIComponent(slug)}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Product not found"
              : "Failed to load product"
          );
        }

        const data = await response.json();

        if (!data || !data._id) {
          throw new Error(
            "Invalid product information received"
          );
        }

        if (!controller.signal.aborted) {
          setProduct(data);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load product"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      controller.abort();
    };
  }, [slug]);

  // Find how many units are already in the cart.
  const itemInCart = product
    ? cartItems.find(
        (item) => item._id === product._id
      )
    : null;

  const quantityInCart =
    Number(itemInCart?.quantity) || 0;

  const availableStock =
    Number(product?.stock) || 0;

  // Prevent adding more than the available stock.
  const remainingStock = Math.max(
    0,
    availableStock - quantityInCart
  );

  const selectedQuantity = Math.min(
    quantity,
    remainingStock
  );

  const handleAddToCart = () => {
    if (
      !product ||
      remainingStock <= 0 ||
      selectedQuantity <= 0
    ) {
      return;
    }

    addToCart(product, selectedQuantity);
    showCartNotice("Added to Cart!");
  };

  if (loading) {
    return (
      <main className="product-details-page">
        <p>Loading product...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="product-details-page">
        <p role="alert">{error}</p>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-details-page">
        <p>Product not found.</p>
      </main>
    );
  }

  const savedToWishlist =
    isInWishlist(product._id);

  return (
    <main className="product-details-page">
      <div className="product-details-grid">
        {/* Product image */}
        <div className="product-details-image">
          {product.images?.[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
            />
          ) : (
            <div className="product-image-placeholder">
              Product Image
            </div>
          )}
        </div>

        {/* Product information */}
        <div className="product-details-info">
          <p className="product-category">
            {product.category}
          </p>

          <h1>{product.name}</h1>

          <p className="product-brand">
            {product.brand}
          </p>

          <div className="product-details-price">
            <strong>
              QAR {product.price}
            </strong>

            {product.compareAtPrice && (
              <span>
                QAR {product.compareAtPrice}
              </span>
            )}
          </div>

          <p className="product-details-description">
            {product.description}
          </p>

          {/* Stock information */}
          <p className="stock-status">
            {availableStock > 0
              ? `${availableStock} available`
              : "Out of stock"}
          </p>

          {/* Quantity selector */}
          <div className="quantity-section">
            <label htmlFor="product-quantity">
              Quantity
            </label>

            <select
              id="product-quantity"
              value={
                remainingStock > 0
                  ? selectedQuantity
                  : 0
              }
              onChange={(event) =>
                setQuantity(
                  Number(event.target.value)
                )
              }
              disabled={remainingStock <= 0}
            >
              {remainingStock <= 0 ? (
                <option value={0}>
                  None available
                </option>
              ) : (
                Array.from(
                  { length: remainingStock },
                  (_, index) => index + 1
                ).map((number) => (
                  <option
                    key={number}
                    value={number}
                  >
                    {number}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Add to Cart */}
          <button
            type="button"
            className="product-details-cart-btn"
            onClick={handleAddToCart}
            disabled={remainingStock <= 0}
          >
            {availableStock <= 0
              ? "Out of Stock"
              : remainingStock <= 0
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
            aria-pressed={savedToWishlist}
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
    </main>
  );
}

export default ProductDetails;
