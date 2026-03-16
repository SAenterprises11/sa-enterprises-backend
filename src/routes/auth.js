// src/routes/auth.js
const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { protect, restrictTo } = require("../middleware/auth");
const { registerRules, loginRules, validate } = require("../middleware/validate");

// Public
router.post("/login", loginRules, validate, authController.login);
router.post("/logout", authController.logout);

// Protected
router.use(protect);
router.get("/me", authController.getMe);
router.patch("/update-password", authController.updatePassword);

// Admin only
router.post("/register", restrictTo("admin"), registerRules, validate, authController.register);
router.get("/users", restrictTo("admin"), authController.getAllUsers);
router.patch("/users/:id", restrictTo("admin"), authController.updateUser);

module.exports = router;
