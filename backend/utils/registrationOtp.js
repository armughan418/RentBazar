const crypto = require("crypto");

const createOtp = () => String(crypto.randomInt(100000, 1000000));

const createChallengeToken = () => crypto.randomBytes(32).toString("hex");

const hashChallengeToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const hashOtp = (otp, secret = process.env.JWT_SECRET) => {
  if (!secret) throw new Error("JWT_SECRET is required to hash OTP values");
  return crypto
    .createHmac("sha256", secret)
    .update(`rentbazar-phone-otp:${otp}`)
    .digest("hex");
};

const compareOtp = (otp, expectedHash, secret = process.env.JWT_SECRET) => {
  if (!/^\d{6}$/.test(otp || "") || !expectedHash || !secret) return false;

  const actual = Buffer.from(hashOtp(otp, secret), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(actual, expected)
  );
};

module.exports = {
  createOtp,
  createChallengeToken,
  hashChallengeToken,
  hashOtp,
  compareOtp,
};
