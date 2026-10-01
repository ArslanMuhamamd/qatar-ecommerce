import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

function AdminEditProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    brand: "",
    category: "",
    price: "",
    compareAtPrice: "",
    stock: "",
    image: "",
    isFeatured: false,
    isActive: true,
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const token = localStorage.getItem("adminToken");

const response = await fetch(
  `http://localhost:5000/api/products/${productId}`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch product"
          );
        }

        setFormData({
          name: data.name || "",
          slug: data.slug || "",
          description: data.description || "",
          brand: data.brand || "",
          category: data.category || "",
          price: data.price ?? "",
          compareAtPrice: data.compareAtPrice ?? "",
          stock: data.stock ?? "",
          image: data.images?.[0] || "",
          isFeatured: data.isFeatured || false,
          isActive: data.isActive ?? true,
        });
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId]);

  const handleChange = (event) => {
    const { name, value, type, checked } =
      event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const productData = {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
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

      const token = localStorage.getItem("adminToken");

      const response = await fetch(
        `http://localhost:5000/api/products/${productId}`,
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
    } catch (error) {
      setError(error.message);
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
        <div className="form-group">
          <label htmlFor="name">
            Product Name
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

        <div className="form-group form-group-full">
          <label htmlFor="description">
            Description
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
          />
        </div>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            name="isFeatured"
            checked={formData.isFeatured}
            onChange={handleChange}
          />

          Featured Product
        </label>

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
          <p className="checkout-error">
            {error}
          </p>
        )}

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