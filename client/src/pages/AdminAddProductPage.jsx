import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import ProductPreview from "./ProductPreview.jsx";
import "./ProductEditor.css";
import OccasionPicker from "../components/OccasionPicker.jsx";
import ProductImageManager from "../components/ProductImageManager.jsx";
import {
  MAX_PRODUCT_IMAGES,
  uploadPendingProductImages,
} from "../utils/productImageUtils.js";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function AdminAddProductPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    nameAr: "",
    slug: "",
    description: "",
    descriptionAr: "",
    brand: "",
    category: "",
    occasions: [],
    price: "",
    compareAtPrice: "",
    stock: "",
    image: "",
    isFeatured: false,
    isActive: true,
  });

  // Each row represents one size/color combination.
  const [variants, setVariants] = useState([]);

  // Images are managed separately from the other form fields.
  // Each image has an ID, a URL, and an optional local File.
  const [productImages, setProductImages] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Add a new size/color combination.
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

  // Update a variant without affecting other rows.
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

  // Total stock of all size/color combinations.
  const totalVariantStock = variants.reduce(
    (total, variant) =>
      total + (Number(variant.stock) || 0),
    0
  );

  // Update standard form fields and checkboxes.
  const handleChange = (event) => {
    const { name, value, type, checked } =
      event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]:
        type === "checkbox" ? checked : value,
    }));
  };

  // Save the product using the existing API.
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
            String(variant.stock).trim() === ""
              ? NaN
              : Number(variant.stock),
        })
      );

      // Preserve the existing variant validation.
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

      // Validate the image count before uploading.
      if (productImages.length > MAX_PRODUCT_IMAGES) {
        throw new Error(
          `A product can have at most ${MAX_PRODUCT_IMAGES} images.`
        );
      }

      // Upload only new images.
      // Already uploaded images are reused when retrying.
      const uploadedImages =
        await uploadPendingProductImages(
          productImages,
          token,
          API_URL
        );

      // Remember successful uploads immediately.
      // If product creation fails, the administrator can
      // fix the form and retry without uploading again.
      setProductImages(uploadedImages);

      // Preserve the manual Image Path option.
      //
      // If images were selected using the image manager,
      // those images take priority over the manual path.
      const imageUrls =
        uploadedImages.length > 0
          ? uploadedImages.map((item) => item.url)
          : formData.image.trim()
            ? [formData.image.trim()]
            : [];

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
        occasions: formData.occasions,

        price: Number(formData.price),

        compareAtPrice: formData.compareAtPrice
          ? Number(formData.compareAtPrice)
          : 0,

        // Variant product stock is calculated from
        // its individual size/color combinations.
        stock:
          preparedVariants.length > 0
            ? totalVariantStock
            : Number(formData.stock),

        variants: preparedVariants,

        // Store every product image in its selected order.
        // The first image is the main image.
        images: imageUrls,

        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
      };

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

      if (formData.occasions.length && !formData.occasions.every(id => data?.occasions?.includes(id))) {
        throw new Error("Product saved without all occasions. Check the API version and edit the existing product.");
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
    <main className="admin-product-form-page ms-editor">
      <Link
        to="/admin/products"
        className="back-to-orders-link"
      >
        ← Back to Products
      </Link>

      <div className="admin-product-form-heading">
        <p className="section-eyebrow">
          MARSA SELECT / ADMIN
        </p>

        <h1>Add product</h1>

        <p>
          Create a new product for the store.
        </p>
      </div>

      <div className="me-layout">
      <form
        className="admin-product-form"
        onSubmit={handleSubmit}
      >
        <h2 className="me-step"><span>01</span>Product details</h2>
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
            Product URL slug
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

        <OccasionPicker value={formData.occasions} disabled={submitting}
          onChange={occasions => setFormData(previous => ({ ...previous, occasions }))} />

        <h2 className="me-step"><span>02</span>Pricing &amp; inventory</h2>
        <div className="form-group">
          <label htmlFor="price">
            Selling price (QAR)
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
            Original price (QAR, optional)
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
              <strong>
                Variant {index + 1}
              </strong>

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
                    style={{
                      width: "100%",
                    }}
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
                    style={{
                      width: "100%",
                    }}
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
                    style={{
                      width: "100%",
                    }}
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
              background: "var(--wine, #761735)",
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

        {/* Multiple image manager */}
        <h2 className="me-step"><span>03</span>Photography</h2>
        <ProductImageManager
          images={productImages}
          onChange={setProductImages}
          disabled={submitting}
        />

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
            You can still enter an existing image
            path or URL instead of uploading files.
            If images are selected above, those images
            take priority over this manual path.
          </p>
        </div>

        <h2 className="me-step"><span>04</span>Store visibility</h2>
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
            ? "Uploading Images / Creating Product..."
            : "Create Product"}
        </button>
      </form>
      <ProductPreview
        product={formData}
        image={productImages[0]}
        stock={variants.length ? totalVariantStock : formData.stock}
        variantCount={variants.length}
      />
      </div>
    </main>
  );
}

export default AdminAddProductPage;