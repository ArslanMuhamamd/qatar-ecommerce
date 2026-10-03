
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

function ProductDetails() {
  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const { toggleWishlist, isInWishlist } = useWishlist();

  const { slug } = useParams();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/products/slug/${slug}`
        );

        if (!response.ok) {
          throw new Error("Product not found");
        }

        const data = await response.json();

        setProduct(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [slug]);

  const itemInCart = product
    ? cartItems.find((item) => item._id === product._id)
    : null;

  const quantityInCart = Number(itemInCart?.quantity) || 0;
  const availableStock = Number(product?.stock) || 0;

  const remainingStock = Math.max(
    0,
    availableStock - quantityInCart
  );

  const selectedQuantity = Math.min(
    quantity,
    remainingStock
  );

  const handleAddToCart = () => {
    if (!product || selectedQuantity <= 0) {
      return;
    }

    addToCart(product, selectedQuantity);
    showCartNotice("Added to Cart!");
  };

  if (loading) {
    return <p>Loading product...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  if (!product) {
    return <p>Product not found.</p>;
  }

  return (
    <main className="product-details-page">
      <div className="product-details-grid">
        <div className="product-details-image">
          {product.images && product.images.length > 0 ? (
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

        <div className="product-details-info">
          <p className="product-category">
            {product.category}
          </p>

          <h1>{product.name}</h1>

          <p className="product-brand">
            {product.brand}
          </p>

          <div className="product-details-price">
            <strong>QAR {product.price}</strong>

            {product.compareAtPrice && (
              <span>
                QAR {product.compareAtPrice}
              </span>
            )}
          </div>

          <p className="product-details-description">
            {product.description}
          </p>

          <p className="stock-status">
            {availableStock > 0
              ? `${availableStock} available`
              : "Out of stock"}
          </p>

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
                setQuantity(Number(event.target.value))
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


          <button
  type="button"
  className={`wishlist-toggle-btn ${
    isInWishlist(product._id) ? "is-saved" : ""
  }`}
  aria-pressed={isInWishlist(product._id)}
  onClick={() => toggleWishlist(product)}
>
  {isInWishlist(product._id)
    ? "♥ Remove from Wishlist"
    : "♡ Add to Wishlist"}
</button>


        </div>
      </div>
    </main>
  );
}

export default ProductDetails;
