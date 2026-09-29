import { Link } from "react-router-dom";

const categories = [
  {
    name: "Perfumes",
    description: "Fragrances for him and her",
    className: "category-perfumes",
    path: "/category/perfumes",
  },
  {
    name: "Flowers",
    description: "Fresh flowers for every occasion",
    className: "category-flowers",
    path: "/category/flowers",
  },
  {
    name: "Beauty",
    description: "Beauty and self-care essentials",
    className: "category-beauty",
    path: "/category/beauty",
  },
  {
    name: "Gifts",
    description: "Thoughtful gifts for special moments",
    className: "category-gifts",
    path: "/category/gifts",
  },
  {
    name: "Toys",
    description: "Fun gifts for children",
    className: "category-toys",
    path: "/category/toys",
  },
  {
    name: "Mobile Accessories",
    description: "Everyday tech essentials",
    className: "category-mobile",
    path: "/category/mobile-accessories",
  },
];

function Categories() {
  return (
    <section className="categories-section">
      <div className="section-heading">
        <div>
          <p className="section-eyebrow">SHOP YOUR WAY</p>
          <h2>Shop by Category</h2>
        </div>

        <p className="categories-intro">
          Discover products for every occasion.
        </p>
      </div>

      <div className="categories-grid">
        {categories.map((category) => (
          <div
            className={`category-card ${category.className}`}
            key={category.name}
          >
            <div className="category-content">
              <h3>{category.name}</h3>

              <p>{category.description}</p>

              <Link
                to={category.path}
                className="category-button"
              >
                Shop Now
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Categories;