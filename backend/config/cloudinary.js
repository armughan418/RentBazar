const cloudinary = require("cloudinary").v2;

const requiredVariables = ["CLOUD_NAME", "CLOUD_API_KEY", "CLOUD_API_SECRET"];
const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length) {
  throw new Error(
    `Missing Cloudinary environment variables: ${missingVariables.join(", ")}`,
  );
}

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
  secure: true,
});

module.exports = cloudinary;
