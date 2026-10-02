
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function SearchResultsPage() {
    
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim();
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const {
  addToCart,
  cartItems,
  showCartNotice,
} = useCart();

const [cartFeedback, setCartFeedback] = useState(null);



  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load products"
          );
        }

        setProducts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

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

        return searchableText.includes(query.toLowerCase());
      })
    : [];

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
        <p>{error}</p>
      </main>
    );
  }
  const handleAddToCart = (product) => {
  const existingItem = cartItems.find(
    (item) => item._id === product._id
  );

  const quantityInCart = existingItem?.quantity || 0;
  const availableStock = Number(product.stock) || 0;

  if (quantityInCart >= availableStock) {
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
  return (
    <main className="search-results-page">
      <h1>Search Results</h1>

      {!query ? (
        <p>Enter a product name in the search bar.</p>
      ) : (
        <>
          <p>
            {matchingProducts.length} result
            {matchingProducts.length === 1 ? "" : "s"}
            {" "}for "{query}"
          </p>

          {matchingProducts.length === 0 ? (
            <p>No matching products found.</p>
          ) : (
            
<div className="search-products-grid">
  {matchingProducts.map((product) => (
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
          QAR {Number(product.price).toFixed(2)}
        </strong>

        <p
          className={
            product.stock === 0
              ? "search-stock-out"
              : product.stock <= 10
                ? "search-stock-low"
                : "search-stock-available"
          }
        >
          {product.stock === 0
            ? "Out of stock"
            : `${product.stock} in stock`}
        </p>
      </Link>

      <button
  type="button"
  className="search-add-to-cart"
  disabled={product.stock <= 0}
  onClick={() => {
    const existingItem = cartItems.find(
      (item) => item._id === product._id
    );

    const quantityInCart = Number(existingItem?.quantity) || 0;
    const availableStock = Number(product.stock) || 0;

    if (quantityInCart >= availableStock) {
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
  }}
>
  {product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
</button>

{cartFeedback?.productId === product._id && (
  <p
    className={`search-cart-feedback ${cartFeedback.type}`}
    role="status"
  >
    {cartFeedback.message}
  </p>
)}
    </div>
  ))}
</div>

          )}
        </>
      )}
    </main>
  );
}

export default SearchResultsPage;
