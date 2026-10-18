const crypto = require("crypto");
const Admin = require("../models/Admin");
const MeetingAppointment = require("../models/MeetingAppointment");
const User = require("../models/User");
const { sendEmail } = require("../utils/email");
const { hashToken } = require("../utils/password");

const MEETING_DURATION_MS = 60 * 60 * 1000;

const getFrontendUrl = () => {
  const configuredUrls = process.env.FRONTEND_URLS
    ?.split(",")
    .map((url) => url.trim())
    .filter(Boolean);
  const frontendUrl =
    process.env.FRONTEND_URL ||
    configuredUrls?.find((url) => !/localhost|127\.0\.0\.1/i.test(url)) ||
    configuredUrls?.[0];
  if (!frontendUrl) {
    throw new Error(
      "FRONTEND_URL or FRONTEND_URLS is required for meeting links",
    );
  }
  new URL(frontendUrl);
  return frontendUrl;
};

const buildFrontendUrl = (frontendUrl, path, token) => {
  const url = new URL(path, frontendUrl);
  url.searchParams.set("token", token);
  return url.toString();
};

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

const formatMeetingTime = (date) =>
  new Intl.DateTimeFormat("en-PK", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(date);

const buildMeetingEmail = ({ name, scheduledAt, meetingUrl, isAdmin }) => {
  const dateTime = formatMeetingTime(scheduledAt);
  const subject = "Your Meeting Has Been Successfully Scheduled";
  const greetingText = isAdmin ? "Hello Admin," : `Hello ${name},`;
  const greetingHtml = escapeHtml(greetingText);
  const text = [
    greetingText,
    `Your RentBazar video verification meeting is scheduled for ${dateTime} (Pakistan time).`,
    `The meeting link expires at ${formatMeetingTime(new Date(scheduledAt.getTime() + MEETING_DURATION_MS))} (Pakistan time).`,
    "You can join from the meeting page at the scheduled time:",
    meetingUrl,
    "Please keep your camera and microphone ready. Either participant can end the call.",
  ].join("\n\n");
  const html = `
    <div style="font-family:Arial,sans-serif;color:#12375d;max-width:560px;margin:auto;padding:28px">
      <h1 style="font-size:24px">RentBazar meeting scheduled</h1>
      <p>${greetingHtml}</p>
      <p>Your video verification meeting is scheduled for <strong>${dateTime} (Pakistan time)</strong>.</p>
      <p>The meeting link expires at <strong>${formatMeetingTime(new Date(scheduledAt.getTime() + MEETING_DURATION_MS))} (Pakistan time)</strong>.</p>
      <p style="margin:28px 0">
        <a href="${meetingUrl}" style="background:#0879c9;color:#fff;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Join Meeting</a>
      </p>
      <p>Open the link at the scheduled time. Either participant can end the call.</p>
    </div>`;
  return { subject, text, html };
};

const createMeetingAppointment = async (req, res) => {
  try {
    const user = req.user || (await User.findById(req.params.userId));
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (!user.emailVerified) {
      return res.status(403).json({
        success: false,
        message: "Verify your email before scheduling the meeting",
      });
    }

    const scheduledAt = new Date(req.body?.scheduledAt);
    if (
      typeof req.body?.scheduledAt !== "string" ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/i.test(
        req.body.scheduledAt,
      ) ||
      Number.isNaN(scheduledAt.getTime()) ||
      scheduledAt.getTime() <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Choose a valid date and time in the future",
      });
    }
    const frontendUrl = getFrontendUrl();

    const admins = await Admin.find({ accountStatus: "active" }).select(
      "email firstName",
    );
    if (!admins.length) {
      return res.status(503).json({
        success: false,
        message: "No active admin is available to receive the meeting invitation",
      });
    }

    const existingAppointment = await MeetingAppointment.findOne({
      user: user._id,
      status: "scheduled",
      expiresAt: { $gt: new Date() },
    });
    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: "You already have a scheduled verification meeting",
      });
    }

    const userJoinToken = crypto.randomBytes(32).toString("hex");
    const adminInvites = admins.map((admin) => ({
      admin: admin._id,
      token: crypto.randomBytes(32).toString("hex"),
    }));
    const appointment = await MeetingAppointment.create({
      user: user._id,
      scheduledAt,
      expiresAt: new Date(scheduledAt.getTime() + MEETING_DURATION_MS),
      roomId: crypto.randomBytes(24).toString("hex"),
      userJoinTokenHash: hashToken(userJoinToken),
      adminJoinTokenHash: adminInvites.map(({ admin, token }) => ({
        admin,
        tokenHash: hashToken(token),
      })),
    });

    const userMeetingUrl = buildFrontendUrl(
      frontendUrl,
      "/verification/meeting",
      userJoinToken,
    );
    const userEmail = buildMeetingEmail({
      name: user.firstName,
      scheduledAt,
      expiresAt: appointment.expiresAt,
      meetingUrl: userMeetingUrl,
      isAdmin: false,
    });

    const deliveryResults = await Promise.allSettled([
      sendEmail({ recipient: user.email, ...userEmail }),
      ...admins.map((admin, index) => {
        const adminEmail = buildMeetingEmail({
          name: admin.firstName || "Admin",
          scheduledAt,
          expiresAt: appointment.expiresAt,
          meetingUrl: buildFrontendUrl(
            frontendUrl,
            "/verification/meeting",
            adminInvites[index].token,
          ),
          isAdmin: true,
        });
        return sendEmail({ recipient: admin.email, ...adminEmail });
      }),
    ]);
    const failedCount = deliveryResults.filter(
      (result) => result.status === "rejected",
    ).length;

    if (failedCount) {
      deliveryResults.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(
            `Meeting confirmation email ${index + 1} failed:`,
            result.reason.code || "unknown",
            result.reason.message,
          );
        }
      });
    }

    return res.status(201).json({
      success: true,
      message: "Your Meeting Has Been Successfully Scheduled",
      warning: failedCount
        ? `${failedCount} meeting confirmation email(s) could not be delivered. Check backend email settings.`
        : undefined,
      scheduledAt: appointment.scheduledAt,
      expiresAt: appointment.expiresAt,
      meetingUrl: userMeetingUrl,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already have a scheduled verification meeting",
      });
    }
    console.error("Schedule verification meeting error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to schedule the verification meeting",
    });
  }
};

const getMeetingInvite = async (req, res) => {
  try {
    if (!/^[\da-f]{64}$/i.test(req.params.token || "")) {
      return res.status(404).json({
        success: false,
        message: "This meeting link is invalid",
      });
    }
    const tokenHash = hashToken(req.params.token);
    const appointment = await MeetingAppointment.findOne({
      $or: [{ userJoinTokenHash: tokenHash }, { "adminJoinTokenHash.tokenHash": tokenHash }],
    })
      .select("+userJoinTokenHash +adminJoinTokenHash")
      .populate("user", "firstName lastName");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "This meeting link is invalid",
      });
    }
    if (
      appointment.status !== "scheduled" ||
      new Date(appointment.expiresAt).getTime() <= Date.now()
    ) {
      return res.status(410).json({
        success: false,
        message:
          appointment.status === "ended"
            ? "This meeting has ended"
            : "This meeting link has expired",
      });
    }

    const adminInvite = appointment.adminJoinTokenHash.find(
      (invite) => invite.tokenHash === tokenHash,
    );
    const isUser = appointment.userJoinTokenHash === tokenHash;
    if (!isUser && !adminInvite) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to join this meeting",
      });
    }
    const turnUrls = (process.env.TURN_URLS || "")
      .split(",")
      .map((url) => url.trim())
      .filter(Boolean);
    const iceServers = [
      {
        urls: (process.env.STUN_URLS || "stun:stun.l.google.com:19302")
          .split(",")
          .map((url) => url.trim())
          .filter(Boolean),
      },
    ];

    if (turnUrls.length && process.env.TURN_SECRET) {
      const expiresAt =
        Math.floor(
          Math.max(Date.now(), appointment.scheduledAt.getTime()) / 1000,
        ) +
        8 * 60 * 60;
      const username = `${expiresAt}:${appointment.roomId}`;
      const credential = crypto
        .createHmac("sha1", process.env.TURN_SECRET)
        .update(username)
        .digest("base64");
      iceServers.push({ urls: turnUrls, username, credential });
    } else if (turnUrls.length) {
      throw new Error("TURN_SECRET is required when TURN_URLS is configured");
    }

    return res.status(200).json({
      success: true,
      role: isUser ? "user" : "admin",
      name: isUser
        ? `${appointment.user.firstName} ${appointment.user.lastName}`
        : "RentBazar Admin",
      scheduledAt: appointment.scheduledAt,
      expiresAt: appointment.expiresAt,
      serverTime: Date.now(),
      canJoin: new Date(appointment.scheduledAt).getTime() <= Date.now(),
      iceServers,
      turnConfigured: turnUrls.length > 0 && Boolean(process.env.TURN_SECRET),
    });
  } catch (error) {
    console.error("Read meeting invite error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load this meeting",
    });
  }
};

module.exports = {
  buildMeetingEmail,
  createMeetingAppointment,
  getMeetingInvite,
  MEETING_DURATION_MS,
};
