import { useEffect, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function AdminEditProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const imageInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: "",
    nameAr: "",
    slug: "",
    description: "",
    descriptionAr: "",
    brand: "",
    category: "",
    price: "",
    compareAtPrice: "",
    stock: "",
    image: "",
    isFeatured: false,
    isActive: true,
  });

  // Keep existing variant IDs when editing products.
  const [variants, setVariants] = useState([]);

  // Total stock of all size/color combinations.
  const totalVariantStock = variants.reduce(
    (total, variant) =>
      total + (Number(variant.stock) || 0),
    0
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // New image selected from the computer.
  const [selectedImage, setSelectedImage] =
    useState(null);

  // Temporary browser image preview.
  const [imagePreviewUrl, setImagePreviewUrl] =
    useState("");

  // Remember a successful upload if saving fails.
  const [uploadedImage, setUploadedImage] =
    useState(null);

  // Load the existing product using the configured API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const token = localStorage.getItem("adminToken");

        if (!token) {
          throw new Error(
            "Admin session not found. Please sign in again."
          );
        }

        const response = await fetch(
          `${API_URL}/api/products/${encodeURIComponent(
            productId
          )}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch product"
          );
        }

        if (!controller.signal.aborted) {
          setFormData({
            name: data.name || "",
            nameAr: data.nameAr || "",
            slug: data.slug || "",
            description: data.description || "",
            descriptionAr: data.descriptionAr || "",
            brand: data.brand || "",
            category: data.category || "",
            price: data.price ?? "",
            compareAtPrice: data.compareAtPrice ?? "",
            stock: data.stock ?? "",
            image: data.images?.[0] || "",
            isFeatured: data.isFeatured ?? false,
            isActive: data.isActive ?? true,
          });

          // Preserve MongoDB IDs for existing variants.
          // This is important for orders that reference
          // a specific size/color combination.
          setVariants(
            Array.isArray(data.variants)
              ? data.variants.map((variant) => ({
                  _id: variant._id,
                  size: variant.size || "",
                  color: variant.color || "",
                  stock: String(variant.stock ?? 0),
                }))
              : []
          );
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setLoadError(
            fetchError.message ||
              "Could not load product."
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
  }, [productId]);

  // Preview the new image without uploading it.
  // Clean up the temporary browser URL.
  useEffect(() => {
    if (!selectedImage) {
      setImagePreviewUrl("");
      return;
    }

    const previewUrl =
      URL.createObjectURL(selectedImage);

    setImagePreviewUrl(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [selectedImage]);

  // Add a new size/color combination.
  const addVariant = () => {
    setVariants((current) => [
      ...current,
      {
        clientId: crypto.randomUUID(),
        size: "",
        color: "",
        stock: "0",
      },
    ]);
  };

  // Update one field without changing the variant ID.
  const updateVariant = (index, field, value) => {
    setVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  };

  // Remove a variant from the form.
  const removeVariant = (index) => {
    setVariants((current) =>
      current.filter(
        (_, variantIndex) => variantIndex !== index
      )
    );
  };

  // Update form fields and checkboxes.
  const handleChange = (event) => {
    const { name, value, type, checked } =
      event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]:
        type === "checkbox" ? checked : value,
    }));
  };

  // Remove the newly selected replacement image.
  // The original saved product image remains intact.
  const clearSelectedImage = () => {
    setSelectedImage(null);
    setUploadedImage(null);

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  // Validate the selected image before previewing.
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      clearSelectedImage();
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      clearSelectedImage();

      setError(
        "Only JPG, PNG, and WebP images are supported."
      );

      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      clearSelectedImage();

      setError(
        "Product images must be 5 MB or smaller."
      );

      return;
    }

    setSelectedImage(file);
    setUploadedImage(null);
    setError("");
  };

  // Securely upload an image through the backend.
  // Cloudinary credentials are never sent to React.
  const uploadProductImage = async (token, file) => {
    const uploadData = new FormData();

    uploadData.append("image", file);

    const response = await fetch(
      `${API_URL}/api/products/upload-image`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: uploadData,
      }
    );

    const data = await response
      .json()
      .catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message ||
          "Image upload failed. Please try again."
      );
    }

    if (
      typeof data?.imageUrl !== "string" ||
      !data.imageUrl.startsWith("https://") ||
      typeof data?.publicId !== "string"
    ) {
      throw new Error(
        "The image server returned an invalid response."
      );
    }

    return {
      imageUrl: data.imageUrl,
      publicId: data.publicId,
    };
  };

  // Save changes using the configured API.
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error(
          "Admin session not found. Please sign in again."
        );
      }

      // Prepare variants while preserving existing
      // MongoDB IDs and referenced combinations.
      const preparedVariants = variants.map(
        (variant) => ({
          ...(variant._id
            ? { _id: variant._id }
            : {}),
          size: variant.size.trim(),
          color: variant.color.trim(),
          stock:
            String(variant.stock).trim() === ""
              ? NaN
              : Number(variant.stock),
        })
      );

      // Every variant needs a size or color and
      // a valid whole-number stock quantity.
      if (
        preparedVariants.some(
          (variant) =>
            (!variant.size && !variant.color) ||
            !Number.isSafeInteger(variant.stock) ||
            variant.stock < 0
        )
      ) {
        throw new Error(
          "Each variant needs a size or color and a valid whole-number stock."
        );
      }

      // Prevent duplicate size/color combinations.
      const combinations = preparedVariants.map(
        (variant) =>
          JSON.stringify([
            variant.size.toLowerCase(),
            variant.color.toLowerCase(),
          ])
      );

      if (
        new Set(combinations).size !==
        combinations.length
      ) {
        throw new Error(
          "Duplicate size/color combinations are not allowed."
        );
      }

      // Preserve the current saved image unless
      // the admin selects a replacement.
      let imageUrl = formData.image.trim();

      if (selectedImage) {
        // Reuse an uploaded image if saving previously
        // failed and the admin tries again.
        if (
          uploadedImage &&
          uploadedImage.file === selectedImage
        ) {
          imageUrl = uploadedImage.imageUrl;
        } else {
          const uploadResult =
            await uploadProductImage(
              token,
              selectedImage
            );

          imageUrl = uploadResult.imageUrl;

          setUploadedImage({
            file: selectedImage,
            imageUrl: uploadResult.imageUrl,
            publicId: uploadResult.publicId,
          });
        }
      }

      const productData = {
        name: formData.name.trim(),
        nameAr: formData.nameAr.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
        descriptionAr:
          formData.descriptionAr.trim(),
        brand: formData.brand.trim(),
        category: formData.category,
        price: Number(formData.price),
        compareAtPrice: formData.compareAtPrice
          ? Number(formData.compareAtPrice)
          : 0,

        // For variant products, stock is the sum
        // of all size/color combinations.
        stock:
          preparedVariants.length > 0
            ? totalVariantStock
            : Number(formData.stock),

        variants: preparedVariants,

        // New Cloudinary URL, existing image path,
        // or an empty array if deliberately cleared.
        images: imageUrl ? [imageUrl] : [],

        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
      };

      const response = await fetch(
        `${API_URL}/api/products/${encodeURIComponent(
          productId
        )}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(productData),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            "Failed to update product."
        );
      }

      navigate("/admin/products");
    } catch (submitError) {
      setError(
        submitError.message ||
          "Could not update product. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="admin-product-form-page">
        <p>Loading product...</p>
      </main>
    );
  }

  // Don't show an empty edit form if loading fails.
  if (loadError) {
    return (
      <main className="admin-product-form-page">
        <h1>Could not load product</h1>

        <p className="checkout-error" role="alert">
          {loadError}
        </p>

        <Link
          to="/admin/products"
          className="back-to-orders-link"
        >
          ← Back to Products
        </Link>
      </main>
    );
  }

  return (
    <main className="admin-product-form-page">
      <Link
        to="/admin/products"
        className="back-to-orders-link"
      >
        ← Back to Products
      </Link>

      <div className="admin-product-form-heading">
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Edit Product</h1>

        <p>
          Update this product's information.
        </p>
      </div>

      <form
        className="admin-product-form"
        onSubmit={handleSubmit}
      >
        {/* English product name */}
        <div className="form-group">
          <label htmlFor="name">
            Product Name (English)
          </label>

          <input
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            required
            disabled={submitting}
          />
        </div>

        {/* Arabic product name */}
        <div className="form-group">
          <label htmlFor="nameAr">
            Product Name (Arabic)
          </label>

          <input
            id="nameAr"
            name="nameAr"
            type="text"
            value={formData.nameAr}
            onChange={handleChange}
            dir="rtl"
            placeholder="اسم المنتج بالعربية"
            disabled={submitting}
          />
        </div>

        {/* Product slug */}
        <div className="form-group">
          <label htmlFor="slug">
            Slug
          </label>

          <input
            id="slug"
            name="slug"
            type="text"
            value={formData.slug}
            onChange={handleChange}
            required
            disabled={submitting}
          />
        </div>

        {/* English description */}
        <div className="form-group form-group-full">
          <label htmlFor="description">
            Description (English)
          </label>

          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="5"
            required
            disabled={submitting}
          />
        </div>

        {/* Arabic description */}
        <div className="form-group form-group-full">
          <label htmlFor="descriptionAr">
            Description (Arabic)
          </label>

          <textarea
            id="descriptionAr"
            name="descriptionAr"
            value={formData.descriptionAr}
            onChange={handleChange}
            rows="5"
            dir="rtl"
            placeholder="وصف المنتج بالعربية"
            disabled={submitting}
          />
        </div>

        {/* Brand */}
        <div className="form-group">
          <label htmlFor="brand">
            Brand
          </label>

          <input
            id="brand"
            name="brand"
            type="text"
            value={formData.brand}
            onChange={handleChange}
            required
            disabled={submitting}
          />
        </div>

        {/* Category */}
        <div className="form-group">
          <label htmlFor="category">
            Category
          </label>

          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
            disabled={submitting}
          >
            <option value="">
              Select category
            </option>

            <option value="perfumes">
              Perfumes
            </option>

            <option value="flowers">
              Flowers
            </option>

            <option value="beauty">
              Beauty
            </option>

            <option value="gifts">
              Gifts
            </option>

            <option value="toys">
              Toys
            </option>

            <option value="mobile-accessories">
              Mobile Accessories
            </option>
          </select>
        </div>

        {/* Price */}
        <div className="form-group">
          <label htmlFor="price">
            Price
          </label>

          <input
            id="price"
            name="price"
            type="number"
            min="0"
            step="0.01"
            value={formData.price}
            onChange={handleChange}
            required
            disabled={submitting}
          />
        </div>

        {/* Compare-at price */}
        <div className="form-group">
          <label htmlFor="compareAtPrice">
            Compare-at Price
          </label>

          <input
            id="compareAtPrice"
            name="compareAtPrice"
            type="number"
            min="0"
            step="0.01"
            value={formData.compareAtPrice}
            onChange={handleChange}
            disabled={submitting}
          />
        </div>

        {/* Stock */}
        <div className="form-group">
          <label htmlFor="stock">
            Stock
          </label>

          <input
            id="stock"
            name="stock"
            type="number"
            min="0"
            step="1"
            value={
              variants.length > 0
                ? totalVariantStock
                : formData.stock
            }
            onChange={handleChange}
            disabled={
              submitting || variants.length > 0
            }
            required={variants.length === 0}
          />
        </div>

        {/* Product sizes and colors */}
        <section
          className="form-group form-group-full"
          style={{
            padding: "20px",
            border: "1px solid #d1d5db",
            borderRadius: "12px",
          }}
        >
          <h2
            style={{
              marginTop: 0,
              fontSize: "20px",
            }}
          >
            Sizes & Colors
          </h2>

          <p
            style={{
              color: "#6b7280",
              lineHeight: 1.6,
            }}
          >
            Optional. Edit existing variants or add
            new size/color combinations.
          </p>

          {variants.map((variant, index) => (
            <div
              key={variant._id || variant.clientId}
              style={{
                padding: "16px",
                marginBottom: "12px",
                border: "1px solid #e5e7eb",
                borderRadius: "10px",
              }}
            >
              <strong>Variant {index + 1}</strong>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "12px",
                  marginTop: "12px",
                }}
              >
                <label>
                  Size

                  <input
                    type="text"
                    maxLength={30}
                    placeholder="S, M, L, XL..."
                    value={variant.size}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "size",
                        event.target.value
                      )
                    }
                    disabled={submitting}
                    style={{ width: "100%" }}
                  />
                </label>

                <label>
                  Color

                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Black, White..."
                    value={variant.color}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "color",
                        event.target.value
                      )
                    }
                    disabled={submitting}
                    style={{ width: "100%" }}
                  />
                </label>

                <label>
                  Stock

                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={variant.stock}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "stock",
                        event.target.value
                      )
                    }
                    disabled={submitting}
                    style={{ width: "100%" }}
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => removeVariant(index)}
                disabled={submitting}
                style={{
                  marginTop: "14px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  color: "#991b1b",
                  cursor: "pointer",
                }}
              >
                Remove Variant
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={addVariant}
            disabled={submitting}
            style={{
              padding: "12px 18px",
              borderRadius: "8px",
              border: "none",
              background: "#0f766e",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Add Variant
          </button>

          {variants.length > 0 && (
            <p
              style={{
                marginBottom: 0,
                fontWeight: 600,
              }}
            >
              Total Variant Stock: {totalVariantStock}
            </p>
          )}
        </section>

        {/* Current product image */}
        {formData.image.trim() && (
          <section
            className="form-group form-group-full"
            style={{
              padding: "20px",
              border: "1px solid #d1d5db",
              borderRadius: "12px",
            }}
          >
            <h2
              style={{
                marginTop: 0,
                fontSize: "20px",
              }}
            >
              Current Product Image
            </h2>

            <img
              src={formData.image.trim()}
              alt="Current product"
              style={{
                display: "block",
                width: "100%",
                maxWidth: "280px",
                maxHeight: "280px",
                objectFit: "contain",
                borderRadius: "10px",
                border: "1px solid #e5e7eb",
              }}
            />

            <p
              style={{
                marginTop: "10px",
                color: "#6b7280",
                fontSize: "13px",
              }}
            >
              This image stays unchanged unless
              you select a replacement or edit
              its path below.
            </p>
          </section>
        )}

        {/* Replacement image upload */}
        <section
          className="form-group form-group-full"
          style={{
            padding: "20px",
            border: "1px solid #d1d5db",
            borderRadius: "12px",
          }}
        >
          <h2
            style={{
              marginTop: 0,
              fontSize: "20px",
            }}
          >
            Replace Product Image
          </h2>

          <p
            style={{
              color: "#6b7280",
              lineHeight: 1.6,
            }}
          >
            Optional. Choose a new JPG, PNG, or
            WebP image (maximum 5 MB). The new
            image uploads only when you click
            Save Changes.
          </p>

          <label htmlFor="imageUpload">
            Choose Replacement Image
          </label>

          <input
            ref={imageInputRef}
            id="imageUpload"
            name="imageUpload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            disabled={submitting}
            style={{
              display: "block",
              width: "100%",
              marginTop: "10px",
            }}
          />

          {selectedImage && imagePreviewUrl && (
            <div style={{ marginTop: "16px" }}>
              <p
                style={{
                  marginBottom: "10px",
                  fontWeight: 600,
                }}
              >
                New Image Preview
              </p>

              <img
                src={imagePreviewUrl}
                alt="Selected replacement preview"
                style={{
                  display: "block",
                  width: "100%",
                  maxWidth: "280px",
                  maxHeight: "280px",
                  objectFit: "contain",
                  borderRadius: "10px",
                  border: "1px solid #e5e7eb",
                }}
              />

              <p
                style={{
                  marginTop: "10px",
                  color: "#6b7280",
                  fontSize: "13px",
                  overflowWrap: "anywhere",
                }}
              >
                {selectedImage.name}
              </p>

              <button
                type="button"
                onClick={clearSelectedImage}
                disabled={submitting}
                style={{
                  marginTop: "8px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  color: "#991b1b",
                  cursor: "pointer",
                }}
              >
                Remove Selected Image
              </button>

              {uploadedImage?.file === selectedImage && (
                <p
                  role="status"
                  style={{
                    marginTop: "10px",
                    color: "#0f766e",
                    fontSize: "13px",
                  }}
                >
                  Image uploaded successfully.
                  It will be reused if saving
                  needs to be retried.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Preserve manual image path editing */}
        <div className="form-group form-group-full">
          <label htmlFor="image">
            Image Path (Optional Alternative)
          </label>

          <input
            id="image"
            name="image"
            type="text"
            value={formData.image}
            onChange={handleChange}
            placeholder="/products/example.jpg"
            disabled={submitting}
          />

          <p
            style={{
              marginTop: "8px",
              color: "#6b7280",
              fontSize: "13px",
              lineHeight: 1.6,
            }}
          >
            Keep this value to retain the current
            image, or enter another path or URL.
            A selected replacement file takes
            priority when saving.
          </p>
        </div>

        {/* Featured product */}
        <label className="admin-checkbox">
          <input
            type="checkbox"
            name="isFeatured"
            checked={formData.isFeatured}
            onChange={handleChange}
            disabled={submitting}
          />

          Featured Product
        </label>

        {/* Product visibility */}
        <label className="admin-checkbox">
          <input
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            disabled={submitting}
          />

          Active Product
        </label>

        {/* Save error */}
        {error && (
          <p
            className="checkout-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Save changes */}
        <button
          type="submit"
          className="admin-save-product-btn"
          disabled={submitting}
        >
          {submitting
            ? "Saving Changes..."
            : "Save Changes"}
        </button>
      </form>
    </main>
  );
}

export default AdminEditProductPage;