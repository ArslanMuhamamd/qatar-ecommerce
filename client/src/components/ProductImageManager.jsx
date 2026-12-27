import { useEffect, useRef, useState } from "react";

import {
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_IMAGE_SIZE,
  PRODUCT_IMAGE_TYPES,
} from "../utils/productImageUtils.js";

// Display one image, including a temporary preview
// when the image was selected from the computer.
function ProductImagePreview({ item, index }) {
  const [previewUrl, setPreviewUrl] = useState(
    item.url || ""
  );

  useEffect(() => {
    if (!item.file) {
      setPreviewUrl(item.url || "");
      return;
    }

    const objectUrl = URL.createObjectURL(item.file);

    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [item.file, item.url]);

  if (!previewUrl) {
    return (
      <div
        style={{
          width: "100%",
          aspectRatio: "1",
          background: "#f3f4f6",
          borderRadius: "8px",
        }}
      />
    );
  }

  return (
    <img
      src={previewUrl}
      alt={`Product image ${index + 1}`}
      style={{
        width: "100%",
        height: "180px",
        objectFit: "contain",
        borderRadius: "8px",
        background: "#fcf8f4",
      }}
    />
  );
}

// Reusable image manager for adding and editing products.
//
// Image item format:
// {
//   id: "unique-id",
//   url: "https://..." or "",
//   file: File or null
// }
//
// The parent page controls the images array.
function ProductImageManager({
  images = [],
  onChange,
  disabled = false,
}) {
  const fileInputRef = useRef(null);

  const [selectionError, setSelectionError] =
    useState("");

  const remainingSlots =
    MAX_PRODUCT_IMAGES - images.length;

  // Add newly selected images without removing
  // existing images already in the product.
  const handleFilesSelected = (event) => {
    const files = Array.from(
      event.target.files || []
    );

    // Allow the same files to be selected again.
    event.target.value = "";

    if (!files.length) {
      return;
    }

    if (
      images.length + files.length >
      MAX_PRODUCT_IMAGES
    ) {
      setSelectionError(
        `You can add up to ${MAX_PRODUCT_IMAGES} images per product.`
      );
      return;
    }

    for (const file of files) {
      if (!PRODUCT_IMAGE_TYPES.has(file.type)) {
        setSelectionError(
          "Only JPG, PNG, and WebP images are supported."
        );
        return;
      }

      if (
        !file.size ||
        file.size > MAX_PRODUCT_IMAGE_SIZE
      ) {
        setSelectionError(
          "Each image must be 10 MB or smaller."
        );
        return;
      }
    }

    const newImages = files.map((file) => ({
      id: crypto.randomUUID(),
      url: "",
      file,
    }));

    onChange([...images, ...newImages]);
    setSelectionError("");
  };

  // Remove an image from the form.
  // This does not delete an existing Cloudinary asset.
  const removeImage = (index) => {
    onChange(
      images.filter(
        (_, imageIndex) => imageIndex !== index
      )
    );

    setSelectionError("");
  };

  // Reorder images.
  // The first image is always the main product image.
  const moveImage = (index, direction) => {
    const newIndex = index + direction;

    if (
      newIndex < 0 ||
      newIndex >= images.length
    ) {
      return;
    }

    const reordered = [...images];

    [
      reordered[index],
      reordered[newIndex],
    ] = [
      reordered[newIndex],
      reordered[index],
    ];

    onChange(reordered);
  };

  return (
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
        Product Images
      </h2>

      <p
        style={{
          color: "#6b7280",
          lineHeight: 1.6,
        }}
      >
        Upload up to {MAX_PRODUCT_IMAGES} JPG,
        PNG, or WebP images. Each image can be
        up to 10 MB.
      </p>

      <p
        style={{
          color: "#6b7280",
          lineHeight: 1.6,
        }}
      >
        The first image will be the main product
        image. Use the arrow buttons to change
        the image order.
      </p>

      <div
        style={{
          marginBottom: "16px",
        }}
      >
        <label htmlFor="productImages">
          Choose product images
        </label>

        <input
          ref={fileInputRef}
          id="productImages"
          name="productImages"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFilesSelected}
          disabled={
            disabled || remainingSlots <= 0
          }
          style={{
            display: "block",
            width: "100%",
            marginTop: "10px",
          }}
        />

        <p
          style={{
            marginTop: "8px",
            color: "#6b7280",
            fontSize: "13px",
          }}
        >
          {images.length} of {MAX_PRODUCT_IMAGES} images
          selected
          {remainingSlots > 0
            ? ` — ${remainingSlots} remaining`
            : " — maximum reached"}
        </p>
      </div>

      {selectionError && (
        <p
          role="alert"
          className="checkout-error"
        >
          {selectionError}
        </p>
      )}

      {images.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fill, minmax(min(100%, 180px), 1fr))",
            gap: "16px",
            marginTop: "20px",
          }}
        >
          {images.map((item, index) => (
            <div
              key={item.id}
              style={{
                padding: "12px",
                border:
                  index === 0
                    ? "2px solid var(--wine, #761735)"
                    : "1px solid #e5e7eb",
                borderRadius: "12px",
                minWidth: 0,
              }}
            >
              <ProductImagePreview
                item={item}
                index={index}
              />

              <p
                style={{
                  marginTop: "10px",
                  marginBottom: "8px",
                  fontSize: "13px",
                  fontWeight: 600,
                  overflowWrap: "anywhere",
                }}
              >
                {index === 0
                  ? "Main image"
                  : `Image ${index + 1}`}
              </p>

              <p
                style={{
                  color: "#6b7280",
                  fontSize: "12px",
                  marginBottom: "12px",
                  overflowWrap: "anywhere",
                }}
              >
                {item.file
                  ? item.file.name
                  : "Existing product image"}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    moveImage(index, -1)
                  }
                  disabled={
                    disabled || index === 0
                  }
                  aria-label={`Move image ${
                    index + 1
                  } left`}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    background: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  ←
                </button>

                <button
                  type="button"
                  onClick={() =>
                    moveImage(index, 1)
                  }
                  disabled={
                    disabled ||
                    index === images.length - 1
                  }
                  aria-label={`Move image ${
                    index + 1
                  } right`}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    background: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  →
                </button>

                <button
                  type="button"
                  onClick={() =>
                    removeImage(index)
                  }
                  disabled={disabled}
                  aria-label={`Remove image ${
                    index + 1
                  }`}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #fecaca",
                    background: "#fef2f2",
                    color: "#991b1b",
                    cursor: "pointer",
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {images.length === 0 && (
        <p
          style={{
            marginTop: "16px",
            color: "#6b7280",
            fontSize: "14px",
          }}
        >
          No images selected yet.
        </p>
      )}
    </section>
  );
}

export default ProductImageManager;