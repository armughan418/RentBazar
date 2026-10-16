const { afterEach, describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  createPhoneRegistrationService,
  PhoneRegistrationError,
} = require("../services/phoneRegistration");
const { createOtp, hashOtp, compareOtp } = require("../utils/registrationOtp");
const { normalizePakistaniPhoneNumber } = require("../utils/phoneNumber");
const { createTextBeeClient } = require("../utils/textbee");
const { hashPassword, comparePassword } = require("../utils/password");

const TEST_SECRET = "test-only-otp-hmac-secret";

const matchesValue = (actual, expected) => {
  if (expected === null) return actual === null || actual === undefined;
  if (expected && typeof expected === "object" && !(expected instanceof Date)) {
    if ("$in" in expected) return expected.$in.includes(actual);
    if ("$gt" in expected && !(actual > expected.$gt)) return false;
    if ("$gte" in expected && !(actual >= expected.$gte)) return false;
    if ("$lt" in expected && !(actual < expected.$lt)) return false;
    if ("$lte" in expected && !(actual <= expected.$lte)) return false;
    return true;
  }
  return actual === expected;
};

const matches = (document, filter) =>
  Object.entries(filter).every(([key, expected]) => {
    if (key === "$and")
      return expected.every((part) => matches(document, part));
    if (key === "$or") return expected.some((part) => matches(document, part));
    return matchesValue(document[key], expected);
  });

const applyUpdate = (document, update) => {
  for (const [key, value] of Object.entries(update.$set || {})) {
    document[key] = value;
  }
  for (const [key, value] of Object.entries(update.$inc || {})) {
    document[key] = (document[key] || 0) + value;
  }
  for (const key of Object.keys(update.$unset || {})) {
    delete document[key];
  }
};

const createFakeModels = () => {
  const pending = [];
  const users = [];
  let id = 0;

  const PendingRegistration = {
    create: async (data) => {
      const document = {
        status: "pending",
        otpAttempts: 0,
        otpHash: null,
        otpExpiresAt: null,
        otpLastSentAt: null,
        sendLockToken: null,
        sendLockExpiresAt: null,
        ...data,
        _id: `pending-${++id}`,
      };
      pending.push(document);
      return document;
    },
    findOne: (filter) => ({
      select: async () =>
        pending.find((document) => matches(document, filter)) || null,
    }),
    findOneAndUpdate: async (filter, update) => {
      const document = pending.find((item) => matches(item, filter));
      if (!document) return null;
      applyUpdate(document, update);
      const result = { ...document };
      delete result.challengeTokenHash;
      delete result.passwordHash;
      delete result.otpHash;
      delete result.sendLockToken;
      return result;
    },
    updateOne: async (filter, update) => {
      const document = pending.find((item) => matches(item, filter));
      if (!document) return { matchedCount: 0, modifiedCount: 0 };
      applyUpdate(document, update);
      return { matchedCount: 1, modifiedCount: 1 };
    },
    deleteOne: async (filter) => {
      const index = pending.findIndex((item) => matches(item, filter));
      if (index < 0) return { deletedCount: 0 };
      pending.splice(index, 1);
      return { deletedCount: 1 };
    },
  };

  const User = {
    findOne: async (filter) =>
      users.find((item) => matches(item, filter)) || null,
    create: async (data) => {
      const duplicate = users.some(
        (item) =>
          item.email === data.email ||
          item.phoneNo === data.phoneNo ||
          item.cnicNo === data.cnicNo ||
          item.registrationChallengeHash === data.registrationChallengeHash,
      );
      if (duplicate) {
        const error = new Error("duplicate key");
        error.code = 11000;
        throw error;
      }
      const user = { ...data, _id: `user-${users.length + 1}` };
      users.push(user);
      return user;
    },
  };

  return { User, PendingRegistration, pending, users };
};

const createHarness = ({
  sms,
  otpValues = ["123456", "654321"],
  passwordHasher = async (password) => `bcrypt-hash:${password}`,
} = {}) => {
  const models = createFakeModels();
  let currentTime = Date.UTC(2026, 0, 1);
  const sentMessages = [];
  let shouldFailSms = false;
  let smsFailure = { code: "provider_rejected" };
  const service = createPhoneRegistrationService({
    ...models,
    sendSms: async (phoneNo, message) => {
      if (shouldFailSms) {
        throw Object.assign(new Error("provider failed"), smsFailure);
      }
      sentMessages.push({ phoneNo, message });
      return sms?.(phoneNo, message);
    },
    hashPassword: passwordHasher,
    now: () => currentTime,
    hashOtpValue: (otp) => hashOtp(otp, TEST_SECRET),
    compareOtpValue: (otp, hash) => compareOtp(otp, hash, TEST_SECRET),
    createOtpValue: () => otpValues.shift(),
    createChallengeTokenValue: () =>
      `${String(models.pending.length + 1).padStart(2, "0")}`.repeat(32),
  });

  return {
    ...models,
    service,
    sentMessages,
    advance: (milliseconds) => {
      currentTime += milliseconds;
    },
    failSms: (failure = { code: "provider_rejected" }) => {
      shouldFailSms = true;
      smsFailure = failure;
    },
    allowSms: () => {
      shouldFailSms = false;
    },
  };
};

const registration = (overrides = {}) => ({
  firstName: "Ayesha",
  lastName: "Khan",
  age: 24,
  gender: "female",
  email: "ayesha@example.com",
  phoneNo: "+923001234567",
  cnicNo: "1234512345671",
  homeAddress: "Lahore",
  idCardFront: "https://res.cloudinary.com/test/image/authenticated/id-front",
  idCardBack: "https://res.cloudinary.com/test/image/authenticated/id-back",
  profilePicture: "https://res.cloudinary.com/test/image/upload/profile",
  password: "Strong!123",
  ...overrides,
});

afterEach(() => {
  delete process.env.CLOUD_NAME;
});

describe("Pakistani phone normalization", () => {
  it("normalizes local and international Pakistani mobile numbers", () => {
    assert.equal(
      normalizePakistaniPhoneNumber("0300 1234567"),
      "+923001234567",
    );
    assert.equal(
      normalizePakistaniPhoneNumber("923001234567"),
      "+923001234567",
    );
    assert.equal(
      normalizePakistaniPhoneNumber("+92 (300) 123-4567"),
      "+923001234567",
    );
  });

  it("rejects invalid Pakistani numbers", () => {
    for (const value of [
      "+924211234567",
      "0300123456",
      "00923001234567",
      "12345678901",
    ]) {
      assert.equal(normalizePakistaniPhoneNumber(value), null);
    }
  });
});

describe("TextBee SMS client", () => {
  it("sends the documented payload and accepts a successful provider response", async () => {
    let request;
    const client = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "private-key", TEXTBEE_DEVICE_ID: "device-id" },
      fetchImpl: async (url, options) => {
        request = { url, options };
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: { success: true, smsBatchId: "batch-1" },
          }),
        };
      },
    });

    const result = await client.sendSms("+923001234567", "Your code is 123456");
    assert.equal(
      request.url,
      "https://api.textbee.dev/api/v1/gateway/send-sms",
    );
    assert.equal(request.options.method, "POST");
    assert.equal(request.options.headers["x-api-key"], "private-key");
    assert.deepEqual(JSON.parse(request.options.body), {
      recipients: ["+923001234567"],
      message: "Your code is 123456",
      deviceId: "device-id",
    });
    assert.deepEqual(result, { smsBatchId: "batch-1" });
  });

  it("does not claim success for provider rejection or network failure", async () => {
    const rejectedClient = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        json: async () => ({ error: "Unauthorized" }),
      }),
    });
    await assert.rejects(rejectedClient.sendSms("+923001234567", "hello"), {
      code: "provider_rejected",
      statusCode: 401,
    });

    const networkClient = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
      fetchImpl: async () => {
        throw new Error("network details must not escape");
      },
    });
    await assert.rejects(networkClient.sendSms("+923001234567", "hello"), {
      code: "network",
      statusCode: 502,
    });
  });

  it("accepts TextBee immediate-send responses that report successful counts", async () => {
    const client = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          data: { successCount: 1, failureCount: 0 },
        }),
      }),
    });

    assert.deepEqual(await client.sendSms("+923001234567", "hello"), {
      smsBatchId: null,
    });
  });

  it("rejects failed or empty provider outcomes even when failureCount is zero", async () => {
    for (const data of [
      { success: false, failureCount: 0, smsBatchId: "batch-1" },
      { failureCount: 0 },
      { success: true, successCount: 1, failureCount: 1 },
    ]) {
      const client = createTextBeeClient({
        env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
        fetchImpl: async () => ({
          ok: true,
          status: 200,
          json: async () => ({ data }),
        }),
      });
      await assert.rejects(
        client.sendSms("+923001234567", "hello"),
        { code: "provider_rejected", statusCode: 502 },
      );
    }
  });

  it("rejects provider warnings that indicate the phone cannot send SMS", async () => {
    const client = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            success: true,
            smsBatchId: "batch-1",
            warning: {
              code: "SMS_PERMISSION_MISSING",
              message: "SMS permission is off",
            },
          },
        }),
      }),
    });

    await assert.rejects(
      client.sendSms("+923001234567", "hello"),
      { code: "SMS_PERMISSION_MISSING", statusCode: 502 },
    );
  });

  it("reports invalid successful-response JSON instead of silently accepting it", async () => {
    const client = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error("invalid JSON");
        },
      }),
    });

    await assert.rejects(
      client.sendSms("+923001234567", "hello"),
      { code: "invalid_response", statusCode: 502 },
    );
  });

  it("rejects missing credentials without making a request", async () => {
    const client = createTextBeeClient({
      env: {},
      fetchImpl: async () => assert.fail("fetch must not run"),
    });
    await assert.rejects(client.sendSms("+923001234567", "hello"), {
      code: "configuration",
      statusCode: 503,
    });
  });

  it("rejects invalid recipient numbers before making a request", async () => {
    const client = createTextBeeClient({
      env: { TEXTBEE_API_KEY: "key", TEXTBEE_DEVICE_ID: "device" },
      fetchImpl: async () => assert.fail("fetch must not run"),
    });
    await assert.rejects(client.sendSms("03001234567", "hello"), {
      code: "invalid_request",
      statusCode: 400,
    });
  });
});

describe("pending phone registration", () => {
  it("stores only an OTP hash and creates a verified user after correct OTP", async () => {
    const harness = createHarness();
    const started = await harness.service.start(registration());
    const pending = harness.pending[0];

    assert.equal(harness.sentMessages.length, 1);
    assert.equal(pending.otpHash, hashOtp("123456", TEST_SECRET));
    assert.equal(pending.otpHash.includes("123456"), false);
    assert.equal(pending.passwordHash, "bcrypt-hash:Strong!123");
    assert.equal("password" in pending, false);
    assert.equal(harness.users.length, 0);
    assert.equal(
      pending.otpExpiresAt.getTime() - pending.otpLastSentAt.getTime(),
      2 * 60 * 1000,
    );
    assert.equal(
      pending.expiresAt.getTime() - pending.otpLastSentAt.getTime(),
      30 * 60 * 1000,
    );

    const user = await harness.service.verify(started.challengeToken, "123456");
    assert.equal(user.phoneVerified, true);
    assert.equal(user.phoneNo, "+923001234567");
    assert.equal(user.password, "bcrypt-hash:Strong!123");
    assert.equal(harness.users.length, 1);
    await assert.rejects(
      harness.service.verify(started.challengeToken, "123456"),
      (error) =>
        error instanceof PhoneRegistrationError && error.statusCode === 410,
    );
  });

  it("stores a password hash accepted by the existing login comparator", async () => {
    const harness = createHarness({ passwordHasher: hashPassword });
    const started = await harness.service.start(registration());
    const user = await harness.service.verify(started.challengeToken, "123456");

    assert.notEqual(user.password, "Strong!123");
    assert.equal(await comparePassword("Strong!123", user.password), true);
    assert.equal(await comparePassword("Wrong!123", user.password), false);
  });

  it("allows only one of two concurrent verifications to create the user", async () => {
    const harness = createHarness();
    const started = await harness.service.start(registration());
    const results = await Promise.allSettled([
      harness.service.verify(started.challengeToken, "123456"),
      harness.service.verify(started.challengeToken, "123456"),
    ]);

    assert.equal(
      results.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(harness.users.length, 1);
  });

  it("expires codes after two minutes", async () => {
    const harness = createHarness();
    const started = await harness.service.start(registration());
    harness.advance(2 * 60 * 1000);
    await assert.rejects(
      harness.service.verify(started.challengeToken, "123456"),
      (error) => error.statusCode === 410,
    );
    assert.equal(harness.users.length, 0);
  });

  it("limits each issued code to five failed attempts", async () => {
    const harness = createHarness();
    const started = await harness.service.start(registration());
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await assert.rejects(
        harness.service.verify(started.challengeToken, "000000"),
        (error) => error.statusCode === 400,
      );
    }
    await assert.rejects(
      harness.service.verify(started.challengeToken, "000000"),
      (error) => error.statusCode === 429,
    );
    assert.equal(harness.users.length, 0);
  });

  it("enforces resend cooldown, then invalidates the old code after a successful resend", async () => {
    const harness = createHarness({ otpValues: ["123456", "654321"] });
    const started = await harness.service.start(registration());
    await assert.rejects(
      harness.service.resend(started.challengeToken),
      (error) => error.statusCode === 429 && error.retryAfterSeconds === 60,
    );

    harness.advance(60 * 1000);
    await harness.service.resend(started.challengeToken);
    await assert.rejects(
      harness.service.verify(started.challengeToken, "123456"),
      (error) => error.statusCode === 400,
    );
    const user = await harness.service.verify(started.challengeToken, "654321");
    assert.equal(user.phoneVerified, true);
    assert.equal(harness.sentMessages.length, 2);
  });

  it("keeps the old code valid when TextBee rejects a resend", async () => {
    const harness = createHarness({ otpValues: ["123456", "654321"] });
    const started = await harness.service.start(registration());
    harness.advance(60 * 1000);
    harness.failSms();

    await assert.rejects(
      harness.service.resend(started.challengeToken),
      (error) => error.statusCode === 502,
    );
    harness.allowSms();
    const user = await harness.service.verify(started.challengeToken, "123456");
    assert.equal(user.phoneVerified, true);
  });

  it("rejects duplicate account details with a generic response and sends no SMS", async () => {
    const harness = createHarness();
    harness.users.push({
      email: "ayesha@example.com",
      phoneNo: "+923001234567",
    });
    await assert.rejects(
      harness.service.start(registration()),
      (error) => error.statusCode === 409 && !error.message.includes("email"),
    );
    assert.equal(harness.sentMessages.length, 0);
  });

  it("does not keep a pending account when the initial SMS request fails", async () => {
    const harness = createHarness();
    harness.failSms();
    await assert.rejects(
      harness.service.start(registration()),
      (error) => error.statusCode === 502,
    );
    assert.equal(harness.pending.length, 0);
    assert.equal(harness.users.length, 0);
  });

  it("explains when TextBee cannot send because Android SMS permission is missing", async () => {
    const harness = createHarness();
    harness.failSms({
      code: "SMS_PERMISSION_MISSING",
      statusCode: 502,
    });

    await assert.rejects(
      harness.service.start(registration()),
      (error) =>
        error.statusCode === 502 &&
        error.message.includes("Enable SMS permission in the TextBee app"),
    );
    assert.equal(harness.pending.length, 0);
  });
});
