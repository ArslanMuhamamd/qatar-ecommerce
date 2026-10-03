import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

function CategoryPage() {

    const {
  addToCart,
  cartItems,
  showCartNotice,
} = useCart();

const { toggleWishlist, isInWishlist } = useWishlist();



  const { category } = useParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");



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

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        const filteredProducts = data.filter(
          (product) => product.category === category
        );

        setProducts(filteredProducts);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [category]);

  const categoryTitle = category
    .split("-")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");

  return (
    <main>
      <section className="products-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              SHOP CATEGORY
            </p>

            <h1>{categoryTitle}</h1>
          </div>
        </div>

        {loading && <p>Loading products...</p>}

        {error && <p>{error}</p>}

        {!loading &&
          !error &&
          products.length === 0 && (
            <p>No products available in this category yet.</p>
          )}

        <div className="product-grid">
          {products.map((product) => (
            <div
              className="product-card"
              key={product._id}
            >
              <Link to={`/products/${product.slug}`}>
                <div className="product-image-wrapper">
                  {product.images &&
                  product.images.length > 0 ? (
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

                <Link to={`/products/${product.slug}`}>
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
                      QAR {product.compareAtPrice}
                    </span>
                  )}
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
          ))}
        </div>
      </section>
    </main>
  );
}

export default CategoryPage;