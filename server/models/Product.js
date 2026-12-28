import mongoose from "mongoose";


const productVariantSchema = new mongoose.Schema({
  size: {
    type: String,
    trim: true,
    default: "",
    maxlength: 30,
  },

  color: {
    type: String,
    trim: true,
    default: "",
    maxlength: 40,
  },

  // Stock for this specific size/color combination.
  stock: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: "Variant stock must be a whole number.",
    },
  },
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    nameAr: {
      type: String,
      trim: true,
      default: "",
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    descriptionAr: {
      type: String,
      trim: true,
      default: "",
    },

    brand: {
      type: String,
      trim: true,
      default: "",
    },

    occasions: {
      type: [{ type: String, maxlength: 50, match: /^[a-z0-9]+(-[a-z0-9]+)*$/ }],
      default: [],
      validate: { validator: ids => Array.isArray(ids) && new Set(ids).size === ids.length, message: "Invalid gift occasions." },
    },

    category: {
      type: String,
      required: true,
      enum: [
        "perfumes",
        "flowers",
        "beauty",
        "gifts",
        "toys",
        "mobile-accessories",
      ],
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    compareAtPrice: {
      type: Number,
      default: null,
      min: 0,
    },

    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

// Optional sizes and colors for this product.
// Empty array means the product has no variants.
variants: {
  type: [productVariantSchema],
  default: [],
  validate: {
    validator(variants) {
      const combinations = variants.map((variant) => {
        const size = (variant.size || "")
          .trim()
          .toLowerCase();

        const color = (variant.color || "")
          .trim()
          .toLowerCase();

        return `${size}|${color}`;
      });

      return (
        variants.every(
          (variant) =>
            Boolean(variant.size?.trim() || variant.color?.trim())
        ) &&
        new Set(combinations).size === combinations.length
      );
    },
    message:
      "Each variant needs a size or color, and combinations must be unique.",
  },
},


    images: {
      type: [String],
      default: [],
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model("Product", productSchema);

export default Product;