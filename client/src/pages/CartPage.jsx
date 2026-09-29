import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

function CartPage() {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartSubtotal,
  } = useCart();

  if (cartItems.length === 0) {
    return (
      <main className="cart-page">
        <div className="empty-cart">
          <h1>Your Cart</h1>

          <p>Your cart is currently empty.</p>

          <Link to="/" className="continue-shopping-btn">
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <div className="cart-heading">
        <div>
          <p className="section-eyebrow">YOUR ORDER</p>
          <h1>Shopping Cart</h1>
        </div>

        <button
          className="clear-cart-btn"
          onClick={clearCart}
        >
          Clear Cart
        </button>
      </div>

      <div className="cart-layout">
        <div className="cart-items">
          {cartItems.map((item) => (
            <div className="cart-item" key={item._id}>
              <Link
                to={`/products/${item.slug}`}
                className="cart-item-image"
              >
                {item.images && item.images.length > 0 ? (
                  <img
                    src={item.images[0]}
                    alt={item.name}
                  />
                ) : (
                  <div className="product-image-placeholder">
                    Product Image
                  </div>
                )}
              </Link>

              <div className="cart-item-info">
                <p className="product-category">
                  {item.category}
                </p>

                <Link to={`/products/${item.slug}`}>
                  <h3>{item.name}</h3>
                </Link>

                <p className="product-brand">
                  {item.brand}
                </p>

                <p className="cart-item-price">
                  QAR {item.price}
                </p>

                <div className="cart-quantity">
                  <button
                    onClick={() =>
                      updateQuantity(
                        item._id,
                        item.quantity - 1
                      )
                    }
                    disabled={item.quantity <= 1}
                  >
                    −
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    onClick={() =>
                      updateQuantity(
                        item._id,
                        item.quantity + 1
                      )
                    }
                    disabled={item.quantity >= item.stock}
                  >
                    +
                  </button>
                </div>

                <button
                  className="remove-cart-item"
                  onClick={() =>
                    removeFromCart(item._id)
                  }
                >
                  Remove
                </button>
              </div>

              <div className="cart-item-total">
                QAR {item.price * item.quantity}
              </div>
            </div>
          ))}
        </div>

        <aside className="cart-summary">
          <h2>Order Summary</h2>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>QAR {cartSubtotal}</strong>
          </div>

          <div className="summary-row">
            <span>Delivery</span>
            <span>Calculated at checkout</span>
          </div>

          <div className="summary-total">
            <span>Total</span>
            <strong>QAR {cartSubtotal}</strong>
          </div>

          <Link
             to="/checkout"
             className="checkout-btn"
        >
            Proceed to Checkout
          </Link>
          <Link
            to="/"
            className="continue-shopping-link"
          >
            Continue Shopping
          </Link>
        </aside>
      </div>
    </main>
  );
}

export default CartPage;