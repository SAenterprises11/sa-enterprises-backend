// src/controllers/authController.js
const User = require("../models/User");
const { AppError } = require("../middleware/errorHandler");
const { signToken, sendTokenResponse } = require("../middleware/auth");

// ── POST /api/auth/register ────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Only super-admins can create admin accounts
    const safeRole = req.user?.role === "admin" ? role : "viewer";

    const user = await User.create({ name, email, password, role: safeRole });
    sendTokenResponse(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ───────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password +loginAttempts +lockUntil");
    if (!user) {
      return next(new AppError("Invalid email or password", 401));
    }

    if (user.isLocked) {
      return next(new AppError("Account temporarily locked. Too many failed login attempts. Try again in 2 hours.", 423));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await user.incLoginAttempts();
      return next(new AppError("Invalid email or password", 401));
    }

    if (!user.isActive) {
      return next(new AppError("Your account has been deactivated. Contact admin.", 401));
    }

    // Reset login attempts on success
    await user.updateOne({ $set: { loginAttempts: 0, lastLogin: Date.now() }, $unset: { lockUntil: 1 } });

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me ───────────────────────────────────────────
exports.getMe = async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user } });
};

// ── PATCH /api/auth/update-password ───────────────────────────
exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return next(new AppError("Current password is incorrect", 400));

    user.password = newPassword;
    await user.save();
    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/logout ──────────────────────────────────────
exports.logout = (req, res) => {
  res.cookie("jwt", "loggedout", { expires: new Date(Date.now() + 5000), httpOnly: true });
  res.status(200).json({ success: true, message: "Logged out successfully" });
};

// ── GET /api/admin/users  (admin only) ────────────────────────
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort("-createdAt");
    res.status(200).json({ success: true, count: users.length, data: { users } });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/admin/users/:id ────────────────────────────────
exports.updateUser = async (req, res, next) => {
  try {
    const { name, role, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, role, isActive },
      { new: true, runValidators: true }
    );
    if (!user) return next(new AppError("User not found", 404));
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};
