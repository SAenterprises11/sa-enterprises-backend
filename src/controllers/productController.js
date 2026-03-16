// src/controllers/productController.js
const Product = require("../models/Product");
const Category = require("../models/Category");
const { AppError } = require("../middleware/errorHandler");
const { deleteFile } = require("../middleware/upload");

// ── Helpers ────────────────────────────────────────────────────
const buildPaginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  pages: Math.ceil(total / limit),
  hasNextPage: page < Math.ceil(total / limit),
  hasPrevPage: page > 1,
});

// ════════════════════════════════════════════════════════════════
// GET /api/products
// Query: page, limit, sort, category, brand, minPrice, maxPrice,
//        inStock, rating, badge, isFeatured, isActive, search
// ════════════════════════════════════════════════════════════════
exports.getProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = "-createdAt",
      category,
      brand,
      minPrice,
      maxPrice,
      inStock,
      rating,
      badge,
      isFeatured,
      isActive = "true",
      search,
      subcategory,
      tags,
    } = req.query;

    // ── Base filter ──────────────────────────────────────────
    const filter = {};

    // Active filter (public always sees only active; admin can override)
    if (req.user?.role === "admin" || req.user?.role === "manager") {
      if (isActive !== "all") filter.isActive = isActive === "true";
    } else {
      filter.isActive = true;
    }

    // ── Category ─────────────────────────────────────────────
    if (category) {
      // Accept either ObjectId or slug
      if (category.match(/^[0-9a-fA-F]{24}$/)) {
        filter.category = category;
      } else {
        const cat = await Category.findOne({ slug: category });
        if (cat) filter.category = cat._id;
        else return res.status(200).json({ success: true, count: 0, data: { products: [] }, pagination: buildPaginationMeta(0, +page, +limit) });
      }
    }

    // ── Other filters ─────────────────────────────────────────
    if (brand) filter.brand = { $in: brand.split(",").map((b) => new RegExp(`^${b.trim()}$`, "i")) };
    if (subcategory) filter.subcategory = new RegExp(subcategory, "i");
    if (badge) filter.badge = badge;
    if (isFeatured === "true") filter.isFeatured = true;
    if (inStock === "true") filter.inStock = true;
    if (inStock === "false") filter.inStock = false;
    if (tags) filter.tags = { $in: tags.split(",") };

    // ── Price range ───────────────────────────────────────────
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    // ── Rating ────────────────────────────────────────────────
    if (rating) filter.rating = { $gte: parseFloat(rating) };

    // ── Full-text search ──────────────────────────────────────
    let query;
    if (search) {
      query = Product.find({ $text: { $search: search }, ...filter }, { score: { $meta: "textScore" } });
      if (!sort || sort === "-createdAt") {
        query = query.sort({ score: { $meta: "textScore" } });
      }
    } else {
      query = Product.find(filter);
    }

    // ── Sort ──────────────────────────────────────────────────
    if (!search || sort !== "-createdAt") {
      const sortMap = {
        price_asc: "price",
        price_desc: "-price",
        rating: "-rating",
        newest: "-createdAt",
        oldest: "createdAt",
        name_asc: "name",
        name_desc: "-name",
      };
      query = query.sort(sortMap[sort] || sort);
    }

    // ── Pagination ────────────────────────────────────────────
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const total = await Product.countDocuments(filter);

    const products = await query
      .skip(skip)
      .limit(limitNum)
      .populate("category", "name slug icon")
      .select("-__v");

    res.status(200).json({
      success: true,
      count: products.length,
      pagination: buildPaginationMeta(total, pageNum, limitNum),
      data: { products },
    });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// GET /api/products/search?q=
// Dedicated search endpoint with typeahead support
// ════════════════════════════════════════════════════════════════
exports.searchProducts = async (req, res, next) => {
  try {
    const { q, limit = 10, page = 1 } = req.query;
    if (!q || q.trim().length < 1) {
      return res.status(400).json({ success: false, message: "Search query 'q' is required" });
    }

    const limitNum = Math.min(50, parseInt(limit));
    const pageNum = Math.max(1, parseInt(page));

    const filter = {
      isActive: true,
      $or: [
        { $text: { $search: q } },
        { name: new RegExp(q, "i") },
        { productCode: new RegExp(q, "i") },
        { brand: new RegExp(q, "i") },
        { tags: { $in: [new RegExp(q, "i")] } },
      ],
    };

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate("category", "name slug")
      .select("name productCode brand price originalPrice images rating badge inStock category")
      .limit(limitNum)
      .skip((pageNum - 1) * limitNum)
      .sort("-rating -reviewCount");

    res.status(200).json({
      success: true,
      count: products.length,
      pagination: buildPaginationMeta(total, pageNum, limitNum),
      data: { products },
    });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// GET /api/products/:id  (also accepts slug)
// ════════════════════════════════════════════════════════════════
exports.getProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = id.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: id }
      : { slug: id };

    const product = await Product.findOne(query)
      .populate("category", "name slug icon subcategories")
      .populate("createdBy", "name email")
      .select("-__v");

    if (!product) return next(new AppError("Product not found", 404));

    res.status(200).json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// POST /api/products  (admin | manager)
// ════════════════════════════════════════════════════════════════
exports.createProduct = async (req, res, next) => {
  try {
    // Parse JSON fields from multipart form
    const body = { ...req.body };
    ["specifications", "features", "applications", "tags", "subcategories"].forEach((field) => {
      if (typeof body[field] === "string") {
        try { body[field] = JSON.parse(body[field]); } catch (_) {}
      }
    });

    // Attach processed images
    if (req.processedImages?.length) {
      body.images = req.processedImages.map((img, idx) => ({
        url: img.url,
        filename: img.filename,
        alt: body.name || "",
        isPrimary: idx === 0,
      }));
    }

    body.createdBy = req.user._id;

    const product = await Product.create(body);
    await product.populate("category", "name slug");

    res.status(201).json({ success: true, message: "Product created successfully", data: { product } });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// PATCH /api/products/:id  (admin | manager)
// ════════════════════════════════════════════════════════════════
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError("Product not found", 404));

    const body = { ...req.body };
    ["specifications", "features", "applications", "tags"].forEach((field) => {
      if (typeof body[field] === "string") {
        try { body[field] = JSON.parse(body[field]); } catch (_) {}
      }
    });

    // Append new images (don't replace existing)
    if (req.processedImages?.length) {
      const newImages = req.processedImages.map((img, idx) => ({
        url: img.url,
        filename: img.filename,
        alt: body.name || product.name,
        isPrimary: product.images.length === 0 && idx === 0,
      }));
      body.images = [...(product.images || []), ...newImages];
    }

    body.updatedBy = req.user._id;

    const updated = await Product.findByIdAndUpdate(req.params.id, body, {
      new: true,
      runValidators: true,
    }).populate("category", "name slug");

    res.status(200).json({ success: true, message: "Product updated successfully", data: { product: updated } });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// DELETE /api/products/:id  (admin only)
// ════════════════════════════════════════════════════════════════
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError("Product not found", 404));

    // Delete associated images from disk
    product.images.forEach((img) => deleteFile(img.url));
    product.datasheets.forEach((ds) => deleteFile(ds.url));

    await product.deleteOne();

    res.status(200).json({ success: true, message: "Product deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// DELETE /api/products/:id/images/:imageId
// ════════════════════════════════════════════════════════════════
exports.deleteProductImage = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError("Product not found", 404));

    const image = product.images.id(req.params.imageId);
    if (!image) return next(new AppError("Image not found", 404));

    deleteFile(image.url);
    image.deleteOne();

    // Ensure another image is marked primary
    if (product.images.length > 0 && !product.images.some((i) => i.isPrimary)) {
      product.images[0].isPrimary = true;
    }

    await product.save();
    res.status(200).json({ success: true, message: "Image deleted", data: { product } });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// PATCH /api/products/:id/images/:imageId/primary
// ════════════════════════════════════════════════════════════════
exports.setPrimaryImage = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError("Product not found", 404));

    product.images.forEach((img) => { img.isPrimary = img._id.toString() === req.params.imageId; });
    await product.save();

    res.status(200).json({ success: true, message: "Primary image updated", data: { product } });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// POST /api/products/:id/datasheet
// ════════════════════════════════════════════════════════════════
exports.uploadDatasheet = async (req, res, next) => {
  try {
    if (!req.file) return next(new AppError("No datasheet file uploaded", 400));

    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError("Product not found", 404));

    product.datasheets.push({
      label: req.body.label || "Product Datasheet",
      url: `/uploads/datasheets/${req.file.filename}`,
      filename: req.file.filename,
      fileSize: req.file.size,
    });

    await product.save();
    res.status(200).json({ success: true, message: "Datasheet uploaded", data: { product } });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════════════
// GET /api/products/filters/meta  — available filter facets
// ════════════════════════════════════════════════════════════════
exports.getFilterMeta = async (req, res, next) => {
  try {
    const { category } = req.query;
    const baseFilter = { isActive: true };
    if (category) baseFilter.category = category;

    const [brands, priceRange, badges] = await Promise.all([
      Product.distinct("brand", baseFilter),
      Product.aggregate([
        { $match: baseFilter },
        { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } },
      ]),
      Product.distinct("badge", { ...baseFilter, badge: { $ne: null } }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        brands: brands.sort(),
        priceRange: priceRange[0] ? { min: priceRange[0].min, max: priceRange[0].max } : { min: 0, max: 0 },
        badges,
        ratings: [4, 3, 2],
      },
    });
  } catch (err) {
    next(err);
  }
};
