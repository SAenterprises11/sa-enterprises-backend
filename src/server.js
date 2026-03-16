// src/server.js
require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const path = require("path");

const connectDB = require("./config/db");
const { errorHandler, notFound } = require("./middleware/errorHandler");

// ── Routes ────────────────────────────────────────────────────
const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const categoryRoutes = require("./routes/categories");

const app = express();

// ── Connect Database ──────────────────────────────────────────
connectDB();

// ── Security Middleware ───────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow serving uploaded images
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = (process.env.ALLOWED_ORIGINS || "http://localhost:3000")
        .split(",")
        .map((o) => o.trim());
      if (!origin || allowed.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: Origin ${origin} not allowed`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ── Rate Limiting ─────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: "Too many login attempts. Please try again in 15 minutes." },
});

app.use("/api", limiter);
app.use("/api/auth/login", authLimiter);

// ── Body Parsing ──────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── Sanitize ──────────────────────────────────────────────────
app.use(mongoSanitize());

// ── Logging ───────────────────────────────────────────────────
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// ── Static Files (uploads) ────────────────────────────────────
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    maxAge: "7d",
    etag: true,
  })
);

// ── Health Check ──────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "IndustrialMart API is running",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()) + "s",
  });
});

// ── API Routes ────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);

// ── API Docs summary ──────────────────────────────────────────
app.get("/api", (req, res) => {
  res.status(200).json({
    success: true,
    message: "IndustrialMart REST API v1.0",
    endpoints: {
      health: "GET /api/health",
      auth: {
        login: "POST /api/auth/login",
        logout: "POST /api/auth/logout",
        me: "GET /api/auth/me",
        updatePassword: "PATCH /api/auth/update-password",
        register: "POST /api/auth/register  [admin only]",
        users: "GET /api/auth/users  [admin only]",
        updateUser: "PATCH /api/auth/users/:id  [admin only]",
      },
      products: {
        list: "GET /api/products",
        search: "GET /api/products/search?q=",
        filterMeta: "GET /api/products/filters/meta",
        detail: "GET /api/products/:id",
        create: "POST /api/products  [admin|manager]",
        update: "PATCH /api/products/:id  [admin|manager]",
        delete: "DELETE /api/products/:id  [admin]",
        deleteImage: "DELETE /api/products/:id/images/:imageId  [admin|manager]",
        setPrimaryImage: "PATCH /api/products/:id/images/:imageId/primary  [admin|manager]",
        uploadDatasheet: "POST /api/products/:id/datasheet  [admin|manager]",
      },
      categories: {
        list: "GET /api/categories",
        detail: "GET /api/categories/:id",
        create: "POST /api/categories  [admin|manager]",
        update: "PATCH /api/categories/:id  [admin|manager]",
        delete: "DELETE /api/categories/:id  [admin]",
        reorder: "PATCH /api/categories/reorder  [admin|manager]",
      },
    },
  });
});

// ── 404 + Error Handlers ──────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`
🚀 IndustrialMart API running on port ${PORT}
   Environment : ${process.env.NODE_ENV || "development"}
   Health check: http://localhost:${PORT}/api/health
   API docs    : http://localhost:${PORT}/api
  `);
});

// ── Unhandled rejections ───────────────────────────────────────
process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION:", err.message);
  server.close(() => process.exit(1));
});

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err.message);
  process.exit(1);
});

module.exports = app;
