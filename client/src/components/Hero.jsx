import { useTranslation } from "react-i18next";

function Hero() {
  const { t } = useTranslation();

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
          <button className="hero-primary">
            {t("hero.shopNow")}
          </button>

          <button className="hero-secondary">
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

          <button>
            {t("hero.shopGifts")}
          </button>
        </div>
      </div>
    </section>
  );
}

export default Hero;