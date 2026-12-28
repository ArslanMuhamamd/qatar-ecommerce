import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useOccasions } from "../useOccasions.js";
import { belongs } from "../occasions.mjs";
import Collection from "../components/MarsaProductGrid.jsx";
import { useProducts } from "../components/useProducts.js";

export default function CategoryPage() {
  const {category, occasion} = useParams();
  const {t, i18n} = useTranslation();
  const ar = i18n.language?.startsWith("ar");
  const {products, loading, error} = useProducts();
  const catalog = useOccasions(false, Boolean(occasion));
  const group = catalog.find(([id]) => id === occasion);
  const title = occasion
    ? group?.[ar ? 2 : 1] || (ar ? "مناسبة غير متاحة" : "Occasion unavailable")
    : t("categoryNames." + category, {defaultValue:category});
  const items = products.filter(p => occasion ? group && belongs(p, occasion) : p.category === category);

  return <Collection key={occasion ? "gift-" + occasion : category} products={items}
    loading={loading} error={error} title={title} singleCategory={!occasion}
    eyebrow={occasion ? (ar ? "تسوّق حسب المناسبة" : "Shop by Occasion") : t("categoryPage.eyebrow")} />;
}
