import { useEffect, useState } from "react";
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

function AdminEditProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();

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

          // FIX: Load variants after a successful fetch.
          // Preserve MongoDB IDs for existing variants.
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

      // Prepare variants while preserving existing MongoDB IDs.
      const preparedVariants = variants.map((variant) => ({
        ...(variant._id ? { _id: variant._id } : {}),
        size: variant.size.trim(),
        color: variant.color.trim(),
        stock:
          String(variant.stock).trim() === ""
            ? NaN
            : Number(variant.stock),
      }));

      // Every variant must have a size or color
      // and a valid whole-number stock quantity.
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

        images: formData.image.trim()
          ? [formData.image.trim()]
          : [],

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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update product"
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
          <h2 style={{ marginTop: 0, fontSize: "20px" }}>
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

        {/* Image path */}
        <div className="form-group form-group-full">
          <label htmlFor="image">
            Image Path
          </label>

          <input
            id="image"
            name="image"
            type="text"
            value={formData.image}
            onChange={handleChange}
            placeholder="/products/example.jpg"
          />
        </div>

        {/* Featured product */}
        <label className="admin-checkbox">
          <input
            type="checkbox"
            name="isFeatured"
            checked={formData.isFeatured}
            onChange={handleChange}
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