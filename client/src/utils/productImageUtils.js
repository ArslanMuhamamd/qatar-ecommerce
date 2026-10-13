export const MAX_PRODUCT_IMAGES = 6;

export const MAX_PRODUCT_IMAGE_SIZE = 10 * 1024 * 1024;

export const PRODUCT_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// Convert existing product image URLs into editable items.
// Existing images do not need to be uploaded again.
export function existingProductImages(urls) {
  return (Array.isArray(urls) ? urls : [])
    .filter(
      (url) =>
        typeof url === "string" && url.trim()
    )
    .map((url) => ({
      id: crypto.randomUUID(),
      url,
      file: null,
    }));
}

// Upload only newly selected images.
//
// Existing images are preserved.
// Successfully uploaded images become URL-only items,
// so failed product saves can be retried without
// uploading the same images again.
export async function uploadPendingProductImages(
  items,
  token,
  apiUrl
) {
  if (items.length > MAX_PRODUCT_IMAGES) {
    throw new Error(
      `A product can have at most ${MAX_PRODUCT_IMAGES} images.`
    );
  }

  const pending = items.filter(
    (item) => item.file
  );

  if (!pending.length) {
    return items;
  }

  const formData = new FormData();

  for (const item of pending) {
    if (!PRODUCT_IMAGE_TYPES.has(item.file.type)) {
      throw new Error(
        "Only JPG, PNG, and WebP images are supported."
      );
    }

    if (
      !item.file.size ||
      item.file.size > MAX_PRODUCT_IMAGE_SIZE
    ) {
      throw new Error(
        "Each image must be 10 MB or smaller."
      );
    }

    formData.append("images", item.file);
  }

  const response = await fetch(
    `${apiUrl}/api/products/upload-image`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ||
        "Could not upload product images."
    );
  }

  // Validate the backend response before using its URLs.
  if (
    !Array.isArray(data?.images) ||
    data.images.length !== pending.length ||
    data.images.some(
      (image) =>
        typeof image?.imageUrl !== "string" ||
        !image.imageUrl.startsWith("https://") ||
        typeof image?.publicId !== "string"
    )
  ) {
    throw new Error(
      "The image server returned an invalid response."
    );
  }

  // Preserve the original image order.
  let uploadIndex = 0;

  return items.map((item) => {
    if (!item.file) {
      return item;
    }

    const uploaded = data.images[uploadIndex++];

    return {
      id: item.id,
      url: uploaded.imageUrl,
      file: null,
    };
  });
}