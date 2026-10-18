const MeetingAppointment = require("../models/MeetingAppointment");
const { hashToken } = require("../utils/password");

const findMeetingByInviteToken = (token) => {
  if (typeof token !== "string" || !/^[\da-f]{64}$/i.test(token)) {
    return null;
  }

  const tokenHash = hashToken(token);
  return MeetingAppointment.findOne({
    $or: [
      { userJoinTokenHash: tokenHash },
      { "adminJoinTokenHash.tokenHash": tokenHash },
    ],
  }).select("+userJoinTokenHash +adminJoinTokenHash");
};

module.exports = { findMeetingByInviteToken };
