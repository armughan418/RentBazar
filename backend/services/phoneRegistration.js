const {
  createOtp,
  createChallengeToken,
  hashChallengeToken,
  hashOtp,
  compareOtp,
} = require("../utils/registrationOtp");
const { getPhoneLookupValues } = require("../utils/phoneNumber");

const OTP_TTL_MS = 2 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const PENDING_REGISTRATION_TTL_MS = 30 * 60 * 1000;
const SMS_SEND_LOCK_MS = 15 * 1000;

const getSmsFailureMessage = (error) => {
  if (error.code === "configuration") {
    return "Phone verification is not configured on the server.";
  }
  if (error.code === "SMS_PERMISSION_MISSING") {
    return "TextBee's Android device is missing SMS permission. Enable SMS permission in the TextBee app and try again.";
  }
  if (error.statusCode === 401 || error.statusCode === 403) {
    return "TextBee rejected the API key or device. Check the TextBee credentials and device access.";
  }
  if (error.statusCode === 429) {
    return "TextBee's SMS sending limit has been reached. Try again later.";
  }
  if (error.statusCode === 400) {
    return "TextBee rejected the request. Check that the device is enabled and the TextBee account is ready to send SMS.";
  }
  return "SMS could not be sent by TextBee. Please try again later.";
};

class PhoneRegistrationError extends Error {
  constructor(statusCode, message, details = {}) {
    super(message);
    this.name = "PhoneRegistrationError";
    this.statusCode = statusCode;
    Object.assign(this, details);
  }
}

const createPhoneRegistrationService = ({
  User,
  PendingRegistration,
  sendSms,
  hashPassword,
  now = () => Date.now(),
  hashOtpValue = hashOtp,
  compareOtpValue = compareOtp,
  createOtpValue = createOtp,
  createChallengeTokenValue = createChallengeToken,
}) => {
  const loadChallenge = (challengeToken) => {
    if (typeof challengeToken !== "string" || challengeToken.length !== 64) {
      throw new PhoneRegistrationError(
        400,
        "Registration session is invalid. Start registration again.",
      );
    }
    return hashChallengeToken(challengeToken);
  };

  const getPending = (tokenHash) =>
    PendingRegistration.findOne({ challengeTokenHash: tokenHash }).select(
      "+challengeTokenHash +passwordHash +otpHash +sendLockToken",
    );

  const assertPending = (challenge) => {
    if (!challenge || challenge.expiresAt.getTime() <= now()) {
      throw new PhoneRegistrationError(
        410,
        "Registration session expired. Please submit the signup form again.",
      );
    }
    if (challenge.status !== "pending") {
      throw new PhoneRegistrationError(
        409,
        challenge.status === "completed"
          ? "This registration is already complete. Please log in."
          : "Registration is being processed. Please try again shortly.",
      );
    }
  };

  const sendCode = (phoneNo, otp) =>
    sendSms(
      phoneNo,
      `Your RentBazar phone verification code is ${otp}. It expires in 2 minutes. Do not share this code.`,
    );

  const start = async (registration) => {
    const phoneLookupValues = getPhoneLookupValues(registration.phoneNo);
    const existingUser = await User.findOne({
      $or: [
        { email: registration.email },
        { phoneNo: { $in: phoneLookupValues } },
        { cnicNo: registration.cnicNo },
      ],
    });
    if (existingUser) {
      throw new PhoneRegistrationError(
        409,
        "Registration could not be started with these details. Check them or log in.",
      );
    }

    const challengeToken = createChallengeTokenValue();
    const challengeTokenHash = hashChallengeToken(challengeToken);
    const otp = createOtpValue();
    const currentTime = now();
    const { password, ...pendingData } = registration;
    const challenge = await PendingRegistration.create({
      ...pendingData,
      passwordHash: await hashPassword(password),
      challengeTokenHash,
      otpHash: hashOtpValue(otp),
      otpExpiresAt: null,
      otpAttempts: 0,
      expiresAt: new Date(currentTime + PENDING_REGISTRATION_TTL_MS),
    });

    try {
      await sendCode(registration.phoneNo, otp);
    } catch (error) {
      await PendingRegistration.deleteOne({ _id: challenge._id });
      throw new PhoneRegistrationError(
        error.statusCode === 400 || error.statusCode === 429
          ? error.statusCode
          : error.code === "configuration"
            ? 503
            : 502,
        getSmsFailureMessage(error),
        {
          providerCode: error.code || "unknown",
          providerStatusCode: error.statusCode || null,
        },
      );
    }

    const sentAt = new Date(now());
    const update = await PendingRegistration.updateOne(
      { _id: challenge._id, status: "pending" },
      {
        $set: {
          otpLastSentAt: sentAt,
          otpExpiresAt: new Date(sentAt.getTime() + OTP_TTL_MS),
        },
      },
    );

    if (!update.matchedCount) {
      await PendingRegistration.deleteOne({ _id: challenge._id });
      throw new PhoneRegistrationError(
        503,
        "Unable to initialize phone verification. Please try again.",
      );
    }

    return {
      challengeToken,
      phoneNo: registration.phoneNo,
      retryAfterSeconds: RESEND_COOLDOWN_MS / 1000,
      resendAt: sentAt.getTime() + RESEND_COOLDOWN_MS,
    };
  };

  const resend = async (challengeToken) => {
    const challengeTokenHash = loadChallenge(challengeToken);
    const challenge = await getPending(challengeTokenHash);
    assertPending(challenge);

    const currentTime = now();
    const resendAt = challenge.otpLastSentAt
      ? challenge.otpLastSentAt.getTime() + RESEND_COOLDOWN_MS
      : 0;
    if (resendAt > currentTime) {
      throw new PhoneRegistrationError(
        429,
        "Please wait before requesting another code.",
        {
          retryAfterSeconds: Math.ceil((resendAt - currentTime) / 1000),
          resendAt,
        },
      );
    }

    const lockToken = createChallengeTokenValue();
    const lock = await PendingRegistration.findOneAndUpdate(
      {
        _id: challenge._id,
        status: "pending",
        expiresAt: { $gt: new Date(currentTime) },
        $and: [
          {
            $or: [
              { otpLastSentAt: null },
              {
                otpLastSentAt: {
                  $lte: new Date(currentTime - RESEND_COOLDOWN_MS),
                },
              },
            ],
          },
          {
            $or: [
              { sendLockExpiresAt: null },
              { sendLockExpiresAt: { $lte: new Date(currentTime) } },
            ],
          },
        ],
      },
      {
        $set: {
          sendLockToken: lockToken,
          sendLockExpiresAt: new Date(currentTime + SMS_SEND_LOCK_MS),
        },
      },
      { new: true },
    );

    if (!lock) {
      const latest = await getPending(challengeTokenHash);
      assertPending(latest);
      const latestResendAt = latest.otpLastSentAt
        ? latest.otpLastSentAt.getTime() + RESEND_COOLDOWN_MS
        : 0;
      if (latestResendAt > now()) {
        throw new PhoneRegistrationError(
          429,
          "Please wait before requesting another code.",
          {
            retryAfterSeconds: Math.ceil((latestResendAt - now()) / 1000),
            resendAt: latestResendAt,
          },
        );
      }
      throw new PhoneRegistrationError(
        409,
        "A verification message is already being sent. Please wait.",
      );
    }

    const otp = createOtpValue();
    try {
      await sendCode(lock.phoneNo, otp);
    } catch (error) {
      await PendingRegistration.updateOne(
        { _id: lock._id, sendLockToken: lockToken },
        { $unset: { sendLockToken: 1, sendLockExpiresAt: 1 } },
      );
      throw new PhoneRegistrationError(
        error.statusCode === 400 || error.statusCode === 429
          ? error.statusCode
          : error.code === "configuration"
            ? 503
            : 502,
        `${getSmsFailureMessage(error)} Your previous code is still valid if it has not expired.`,
        {
          providerCode: error.code || "unknown",
          providerStatusCode: error.statusCode || null,
        },
      );
    }

    const sentAt = new Date(now());
    const update = await PendingRegistration.updateOne(
      { _id: lock._id, status: "pending", sendLockToken: lockToken },
      {
        $set: {
          otpHash: hashOtpValue(otp),
          otpExpiresAt: new Date(sentAt.getTime() + OTP_TTL_MS),
          otpLastSentAt: sentAt,
          otpAttempts: 0,
        },
        $unset: { sendLockToken: 1, sendLockExpiresAt: 1 },
      },
    );

    if (!update.matchedCount) {
      throw new PhoneRegistrationError(
        503,
        "The SMS was accepted but the verification session could not be updated. Restart signup.",
      );
    }

    return {
      retryAfterSeconds: RESEND_COOLDOWN_MS / 1000,
      resendAt: sentAt.getTime() + RESEND_COOLDOWN_MS,
    };
  };

  const verify = async (challengeToken, otp) => {
    const challengeTokenHash = loadChallenge(challengeToken);
    if (!/^\d{6}$/.test(otp || "")) {
      throw new PhoneRegistrationError(400, "Enter the 6-digit SMS code.");
    }

    const challenge = await getPending(challengeTokenHash);
    assertPending(challenge);

    const currentTime = now();
    if (
      !challenge.otpHash ||
      !challenge.otpExpiresAt ||
      challenge.otpExpiresAt.getTime() <= currentTime
    ) {
      throw new PhoneRegistrationError(
        410,
        "This code expired. Request a new code to continue.",
      );
    }
    if (challenge.otpAttempts >= 5) {
      throw new PhoneRegistrationError(
        429,
        "Too many incorrect codes. Request a new code.",
      );
    }

    if (!compareOtpValue(otp, challenge.otpHash)) {
      const failedAttempt = await PendingRegistration.findOneAndUpdate(
        {
          _id: challenge._id,
          status: "pending",
          otpHash: challenge.otpHash,
          otpExpiresAt: { $gt: new Date(currentTime) },
          expiresAt: { $gt: new Date(currentTime) },
          otpAttempts: { $lt: 5 },
          $or: [
            { sendLockExpiresAt: null },
            { sendLockExpiresAt: { $lte: new Date(currentTime) } },
          ],
        },
        { $inc: { otpAttempts: 1 } },
        { new: true },
      );

      if (!failedAttempt) {
        throw new PhoneRegistrationError(
          409,
          "The verification code changed or expired. Request the current code.",
        );
      }
      if (failedAttempt.otpAttempts >= 5) {
        throw new PhoneRegistrationError(
          429,
          "Too many incorrect codes. Request a new code.",
        );
      }
      throw new PhoneRegistrationError(400, "Incorrect verification code.", {
        attemptsRemaining: 5 - failedAttempt.otpAttempts,
      });
    }

    const claimed = await PendingRegistration.findOneAndUpdate(
      {
        _id: challenge._id,
        status: "pending",
        otpHash: challenge.otpHash,
        otpExpiresAt: { $gt: new Date(currentTime) },
        expiresAt: { $gt: new Date(currentTime) },
        otpAttempts: { $lt: 5 },
        $or: [
          { sendLockExpiresAt: null },
          { sendLockExpiresAt: { $lte: new Date(currentTime) } },
        ],
      },
      {
        $set: {
          status: "completing",
          otpHash: null,
          otpExpiresAt: null,
        },
      },
      { new: true },
    );

    if (!claimed) {
      throw new PhoneRegistrationError(
        409,
        "This code was already used or changed. Request a new code.",
      );
    }

    let user;
    try {
      user = await User.create({
        firstName: claimed.firstName,
        lastName: claimed.lastName,
        age: claimed.age,
        gender: claimed.gender,
        email: claimed.email,
        phoneNo: claimed.phoneNo,
        phoneVerified: true,
        cnicNo: claimed.cnicNo,
        homeAddress: claimed.homeAddress,
        idCardFront: claimed.idCardFront,
        idCardBack: claimed.idCardBack,
        profilePicture: claimed.profilePicture,
        password: challenge.passwordHash,
        accountStatus: "active",
      });
    } catch (error) {
      if (error.code === 11000) {
        await PendingRegistration.deleteOne({ _id: claimed._id });
        throw new PhoneRegistrationError(
          409,
          "Registration could not be completed with these details. Please log in or restart signup.",
        );
      }

      const canRestoreCode = challenge.otpExpiresAt.getTime() > now();
      await PendingRegistration.updateOne(
        { _id: claimed._id, status: "completing" },
        {
          $set: {
            status: "pending",
            otpHash: canRestoreCode ? challenge.otpHash : null,
            otpExpiresAt: canRestoreCode ? challenge.otpExpiresAt : null,
          },
        },
      );
      throw new PhoneRegistrationError(
        500,
        "Unable to finish registration. Please try again.",
      );
    }

    await PendingRegistration.deleteOne({ _id: claimed._id }).catch(() => {});

    return user;
  };

  return { start, resend, verify };
};

module.exports = {
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  PENDING_REGISTRATION_TTL_MS,
  PhoneRegistrationError,
  createPhoneRegistrationService,
};
