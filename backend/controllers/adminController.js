const Admin = require("../models/Admin");
const { generateToken } = require("../utils/jwt");
const {
  passwordRegex,
  hashPassword,
  comparePassword,
  createResetToken,
  hashToken,
  sanitizeAdmin,
} = require("../utils/password");

const buildAdminResponse = (admin) => {
  const safeAdmin = sanitizeAdmin(admin);
  return {
    ...safeAdmin,
    fullName: `${safeAdmin.firstName || ""} ${safeAdmin.lastName || ""}`.trim(),
  };
};

const setAdminToken = (res, admin) => {
  const token = generateToken(admin._id, "admin");

  res.cookie("adminToken", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
};

const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select(
      "+password",
    );

    if (!admin || !(await comparePassword(password, admin.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (admin.accountStatus === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your admin account is blocked",
      });
    }

    const token = setAdminToken(res, admin);
    return res.status(200).json({
      success: true,
      message: "Admin login successful",
      token,
      admin: buildAdminResponse(admin),
    });
  } catch (error) {
    console.error("Admin login error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

const logoutAdmin = (req, res) => {
  res.clearCookie("adminToken", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  });

  return res.status(200).json({
    success: true,
    message: "Admin logged out successfully",
  });
};

const getCurrentAdmin = (req, res) => {
  return res.status(200).json({
    success: true,
    admin: buildAdminResponse(req.admin),
  });
};

const forgotPasswordAdmin = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email is required" });
    }

    if (process.env.NODE_ENV === "production") {
      return res.status(503).json({
        success: false,
        message: "Password reset email delivery is not configured",
      });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(200).json({
        success: true,
        message: "If an account exists, a password reset link has been sent",
      });
    }

    const resetToken = createResetToken();
    admin.resetPasswordToken = hashToken(resetToken);
    admin.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
    await admin.save();

    return res.status(200).json({
      success: true,
      message: "If an account exists, a password reset link has been sent",
      resetToken,
    });
  } catch (error) {
    console.error("Admin forgot password error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

const resetPasswordAdmin = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res
        .status(400)
        .json({ success: false, message: "New password is required" });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 7 characters and contain upper, lower, number and symbol",
      });
    }

    const admin = await Admin.findOne({
      resetPasswordToken: hashToken(req.params.token),
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!admin) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired reset token" });
    }

    admin.password = await hashPassword(password);
    admin.resetPasswordToken = null;
    admin.resetPasswordExpires = null;
    await admin.save();

    return res
      .status(200)
      .json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Admin reset password error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
  forgotPasswordAdmin,
  resetPasswordAdmin,
};
