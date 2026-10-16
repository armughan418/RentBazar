const User = require("../models/User");
const PendingRegistration = require("../models/PendingRegistration");
const cloudinary = require("../config/cloudinary");
const { normalizePakistaniPhoneNumber } = require("../utils/phoneNumber");
const {
  passwordRegex,
  sanitizeUser,
  hashPassword,
} = require("../utils/password");
const { generateToken } = require("../utils/jwt");
const { sendSms } = require("../utils/textbee");
const {
  createPhoneRegistrationService,
  PhoneRegistrationError,
} = require("../services/phoneRegistration");

const phoneRegistration = createPhoneRegistrationService({
  User,
  PendingRegistration,
  sendSms,
  hashPassword,
});

const buildUserResponse = (user) => {
  const safeUser = sanitizeUser(user);
  return {
    ...safeUser,
    fullName: `${safeUser.firstName || ""} ${safeUser.lastName || ""}`.trim(),
  };
};

const isCloudinaryImage = (imageUrl, expectedDeliveryType) => {
  try {
    const parsedUrl = new URL(imageUrl);
    const pathParts = parsedUrl.pathname.split("/").filter(Boolean);
    return (
      parsedUrl.protocol === "https:" &&
      parsedUrl.hostname === "res.cloudinary.com" &&
      pathParts[0] === process.env.CLOUD_NAME &&
      pathParts[1] === "image" &&
      pathParts[2] === expectedDeliveryType
    );
  } catch {
    return false;
  }
};

const validateRegistration = (body = {}) => {
  const firstName =
    typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName =
    typeof body.lastName === "string" ? body.lastName.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneNo = normalizePakistaniPhoneNumber(body.phoneNo);
  const cnicNo = typeof body.cnicNo === "string" ? body.cnicNo.trim() : "";
  const homeAddress =
    typeof body.homeAddress === "string" ? body.homeAddress.trim() : "";
  const gender =
    typeof body.gender === "string" ? body.gender.trim().toLowerCase() : "";
  const age = Number(body.age);
  const password = typeof body.password === "string" ? body.password : "";
  const { profilePicture = "", idCardFront = "", idCardBack = "" } = body;

  if (
    !firstName ||
    !lastName ||
    !Number.isFinite(age) ||
    !gender ||
    !email ||
    !phoneNo ||
    !cnicNo ||
    !homeAddress ||
    !idCardFront ||
    !idCardBack ||
    !profilePicture ||
    !password
  ) {
    return { error: "All required registration fields must be provided." };
  }
  if (
    firstName.length > 60 ||
    lastName.length > 60 ||
    homeAddress.length > 300
  ) {
    return { error: "Some registration fields exceed their allowed length." };
  }
  if (age < 18 || age > 100) {
    return { error: "Age must be between 18 and 100." };
  }
  if (!["male", "female", "other"].includes(gender)) {
    return { error: "Select a valid gender." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (!/^\d{13}$/.test(cnicNo)) {
    return { error: "CNIC number must contain exactly 13 digits." };
  }
  if (!passwordRegex.test(password)) {
    return {
      error:
        "Password must be at least 7 characters and contain upper, lower, number and symbol.",
    };
  }
  if (
    !isCloudinaryImage(idCardFront, "authenticated") ||
    !isCloudinaryImage(idCardBack, "authenticated") ||
    !isCloudinaryImage(profilePicture, "upload")
  ) {
    return {
      error: "Upload profile and ID images using the image upload endpoint.",
    };
  }

  return {
    data: {
      firstName,
      lastName,
      age,
      gender,
      email,
      phoneNo,
      cnicNo,
      homeAddress,
      idCardFront,
      idCardBack,
      profilePicture,
      password,
    },
  };
};

const sendServiceError = (res, error, fallbackMessage) => {
  if (error instanceof PhoneRegistrationError) {
    if (error.providerCode) {
      console.error("TextBee SMS request failed:", {
        code: error.providerCode,
        statusCode: error.providerStatusCode,
      });
    }
    const response = { success: false, message: error.message };
    if (error.retryAfterSeconds) {
      response.retryAfterSeconds = error.retryAfterSeconds;
    }
    if (error.resendAt) {
      response.resendAt = error.resendAt;
    }
    if (error.attemptsRemaining !== undefined) {
      response.attemptsRemaining = error.attemptsRemaining;
    }
    return res.status(error.statusCode).json(response);
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message:
        "Registration could not be started with these details. Check them or log in.",
    });
  }

  console.error("Phone registration request failed:", error.code || "unknown");
  return res.status(500).json({ success: false, message: fallbackMessage });
};

const registerUser = async (req, res) => {
  const validation = validateRegistration(req.body);
  if (validation.error) {
    return res.status(400).json({ success: false, message: validation.error });
  }

  try {
    const challenge = await phoneRegistration.start(validation.data);
    return res.status(202).json({
      success: true,
      message: "Verification SMS accepted. Enter the 6-digit code to continue.",
      ...challenge,
    });
  } catch (error) {
    return sendServiceError(
      res,
      error,
      "Unable to start registration. Please try again.",
    );
  }
};

const resendRegistrationPhoneOtp = async (req, res) => {
  try {
    const result = await phoneRegistration.resend(req.body.challengeToken);
    return res.status(200).json({
      success: true,
      message: "Verification SMS accepted.",
      ...result,
    });
  } catch (error) {
    return sendServiceError(
      res,
      error,
      "Unable to resend the verification code.",
    );
  }
};

const verifyRegistrationPhone = async (req, res) => {
  try {
    const user = await phoneRegistration.verify(
      req.body.challengeToken,
      req.body.otp,
    );
    const token = generateToken(user._id, "user");
    res.cookie("userToken", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      success: true,
      message: "Phone verified and registration completed.",
      token,
      user: buildUserResponse(user),
    });
  } catch (error) {
    return sendServiceError(res, error, "Unable to verify the phone number.");
  }
};

module.exports = {
  registerUser,
  resendRegistrationPhoneOtp,
  verifyRegistrationPhone,
  validateRegistration,
};
