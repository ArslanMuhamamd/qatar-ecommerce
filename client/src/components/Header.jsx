function Header() {
  return (
    <>
      <div className="announcement-bar">
        Same-day delivery across Qatar • Secure online shopping
      </div>

      <header className="main-header">
        <div className="header-container">
          <div className="logo">
            QatarStore
          </div>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search perfumes, flowers, beauty..."
            />
            <button>Search</button>
          </div>

          <div className="header-actions">
            <span>Account</span>
            <span>Wishlist</span>
            <span>Cart (0)</span>
          </div>
        </div>
      </header>

      <nav className="main-nav">
        <div className="nav-container">
          <a href="#">Home</a>
          <a href="#">Perfumes</a>
          <a href="#">Flowers</a>
          <a href="#">Beauty</a>
          <a href="#">Gifts</a>
          <a href="#">Toys</a>
          <a href="#">Mobile Accessories</a>
        </div>
      </nav>
    </>
  );
}

export default Header;