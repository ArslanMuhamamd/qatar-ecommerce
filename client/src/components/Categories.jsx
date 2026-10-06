import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const categories = [
  {
    key: "perfumes",
    className: "category-perfumes",
    path: "/category/perfumes",
  },
  {
    key: "flowers",
    className: "category-flowers",
    path: "/category/flowers",
  },
  {
    key: "beauty",
    className: "category-beauty",
    path: "/category/beauty",
  },
  {
    key: "gifts",
    className: "category-gifts",
    path: "/category/gifts",
  },
  {
    key: "toys",
    className: "category-toys",
    path: "/category/toys",
  },
  {
    key: "mobileAccessories",
    className: "category-mobile",
    path: "/category/mobile-accessories",
  },
];

function Categories() {
  const { t } = useTranslation();

  return (
    <section className="categories-section">
      <div className="section-heading">
        <div>
          <p className="section-eyebrow">
            {t("categories.eyebrow")}
          </p>

          <h2>
            {t("categories.heading")}
          </h2>
        </div>

        <p className="categories-intro">
          {t("categories.intro")}
        </p>
      </div>

      <div className="categories-grid">
        {categories.map((category) => (
          <div
            className={`category-card ${category.className}`}
            key={category.key}
          >
            <div className="category-content">
              <h3>
                {t(
                  `categories.items.${category.key}.name`
                )}
              </h3>

              <p>
                {t(
                  `categories.items.${category.key}.description`
                )}
              </p>

              <Link
                to={category.path}
                className="category-button"
              >
                {t("categories.shopNow")}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Categories;