import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import Admin from "../models/Admin.js";

let memoryServer = null;

const connectDB = async () => {
  try {
    const isRenderDeployment =
      process.env.RENDER === "true" &&
      process.platform === "linux" &&
      Boolean(process.env.RENDER_SERVICE_ID);

    // Block incomplete production configuration.
    if (
      process.env.RENDER === "true" &&
      !isRenderDeployment
    ) {
      throw new Error(
        "Incomplete Render environment. Database connection blocked."
      );
    }

    // Production continues using MongoDB Atlas.
    if (isRenderDeployment) {
      if (process.env.LOCAL_TEST_DB === "true") {
        throw new Error(
          "Test database mode is not allowed on Render."
        );
      }

      if (!process.env.MONGO_URI) {
        throw new Error(
          "MONGO_URI is missing on Render."
        );
      }

      const connection = await mongoose.connect(
        process.env.MONGO_URI
      );

      console.log(
        `Production MongoDB connected: ${connection.connection.host}`
      );

      return;
    }

    // Local development must never use Atlas.
    if (
      process.platform !== "win32" ||
      process.env.NODE_ENV === "production"
    ) {
      throw new Error(
        "Unrecognized environment. Database connection blocked."
      );
    }

    console.log(
      "SAFE LOCAL MODE — Production MongoDB access disabled."
    );

    // Use an isolated replica set for transaction testing.
    const { MongoMemoryReplSet } = await import(
      "mongodb-memory-server"
    );

    memoryServer = await MongoMemoryReplSet.create({
      replSet: {
        count: 1,
        storageEngine: "wiredTiger",
      },
    });

    const memoryUri = memoryServer.getUri();

    if (!memoryUri.startsWith("mongodb://127.0.0.1:")) {
      throw new Error(
        "Test database is not bound to localhost."
      );
    }

    const connection = await mongoose.connect(
      memoryUri
    );

    if (connection.connection.host !== "127.0.0.1") {
      throw new Error(
        "Unsafe database connection detected."
      );
    }

    console.log(
      "LOCAL TEST DATABASE ACTIVE — MongoDB replica set in memory, not Atlas."
    );

    console.log(
      `MongoDB connected: ${connection.connection.host}`
    );

    // Only after connecting to the new, isolated Windows replica set.
    if (process.env.MARSA_CATALOG === "1") {
      const { default: Product } = await import("../models/Product.js");
      const { restoreLocal } = await import("./localCatalog.mjs");
      await restoreLocal(Product, connection.connection);
    } else if (process.env.MARSA_DEMO === "1") {
      const { default: Product } = await import("../models/Product.js");
      const { demoProducts } = await import("./demoProducts.js");
      if (Product.db !== connection.connection || Product.db.host !== "127.0.0.1") {
        throw new Error("Demo catalog requires the local test database.");
      }
      if ((await Product.countDocuments()) === 0) {
        await Product.insertMany(demoProducts);
        console.log("MARSA DEMO: 4 local featured products ready.");
      }
    }

    // Automatic temporary admin for local testing.
    const testEmail = "local-test-admin@example.com";
    const testPassword = randomBytes(18).toString(
      "base64url"
    );

    await Admin.create({
      name: "Local Test Admin",
      email: testEmail,
      password: testPassword,
    });

    console.log("=================================");
    console.log("LOCAL TEST ADMIN READY");
    console.log("Email:", testEmail);
    console.log("Password:", testPassword);
    console.log("=================================");
    console.log(
      "Temporary credentials — never use in production."
    );
  } catch (error) {
    console.error(
      `MongoDB connection error: ${error.message}`
    );

    if (memoryServer) {
      await memoryServer.stop();
      memoryServer = null;
    }

    process.exit(1);
  }
};

export default connectDB;