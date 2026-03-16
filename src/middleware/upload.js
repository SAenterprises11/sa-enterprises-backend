// src/middleware/upload.js
const multer = require("multer");
const path = require("path");
const sharp = require("sharp");
const { v4: uuidv4 } = require("uuid");
const fs = require("fs");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// Ensure upload directories exist
["products", "categories", "datasheets"].forEach((dir) => {
  fs.mkdirSync(path.join(UPLOAD_DIR, dir), { recursive: true });
});

// ── Multer: store in memory for Sharp processing ───────────────
const imageStorage = multer.memoryStorage();

const imageFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, WebP, and GIF images are allowed"), false);
  }
};

const pdfFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed for datasheets"), false);
  }
};

// ── Disk storage for PDFs ──────────────────────────────────────
const pdfStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(UPLOAD_DIR, "datasheets")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `datasheet-${uuidv4()}${ext}`);
  },
});

// ── Exports: upload middleware ─────────────────────────────────
exports.uploadProductImages = multer({
  storage: imageStorage,
  fileFilter: imageFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, files: 10 },
}).array("images", 10);

exports.uploadCategoryImage = multer({
  storage: imageStorage,
  fileFilter: imageFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, files: 1 },
}).single("image");

exports.uploadDatasheet = multer({
  storage: pdfStorage,
  fileFilter: pdfFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB for PDFs
}).single("datasheet");

// ── Sharp: resize + convert to WebP ───────────────────────────
exports.processProductImages = async (req, res, next) => {
  if (!req.files || req.files.length === 0) return next();

  req.processedImages = [];

  try {
    for (const file of req.files) {
      const filename = `product-${uuidv4()}.webp`;
      const outputPath = path.join(UPLOAD_DIR, "products", filename);

      await sharp(file.buffer)
        .resize(800, 800, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toFile(outputPath);

      // Also create thumbnail
      const thumbFilename = `thumb-${filename}`;
      await sharp(file.buffer)
        .resize(200, 200, { fit: "cover" })
        .webp({ quality: 75 })
        .toFile(path.join(UPLOAD_DIR, "products", thumbFilename));

      req.processedImages.push({
        url: `/uploads/products/${filename}`,
        filename,
        thumbUrl: `/uploads/products/${thumbFilename}`,
        originalName: file.originalname,
        size: file.size,
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};

exports.processCategoryImage = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const filename = `category-${uuidv4()}.webp`;
    const outputPath = path.join(UPLOAD_DIR, "categories", filename);

    await sharp(req.file.buffer)
      .resize(600, 400, { fit: "cover" })
      .webp({ quality: 85 })
      .toFile(outputPath);

    req.processedImage = {
      url: `/uploads/categories/${filename}`,
      filename,
    };
    next();
  } catch (err) {
    next(err);
  }
};

// ── Helper: delete file from disk ─────────────────────────────
exports.deleteFile = (filePath) => {
  const fullPath = path.join(__dirname, "..", "..", filePath.replace(/^\//, ""));
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};
