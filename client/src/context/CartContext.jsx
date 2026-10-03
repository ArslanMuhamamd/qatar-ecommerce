
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";



const CartContext = createContext();

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("qatarStoreCart");

      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  // Cart notification
  const [cartNotice, setCartNotice] = useState(null);

  const showCartNotice = (message) => {
    setCartNotice({ message });
  };

  // Automatically hide the notification after 3 seconds
  useEffect(() => {
    if (!cartNotice) {
      return;
    }

    const timer = setTimeout(() => {
      setCartNotice(null);
    }, 3000);

    return () => clearTimeout(timer);
  }, [cartNotice]);

  // Save cart items to localStorage
  useEffect(() => {
    localStorage.setItem(
      "qatarStoreCart",
      JSON.stringify(cartItems)
    );
  }, [cartItems]);

  const addToCart = (product, quantity = 1) => {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item._id === product._id
      );

      if (existingItem) {
        return currentItems.map((item) =>
          item._id === product._id
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + quantity,
                  product.stock
                ),
              }
            : item
        );
      }

      return [
        ...currentItems,
        {
          ...product,
          quantity: Math.min(quantity, product.stock),
        },
      ];
    });
  };

  const syncCartProducts = useCallback((activeProducts) => {
  const productsById = new Map(
    activeProducts.map((product) => [
      product._id,
      product,
    ])
  );

  setCartItems((currentItems) =>
    currentItems.map((item) => {
      const currentProduct = productsById.get(item._id);

      // Keep inactive or deleted products in the cart
      // so customers can still remove them.
      if (!currentProduct) {
        return item;
      }

      return {
        ...item,
        ...currentProduct,
        quantity: item.quantity,
      };
    })
  );
}, []);

  const removeFromCart = (productId) => {
    setCartItems((currentItems) =>
      currentItems.filter(
        (item) => item._id !== productId
      )
    );
  };

  const updateQuantity = (productId, quantity) => {
    setCartItems((currentItems) =>
      currentItems.map((item) => {
        if (item._id !== productId) {
          return item;
        }

        const safeQuantity = Math.max(
          1,
          Math.min(quantity, item.stock)
        );

        return {
          ...item,
          quantity: safeQuantity,
        };
      })
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.reduce(
  (total, item) => total + item.quantity,
  0
);

  const cartSubtotal = cartItems.reduce(
    (total, item) =>
      total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
     value={{
  cartItems,
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
  cartCount,
  cartSubtotal,
  cartNotice,
  showCartNotice,
  syncCartProducts,
}}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
