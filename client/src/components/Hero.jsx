function Hero() {
  return (
    <section className="hero">
      <div className="hero-content">
        <p className="hero-eyebrow">
          Flowers • Perfumes • Beauty • Gifts
        </p>

        <h1>
          Gifts for every
          <span> special moment.</span>
        </h1>

        <p className="hero-description">
          Discover perfumes, flowers, beauty essentials and thoughtful gifts
          with fast delivery across Qatar.
        </p>

        <div className="hero-buttons">
          <button className="hero-primary">
            Shop Now
          </button>

          <button className="hero-secondary">
            Explore Gifts
          </button>
        </div>
      </div>

      <div className="hero-feature">
        <div className="hero-feature-content">
          <span>Same-Day Delivery</span>

          <h2>
            Need a gift today?
          </h2>

          <p>
            Selected products can be delivered quickly across Qatar.
          </p>

          <button>
            Shop Gifts
          </button>
        </div>
      </div>
    </section>
  );
}

export default Hero;