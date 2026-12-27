import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./Collection.css";

function Hero() {
  const { t } = useTranslation();
  return (
    <section className="qs-banner">
      <div className="qs-photo" aria-hidden="true" />
      <div className="qs-copy">
        <p className="qs-label">{t("hero.eyebrow")}</p>
        <h1>{t("hero.titleMain")}<span>{t("hero.titleAccent")}</span></h1>
        <p className="qs-summary">{t("hero.description")}</p>
        <div className="qs-links">
          <Link to="/products">{t("hero.shopNow")}</Link>
          <Link to="/category/gifts">{t("hero.exploreGifts")}</Link>
        </div>
      </div>
    </section>
  );
}

export default Hero;
