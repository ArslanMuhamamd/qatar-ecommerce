
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
                <Link
                  key={product._id}
                  to={`/products/${product.slug}`}
                  className="search-product-card"
                >
                  {product.images?.[0] && (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      width="180"
                    />
                  )}

                  <h2>{product.name}</h2>

                  <p>{product.brand}</p>

                  <strong>
                    QAR {Number(product.price).toFixed(2)}
                  </strong>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default SearchResultsPage;
