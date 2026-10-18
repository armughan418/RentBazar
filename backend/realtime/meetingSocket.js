const { findMeetingByInviteToken } = require("../services/meetingAccess");
const MeetingAppointment = require("../models/MeetingAppointment");
const { hashToken } = require("../utils/password");

const setupMeetingSocket = (io) => {
  const participants = new Map();
  const expirationTimers = new Map();

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const appointment = await findMeetingByInviteToken(token);
      if (!appointment || appointment.status !== "scheduled") {
        return next(new Error("This meeting link is invalid or has ended"));
      }
      const now = Date.now();
      if (new Date(appointment.expiresAt).getTime() <= now) {
        return next(new Error("This meeting link has expired"));
      }
      if (new Date(appointment.scheduledAt).getTime() > now) {
        return next(new Error("This meeting has not started yet"));
      }

      socket.data.meetingId = appointment._id.toString();
      socket.data.roomId = appointment.roomId;
      const isUser = appointment.userJoinTokenHash === hashToken(token);
      const isAdmin = appointment.adminJoinTokenHash.some(
        (invite) => invite.tokenHash === hashToken(token),
      );
      if (!isUser && !isAdmin) {
        return next(new Error("You are not authorized to join this meeting"));
      }
      socket.data.role = isUser ? "user" : "admin";
      socket.data.expiresAt = appointment.expiresAt;
      return next();
    } catch (error) {
      console.error("Meeting socket authentication failed:", error.message);
      return next(new Error("Unable to verify this meeting link"));
    }
  });

  io.on("connection", (socket) => {
    const roomId = socket.data.roomId;
    const roomParticipants = participants.get(roomId) || new Map();

    if (
      roomParticipants.size >= 2 ||
      [...roomParticipants.values()].includes(socket.data.role)
    ) {
      socket.emit("meeting-error", {
        message: "Another participant is already connected with this link",
      });
      socket.disconnect(true);
      return;
    }

    const shouldInitiate = roomParticipants.size === 1;
    roomParticipants.set(socket.id, socket.data.role);
    participants.set(roomId, roomParticipants);
    socket.join(roomId);
    if (!expirationTimers.has(roomId)) {
      const delay = Math.max(0, socket.data.expiresAt.getTime() - Date.now());
      const timer = setTimeout(async () => {
        try {
          const result = await MeetingAppointment.updateOne(
            { _id: socket.data.meetingId, status: "scheduled" },
            { $set: { status: "ended", endedAt: new Date() } },
          );
          if (result.modifiedCount) {
            io.to(roomId).emit("meeting-ended");
            io.in(roomId).disconnectSockets(true);
          }
        } catch (error) {
          console.error("Meeting expiration failed:", error.message);
        } finally {
          expirationTimers.delete(roomId);
          participants.delete(roomId);
        }
      }, delay);
      expirationTimers.set(roomId, timer);
    }
    socket.emit("meeting-ready", {
      role: socket.data.role,
      shouldInitiate,
      participantConnected: shouldInitiate,
    });

    if (shouldInitiate) {
      socket.to(roomId).emit("participant-joined", {
        role: socket.data.role,
      });
    }

    for (const signalType of ["offer", "answer", "ice-candidate"]) {
      socket.on(signalType, (data) => {
        if (data && typeof data === "object") {
          socket.to(roomId).emit(signalType, data);
        }
      });
    }

    socket.on("end-meeting", async () => {
      try {
        const result = await MeetingAppointment.updateOne(
          {
            _id: socket.data.meetingId,
            status: "scheduled",
            scheduledAt: { $lte: new Date() },
            expiresAt: { $gt: new Date() },
          },
          { $set: { status: "ended", endedAt: new Date() } },
        );
        if (!result.modifiedCount) {
          socket.emit("meeting-error", {
            message: "This meeting is not active or has already ended",
          });
          return;
        }
        io.to(roomId).emit("meeting-ended");
        io.in(roomId).disconnectSockets(true);
        const timer = expirationTimers.get(roomId);
        if (timer) clearTimeout(timer);
        expirationTimers.delete(roomId);
        participants.delete(roomId);
      } catch (error) {
        console.error("End meeting failed:", error.message);
        socket.emit("meeting-error", {
          message: "Unable to end the meeting. Try again.",
        });
      }
    });

    socket.on("disconnect", () => {
      roomParticipants.delete(socket.id);
      if (!roomParticipants.size) {
        participants.delete(roomId);
      }
    });
  });
};

module.exports = setupMeetingSocket;
