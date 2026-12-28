import socialRoutes from "./routes/socialRoutes.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import productImageUploadRoutes from "./routes/productImageUploadRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";

dotenv.config();

connectDB();

const app = express();

// QatarStore runs behind Render's reverse proxy.
// Use the nearest proxy when identifying visitors
// for rate limiting.
app.set("trust proxy", 1);

// Allow the local frontend and the live website.
const allowedOrigins = ["http://localhost:5173"];

// Set CLIENT_URL in the backend environment when deploying.
if (process.env.CLIENT_URL) {
  const liveFrontendUrl = process.env.CLIENT_URL
    .trim()
    .replace(/\/+$/, "");

  if (liveFrontendUrl) {
    allowedOrigins.push(liveFrontendUrl);
  }
}

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json());
app.use("/api/social", socialRoutes);

// API routes
app.use("/api/admin/auth", adminAuthRoutes);

// ADMIN ONLY: Secure Cloudinary product image uploads.
// Register before the general product routes.
app.use(
  "/api/products/upload-image",
  productImageUploadRoutes
);

app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);

// Discount Codes and Promotions
app.use("/api/coupons", couponRoutes);

// Basic API status
app.get("/", (req, res) => {
  res.send("Qatar E-commerce API is running");
});

// Use the hosting provider's port when deployed.
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log("Allowed frontend origins:", allowedOrigins);
});