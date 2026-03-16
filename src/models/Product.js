// src/models/Product.js
const mongoose = require("mongoose");
const slugify = require("slugify");

// ── Sub-schemas ─────────────────────────────────────────────
const ImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    alt: { type: String, default: "" },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true }
);

const SpecificationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    unit: { type: String, trim: true },
    group: { type: String, trim: true, default: "General" },
  },
  { _id: false }
);

const DatasheetSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Product Datasheet" },
    url: { type: String, required: true },
    filename: { type: String, required: true },
    fileSize: { type: Number }, // bytes
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

// ── Main Product Schema ──────────────────────────────────────
const ProductSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [250, "Name cannot exceed 250 characters"],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    productCode: {
      type: String,
      required: [true, "Product code is required"],
      trim: true,
      unique: true,
      uppercase: true,
    },
    brand: {
      type: String,
      required: [true, "Brand is required"],
      trim: true,
    },
    model: {
      type: String,
      trim: true,
    },

    // ── Classification ────────────────────────────────────
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    subcategory: {
      type: String,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },

    // ── Pricing ───────────────────────────────────────────
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    originalPrice: {
      type: Number,
      min: [0, "Original price cannot be negative"],
    },
    currency: {
      type: String,
      default: "INR",
      enum: ["INR", "USD", "EUR"],
    },
    gstRate: {
      type: Number,
      default: 18,
      enum: [0, 5, 12, 18, 28],
    },

    // ── Content ───────────────────────────────────────────
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [500, "Short description cannot exceed 500 characters"],
    },
    description: {
      type: String,
      trim: true,
    },
    features: {
      type: [String],
      default: [],
    },
    applications: {
      type: [String],
      default: [],
    },

    // ── Technical ─────────────────────────────────────────
    specifications: {
      type: [SpecificationSchema],
      default: [],
    },

    // ── Media ─────────────────────────────────────────────
    images: {
      type: [ImageSchema],
      default: [],
    },
    datasheets: {
      type: [DatasheetSchema],
      default: [],
    },

    // ── Inventory ─────────────────────────────────────────
    inStock: {
      type: Boolean,
      default: true,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    leadTimeDays: {
      type: Number,
      default: 7,
    },
    minOrderQty: {
      type: Number,
      default: 1,
      min: 1,
    },

    // ── Ratings ───────────────────────────────────────────
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },

    // ── Status / Visibility ───────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    badge: {
      type: String,
      enum: ["bestseller", "new", "sale", "limited", null],
      default: null,
    },

    // ── SEO ───────────────────────────────────────────────
    metaTitle: { type: String, trim: true },
    metaDescription: { type: String, trim: true },

    // ── Audit ─────────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtuals ─────────────────────────────────────────────────
ProductSchema.virtual("discountPercent").get(function () {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

ProductSchema.virtual("primaryImage").get(function () {
  if (!this.images || this.images.length === 0) return null;
  return this.images.find((img) => img.isPrimary) || this.images[0];
});

// ── Middleware ────────────────────────────────────────────────
ProductSchema.pre("save", async function (next) {
  if (this.isModified("name")) {
    let slug = slugify(this.name, { lower: true, strict: true });
    // Ensure uniqueness
    const existing = await mongoose.models.Product.findOne({ slug, _id: { $ne: this._id } });
    if (existing) slug = `${slug}-${Date.now()}`;
    this.slug = slug;
  }

  // First image is primary if none set
  if (this.images.length > 0 && !this.images.some((i) => i.isPrimary)) {
    this.images[0].isPrimary = true;
  }

  next();
});

// ── Indexes ───────────────────────────────────────────────────
ProductSchema.index({ name: "text", brand: "text", productCode: "text", description: "text" });
ProductSchema.index({ category: 1, isActive: 1 });
ProductSchema.index({ slug: 1 });
ProductSchema.index({ productCode: 1 });
ProductSchema.index({ brand: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });
ProductSchema.index({ isFeatured: 1, isActive: 1 });
ProductSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Product", ProductSchema);
