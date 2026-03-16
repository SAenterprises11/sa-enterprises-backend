// src/routes/products.js
const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { protect, restrictTo } = require("../middleware/auth");
const {
  uploadProductImages,
  processProductImages,
  uploadDatasheet,
} = require("../middleware/upload");
const {
  createProductRules,
  updateProductRules,
  productQueryRules,
  validate,
} = require("../middleware/validate");

// ── Public routes ─────────────────────────────────────────────
router.get("/", productQueryRules, validate, productController.getProducts);
router.get("/search", productController.searchProducts);
router.get("/filters/meta", productController.getFilterMeta);
router.get("/:id", productController.getProduct);

// ── Protected: admin | manager ────────────────────────────────
router.use(protect, restrictTo("admin", "manager"));

router.post(
  "/",
  uploadProductImages,
  processProductImages,
  createProductRules,
  validate,
  productController.createProduct
);

router.patch(
  "/:id",
  uploadProductImages,
  processProductImages,
  updateProductRules,
  validate,
  productController.updateProduct
);

// Image management
router.delete("/:id/images/:imageId", productController.deleteProductImage);
router.patch("/:id/images/:imageId/primary", productController.setPrimaryImage);

// Datasheet upload
router.post("/:id/datasheet", uploadDatasheet, productController.uploadDatasheet);

// ── Admin only ────────────────────────────────────────────────
router.delete("/:id", restrictTo("admin"), productController.deleteProduct);

module.exports = router;
