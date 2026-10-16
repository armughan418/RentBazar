const mongoose = require("mongoose");

const { Schema } = mongoose;

const phoneRegex = /^[0-9]{11}$/;

const adminSchema = new Schema(
  {
    profilePicture: {
      type: String,
      trim: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    phoneNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: phoneRegex,
    },

    password: {
      type: String,
      required: true,
      minlength: 7,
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

    adminLevel: {
      type: String,
      enum: ["limited", "super"],
      default: "limited",
    },

    accountStatus: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Admin", adminSchema);
