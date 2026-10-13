import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { randomUUID } from "node:crypto";
import { rateLimit } from "express-rate-limit";

import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();

const MAX_IMAGES_PER_UPLOAD = 6;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// Only authenticated administrators can upload.
// Limit excessive requests to protect Cloudinary usage.
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message:
      "Too many image upload attempts. Try again in 15 minutes.",
  },
});

// Store incoming files in memory temporarily.
// Never store product images on Render's filesystem.
//
// Keep the previous single-image field ("image")
// working alongside the new multi-image field ("images").
const receiveImages = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_IMAGES_PER_UPLOAD,
    fields: 0,
    parts: MAX_IMAGES_PER_UPLOAD,
  },
}).fields([
  { name: "image", maxCount: 1 },
  { name: "images", maxCount: MAX_IMAGES_PER_UPLOAD },
]);

// Upload one image securely to Cloudinary.
function uploadOneImage(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "qatarstore-products",
        resource_type: "image",
        public_id: randomUUID(),
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result?.secure_url || !result?.public_id) {
          reject(
            new Error(
              "Cloudinary returned an incomplete result."
            )
          );
          return;
        }

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.on("error", reject);
    stream.end(buffer);
  });
}

// ADMIN ONLY: Product image uploads.
//
// 1. Authenticate the administrator.
// 2. Apply rate limiting.
// 3. Receive and validate images.
// 4. Upload to Cloudinary.
// 5. Return the secure image URLs.
router.post(
  "/",
  adminAuth,
  uploadLimiter,
  (req, res) => {
    receiveImages(req, res, async (receiveError) => {
      if (receiveError) {
        if (receiveError.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({
            message:
              "Each image must be 10 MB or smaller.",
          });
        }

        return res.status(400).json({
          message:
            "Invalid image upload. Select at most 6 JPG, PNG, or WebP images.",
        });
      }

      const files = [
        ...(req.files?.image || []),
        ...(req.files?.images || []),
      ];

      if (
        files.length < 1 ||
        files.length > MAX_IMAGES_PER_UPLOAD
      ) {
        return res.status(400).json({
          message: "Select between 1 and 6 images.",
        });
      }

      // Validate all images before uploading any.
      try {
        for (const file of files) {
          if (
            !file.size ||
            file.size > MAX_FILE_SIZE
          ) {
            return res.status(413).json({
              message:
                "Each image must be 10 MB or smaller.",
            });
          }

          // Inspect actual file contents.
          // Never trust only the filename or MIME header.
          const detected = await fileTypeFromBuffer(
            file.buffer
          );

          if (
            !detected ||
            !ALLOWED_IMAGE_TYPES.has(detected.mime)
          ) {
            return res.status(400).json({
              message:
                "Only JPG, PNG, and WebP images are supported.",
            });
          }
        }
      } catch (error) {
        console.error(
          "Image validation failed:",
          error.message
        );

        return res.status(400).json({
          message:
            "Could not validate the selected images.",
        });
      }

      // Cloudinary credentials remain server-side.
      const cloudName =
        process.env.CLOUDINARY_CLOUD_NAME;

      const apiKey =
        process.env.CLOUDINARY_API_KEY;

      const apiSecret =
        process.env.CLOUDINARY_API_SECRET;

      if (!cloudName || !apiKey || !apiSecret) {
        console.error(
          "Cloudinary environment variables are missing."
        );

        return res.status(503).json({
          message:
            "Image uploading is temporarily unavailable.",
        });
      }

      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });

      const uploaded = [];

      try {
        // Upload sequentially to avoid sending
        // several Cloudinary requests at once.
        for (const file of files) {
          const image = await uploadOneImage(
            file.buffer
          );

          uploaded.push(image);
        }

        // Maintain compatibility with the previous
        // single-image upload response.
        return res.status(201).json({
          images: uploaded,
          imageUrl: uploaded[0].imageUrl,
          publicId: uploaded[0].publicId,
        });
      } catch (error) {
        console.error(
          "Product image upload failed:",
          error.message
        );

        // If a later image fails, remove images
        // uploaded earlier in this batch.
        const cleanup = await Promise.allSettled(
          uploaded.map(({ publicId }) =>
            cloudinary.uploader.destroy(publicId)
          )
        );

        if (
          cleanup.some(
            (result) =>
              result.status === "rejected" ||
              result.value?.result !== "ok"
          )
        ) {
          console.error(
            "Some failed-batch images may need manual Cloudinary cleanup."
          );
        }

        return res.status(502).json({
          message:
            "Image upload failed. Please try again.",
        });
      }
    });
  }
);

export default router;