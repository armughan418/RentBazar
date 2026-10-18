const express = require("express");
const {
  loginUser,
  logoutUser,
  getCurrentUser,
  createUserImageUploadSignature,
  sendUserEmailOtp,
  verifyUserEmailOtp,
  forgotPasswordUser,
  verifyPasswordResetOtp,
  resetPasswordUser,
} = require("../controllers/userController");
const {
  registerUser,
  resendRegistrationPhoneOtp,
  verifyRegistrationPhone,
} = require("../controllers/registrationController");
const {
  createMeetingAppointment,
  getMeetingInvite,
} = require("../controllers/meetingController");
const authenticateUser = require("../middleware/authenticateUser");
const rateLimit = require("express-rate-limit");

const router = express.Router();
const imageUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many image uploads. Try again later.",
  },
});
const registrationStartLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many signup attempts. Try again later.",
  },
});
const phoneOtpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many verification attempts. Try again later.",
  },
});
const phoneOtpResendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many code requests. Try again later.",
  },
});
const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset requests. Try again later.",
  },
});
const passwordResetVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset code attempts. Try again later.",
  },
});

router.post(
  "/upload-signature",
  imageUploadLimiter,
  createUserImageUploadSignature,
);
router.post("/register", registrationStartLimiter, registerUser);
router.post(
  "/register/verify-phone",
  phoneOtpVerifyLimiter,
  verifyRegistrationPhone,
);
router.post(
  "/register/resend-phone-otp",
  phoneOtpResendLimiter,
  resendRegistrationPhoneOtp,
);
router.post("/login", loginUser);
router.post("/logout", authenticateUser, logoutUser);
router.post("/send-email-otp", authenticateUser, sendUserEmailOtp);
router.post("/verify-email-otp", authenticateUser, verifyUserEmailOtp);
router.post("/forgot-password", passwordResetRequestLimiter, forgotPasswordUser);
router.post(
  "/verify-password-reset-otp",
  passwordResetVerifyLimiter,
  verifyPasswordResetOtp,
);
router.post("/reset-password", resetPasswordUser);
router.get("/me", authenticateUser, getCurrentUser);
router.post(
  "/verification-appointment",
  authenticateUser,
  createMeetingAppointment,
);
router.get("/meeting/:token", getMeetingInvite);

module.exports = router;
