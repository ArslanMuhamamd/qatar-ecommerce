
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

function Header() {

const { cartCount, cartNotice } = useCart();
const { wishlistCount } = useWishlist();

  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchTerm.trim();

    if (!query) {
      return;
    }

    navigate(`/search?q=${encodeURIComponent(query)}`);
  };
   const logoImage = null;
  return (
    <>
      <div className="announcement-bar">
        Same-day delivery across Qatar • Secure online shopping
      </div>

      <header className="main-header">
        <div className="header-container">
          <Link to="/" className="logo">
          {logoImage ? (
            <img
              src={logoImage}
              alt="QatarStore"
              className="logo-image"
            />
          ) : (
            <span>QatarStore</span>
          )}
        </Link>

          <form className="search-box" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search perfumes, flowers, beauty..."
              aria-label="Search products"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />

            <button type="submit">Search</button>
          </form>

          <div className="header-actions">
            <span>Account</span>
            <Link to="/wishlist">
            Wishlist ({wishlistCount})
          </Link>

            <Link to="/cart">
              Cart ({cartCount})
            </Link>
            {cartNotice && (
  <span className="header-cart-notice" role="status">
    {cartNotice.message}
  </span>
)}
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
