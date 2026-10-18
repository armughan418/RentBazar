const mongoose = require("mongoose");

const { Schema } = mongoose;

const meetingAppointmentSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    roomId: {
      type: String,
      required: true,
      unique: true,
    },
    userJoinTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    adminJoinTokenHash: {
      type: [
        {
          admin: {
            type: Schema.Types.ObjectId,
            ref: "Admin",
            required: true,
          },
          tokenHash: {
            type: String,
            required: true,
          },
        },
      ],
      default: [],
      select: false,
    },
    status: {
      type: String,
      enum: ["scheduled", "ended"],
      default: "scheduled",
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("MeetingAppointment", meetingAppointmentSchema);
