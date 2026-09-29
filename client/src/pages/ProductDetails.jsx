import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function ProductDetails() {
  const { addToCart } = useCart();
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
            {product.stock > 0
              ? `${product.stock} available`
              : "Out of stock"}
          </p>

          <div className="quantity-section">
            <label>Quantity</label>

            <select
                value={quantity}
                onChange={(event) =>
                    setQuantity(Number(event.target.value))
                }
                disabled={product.stock <= 0}
                >
                {Array.from(
                    { length: product.stock },
                    (_, index) => index + 1
                ).map((number) => (
                    <option key={number} value={number}>
                    {number}
                    </option>
                ))}
            </select>
          </div>

          <button
            className="product-details-cart-btn"
            onClick={() => addToCart(product, quantity)}
            disabled={product.stock <= 0}
          >
            {product.stock > 0
              ? "Add to Cart"
              : "Out of Stock"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default ProductDetails;