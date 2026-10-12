import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const CartContext = createContext();

// Normal product: product ID
// Variant product: product ID + variant ID
const getCartItemKey = (item) =>
  item.variantId
    ? `${item._id}:${item.variantId}`
    : item._id;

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

  const addToCart = (
    product,
    quantity = 1,
    variantId = null
  ) => {
    if (!product?._id) {
      return false;
    }

    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    // Find the selected variant in the actual product data.
    const selectedVariant = hasVariants
      ? product.variants.find(
          (variant) =>
            String(variant._id) === String(variantId)
        )
      : null;

    // Never add a variant product without a valid selection.
    if (hasVariants && !selectedVariant) {
      return false;
    }

    const stock = Number(
      selectedVariant
        ? selectedVariant.stock
        : product.stock
    );

    const requestedQuantity = Number(quantity);

    if (
      !Number.isFinite(stock) ||
      stock < 1 ||
      !Number.isSafeInteger(requestedQuantity) ||
      requestedQuantity < 1
    ) {
      return false;
    }

    const maxQuantity = Math.floor(stock);

    // Keep the product ID unchanged for backend orders.
    const selectedVariantId = selectedVariant
      ? String(selectedVariant._id)
      : null;

    const newItem = {
      ...product,
      variantId: selectedVariantId,
      variantSize: selectedVariant?.size || "",
      variantColor: selectedVariant?.color || "",
      stock: maxQuantity,
    };

    const newItemKey = getCartItemKey(newItem);

    // Do not report success when this item
    // has already reached its stock limit.
    const existingCartItem = cartItems.find(
      (item) => getCartItemKey(item) === newItemKey
    );

    const quantityInCart =
      Number(existingCartItem?.quantity) || 0;

    if (quantityInCart >= maxQuantity) {
      return false;
    }

    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => getCartItemKey(item) === newItemKey
      );

      if (existingItem) {
        return currentItems.map((item) =>
          getCartItemKey(item) === newItemKey
            ? {
                ...item,
                stock: maxQuantity,
                quantity: Math.min(
                  (Number(item.quantity) || 0) +
                    requestedQuantity,
                  maxQuantity
                ),
              }
            : item
        );
      }

      return [
        ...currentItems,
        {
          ...newItem,
          quantity: Math.min(
            requestedQuantity,
            maxQuantity
          ),
        },
      ];
    });

    return true;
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

        // Keep unavailable products so customers
        // can still remove them from the cart.
        if (!currentProduct) {
          return {
            ...item,
            stock: 0,
          };
        }

        const variants = Array.isArray(
          currentProduct.variants
        )
          ? currentProduct.variants
          : [];

        // Find this cart item's exact size/color variant.
        const selectedVariant = item.variantId
          ? variants.find(
              (variant) =>
                String(variant._id) ===
                String(item.variantId)
            )
          : null;

        // A product that requires variants must never
        // use total product stock for an old cart item.
        const currentStock = item.variantId
          ? selectedVariant
            ? Number(selectedVariant.stock)
            : 0
          : variants.length > 0
            ? 0
            : Number(currentProduct.stock);

        return {
          ...item,
          ...currentProduct,

          // Preserve the cart item's selected variant.
          variantId: item.variantId || null,
          variantSize:
            selectedVariant?.size ||
            item.variantSize ||
            "",
          variantColor:
            selectedVariant?.color ||
            item.variantColor ||
            "",

          // Stock belongs to this exact cart item.
          stock:
            Number.isSafeInteger(currentStock) &&
            currentStock > 0
              ? currentStock
              : 0,

          // Keep the customer's selected quantity.
          quantity: item.quantity,
        };
      })
    );
  }, []);

  const removeFromCart = (itemKey) => {
    setCartItems((currentItems) =>
      currentItems.filter(
        (item) => getCartItemKey(item) !== itemKey
      )
    );
  };

  const updateQuantity = (itemKey, quantity) => {
    setCartItems((currentItems) =>
      currentItems.map((item) => {
        if (getCartItemKey(item) !== itemKey) {
          return item;
        }

        const safeQuantity = Math.max(
          1,
          Math.min(
            Number(quantity) || 1,
            Number(item.stock) || 0
          )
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