
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function AllProductsPage() {
  const { addToCart, cartItems, showCartNotice } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sortOrder, setSortOrder] = useState("default");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to load products");
        }

        const data = await response.json();
        setProducts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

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

  const filteredProducts = products.filter((product) => {
  return (
    selectedCategory === "all" ||
    product.category === selectedCategory
  );
});

const sortedProducts = [...filteredProducts].sort((a, b) => {
  if (sortOrder === "price-low") {
    return Number(a.price) - Number(b.price);
  }

  if (sortOrder === "price-high") {
    return Number(b.price) - Number(a.price);
  }

  return 0;
});


  return (
    <main>
      <section className="products-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">
              EXPLORE OUR STORE
            </p>

            <h1>All Products</h1>

            {!loading && !error && (
              <p>
                
  {filteredProducts.length} product
  {filteredProducts.length === 1 ? "" : "s"} available

              </p>
            )}
          </div>
        </div>

        <div className="products-sort-bar">
            <label htmlFor="product-category-filter">
  Category:
</label>

<select
  id="product-category-filter"
  value={selectedCategory}
  onChange={(event) =>
    setSelectedCategory(event.target.value)
  }
>
  <option value="all">All Categories</option>
  <option value="perfumes">Perfumes</option>
  <option value="flowers">Flowers</option>
  <option value="beauty">Beauty</option>
  <option value="gifts">Gifts</option>
  <option value="toys">Toys</option>
  <option value="mobile-accessories">
    Mobile Accessories
  </option>
</select>
  <label htmlFor="product-sort">
    Sort by:
  </label>

  <select
    id="product-sort"
    value={sortOrder}
    onChange={(event) =>
      setSortOrder(event.target.value)
    }
  >
    <option value="default">Default</option>
    <option value="price-low">
      Price: Low to High
    </option>
    <option value="price-high">
      Price: High to Low
    </option>
  </select>

  {(selectedCategory !== "all" ||
  sortOrder !== "default") && (
  <button
    type="button"
    className="products-reset-btn"
    onClick={() => {
      setSelectedCategory("all");
      setSortOrder("default");
    }}
  >
    Reset Filters
  </button>
)}

</div>

        {loading && <p>Loading products...</p>}

        {error && <p>{error}</p>}

        {!loading && !error && products.length === 0 && (
          <p>No products available yet.</p>
        )}

        {!loading && !error && (
          <div className="product-grid">

            {!loading &&
  !error &&
  products.length > 0 &&
  filteredProducts.length === 0 && (
    <p>No products found in this category.</p>
  )}

            {sortedProducts.map((product) => {
              const quantityInCart =
                Number(
                  cartItems.find(
                    (item) => item._id === product._id
                  )?.quantity
                ) || 0;

              const stock = Number(product.stock) || 0;

              return (
                <div
                  className="product-card"
                  key={product._id}
                >
                  <Link to={`/products/${product.slug}`}>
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

                    <Link to={`/products/${product.slug}`}>
                      <h3>{product.name}</h3>
                    </Link>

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

                    <button
                      type="button"
                      className="add-cart-btn"
                      disabled={
                        stock <= 0 ||
                        quantityInCart >= stock
                      }
                      onClick={() =>
                        handleAddToCart(product)
                      }
                    >
                      {stock <= 0
                        ? "Out of Stock"
                        : quantityInCart >= stock
                          ? "Max in Cart"
                          : "Add to Cart"}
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

export default AllProductsPage;
