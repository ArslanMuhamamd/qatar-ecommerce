
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const [wishlistItems, setWishlistItems] = useState(() => {
    try {
      const savedWishlist = localStorage.getItem(
        "qatarStoreWishlist"
      );

      return savedWishlist
        ? JSON.parse(savedWishlist)
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "qatarStoreWishlist",
      JSON.stringify(wishlistItems)
    );
  }, [wishlistItems]);

  const toggleWishlist = (product) => {
    setWishlistItems((currentItems) => {
      const alreadySaved = currentItems.some(
        (item) => item._id === product._id
      );

      if (alreadySaved) {
        return currentItems.filter(
          (item) => item._id !== product._id
        );
      }

      return [...currentItems, product];
    });
  };

  const isInWishlist = (productId) =>
    wishlistItems.some(
      (item) => item._id === productId
    );

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount: wishlistItems.length,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
