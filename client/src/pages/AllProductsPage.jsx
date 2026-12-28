import { useTranslation } from "react-i18next";
import Collection from "../components/MarsaProductGrid.jsx";
import { useProducts } from "../components/useProducts.js";

export default function AllProductsPage() {
  const { t } = useTranslation();
  const catalog = useProducts();
  return <Collection {...catalog} all title={t("allProducts.heading")} eyebrow={t("allProducts.eyebrow")} />;
}
