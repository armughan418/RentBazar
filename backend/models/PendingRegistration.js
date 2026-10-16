const mongoose = require("mongoose");

const { Schema } = mongoose;

const pendingRegistrationSchema = new Schema(
  {
    challengeTokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    age: { type: Number, required: true, min: 18, max: 100 },
    gender: {
      type: String,
      required: true,
      enum: ["male", "female", "other"],
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phoneNo: {
      type: String,
      required: true,
      match: /^\+923\d{9}$/,
    },
    cnicNo: { type: String, required: true, match: /^\d{13}$/ },
    homeAddress: { type: String, required: true, trim: true, maxlength: 300 },
    idCardFront: { type: String, required: true },
    idCardBack: { type: String, required: true },
    profilePicture: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    otpHash: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null },
    otpLastSentAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },
    sendLockToken: { type: String, default: null, select: false },
    sendLockExpiresAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["pending", "completing", "completed", "rejected"],
      default: "pending",
    },
    expiresAt: { type: Date, required: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

pendingRegistrationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model(
  "PendingRegistration",
  pendingRegistrationSchema,
);
