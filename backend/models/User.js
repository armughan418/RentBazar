const mongoose = require("mongoose");

const { Schema } = mongoose;

const phoneRegex = /^\+923\d{9}$/;

const userSchema = new Schema(
  {
    profilePicture: {
      type: String,
      required: true,
      trim: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },

    age: {
      type: Number,
      required: true,
      min: 18,
      max: 100,
    },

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
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    emailOtpHash: {
      type: String,
      default: null,
      select: false,
    },

    emailOtpExpires: {
      type: Date,
      default: null,
      select: false,
    },

    emailOtpLastSentAt: {
      type: Date,
      default: null,
      select: false,
    },

    emailOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    phoneNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: phoneRegex,
    },

    phoneVerified: {
      type: Boolean,
      default: false,
    },

    cnicNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[0-9]{13}$/,
    },

    homeAddress: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    idCardFront: {
      type: String,
      required: true,
    },

    idCardBack: {
      type: String,
      required: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      maxLength: 20,
      select: false,
    },

    resetPasswordToken: {
      type: String,
      default: null,
    },

    resetPasswordExpires: {
      type: Date,
      default: null,
    },

    resetPasswordOtpHash: {
      type: String,
      default: null,
      select: false,
    },

    resetPasswordOtpExpires: {
      type: Date,
      default: null,
      select: false,
    },

    resetPasswordOtpLastSentAt: {
      type: Date,
      default: null,
      select: false,
    },

    resetPasswordOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    accountStatus: {
      type: String,
      enum: ["draft", "active", "blocked"],
      default: "draft",
    },

    trustScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("User", userSchema);
