import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { randomUUID } from "node:crypto";

import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// Keep uploaded files in memory temporarily.
// Never save product images to Render's filesystem.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 1,
  },
}).single("image");

// Upload images directly to Cloudinary.
function uploadToCloudinary(buffer) {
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

        resolve(result);
      }
    );

    stream.end(buffer);
  });
}

// ADMIN ONLY: Upload a product image.
router.post("/", adminAuth, (req, res) => {
  upload(req, res, async (uploadError) => {
    if (uploadError) {
      if (uploadError.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          message: "Image must be 5 MB or smaller.",
        });
      }

      return res.status(400).json({
        message: "Invalid image upload.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please select an image.",
      });
    }

    try {
      // Verify the actual file content.
      // Do not trust its filename or browser MIME type.
      const detectedType = await fileTypeFromBuffer(
        req.file.buffer
      );

      if (
        !detectedType ||
        !ALLOWED_IMAGE_TYPES.has(detectedType.mime)
      ) {
        return res.status(400).json({
          message:
            "Only JPG, PNG, and WebP images are supported.",
        });
      }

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

      const result = await uploadToCloudinary(
        req.file.buffer
      );

      if (!result?.secure_url || !result?.public_id) {
        throw new Error(
          "Cloudinary returned an incomplete upload result."
        );
      }

      return res.status(201).json({
        imageUrl: result.secure_url,
        publicId: result.public_id,
      });
    } catch (error) {
      console.error(
        "Product image upload failed:",
        error.message
      );

      return res.status(502).json({
        message:
          "Image upload failed. Please try again.",
      });
    }
  });
});

export default router;