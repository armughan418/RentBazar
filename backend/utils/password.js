const bcrypt = require("bcrypt");
const crypto = require("crypto");

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{7,}$/;

const hashPassword = async (plainPassword) => {
  const saltRounds = Number(process.env.saltRounds) || 10;
  return bcrypt.hash(plainPassword, saltRounds);
};

const comparePassword = async (plainPassword, hashedPassword) => {
  return bcrypt.compare(plainPassword, hashedPassword);
};

const createResetToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const sanitizeUser = (record) => {
  const data = record.toObject ? record.toObject() : { ...record };
  delete data.password;
  delete data.resetPasswordToken;
  delete data.resetPasswordExpires;
  return data;
};

const sanitizeAdmin = (record) => {
  const data = record.toObject ? record.toObject() : { ...record };
  delete data.password;
  delete data.resetPasswordToken;
  delete data.resetPasswordExpires;
  return data;
};

module.exports = {
  passwordRegex,
  hashPassword,
  comparePassword,
  createResetToken,
  hashToken,
  sanitizeUser,
  sanitizeAdmin,
};
