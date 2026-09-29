import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function Header() {

      const { cartCount } = useCart();
  return (
    <>
      <div className="announcement-bar">
        Same-day delivery across Qatar • Secure online shopping
      </div>

      <header className="main-header">
        <div className="header-container">
          <Link to="/" className="logo">
            QatarStore
             </Link>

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
            <Link to="/cart">
              Cart ({cartCount})
            </Link>
          </div>
        </div>
      </header>

      <nav className="main-nav">
  <div className="nav-container">
    <Link to="/">Home</Link>
    <Link to="/category/perfumes">Perfumes</Link>
    <Link to="/category/flowers">Flowers</Link>
    <Link to="/category/beauty">Beauty</Link>
    <Link to="/category/gifts">Gifts</Link>
    <Link to="/category/toys">Toys</Link>
    <Link to="/category/mobile-accessories">
      Mobile Accessories
    </Link>
  </div>
</nav>
    </>
  );
}

export default Header;