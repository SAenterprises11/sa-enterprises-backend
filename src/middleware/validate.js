// src/middleware/validate.js
const { body, param, query, validationResult } = require("express-validator");

// ── Run validation and return errors ──────────────────────────
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ── Product validators ────────────────────────────────────────
exports.createProductRules = [
  body("name").trim().notEmpty().withMessage("Product name is required").isLength({ max: 250 }),
  body("productCode").trim().notEmpty().withMessage("Product code is required"),
  body("brand").trim().notEmpty().withMessage("Brand is required"),
  body("category").isMongoId().withMessage("Valid category ID is required"),
  body("price")
    .notEmpty().withMessage("Price is required")
    .isFloat({ min: 0 }).withMessage("Price must be a positive number"),
  // originalPrice: skip validation if empty string (FormData always sends strings)
  body("originalPrice")
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 }).withMessage("Original price must be positive"),
  // gstRate comes as a string from FormData — convert before checking
  body("gstRate")
    .optional({ checkFalsy: true })
    .customSanitizer((v) => (v !== undefined && v !== "" ? Number(v) : undefined))
    .isIn([0, 5, 12, 18, 28]).withMessage("GST rate must be 0, 5, 12, 18, or 28"),
  body("stockQuantity")
    .optional({ checkFalsy: true })
    .isInt({ min: 0 }).withMessage("Stock quantity must be a non-negative integer"),
  // specifications arrives as a JSON string from FormData — parse it first, then validate
  body("specifications")
    .optional({ checkFalsy: true })
    .customSanitizer((v) => {
      if (typeof v === "string") { try { return JSON.parse(v); } catch { return v; } }
      return v;
    })
    .isArray().withMessage("Specifications must be an array"),
];

exports.updateProductRules = [
  param("id").isMongoId().withMessage("Invalid product ID"),
  body("name").optional().trim().notEmpty().isLength({ max: 250 }),
  body("price").optional({ checkFalsy: true }).isFloat({ min: 0 }),
  body("category").optional({ checkFalsy: true }).isMongoId(),
  body("gstRate")
    .optional({ checkFalsy: true })
    .customSanitizer((v) => (v !== undefined && v !== "" ? Number(v) : undefined))
    .isIn([0, 5, 12, 18, 28]),
];

// ── Category validators ───────────────────────────────────────
exports.createCategoryRules = [
  body("name").trim().notEmpty().withMessage("Category name is required").isLength({ max: 100 }),
  body("description").optional({ checkFalsy: true }).isLength({ max: 500 }),
  body("icon").optional({ checkFalsy: true }).isIn(["gauge", "droplets", "thermometer", "layers", "settings", "beaker", "zap", "cpu", "activity"]),
  body("sortOrder")
    .optional({ checkFalsy: true })
    .customSanitizer((v) => (v !== undefined && v !== "" ? Number(v) : 0))
    .isInt({ min: 0 }),
];

exports.updateCategoryRules = [
  param("id").isMongoId().withMessage("Invalid category ID"),
  body("name").optional().trim().notEmpty().isLength({ max: 100 }),
  body("sortOrder")
    .optional({ checkFalsy: true })
    .customSanitizer((v) => (v !== undefined && v !== "" ? Number(v) : undefined))
    .isInt({ min: 0 }),
];

// ── Auth validators ───────────────────────────────────────────
exports.registerRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  body("role").optional().isIn(["admin", "manager", "viewer"]).withMessage("Invalid role"),
];

exports.loginRules = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

// ── Query validators ──────────────────────────────────────────
exports.productQueryRules = [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
  query("minPrice").optional().isFloat({ min: 0 }),
  query("maxPrice").optional().isFloat({ min: 0 }),
  query("rating").optional().isFloat({ min: 0, max: 5 }),
];
