import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

function Hero() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <section className="hero">
      <div className="hero-content">
        <p className="hero-eyebrow">
          {t("hero.eyebrow")}
        </p>

        <h1>
          {t("hero.titleMain")}
          <span>{t("hero.titleAccent")}</span>
        </h1>

        <p className="hero-description">
          {t("hero.description")}
        </p>

        <div className="hero-buttons">
          <button
            type="button"
            className="hero-primary"
            onClick={() => navigate("/products")}
          >
            {t("hero.shopNow")}
          </button>

          <button
            type="button"
            className="hero-secondary"
            onClick={() =>
              navigate("/category/gifts")
            }
          >
            {t("hero.exploreGifts")}
          </button>
        </div>
      </div>

      <div className="hero-feature">
        <div className="hero-feature-content">
          <span>
            {t("hero.featureLabel")}
          </span>

          <h2>
            {t("hero.featureTitle")}
          </h2>

          <p>
            {t("hero.featureDescription")}
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/category/gifts")
            }
          >
            {t("hero.shopGifts")}
          </button>
        </div>
      </div>
    </section>
  );
}

export default Hero;