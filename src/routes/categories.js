// src/routes/categories.js
const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const { protect, restrictTo } = require("../middleware/auth");
const { uploadCategoryImage, processCategoryImage } = require("../middleware/upload");
const { createCategoryRules, updateCategoryRules, validate } = require("../middleware/validate");

// ── Public ────────────────────────────────────────────────────
router.get("/", categoryController.getCategories);
router.get("/:id", categoryController.getCategory);

// ── Admin | Manager ───────────────────────────────────────────
router.use(protect, restrictTo("admin", "manager"));

router.post(
  "/",
  uploadCategoryImage,
  processCategoryImage,
  createCategoryRules,
  validate,
  categoryController.createCategory
);

router.patch("/reorder", categoryController.reorderCategories);

router.patch(
  "/:id",
  uploadCategoryImage,
  processCategoryImage,
  updateCategoryRules,
  validate,
  categoryController.updateCategory
);

router.delete("/:id", restrictTo("admin"), categoryController.deleteCategory);

module.exports = router;
