const express = require("express");
const {
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
  forgotPasswordAdmin,
  resetPasswordAdmin,
} = require("../controllers/adminController");
const { createMeetingAppointment } = require("../controllers/meetingController");
const authenticateAdmin = require("../middleware/authenticateAdmin");

const router = express.Router();

router.post("/login", loginAdmin);
router.post("/logout", authenticateAdmin, logoutAdmin);
router.post("/forgot-password", forgotPasswordAdmin);
router.post("/reset-password/:token", resetPasswordAdmin);
router.get("/me", authenticateAdmin, getCurrentAdmin);
router.post(
  "/meetings/:userId",
  authenticateAdmin,
  createMeetingAppointment,
);

module.exports = router;
