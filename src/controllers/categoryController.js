// src/controllers/categoryController.js
const Category = require("../models/Category");
const Product = require("../models/Product");
const { AppError } = require("../middleware/errorHandler");
const { deleteFile } = require("../middleware/upload");

// ── GET /api/categories ────────────────────────────────────────
exports.getCategories = async (req, res, next) => {
  try {
    const { isActive, includeCount = "true" } = req.query;
    const filter = {};

    if (req.user?.role !== "admin" && req.user?.role !== "manager") {
      filter.isActive = true;
    } else if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    let query = Category.find(filter).sort("sortOrder name");

    if (includeCount === "true") {
      query = query.populate("productCount");
    }

    const categories = await query.select("-__v");

    res.status(200).json({
      success: true,
      count: categories.length,
      data: { categories },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/categories/:id ────────────────────────────────────
exports.getCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = id.match(/^[0-9a-fA-F]{24}$/) ? { _id: id } : { slug: id };

    const category = await Category.findOne(query).populate("productCount").select("-__v");
    if (!category) return next(new AppError("Category not found", 404));

    res.status(200).json({ success: true, data: { category } });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/categories ───────────────────────────────────────
exports.createCategory = async (req, res, next) => {
  try {
    const body = { ...req.body };

    if (typeof body.subcategories === "string") {
      try { body.subcategories = JSON.parse(body.subcategories); } catch (_) {
        body.subcategories = body.subcategories.split(",").map((s) => s.trim());
      }
    }

    if (req.processedImage) {
      body.image = req.processedImage;
    }

    const category = await Category.create(body);
    res.status(201).json({ success: true, message: "Category created", data: { category } });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/categories/:id ──────────────────────────────────
exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return next(new AppError("Category not found", 404));

    const body = { ...req.body };
    if (typeof body.subcategories === "string") {
      try { body.subcategories = JSON.parse(body.subcategories); } catch (_) {
        body.subcategories = body.subcategories.split(",").map((s) => s.trim());
      }
    }

    if (req.processedImage) {
      // Delete old image
      if (category.image?.filename) deleteFile(category.image.url);
      body.image = req.processedImage;
    }

    const updated = await Category.findByIdAndUpdate(req.params.id, body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, message: "Category updated", data: { category: updated } });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/categories/:id ─────────────────────────────────
exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return next(new AppError("Category not found", 404));

    // Check if any products use this category
    const productCount = await Product.countDocuments({ category: req.params.id });
    if (productCount > 0) {
      return next(
        new AppError(
          `Cannot delete category: ${productCount} product(s) are assigned to it. Reassign or delete them first.`,
          400
        )
      );
    }

    if (category.image?.filename) deleteFile(category.image.url);
    await category.deleteOne();

    res.status(200).json({ success: true, message: "Category deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/categories/reorder ─────────────────────────────
exports.reorderCategories = async (req, res, next) => {
  try {
    const { order } = req.body; // [{ id, sortOrder }]
    if (!Array.isArray(order)) return next(new AppError("'order' must be an array", 400));

    await Promise.all(
      order.map(({ id, sortOrder }) =>
        Category.findByIdAndUpdate(id, { sortOrder })
      )
    );

    res.status(200).json({ success: true, message: "Categories reordered" });
  } catch (err) {
    next(err);
  }
};
