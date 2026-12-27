import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// Request optimized Cloudinary images for faster loading.
// Existing local image paths and other image URLs still work.
function storefrontImageUrl(url, width) {
  if (
    !/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(
      url
    )
  ) {
    return url;
  }

  return url.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`
  );
}

function ProductDetails() {
  const { t, i18n } = useTranslation();

  const {
    addToCart,
    cartItems,
    showCartNotice,
  } = useCart();

  const {
    toggleWishlist,
    isInWishlist,
  } = useWishlist();

  const { slug } = useParams();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

  // Image currently displayed in the product gallery.
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // The size/color combination chosen by the customer.
  const [selectedVariantId, setSelectedVariantId] =
    useState("");

  const [addedToCart, setAddedToCart] = useState(false);

  // Approved product reviews.
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");

  const isArabic = i18n.language?.startsWith("ar");
  // Update the browser title and description
// when a product loads or the language changes.
useEffect(() => {
  if (!product || loading || error) return;

  const previousTitle = document.title;

  const descriptionTag = document.querySelector(
    'meta[name="description"]'
  );

  const previousDescription =
    descriptionTag?.getAttribute("content");

  const productName =
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  const productDescription =
    isArabic && product.descriptionAr?.trim()
      ? product.descriptionAr
      : product.description;

  const seoDescription = String(
    productDescription || ""
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  document.title = `${productName} | MARSA SELECT`;

  if (descriptionTag && seoDescription) {
    descriptionTag.setAttribute(
      "content",
      seoDescription
    );
  }

  return () => {
    document.title = previousTitle;

    if (
      descriptionTag &&
      previousDescription !== null
    ) {
      descriptionTag.setAttribute(
        "content",
        previousDescription
      );
    }
  };
}, [product, isArabic, loading, error]);

  const text = (english, arabic) =>
    isArabic ? arabic : english;

  // Load the current product.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      setLoading(true);
      setError("");
      setProduct(null);

      setQuantity(1);
      setSelectedVariantId("");
      setAddedToCart(false);
      setActiveImageIndex(0);

      try {
        const response = await fetch(
          `${API_URL}/api/products/slug/${encodeURIComponent(
            slug
          )}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "notFound"
              : "loadError"
          );
        }

        const data = await response.json();

        if (!data || !data._id) {
          throw new Error("loadError");
        }

        if (!controller.signal.aborted) {
          setProduct(data);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError(
            fetchError.message === "notFound"
              ? "notFound"
              : "loadError"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };


    fetchProduct();

    return () => {
      controller.abort();
    };
  }, [slug]);
  // Provide Google with product information in JSON-LD format.
useEffect(() => {
  if (!product || loading || error) return;

  const price = Number(product.price);

  if (!Number.isFinite(price) || price < 0) return;

  const productName =
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  const productDescription =
    isArabic && product.descriptionAr?.trim()
      ? product.descriptionAr
      : product.description;

  const productUrl =
    `${window.location.origin}/products/${encodeURIComponent(
      product.slug || slug
    )}`;

  const imageUrls = Array.isArray(product.images)
    ? product.images.filter(
        (image) =>
          typeof image === "string" &&
          /^https?:\/\//i.test(image)
      )
    : [];

  const productData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productName,
    description: productDescription || "",
    url: productUrl,
    ...(imageUrls.length > 0 && {
      image: imageUrls,
    }),
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "QAR",
      price: price.toFixed(2),
      availability:
        Number(product.stock) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  const script = document.createElement("script");

  script.type = "application/ld+json";
  script.id = "qatarstore-product-structured-data";
  script.textContent = JSON.stringify(productData).replace(
    /</g,
    "\\u003c"
  );

  document
    .getElementById("qatarstore-product-structured-data")
    ?.remove();

  document.head.appendChild(script);

  return () => {
    script.remove();
  };
}, [product, loading, error, isArabic, slug]);

  const productId = product?._id;

  // Identify products that require a size/color selection.
  const hasVariants =
    Array.isArray(product?.variants) &&
    product.variants.length > 0;

  // Find the exact size/color combination selected.
  const selectedVariant = hasVariants
    ? product.variants.find(
        (variant) => variant._id === selectedVariantId
      )
    : null;

  // Load only approved reviews for this product.
  useEffect(() => {
    if (!productId) {
      setReviews([]);
      setReviewCount(0);
      setAverageRating(0);
      setReviewsError("");
      setReviewsLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchReviews = async () => {
      setReviewsLoading(true);
      setReviewsError("");
      setReviews([]);
      setReviewCount(0);
      setAverageRating(0);

      try {
        const response = await fetch(
          `${API_URL}/api/reviews/product/${encodeURIComponent(
            productId
          )}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Could not load reviews.");
        }

        const data = await response.json();

        if (!Array.isArray(data.reviews)) {
          throw new Error("Invalid review data.");
        }

        if (!controller.signal.aborted) {
          setReviews(data.reviews);
          setReviewCount(data.reviews.length);

          const average = Number(data.averageRating);

          setAverageRating(
            Number.isFinite(average) &&
              average >= 0 &&
              average <= 5
              ? average
              : 0
          );
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setReviewsError(
            text(
              "Customer reviews are temporarily unavailable.",
              "مراجعات العملاء غير متاحة حالياً."
            )
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setReviewsLoading(false);
        }
      }
    };

    fetchReviews();

    return () => {
      controller.abort();
    };
  }, [productId]);

  // Count only the selected size/color in the cart.
  // Products without variants retain their original behavior.
  const itemInCart = product
    ? cartItems.find((item) => {
        if (item._id !== product._id) {
          return false;
        }

        if (hasVariants) {
          return (
            selectedVariant &&
            String(item.variantId) ===
              String(selectedVariant._id)
          );
        }

        return !item.variantId;
      })
    : null;

  const quantityInCart =
    Number(itemInCart?.quantity) || 0;

  // Use the selected variant's stock when applicable.
  const availableStock = hasVariants
    ? Number(selectedVariant?.stock) || 0
    : Number(product?.stock) || 0;

  // Prevent adding more than available stock.
  const remainingStock = Math.max(
    0,
    availableStock - quantityInCart
  );

  const selectedQuantity = Math.min(
    quantity,
    remainingStock
  );

  const handleAddToCart = () => {
    if (!product) {
      return;
    }

    // A size/color option must be selected before adding.
    if (hasVariants && !selectedVariant) {
      return;
    }

    const safeQuantity = Math.min(
      Number(quantity) || 1,
      remainingStock
    );

    if (
      !Number.isSafeInteger(safeQuantity) ||
      safeQuantity < 1 ||
      remainingStock <= 0
    ) {
      return;
    }

    // Preserve variant-aware cart behavior.
    addToCart(
      product,
      safeQuantity,
      selectedVariant?._id || null
    );

    showCartNotice(t("common.addedToCart"));

    setAddedToCart(true);

    window.setTimeout(() => {
      setAddedToCart(false);
    }, 2000);
  };

  const getCategoryLabel = (category) =>
    t(`categoryNames.${category}`, {
      defaultValue: category,
    });

  // Display a rating using five stars.
  const renderStars = (rating) => {
    const safeRating = Math.max(
      0,
      Math.min(5, Math.round(Number(rating) || 0))
    );

    return (
      <span
        aria-hidden="true"
        style={{
          color: "#f59e0b",
          letterSpacing: "2px",
        }}
      >
        {"★".repeat(safeRating)}

        <span style={{ color: "#d1d5db" }}>
          {"★".repeat(5 - safeRating)}
        </span>
      </span>
    );
  };

  const formatReviewDate = (value) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleDateString(
      isArabic ? "ar-QA" : "en-GB",
      {
        timeZone: "Asia/Qatar",
        year: "numeric",
        month: "short",
        day: "numeric",
      }
    );
  };

  if (loading) {
    return (
      <main className="product-details-page">
        <p>{t("productDetails.loading")}</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="product-details-page">
        <p role="alert">
          {error === "notFound"
            ? t("productDetails.notFound")
            : t("productDetails.loadError")}
        </p>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-details-page">
        <p>{t("productDetails.notFound")}</p>
      </main>
    );
  }

  const savedToWishlist = isInWishlist(product._id);

  // Use Arabic content when available.
  // Otherwise fall back to English.
  const productName =
    isArabic && product.nameAr?.trim()
      ? product.nameAr
      : product.name;

  const productDescription =
    isArabic && product.descriptionAr?.trim()
      ? product.descriptionAr
      : product.description;

  // Preserve compatibility with single-image products.
  const imageUrls = Array.isArray(product.images)
    ? product.images.filter(
        (url) =>
          typeof url === "string" && url.trim()
      )
    : [];

  // Prevent invalid indexes when changing products.
  const currentImageIndex = Math.min(
    activeImageIndex,
    Math.max(0, imageUrls.length - 1)
  );

  return (
    <main className="product-details-page">
      <div className="product-details-grid">
        {/* Product image gallery */}
        <div
          style={{
            minWidth: 0,
            width: "100%",
          }}
        >
          {/* Main product image */}
          <div className="product-details-image">
            {imageUrls.length > 0 ? (
              <img
                src={storefrontImageUrl(
                  imageUrls[currentImageIndex],
                  1200
                )}
                alt={`${productName} — ${text(
                  "Image",
                  "الصورة"
                )} ${currentImageIndex + 1}`}
              />
            ) : (
              <div className="product-image-placeholder">
                {t("common.productImage")}
              </div>
            )}
          </div>

          {/* Thumbnails appear only for multiple images */}
          {imageUrls.length > 1 && (
            <div
              role="group"
              aria-label={text(
                "Product image gallery",
                "معرض صور المنتج"
              )}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                marginTop: "14px",
              }}
            >
              {imageUrls.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() =>
                    setActiveImageIndex(index)
                  }
                  aria-label={`${text(
                    "View image",
                    "عرض الصورة"
                  )} ${index + 1}`}
                  aria-pressed={
                    index === currentImageIndex
                  }
                  style={{
                    width: "76px",
                    height: "76px",
                    padding: "5px",
                    border:
                      index === currentImageIndex
                        ? "2px solid #0f766e"
                        : "1px solid #d1d5db",
                    borderRadius: "10px",
                    background: "#ffffff",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={storefrontImageUrl(
                      url,
                      160
                    )}
                    alt={`${text(
                      "Thumbnail",
                      "صورة مصغرة"
                    )} ${index + 1}`}
                    loading="lazy"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product information */}
        <div className="product-details-info">
          <p className="product-category">
            {getCategoryLabel(product.category)}
          </p>

          <h1>{productName}</h1>

          {/* Rating summary near product name */}
          {!reviewsLoading &&
            !reviewsError &&
            reviewCount > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginBottom: "16px",
                }}
              >
                <span
                  aria-label={`${averageRating} out of 5 stars`}
                  style={{
                    fontSize: "20px",
                  }}
                >
                  {renderStars(averageRating)}
                </span>

                <strong>
                  {averageRating.toFixed(1)}
                </strong>

                <span
                  style={{
                    color: "#6b7280",
                    fontSize: "13px",
                  }}
                >
                  ({reviewCount}{" "}
                  {text(
                    reviewCount === 1
                      ? "review"
                      : "reviews",
                    "مراجعة"
                  )})
                </span>
              </div>
            )}

          <p className="product-brand">
            {product.brand}
          </p>

          <div className="product-details-price">
            <strong>
              {t("common.qar")}{" "}
              {product.price}
            </strong>

            {product.compareAtPrice && (
              <span>
                {t("common.qar")}{" "}
                {product.compareAtPrice}
              </span>
            )}
          </div>

          <p className="product-details-description">
            {productDescription}
          </p>

          {/* Size and color selection */}
          {hasVariants && (
            <div
              className="form-group"
              style={{ marginBottom: "20px" }}
            >
              <label
                htmlFor="product-variant"
                style={{
                  display: "block",
                  marginBottom: "8px",
                  fontWeight: 600,
                }}
              >
                {text(
                  "Select Size & Color",
                  "اختر المقاس واللون"
                )}
              </label>

              <select
                id="product-variant"
                value={selectedVariantId}
                onChange={(event) => {
                  setSelectedVariantId(
                    event.target.value
                  );
                  setQuantity(1);
                }}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                }}
              >
                <option value="">
                  {text(
                    "Choose an option",
                    "اختر أحد الخيارات"
                  )}
                </option>

                {product.variants.map((variant) => (
                  <option
                    key={variant._id}
                    value={variant._id}
                    disabled={
                      Number(variant.stock) <= 0
                    }
                  >
                    {[
                      variant.size
                        ? `${text(
                            "Size",
                            "المقاس"
                          )}: ${variant.size}`
                        : "",
                      variant.color
                        ? `${text(
                            "Color",
                            "اللون"
                          )}: ${variant.color}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" — ")}
                    {" — "}
                    {Number(variant.stock) > 0
                      ? `${variant.stock} ${text(
                          "available",
                          "متوفر"
                        )}`
                      : text(
                          "Out of Stock",
                          "نفدت الكمية"
                        )}
                  </option>
                ))}
              </select>

              {selectedVariant && (
                <p
                  style={{
                    marginTop: "10px",
                    color: "#0f766e",
                    fontWeight: 600,
                  }}
                >
                  {text(
                    "Selected option stock:",
                    "مخزون الخيار المحدد:"
                  )}{" "}
                  {selectedVariant.stock}
                </p>
              )}
            </div>
          )}

          {/* Stock information */}
          <p className="stock-status">
            {hasVariants && !selectedVariant
              ? text(
                  "Select a size/color option to see availability.",
                  "اختر المقاس أو اللون لمعرفة الكمية المتوفرة."
                )
              : availableStock > 0
                ? t("productDetails.available", {
                    count: availableStock,
                  })
                : t("common.outOfStock")}
          </p>

          {/* Quantity selector */}
          <div className="quantity-section">
            <label htmlFor="product-quantity">
              {t("productDetails.quantity")}
            </label>

            <select
              id="product-quantity"
              value={
                remainingStock > 0
                  ? selectedQuantity
                  : 0
              }
              onChange={(event) =>
                setQuantity(
                  Number(event.target.value)
                )
              }
              disabled={remainingStock <= 0}
            >
              {remainingStock <= 0 ? (
                <option value={0}>
                  {t("productDetails.noneAvailable")}
                </option>
              ) : (
                Array.from(
                  {
                    length: remainingStock,
                  },
                  (_, index) => index + 1
                ).map((number) => (
                  <option
                    key={number}
                    value={number}
                  >
                    {number}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Add to Cart */}
          <button
            type="button"
            className="product-details-cart-btn"
            onClick={handleAddToCart}
            disabled={
              (hasVariants && !selectedVariant) ||
              remainingStock <= 0
            }
          >
            {hasVariants && !selectedVariant
              ? text(
                  "Please Select Size & Color",
                  "يرجى اختيار المقاس واللون"
                )
              : addedToCart
                ? t("common.addedToCart")
                : availableStock <= 0
                  ? t("common.outOfStock")
                  : remainingStock <= 0
                    ? t("common.maxInCart")
                    : t("common.addToCart")}
          </button>

          {addedToCart && (
            <p
              role="status"
              aria-live="polite"
              style={{
                margin: "10px 0 0",
                textAlign: "center",
                fontWeight: 600,
                color: "#159447",
              }}
            >
              {t("common.addedToCart")}
            </p>
          )}

          {/* Wishlist */}
          <button
            type="button"
            className={`wishlist-toggle-btn ${
              savedToWishlist ? "is-saved" : ""
            }`}
            aria-pressed={savedToWishlist}
            onClick={() =>
              toggleWishlist(product)
            }
          >
            {savedToWishlist
              ? t("common.removeWishlist")
              : t("common.addWishlist")}
          </button>
        </div>
      </div>

      {/* Public customer reviews */}
      <section
        aria-label={text(
          "Customer Reviews",
          "مراجعات العملاء"
        )}
        style={{
          marginTop: "40px",
          marginBottom: "32px",
          padding: "24px",
          border: "1px solid #e5e7eb",
          borderRadius: "14px",
          background: "#ffffff",
        }}
      >
        <h2
          style={{
            marginTop: 0,
            marginBottom: "16px",
            fontSize: "24px",
          }}
        >
          ⭐{" "}
          {text(
            "Customer Reviews",
            "مراجعات العملاء"
          )}
        </h2>

        {reviewsLoading ? (
          <p style={{ color: "#6b7280" }}>
            {text(
              "Loading customer reviews...",
              "جارٍ تحميل مراجعات العملاء..."
            )}
          </p>
        ) : reviewsError ? (
          <p
            role="alert"
            style={{ color: "#b91c1c" }}
          >
            {text(
              "Customer reviews are temporarily unavailable.",
              "مراجعات العملاء غير متاحة حالياً."
            )}
          </p>
        ) : reviewCount === 0 ? (
          <div>
            <p style={{ color: "#6b7280" }}>
              {text(
                "No customer reviews yet. Be the first to review this product after delivery!",
                "لا توجد مراجعات لهذا المنتج بعد. كن أول من يقيّم هذا المنتج بعد التوصيل!"
              )}
            </p>
          </div>
        ) : (
          <>
            {/* Average rating and review count */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "14px",
                marginBottom: "24px",
                paddingBottom: "20px",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <strong
                style={{
                  fontSize: "36px",
                  color: "#111827",
                }}
              >
                {averageRating.toFixed(1)}
              </strong>

              <div>
                <div
                  style={{ fontSize: "24px" }}
                  aria-label={`${averageRating} out of 5 stars`}
                >
                  {renderStars(averageRating)}
                </div>

                <span
                  style={{
                    color: "#6b7280",
                    fontSize: "13px",
                  }}
                >
                  {reviewCount}{" "}
                  {text(
                    reviewCount === 1
                      ? "verified review"
                      : "verified reviews",
                    "مراجعة من مشترٍ موثّق"
                  )}
                </span>
              </div>
            </div>

            {/* Approved customer reviews */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              {reviews.map((review) => (
                <article
                  key={review._id}
                  style={{
                    paddingBottom: "20px",
                    borderBottom:
                      "1px solid #e5e7eb",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                      marginBottom: "8px",
                    }}
                  >
                    <span
                      aria-label={`${review.rating} out of 5 stars`}
                      style={{
                        fontSize: "20px",
                      }}
                    >
                      {renderStars(review.rating)}
                    </span>

                    <span
                      style={{
                        padding: "5px 10px",
                        background: "#ecfdf5",
                        color: "#047857",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    >
                      ✓{" "}
                      {text(
                        "Verified Purchase",
                        "شراء موثّق"
                      )}
                    </span>
                  </div>

                  <p
                    dir={
                      review.language === "ar"
                        ? "rtl"
                        : "ltr"
                    }
                    style={{
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      lineHeight: 1.8,
                      color: "#374151",
                      margin: "12px 0",
                    }}
                  >
                    {review.comment}
                  </p>

                  <p
                    style={{
                      margin: 0,
                      fontSize: "12px",
                      color: "#6b7280",
                    }}
                  >
                    {formatReviewDate(
                      review.createdAt
                    )}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}

        {/* Guide verified customers to the review form */}
        <div
          style={{
            marginTop: "22px",
            paddingTop: "18px",
            borderTop: "1px solid #e5e7eb",
          }}
        >
          <p
            style={{
              fontSize: "14px",
              color: "#6b7280",
              lineHeight: 1.7,
            }}
          >
            {text(
              "Purchased this product? After delivery, use your order number and private tracking code to leave a review.",
              "هل اشتريت هذا المنتج؟ بعد التوصيل، استخدم رقم طلبك ورمز التتبع الخاص لكتابة مراجعة."
            )}
          </p>

          <Link
            to="/track-order"
            style={{
              display: "inline-block",
              marginTop: "6px",
              padding: "11px 18px",
              background: "#0f766e",
              color: "#ffffff",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "600",
              fontSize: "14px",
            }}
          >
            {text(
              "Write a Verified Review →",
              "اكتب مراجعة موثّقة ←"
            )}
          </Link>
        </div>
      </section>
    </main>
  );
}

export default ProductDetails;