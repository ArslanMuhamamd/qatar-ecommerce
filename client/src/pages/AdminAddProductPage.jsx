import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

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

function AdminAddProductPage() {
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

  // Each row represents one size/color combination.
  const [variants, setVariants] = useState([]);

  const addVariant = () => {
    setVariants((current) => [
      ...current,
      {
        size: "",
        color: "",
        stock: "0",
      },
    ]);
  };

  const updateVariant = (index, field, value) => {
    setVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  };

  const removeVariant = (index) => {
    setVariants((current) =>
      current.filter(
        (_, variantIndex) => variantIndex !== index
      )
    );
  };

  const totalVariantStock = variants.reduce(
    (total, variant) =>
      total + (Number(variant.stock) || 0),
    0
  );

  // Product image selection and preview.
  const [selectedImage, setSelectedImage] =
    useState(null);

  const [imagePreviewUrl, setImagePreviewUrl] =
    useState("");

  // Remember a successful upload to avoid uploading
  // the same image again if product creation fails.
  const [uploadedImage, setUploadedImage] =
    useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Create a temporary browser preview.
  // Release its memory when the image changes.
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

  const handleChange = (event) => {
    const { name, value, type, checked } =
      event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]:
        type === "checkbox" ? checked : value,
    }));
  };

  const clearSelectedImage = () => {
    setSelectedImage(null);
    setUploadedImage(null);

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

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

    // A new file requires a new upload.
    setSelectedImage(file);
    setUploadedImage(null);
    setError("");
  };

  // Upload through the protected Express endpoint.
  // Cloudinary credentials remain on the server.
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

      // Prepare size/color combinations for MongoDB.
      const preparedVariants = variants.map(
        (variant) => ({
          size: variant.size.trim(),
          color: variant.color.trim(),
          stock:
            variant.stock.trim() === ""
              ? NaN
              : Number(variant.stock),
        })
      );

      // Validate variants before sending them.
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

      // Preserve the existing manual image path.
      let imageUrl = formData.image.trim();

      if (selectedImage) {
        // Reuse an image already uploaded during
        // an earlier submission attempt.
        if (
          uploadedImage &&
          uploadedImage.file === selectedImage
        ) {
          imageUrl = uploadedImage.imageUrl;
        } else {
          // Upload only after the form's variant
          // validation has succeeded.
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

      // Prepare product information for the backend.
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

        // Variant product stock is the sum
        // of its size/color combinations.
        stock:
          preparedVariants.length > 0
            ? totalVariantStock
            : Number(formData.stock),

        variants: preparedVariants,

        // Use the Cloudinary URL if an image
        // was selected; otherwise use Image Path.
        images: imageUrl ? [imageUrl] : [],

        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
      };

      // Create the product using the existing API.
      const response = await fetch(
        `${API_URL}/api/products`,
        {
          method: "POST",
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
          data?.error ||
            data?.message ||
            "Failed to create product."
        );
      }

      navigate("/admin/products");
    } catch (submitError) {
      setError(
        submitError.message ||
          "Could not create product. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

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

        <h1>Add Product</h1>

        <p>
          Create a new product for the store.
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
            placeholder="example-product"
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

        {/* Optional product variations */}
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
            Optional. Add a row for each available
            size and color combination.
            Products without variants can use
            the normal Stock field above.
          </p>

          {variants.map((variant, index) => (
            <div
              key={index}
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

        {/* Product image upload */}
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
            Product Image Upload
          </h2>

          <p
            style={{
              color: "#6b7280",
              lineHeight: 1.6,
            }}
          >
            Choose a JPG, PNG, or WebP image
            (maximum 5 MB). The image uploads
            when you create the product.
          </p>

          <label htmlFor="imageUpload">
            Choose Product Image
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
                Image Preview
              </p>

              <img
                src={imagePreviewUrl}
                alt="Selected product preview"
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
                  It will be reused if you retry
                  creating this product.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Preserve the manual image path option */}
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
            You can enter an existing image path
            or URL instead of uploading a file.
            If both are provided, the selected
            uploaded image takes priority.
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

        {/* Create product */}
        <button
          type="submit"
          className="admin-save-product-btn"
          disabled={submitting}
        >
          {submitting
            ? selectedImage
              ? "Uploading Image / Creating Product..."
              : "Creating Product..."
            : "Create Product"}
        </button>
      </form>
    </main>
  );
}

export default AdminAddProductPage;