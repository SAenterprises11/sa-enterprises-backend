// src/middleware/errorHandler.js

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// ── Handle specific Mongoose errors ───────────────────────────
const handleCastError = (err) =>
  new AppError(`Invalid ${err.path}: ${err.value}`, 400);

const handleDuplicateKey = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return new AppError(`Duplicate value for field '${field}': "${value}". Please use a different value.`, 400);
};

const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return new AppError(`Validation failed: ${messages.join(". ")}`, 400);
};

// ── Global error handler ───────────────────────────────────────
const errorHandler = (err, req, res, next) => {
  let error = { ...err, message: err.message };

  // Log in development
  if (process.env.NODE_ENV === "development") {
    console.error("❌ Error:", err);
  }

  // Transform known Mongoose errors
  if (err.name === "CastError") error = handleCastError(err);
  if (err.code === 11000) error = handleDuplicateKey(err);
  if (err.name === "ValidationError") error = handleValidationError(err);

  // Multer errors
  if (err.code === "LIMIT_FILE_SIZE") {
    error = new AppError("File too large. Maximum allowed size is 5MB.", 400);
  }
  if (err.code === "LIMIT_FILE_COUNT") {
    error = new AppError("Too many files. Maximum 10 images allowed.", 400);
  }
  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    error = new AppError("Unexpected file field.", 400);
  }

  const statusCode = error.statusCode || 500;
  const message = error.isOperational ? error.message : "Internal server error";

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
      error: err,
    }),
  });
};

// ── 404 handler ───────────────────────────────────────────────
const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

module.exports = { errorHandler, notFound, AppError };
