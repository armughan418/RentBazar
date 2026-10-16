require("dotenv").config();
process.env.TZ = "Asia/Karachi";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required to start the backend");
}

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const PORT = process.env.PORT || 3000;

const app = express();
const allowedOrigins = process.env.FRONTEND_URLS.split(",").map((origin) =>
  origin.trim(),
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));

app.use((req, res, next) => {
  const cookies = {};
  const rawCookies = req.headers.cookie;

  if (rawCookies) {
    rawCookies.split(";").forEach((cookie) => {
      const [key, ...valueParts] = cookie.trim().split("=");
      if (key) {
        cookies[key] = decodeURIComponent(valueParts.join("="));
      }
    });
  }

  req.cookies = cookies;
  next();
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "RentBazar API is running",
  });
});

app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is up and running on PORT: ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
}

startServer();
