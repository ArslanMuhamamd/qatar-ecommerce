import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import "./CartPage.css";
import DeliveryProgress from "../components/DeliveryProgress";
import { useCart } from "../context/CartContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// Give each cart item a unique identity.
// Normal product: product ID
// Variant product: product ID + variant ID
const getCartItemKey = (item) =>
  item.variantId
    ? `${item._id}:${item.variantId}`
    : item._id;

function CartPage() {
  const { t, i18n } = useTranslation();

  const isArabic = i18n.language?.startsWith("ar");

  const text = (english, arabic) =>
    isArabic ? arabic : english;

  // Preserve translated category names and fallback.
  const getCategoryLabel = (category) =>
    t(`categoryNames.${category}`, {
      defaultValue: category || "",
    });

  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    syncCartProducts,
  } = useCart();

  const [currentProducts, setCurrentProducts] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [goal, setGoal] = useState(null);

  // Refresh product prices and stock when the cart
  // opens, when Refresh Cart is clicked, and when
  // the customer returns to this browser tab.
  useEffect(() => {
    let controller;

    const fetchProducts = async () => {
      controller?.abort();

      controller = new AbortController();

      const currentController = controller;

      setLoading(true);
      setGoal(null);
      // Quotes require an area. Only read the store-wide thresholds here.
      // Never apply the sample area's delivery fee to this customer's cart.
      fetch(`${API_URL}/api/orders/delivery-quote?area=Doha`, {
        cache: "no-store", signal: currentController.signal,
      }).then(response => response.ok ? response.json() : null)
        .then(data => {
          if (!currentController.signal.aborted && data?.currency === "QAR")
            setGoal({freeAt: data.freeAt, minimum: data.minimum});
        })
        .catch(() => {}); // A missing promotion must never block checkout.
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: currentController.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Could not check current prices and stock."
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid product information received."
          );
        }

        if (!currentController.signal.aborted) {
          setCurrentProducts(data);
          syncCartProducts(data);
        }
      } catch (err) {
        if (
          !currentController.signal.aborted &&
          err.name !== "AbortError"
        ) {
          setError("refresh-error");
        }
      } finally {
        if (!currentController.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (cartItems.length > 0) {
      fetchProducts();
    } else {
      setLoading(false);
    }

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        cartItems.length > 0
      ) {
        fetchProducts();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      controller?.abort();
    };
  }, [
    cartItems.length,
    refreshKey,
    syncCartProducts,
  ]);

  // Find current active products by their IDs.
  const productsById = useMemo(
    () =>
      new Map(
        currentProducts.map((product) => [
          product._id,
          product,
        ])
      ),
    [currentProducts]
  );

  // Build cart rows with stock for the exact
  // selected size/color combination.
  const cartRows = cartItems.map((item) => {
    const currentProduct = productsById.get(
      item._id
    );

    const variants = Array.isArray(
      currentProduct?.variants
    )
      ? currentProduct.variants
      : [];

    const hasVariants = variants.length > 0;

    const selectedVariant = item.variantId
      ? variants.find(
          (variant) =>
            String(variant._id) ===
            String(item.variantId)
        )
      : null;

    // An older cart item might not have a variant ID.
    const requiresVariant =
      hasVariants && !item.variantId;

    // The selected variant may have been deleted.
    const missingVariant =
      Boolean(item.variantId) && !selectedVariant;

    let stock = 0;

    if (currentProduct) {
      if (hasVariants || item.variantId) {
        // Use only the selected variant's stock.
        stock = selectedVariant
          ? Number(selectedVariant.stock) || 0
          : 0;
      } else {
        // Normal product without variants.
        stock = Number(currentProduct.stock) || 0;
      }
    }

    return {
      item,
      currentProduct,
      selectedVariant,
      requiresVariant,
      missingVariant,
      stock,
    };
  });

  const verified = !loading && !error;

  // Calculate subtotal from current database prices.
  const currentSubtotal = cartRows.reduce(
    (total, { item, currentProduct }) => {
      if (!currentProduct) {
        return total;
      }

      return (
        total +
        Number(currentProduct.price) *
          Number(item.quantity)
      );
    },
    0
  );

  // Allow checkout only when every selected product
  // and variant has sufficient inventory.
  const canCheckout = (() => {
    if (!verified || cartRows.length === 0) {
      return false;
    }

    const quantitiesByProduct = new Map();
    const quantitiesByVariant = new Map();

    for (const {
      item,
      currentProduct,
      selectedVariant,
      requiresVariant,
      missingVariant,
      stock,
    } of cartRows) {
      // Products must still be active and available.
      if (!currentProduct) {
        return false;
      }

      // Reject missing or deleted variant selections.
      if (requiresVariant || missingVariant) {
        return false;
      }

      const variants = Array.isArray(
        currentProduct.variants
      )
        ? currentProduct.variants
        : [];

      // Variant products require a valid selection.
      if (variants.length > 0 && !selectedVariant) {
        return false;
      }

      // Normal products must not have a variant ID.
      if (variants.length === 0 && item.variantId) {
        return false;
      }

      const quantity = Number(item.quantity);

      if (
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        !Number.isSafeInteger(stock) ||
        stock < 1 ||
        quantity > stock
      ) {
        return false;
      }

      // Check the combined quantity for this product.
      const productTotal =
        (quantitiesByProduct.get(item._id) || 0) +
        quantity;

      if (
        !Number.isSafeInteger(productTotal) ||
        productTotal > Number(currentProduct.stock)
      ) {
        return false;
      }

      quantitiesByProduct.set(
        item._id,
        productTotal
      );

      // Check the exact size/color combination.
      const itemKey = getCartItemKey(item);

      const variantTotal =
        (quantitiesByVariant.get(itemKey) || 0) +
        quantity;

      if (
        !Number.isSafeInteger(variantTotal) ||
        variantTotal > stock
      ) {
        return false;
      }

      quantitiesByVariant.set(
        itemKey,
        variantTotal
      );
    }

    return true;
  })();

  // Comparison prices are informational. Checkout still uses live prices.
  const savings = canCheckout ? cartRows.reduce((sum, { item, currentProduct }) => {
    const before = Number(currentProduct.compareAtPrice);
    const price = Number(currentProduct.price);
    return Number.isFinite(before) && before > price
      ? sum + (before - price) * Number(item.quantity)
      : sum;
  }, 0) : 0;

  // Empty cart.
  if (cartItems.length === 0) {
    return (
      <main className="cart-page ms-cart">
        <div className="empty-cart">
          <h1>{t("cart.yourCart")}</h1>

          <p>{t("cart.emptyCart")}</p>

          <Link
            to="/"
            className="continue-shopping-btn"
          >
            {t("common.continueShopping")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page ms-cart">
      {/* Cart heading */}
      <div className="cart-heading">
        <div>
          <p className="section-eyebrow">
            {t("cart.eyebrow")}
          </p>

          <h1>{t("cart.shoppingCart")}</h1>
        </div>

        <div className="ms-tools">
          <button
            type="button"
            className="cart-refresh-btn"
            disabled={loading}
            onClick={() =>
              setRefreshKey(
                (current) => current + 1
              )
            }
          >
            {loading
              ? t("cart.checking")
              : t("cart.refreshCart")}
          </button>
          <button
            type="button"
            className="clear-cart-btn"
            onClick={() => {
              if (window.confirm(text("Remove all items from your cart?", "هل تريد إزالة جميع المنتجات من السلة؟"))) clearCart();
            }}
          >
            {t("cart.clearCart")}
          </button>
        </div>
      </div>

      {/* Loading information */}
      {loading && (
        <p>{t("cart.checkingAvailability")}</p>
      )}

      {/* Refresh error */}
      {error && (
        <p role="alert">
          {t("cart.refreshError")}
        </p>
      )}

      <div className="cart-layout">
        <div className="cart-items">
          {cartRows.map(
            ({
              item,
              currentProduct,
              selectedVariant,
              requiresVariant,
              missingVariant,
              stock,
            }) => {
              // Use the current product when available.
              // Otherwise keep saved information so
              // the customer can remove unavailable items.
              const product =
                currentProduct || item;

              const quantity = Number(
                item.quantity
              );

              const itemKey = getCartItemKey(item);

              const unavailable =
                verified && !currentProduct;

              const outOfStock =
                verified &&
                Boolean(currentProduct) &&
                stock <= 0 &&
                !requiresVariant &&
                !missingVariant;

              const insufficientStock =
                verified &&
                Boolean(currentProduct) &&
                stock > 0 &&
                quantity > stock;

              // Fallback image for unavailable products.
              const name = isArabic && product.nameAr?.trim() ? product.nameAr : product.name;
              const productImage = (
                <div className="cart-item-image">
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={name}
                    />
                  ) : (
                    <div className="product-image-placeholder">
                      {t("common.productImage")}
                    </div>
                  )}
                </div>
              );

              return (
                <div
                  className="cart-item" data-unavailable={unavailable || missingVariant || outOfStock || undefined}
                  key={itemKey}
                >
                  {/* Product image */}
                  {verified && currentProduct ? (
                    <Link
                      to={`/products/${currentProduct.slug}`}
                      className="cart-item-image"
                    >
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={name}
                        />
                      ) : (
                        <div className="product-image-placeholder">
                          {t("common.productImage")}
                        </div>
                      )}
                    </Link>
                  ) : (
                    productImage
                  )}

                  {/* Product information */}
                  <div className="cart-item-info">
                    <p className="product-category">
                      {getCategoryLabel(
                        product.category
                      )}
                    </p>

                    {/* Product name */}
                    {verified && currentProduct ? (
                      <Link
                        to={`/products/${currentProduct.slug}`}
                      >
                        <h3>
                          {isArabic &&
                          currentProduct.nameAr?.trim()
                            ? currentProduct.nameAr
                            : currentProduct.name}
                        </h3>
                      </Link>
                    ) : (
                      <h3>
                        {isArabic &&
                        item.nameAr?.trim()
                          ? item.nameAr
                          : item.name}
                      </h3>
                    )}

                    {/* Brand */}
                    <p className="product-brand">
                      {product.brand}
                    </p>

                    {/* Selected size and color */}
                    {(item.variantId ||
                      requiresVariant) && (
                      <p
                        style={{
                          margin: "8px 0",
                          color: "#374151",
                          fontWeight: 600,
                        }}
                      >
                        {requiresVariant
                          ? text(
                              "Size/color selection required",
                              "يجب اختيار المقاس أو اللون"
                            )
                          : [
                              selectedVariant?.size ||
                              item.variantSize
                                ? `${text(
                                    "Size",
                                    "المقاس"
                                  )}: ${
                                    selectedVariant?.size ||
                                    item.variantSize
                                  }`
                                : "",
                              selectedVariant?.color ||
                              item.variantColor
                                ? `${text(
                                    "Color",
                                    "اللون"
                                  )}: ${
                                    selectedVariant?.color ||
                                    item.variantColor
                                  }`
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" — ") ||
                            text(
                              "Selected option",
                              "الخيار المحدد"
                            )}
                      </p>
                    )}

                    {/* Missing size/color selection */}
                    {verified &&
                      currentProduct &&
                      requiresVariant && (
                        <p className="cart-item-warning">
                          {text(
                            "This product now requires a size/color selection. Please remove this item and select an option.",
                            "هذا المنتج يتطلب الآن اختيار المقاس أو اللون. يُرجى إزالة المنتج واختيار أحد الخيارات."
                          )}
                        </p>
                      )}

                    {/* Variant removed from product */}
                    {verified &&
                      currentProduct &&
                      missingVariant && (
                        <p className="cart-item-warning">
                          {text(
                            "The selected size/color option is no longer available. Please remove this item.",
                            "المقاس أو اللون المحدد لم يعد متاحًا. يُرجى إزالة هذا المنتج."
                          )}
                        </p>
                      )}

                    {/* Current product price */}
                    {verified && currentProduct ? (
                      <p className="cart-item-price">
                        {t("common.qar")}{" "}
                        {Number(
                          currentProduct.price
                        ).toFixed(2)}
                        {Number(currentProduct.compareAtPrice) > Number(currentProduct.price) && (
                          <del>{t("common.qar")} {Number(currentProduct.compareAtPrice).toFixed(2)}</del>
                        )}
                      </p>
                    ) : (
                      <p className="cart-item-price">
                        {error
                          ? t(
                              "cart.priceNotVerified"
                            )
                          : loading
                            ? t(
                                "cart.checkingPrice"
                              )
                            : t(
                                "cart.priceUnavailable"
                              )}
                      </p>
                    )}

                    {/* Product unavailable */}
                    {unavailable && (
                      <p className="cart-item-warning">
                        {t("cart.unavailable")}
                      </p>
                    )}

                    {/* Out of stock */}
                    {outOfStock && (
                      <p className="cart-item-warning">
                        {t(
                          "cart.outOfStockMessage"
                        )}
                      </p>
                    )}

                    {/* Insufficient stock */}
                    {insufficientStock && (
                      <p className="cart-item-warning">
                        {stock}{" "}
                        {t("cart.onlyAvailable")}
                      </p>
                    )}

                    {/* Available stock for this exact item */}
                    {verified &&
                      currentProduct &&
                      stock > 0 && (
                        <p>
                          {stock}{" "}
                          {t(
                            "cart.currentlyInStock"
                          )}
                        </p>
                      )}

                    <div className="ms-line-tools">
                      {!(unavailable || missingVariant || requiresVariant || outOfStock) && (
                        <div className="cart-quantity">
                          {/* Decrease quantity */}
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                itemKey,
                                quantity - 1
                              )
                            }
                            disabled={
                              !verified ||
                              !currentProduct ||
                              stock <= 0 ||
                              quantity <= 1
                            }
                            aria-label={t(
                              "cart.decreaseQuantity"
                            )}
                          >
                            −
                          </button>
                          <span>{quantity}</span>
                          {/* Increase quantity */}
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                itemKey,
                                quantity + 1
                              )
                            }
                            disabled={
                              !verified ||
                              !currentProduct ||
                              stock <= 0 ||
                              quantity >= stock
                            }
                            aria-label={t(
                              "cart.increaseQuantity"
                            )}
                          >
                            +
                          </button>
                        </div>
                      )}
                      {/* Remove only this cart item */}
                      <button
                        type="button"
                        className="remove-cart-item"
                        aria-label={`${t("common.remove")} — ${name}`}
                        onClick={() =>
                          removeFromCart(itemKey)
                        }
                      >
                        {t("common.remove")}
                      </button>
                    </div>
                  </div>

                  {/* Product line total */}
                  <div className="cart-item-total">
                    {verified && currentProduct
                      ? `${t("common.qar")} ${(
                          Number(
                            currentProduct.price
                          ) * quantity
                        ).toFixed(2)}`
                      : "—"}
                  </div>
                </div>
              );
            }
          )}
        </div>

        {/* Order summary */}
        <aside className="cart-summary">
          <h2>{t("cart.orderSummary")}</h2>

          {savings > 0 && (
            <>
              <div className="summary-row">
                <span>{text("Before discounts", "قبل الخصومات")}</span>
                <strong>{t("common.qar")} {(currentSubtotal + savings).toFixed(2)}</strong>
              </div>
              <div className="summary-row ms-discount">
                <span>{text("You save", "التوفير")}</span>
                <strong><bdi>−{t("common.qar")} {savings.toFixed(2)}</bdi></strong>
              </div>
            </>
          )}

          <div className="summary-row">
            <span>{t("cart.delivery")}</span>

            <span>
              {t("cart.calculatedCheckout")}
            </span>
          </div>

          <div className="summary-total">
            <span>{t(canCheckout ? "cart.subtotal" : "cart.subtotalActive")}</span>

            <strong>
              {verified
                ? `${t("common.qar")} ${currentSubtotal.toFixed(
                    2
                  )}`
                : "—"}
            </strong>
          </div>

          {canCheckout && goal && <DeliveryProgress cart quote={goal}
            cents={Math.round(currentSubtotal * 100)} arabic={isArabic} />}

          {/* Checkout warning */}
          {!canCheckout && verified && (
            <p
              role="alert"
              className="cart-item-warning"
            >
              {t("cart.checkoutWarning")}
            </p>
          )}

          {/* Proceed to checkout */}
          {canCheckout ? (
            <Link
              to="/checkout"
              className="checkout-btn"
            >
              {t("cart.proceedCheckout")}
            </Link>
          ) : (
            <span
              className="checkout-btn"
              aria-disabled="true"
            >
              {t("cart.proceedCheckout")}
            </span>
          )}

          <Link className="ms-delivery-link" to="/delivery-policy">
            {t("footer.deliveryPolicy")}
          </Link>
          {/* Continue shopping */}
          <Link
            to="/"
            className="continue-shopping-link"
          >
            {t("common.continueShopping")}
          </Link>
        </aside>
      </div>
    </main>
  );
}

export default CartPage;