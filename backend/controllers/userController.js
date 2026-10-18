const User = require("../models/User");
const { randomInt } = require("crypto");
const cloudinary = require("../config/cloudinary");
const { sendEmailOtp, sendPasswordResetOtp } = require("../utils/email");
const { generateToken } = require("../utils/jwt");
const {
  passwordRegex,
  hashPassword,
  comparePassword,
  createResetToken,
  hashToken,
  sanitizeUser,
} = require("../utils/password");

const EMAIL_OTP_TTL_MS = 2 * 60 * 1000;
const PASSWORD_RESET_OTP_TTL_MS = 2 * 60 * 1000;
const PASSWORD_RESET_OTP_RESEND_MS = 2 * 60 * 1000;
const PASSWORD_RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_OTP_MAX_ATTEMPTS = 5;

const getEmailDeliveryErrorMessage = (error) => {
  if (error.code === "EAUTH") {
    return "Gmail rejected SMTP authentication. Check the sender email and generate a new 16-character Google App Password.";
  }
  if (
    ["ETIMEDOUT", "ECONNECTION", "ESOCKET"].includes(error.code)
  ) {
    return "The email server connection timed out. Render Free blocks Gmail SMTP; configure Resend email delivery or use a paid Render instance.";
  }
  if (error.code === "ERESEND") {
    return "Resend could not send the email. Check the Resend API key and verified sender address in Render.";
  }
  if (error.code === "ERESEND_NETWORK") {
    return "Could not connect to Resend. Check the Render service's outbound connection and try again.";
  }
  return "Email could not be delivered. Check the backend email settings and server logs, then try again.";
};

const buildUserResponse = (user) => {
  const safeUser = sanitizeUser(user);
  return {
    ...safeUser,
    fullName: `${safeUser.firstName || ""} ${safeUser.lastName || ""}`.trim(),
  };
};

const createUserImageUploadSignature = (req, res) => {
  const { imageType } = req.body;
  const folders = {
    profile: "rentbazar/profiles",
    idCard: "rentbazar/id-cards",
  };

  if (!folders[imageType]) {
    return res.status(400).json({
      success: false,
      message: "Image type must be profile or idCard",
    });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const type = imageType === "idCard" ? "authenticated" : "upload";
  const paramsToSign = {
    folder: folders[imageType],
    timestamp,
    type,
  };

  return res.status(200).json({
    success: true,
    cloudName: process.env.CLOUD_NAME,
    apiKey: process.env.CLOUD_API_KEY,
    signature: cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUD_API_SECRET,
    ),
    ...paramsToSign,
  });
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password",
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isMatch = await comparePassword(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.accountStatus === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked",
      });
    }

    const token = generateToken(user._id, "user");

    res.cookie("userToken", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: buildUserResponse(user),
    });
  } catch (error) {
    console.error("Login user error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const logoutUser = async (req, res) => {
  res.clearCookie("userToken", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  });

  return res.status(200).json({
    success: true,
    message: "User logged out successfully",
  });
};

const getCurrentUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: buildUserResponse(req.user),
  });
};

const sendUserEmailOtp = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "+emailOtpHash +emailOtpExpires +emailOtpLastSentAt +emailOtpAttempts",
    );

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.emailVerified) {
      return res.status(200).json({
        success: true,
        message: "Email is already verified",
      });
    }

    const now = Date.now();
    const resendAvailableAt = user.emailOtpLastSentAt
      ? user.emailOtpLastSentAt.getTime() + 2 * 60 * 1000
      : 0;

    if (resendAvailableAt > now) {
      return res.status(429).json({
        success: false,
        message: "Please wait before requesting another code",
        retryAfterSeconds: Math.ceil((resendAvailableAt - now) / 1000),
      });
    }

    const otp = String(randomInt(100000, 1000000));
    user.emailOtpHash = hashToken(otp);
    user.emailOtpExpires = new Date(now + EMAIL_OTP_TTL_MS);
    user.emailOtpLastSentAt = new Date(now);
    user.emailOtpAttempts = 0;
    await user.save();

    try {
      await sendEmailOtp(user.email, otp);
    } catch (emailError) {
      user.emailOtpHash = null;
      user.emailOtpExpires = null;
      user.emailOtpLastSentAt = null;
      await user.save();
      console.error(
        "Email OTP delivery failed:",
        emailError.code || "unknown",
        emailError.message,
      );
      return res.status(502).json({
        success: false,
        message: getEmailDeliveryErrorMessage(emailError),
      });
    }

    return res.status(200).json({
      success: true,
      message: `A verification code was sent to ${user.email}`,
    });
  } catch (error) {
    console.error("Send email OTP error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to send the verification code",
    });
  }
};

const verifyUserEmailOtp = async (req, res) => {
  try {
    const { otp } = req.body;

    if (!/^\d{6}$/.test(otp || "")) {
      return res.status(400).json({
        success: false,
        message: "Enter the 6-digit verification code",
      });
    }

    const user = await User.findById(req.user._id).select(
      "+emailOtpHash +emailOtpExpires +emailOtpAttempts",
    );

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.emailVerified) {
      return res
        .status(200)
        .json({ success: true, message: "Email is verified" });
    }

    if (
      !user.emailOtpHash ||
      !user.emailOtpExpires ||
      user.emailOtpExpires <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Verification code is missing or expired. Request a new code.",
      });
    }

    if (hashToken(otp) !== user.emailOtpHash) {
      user.emailOtpAttempts += 1;
      if (user.emailOtpAttempts >= 5) {
        user.emailOtpHash = null;
        user.emailOtpExpires = null;
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message:
          user.emailOtpAttempts >= 5
            ? "Too many incorrect codes. Request a new code."
            : "Incorrect verification code",
      });
    }

    user.emailVerified = true;
    user.emailOtpHash = null;
    user.emailOtpExpires = null;
    user.emailOtpLastSentAt = null;
    user.emailOtpAttempts = 0;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Verify email OTP error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to verify the email code",
    });
  }
};

const forgotPasswordUser = async (req, res) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email }).select(
      "+resetPasswordOtpHash +resetPasswordOtpExpires +resetPasswordOtpLastSentAt +resetPasswordOtpAttempts",
    );

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists, a password reset code has been sent",
      });
    }

    const now = Date.now();
    const resendAt = user.resetPasswordOtpLastSentAt
      ? user.resetPasswordOtpLastSentAt.getTime() +
        PASSWORD_RESET_OTP_RESEND_MS
      : 0;
    if (resendAt > now) {
      return res.status(429).json({
        success: false,
        message: "Please wait before requesting another password reset code",
        retryAfterSeconds: Math.ceil((resendAt - now) / 1000),
      });
    }

    const otp = String(randomInt(100000, 1000000));
    user.resetPasswordOtpHash = hashToken(otp);
    user.resetPasswordOtpExpires = new Date(now + PASSWORD_RESET_OTP_TTL_MS);
    user.resetPasswordOtpLastSentAt = new Date(now);
    user.resetPasswordOtpAttempts = 0;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    try {
      await sendPasswordResetOtp(user.email, otp);
    } catch (emailError) {
      user.resetPasswordOtpHash = null;
      user.resetPasswordOtpExpires = null;
      user.resetPasswordOtpLastSentAt = null;
      user.resetPasswordOtpAttempts = 0;
      await user.save();
      console.error(
        "Password reset OTP delivery failed:",
        emailError.code || "unknown",
        emailError.message,
      );
      return res.status(502).json({
        success: false,
        message: getEmailDeliveryErrorMessage(emailError),
      });
    }

    return res.status(200).json({
      success: true,
      message: "If an account exists, a password reset code has been sent",
      retryAfterSeconds: PASSWORD_RESET_OTP_RESEND_MS / 1000,
    });
  } catch (error) {
    console.error("Forgot password user error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const verifyPasswordResetOtp = async (req, res) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const { otp } = req.body;

    if (!email || !/^\d{6}$/.test(otp || "")) {
      return res.status(400).json({
        success: false,
        message: "Enter your email and the 6-digit reset code",
      });
    }

    const user = await User.findOne({ email }).select(
      "+resetPasswordOtpHash +resetPasswordOtpExpires +resetPasswordOtpAttempts",
    );
    if (
      !user ||
      !user.resetPasswordOtpHash ||
      !user.resetPasswordOtpExpires ||
      user.resetPasswordOtpExpires.getTime() <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired password reset code. Request a new code.",
      });
    }

    if (user.resetPasswordOtpAttempts >= PASSWORD_RESET_OTP_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect codes. Request a new password reset code.",
      });
    }

    if (hashToken(otp) !== user.resetPasswordOtpHash) {
      user.resetPasswordOtpAttempts += 1;
      if (user.resetPasswordOtpAttempts >= PASSWORD_RESET_OTP_MAX_ATTEMPTS) {
        user.resetPasswordOtpHash = null;
        user.resetPasswordOtpExpires = null;
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message:
          user.resetPasswordOtpAttempts >= PASSWORD_RESET_OTP_MAX_ATTEMPTS
            ? "Too many incorrect codes. Request a new password reset code."
            : "Incorrect password reset code.",
      });
    }

    const resetToken = createResetToken();
    user.resetPasswordToken = hashToken(resetToken);
    user.resetPasswordExpires = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS);
    user.resetPasswordOtpHash = null;
    user.resetPasswordOtpExpires = null;
    user.resetPasswordOtpLastSentAt = null;
    user.resetPasswordOtpAttempts = 0;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Code verified. You can now choose a new password.",
      resetToken,
    });
  } catch (error) {
    console.error("Verify password reset OTP error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to verify the password reset code",
    });
  }
};

const resetPasswordUser = async (req, res) => {
  try {
    const { resetToken, password } = req.body;

    if (typeof resetToken !== "string" || !resetToken || !password) {
      return res.status(400).json({
        success: false,
        message: "Verify your email code and enter a new password",
      });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 7 characters and contain upper, lower, number and symbol",
      });
    }

    const hashedToken = hashToken(resetToken);

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    user.password = await hashPassword(password);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset password user error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  createUserImageUploadSignature,
  loginUser,
  logoutUser,
  getCurrentUser,
  sendUserEmailOtp,
  verifyUserEmailOtp,
  forgotPasswordUser,
  verifyPasswordResetOtp,
  resetPasswordUser,
};
