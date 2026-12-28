
import occasionRoutes, { catalog } from "./occasionRoutes.js";
import { validOccasions } from "../utils/occasions.js";
import express from "express";
import mongoose from "mongoose";

import Product from "../models/Product.js";
import Order from "../models/Order.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();
router.use("/occasions", occasionRoutes);

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Never trust the browser's total stock
// when a product has size/color variants.
async function prepareProductInventory(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw httpError(
      400,
      "Invalid product information."
    );
  }

  if (Object.hasOwn(body, "occasions") && !validOccasions(body.occasions, (await catalog()).rows.map(row => row.id))) {
    throw httpError(400, "Choose each supported occasion only once.");
  }

  const hasVariantsField =
    Object.prototype.hasOwnProperty.call(
      body,
      "variants"
    );

  if (!hasVariantsField) {
    return { ...body };
  }

  if (!Array.isArray(body.variants)) {
    throw httpError(
      400,
      "Variants must be an array."
    );
  }

  if (body.variants.length === 0) {
    return {
      ...body,
      variants: [],
    };
  }

  const variants = body.variants.map(
    (variant) => {
      if (
        !variant ||
        typeof variant !== "object" ||
        Array.isArray(variant)
      ) {
        throw httpError(
          400,
          "Invalid product variant."
        );
      }

      const stock = Number(variant.stock);

      if (
        variant.stock === "" ||
        variant.stock == null ||
        !Number.isSafeInteger(stock) ||
        stock < 0
      ) {
        throw httpError(
          400,
          "Each variant needs a non-negative whole-number stock."
        );
      }

      return {
        ...variant,
        stock,
      };
    }
  );

  const stock = variants.reduce(
    (total, variant) =>
      total + variant.stock,
    0
  );

  if (!Number.isSafeInteger(stock)) {
    throw httpError(
      400,
      "Total variant stock is too large."
    );
  }

  return {
    ...body,
    variants,
    stock,
  };
}

// Size and color identify what a variant represents.
// Once ordered, its identity must not be changed.
function variantOptionChanged(previous, next) {
  const oldSize =
    (previous.size || "").trim();

  const oldColor =
    (previous.color || "").trim();

  const nextSize =
    (next.size || "").trim();

  const nextColor =
    (next.color || "").trim();

  return (
    oldSize !== nextSize ||
    oldColor !== nextColor
  );
}

// PUBLIC: Get active products.
router.get("/", async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
    });

    return res.status(200).json(products);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
});

// ADMIN: Get all products, including inactive.
router.get(
  "/admin/all",
  adminAuth,
  async (req, res) => {
    try {
      const products = await Product.find()
        .sort({
          createdAt: -1,
        });

      return res.status(200).json(products);
    } catch (error) {
      return res.status(500).json({
        message:
          "Failed to fetch admin products",
        error: error.message,
      });
    }
  }
);

// PUBLIC: Get a product by slug.
router.get("/slug/:slug", async (req, res) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch product",
      error: error.message,
    });
  }
});

// ADMIN: Create a product.
router.post(
  "/",
  adminAuth,
  async (req, res) => {
    try {
      const productData =
        await prepareProductInventory(req.body);

      const product = await Product.create(
        productData
      );

      return res.status(201).json(product);
    } catch (error) {
      return res.status(
        error.statusCode || 400
      ).json({
        message: "Failed to create product",
        error: error.message,
      });
    }
  }
);

// ADMIN: Get one product.
router.get(
  "/:id",
  adminAuth,
  async (req, res) => {
    try {
      const product = await Product.findById(
        req.params.id
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      return res.status(200).json(product);
    } catch (error) {
      return res.status(400).json({
        message: "Invalid product ID",
        error: error.message,
      });
    }
  }
);

// ADMIN: Update a product safely.
//
// Existing variant IDs must be preserved.
// A variant referenced by an order cannot be
// removed or renamed.
//
// Use a MongoDB transaction so concurrent checkout
// inventory updates cannot silently be overwritten.
router.put(
  "/:id",
  adminAuth,
  async (req, res) => {
    let session;

    try {
      const changes =
        await prepareProductInventory(req.body);

      const includesVariants =
        Object.prototype.hasOwnProperty.call(
          changes,
          "variants"
        );

      session = await mongoose.startSession();

      let updatedProduct;

      await session.withTransaction(
        async () => {
          const product =
            await Product.findById(
              req.params.id
            ).session(session);

          if (!product) {
            throw httpError(
              404,
              "Product not found"
            );
          }

          const previousVariants =
            product.variants || [];

          if (includesVariants) {
            const nextVariants =
              changes.variants;

            // Map existing variants by MongoDB ID.
            const existingById = new Map(
              previousVariants.map(
                (variant) => [
                  String(variant._id),
                  variant,
                ]
              )
            );

            const submittedById =
              new Map();

            // Every supplied existing ID must
            // belong to this product.
            for (
              const variant of nextVariants
            ) {
              if (
                variant._id == null ||
                variant._id === ""
              ) {
                // A new variant receives a
                // generated ID from Mongoose.
                continue;
              }

              const id = String(
                variant._id
              );

              if (
                !existingById.has(id) ||
                submittedById.has(id)
              ) {
                throw httpError(
                  400,
                  "Variant IDs must belong to this product and be unique."
                );
              }

              submittedById.set(
                id,
                variant
              );
            }

            // Do not convert between a normal
            // product and a variant product once
            // the product appears in an order.
            const inventoryTypeChanged =
              (previousVariants.length === 0) !==
              (nextVariants.length === 0);

            if (inventoryTypeChanged) {
              const existingOrder =
                await Order.exists({
                  "items.product":
                    product._id,
                }).session(session);

              if (existingOrder) {
                throw httpError(
                  409,
                  "This product has order history. Its inventory type cannot be changed."
                );
              }
            }

            // Detect removed or renamed variants.
            const changedOrRemovedIds =
              previousVariants
                .filter((previous) => {
                  const next =
                    submittedById.get(
                      String(previous._id)
                    );

                  return (
                    !next ||
                    variantOptionChanged(
                      previous,
                      next
                    )
                  );
                })
                .map(
                  (variant) => variant._id
                );

            // Refuse to alter an ordered variant.
            // This includes completed order history,
            // not only currently open orders.
            if (
              changedOrRemovedIds.length > 0
            ) {
              const existingOrder =
                await Order.exists({
                  items: {
                    $elemMatch: {
                      product:
                        product._id,

                      variantId: {
                        $in:
                          changedOrRemovedIds,
                      },
                    },
                  },
                }).session(session);

              if (existingOrder) {
                throw httpError(
                  409,
                  "A variant used in an order cannot be removed or renamed. You can update its stock."
                );
              }
            }

            // Removing all variants cannot leave
            // an old, unallocated total stock.
            if (
              previousVariants.length > 0 &&
              nextVariants.length === 0
            ) {
              changes.stock = 0;
            }
          } else if (
            previousVariants.length > 0
          ) {
            // If variants were omitted entirely,
            // don't allow manual changes to the
            // derived product stock.
            delete changes.stock;
          }

          // Preserve validation for the complete
          // product document and its variants.
          product.set(changes);

          await product.save({
            session,
          });

          updatedProduct = product;
        }
      );

      return res.status(200).json(
        updatedProduct
      );
    } catch (error) {
      return res.status(
        error.statusCode || 400
      ).json({
        message: error.statusCode
          ? error.message
          : "Failed to update product",

        error: error.message,
      });
    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }
);

// ADMIN: Delete a product.
//
// Never delete a product referenced by an order.
// Mark it inactive instead so historical orders
// and cancellation inventory remain protected.
router.delete(
  "/:id",
  adminAuth,
  async (req, res) => {
    let session;

    try {
      session = await mongoose.startSession();

      await session.withTransaction(
        async () => {
          const product =
            await Product.findById(
              req.params.id
            ).session(session);

          if (!product) {
            throw httpError(
              404,
              "Product not found"
            );
          }

          const existingOrder =
            await Order.exists({
              "items.product":
                product._id,
            }).session(session);

          if (existingOrder) {
            throw httpError(
              409,
              "This product appears in order history and cannot be deleted. Set it inactive instead."
            );
          }

          await Product.deleteOne({
            _id: product._id,
          }).session(session);
        }
      );

      return res.status(200).json({
        message:
          "Product deleted successfully",
      });
    } catch (error) {
      return res.status(
        error.statusCode || 400
      ).json({
        message: error.statusCode
          ? error.message
          : "Failed to delete product",

        error: error.message,
      });
    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }
);

export default router;
