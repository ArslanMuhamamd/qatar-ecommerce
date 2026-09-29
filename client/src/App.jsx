import { useEffect, useState } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Categories from "./components/Categories";

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        setProducts(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  return (
    <>
      <Header />

      <Hero />

      <Categories />

      <main>
        <section className="products-section">
          <div className="section-heading">
            <div>
              <p className="section-eyebrow">OUR COLLECTION</p>
              <h2>Featured Products</h2>
            </div>

            <button className="view-all-btn">
              View All
            </button>
          </div>

          {loading && <p>Loading products...</p>}

          {error && <p>{error}</p>}

          {!loading && !error && products.length === 0 && (
            <p>No products available yet.</p>
          )}

          <div className="product-grid">
            {products.map((product) => (
              <div className="product-card" key={product._id}>
                <div className="product-image-wrapper">
              {product.images && product.images.length > 0 ? (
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

                <div className="product-info">
                  <p className="product-category">
                    {product.category}
                  </p>

                  <h3>{product.name}</h3>

                  <p className="product-brand">
                    {product.brand}
                  </p>

                  <div className="product-price">
                    <strong>QAR {product.price}</strong>

                    {product.compareAtPrice && (
                      <span>
                        QAR {product.compareAtPrice}
                      </span>
                    )}
                  </div>

                  <button className="add-cart-btn">
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export default App;