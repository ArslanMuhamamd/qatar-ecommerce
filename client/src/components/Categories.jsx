import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const categories = [
  {
    key: "perfumes",
    path: "/category/perfumes",
  },
  {
    key: "flowers",
    path: "/category/flowers",
  },
  {
    key: "beauty",
    path: "/category/beauty",
  },
  {
    key: "gifts",
    path: "/category/gifts",
  },
  {
    key: "toys",
    path: "/category/toys",
  },
  {
    key: "mobileAccessories",
    path: "/category/mobile-accessories",
  },
];

function Categories() {
  const { t } = useTranslation();

  return (
    <section className="qs-departments">
      <h2>{t("categories.heading")}</h2>
      <div className="qs-grid">
        {categories.map((category) => (
          <Link key={category.key} to={category.path} className="qs-tile">
            <span aria-hidden="true" />
            {t(`categories.items.${category.key}.name`)}
          </Link>
        ))}
      </div>
    </section>
  );
}

export default Categories;
