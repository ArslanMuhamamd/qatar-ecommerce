
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useCart } from "../context/CartContext.jsx";

function WishlistPage() {
  const {
    wishlistItems,
    toggleWishlist,
  } = useWishlist();

  const { addToCart, cartItems, showCartNotice } = useCart();

  const handleAddToCart = (product) => {
  const existingItem = cartItems.find(
    (item) => item._id === product._id
  );

  const quantityInCart = Number(existingItem?.quantity) || 0;
  const availableStock = Number(product.stock) || 0;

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
        </div>

        {wishlistItems.length === 0 ? (
          <div className="wishlist-empty">
            <p>Your wishlist is empty.</p>

            <Link to="/products">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {wishlistItems.map((product) => (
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
                        Product Image
                      </div>
                    )}
                  </div>
                </Link>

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

                  <div className="product-price">
                    <strong>
                      QAR {Number(product.price).toFixed(2)}
                    </strong>
                  </div>
<button
  type="button"
  className="add-cart-btn"
  disabled={
    Number(product.stock) <= 0 ||
    (cartItems.find(
      (item) => item._id === product._id
    )?.quantity || 0) >= Number(product.stock)
  }
  onClick={() => handleAddToCart(product)}
>
  {Number(product.stock) <= 0
    ? "Out of Stock"
    : (cartItems.find(
        (item) => item._id === product._id
      )?.quantity || 0) >= Number(product.stock)
      ? "Max in Cart"
      : "Add to Cart"}
</button>
                  <button
                    type="button"
                    className="wishlist-remove-btn"
                    onClick={() =>
                      toggleWishlist(product)
                    }
                  >
                    Remove from Wishlist
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default WishlistPage;
