const mongoose = require("mongoose");

async function connectDB() {
  const url = process.env.DB_URL;
  if (!url) {
    throw new Error("DB_URL is required to start the backend");
  }

  await mongoose.connect(url);
  console.log("DB connected successfully");
}

module.exports = connectDB;
