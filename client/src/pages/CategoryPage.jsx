
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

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

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        const filteredProducts = data.filter(
          (product) =>
            product.category === category
        );

        if (!controller.signal.aborted) {
          setProducts(filteredProducts);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load products"
          );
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

  // Format the URL category for the page heading.
  const categoryTitle = (category || "")
    .split("-")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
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

        {loading && (
          <p>Loading products...</p>
        )}

        {error && (
          <p role="alert">{error}</p>
        )}

        {!loading &&
          !error &&
          products.length === 0 && (
            <p>
              No products available in this
              category yet.
            </p>
          )}

        {!loading && !error && (
          <div className="product-grid">
            {products.map((product) => {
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
      </section>
    </main>
  );
}

export default CategoryPage;
