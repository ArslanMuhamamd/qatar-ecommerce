import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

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
    price: "",
    compareAtPrice: "",
    stock: "",
    image: "",
    isFeatured: false,
    isActive: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: type === "checkbox" ? checked : value,
    }));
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

      // Prepare product information for the backend.
      const productData = {
        name: formData.name.trim(),
        nameAr: formData.nameAr.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
        descriptionAr: formData.descriptionAr.trim(),
        brand: formData.brand.trim(),
        category: formData.category,
        price: Number(formData.price),
        compareAtPrice: formData.compareAtPrice
          ? Number(formData.compareAtPrice)
          : 0,
        stock: Number(formData.stock),
        images: formData.image.trim()
          ? [formData.image.trim()]
          : [],
        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
      };

      // Create the product using the configured API URL.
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to create product"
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
            placeholder="example-product"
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
            value={formData.stock}
            onChange={handleChange}
            required
          />
        </div>

        {/* Product image */}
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

        {error && (
          <p
            className="checkout-error"
            role="alert"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          className="admin-save-product-btn"
          disabled={submitting}
        >
          {submitting
            ? "Creating Product..."
            : "Create Product"}
        </button>
      </form>
    </main>
  );
}

export default AdminAddProductPage;