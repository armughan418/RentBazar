const { after, before, describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { comparePassword, hashToken } = require("../utils/password");

process.env.CLOUD_NAME ||= "test-cloud";
process.env.CLOUD_API_KEY ||= "test-key";
process.env.CLOUD_API_SECRET ||= "test-secret";

const { buildOtpEmail, sendEmailOtp } = require("../utils/email");
let sentOtp;
const emailModulePath = require.resolve("../utils/email");
const previousEmailModule = require.cache[emailModulePath];
require.cache[emailModulePath] = {
  id: emailModulePath,
  filename: emailModulePath,
  loaded: true,
  exports: {
    sendEmailOtp: async () => {},
    sendPasswordResetOtp: async (_email, otp) => {
      sentOtp = otp;
    },
  },
};

const User = require("../models/User");
const originalFindOne = User.findOne;
const {
  forgotPasswordUser,
  resetPasswordUser,
  verifyPasswordResetOtp,
} = require("../controllers/userController");

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const createUser = () => ({
  email: "person@example.com",
  password: "Old!Pass123",
  resetPasswordOtpHash: null,
  resetPasswordOtpExpires: null,
  resetPasswordOtpLastSentAt: null,
  resetPasswordOtpAttempts: 0,
  resetPasswordToken: null,
  resetPasswordExpires: null,
  save: async function save() {},
});

let user;
let originalDateNow;
let fixedNow;

const installUser = (value) => {
  user = value;
  User.findOne = (filter) => {
    if (filter.email) {
      const query = {
        select: async () => (user?.email === filter.email ? user : null),
      };
      return query;
    }
    if (filter.resetPasswordToken) {
      return Promise.resolve(
        user?.resetPasswordToken === filter.resetPasswordToken &&
          user.resetPasswordExpires > fixedNow
          ? user
          : null,
      );
    }
    return Promise.resolve(null);
  };
};

before(() => {
  originalDateNow = Date.now;
  fixedNow = originalDateNow();
  Date.now = () => fixedNow;
});

after(() => {
  Date.now = originalDateNow;
  User.findOne = originalFindOne;
  if (previousEmailModule) {
    require.cache[emailModulePath] = previousEmailModule;
  } else {
    delete require.cache[emailModulePath];
  }
});

describe("password reset email OTP", () => {
  it("creates a password reset email with the 2-minute expiry", () => {
    const content = buildOtpEmail(
      "123456",
      "https://example.com/logo",
      "password-reset",
    );

    assert.equal(content.subject, "Your RentBazar password reset code");
    assert.match(content.text, /Expires in 2 minutes/);
    assert.match(content.html, /Reset your password/);
    assert.match(content.html, /Your password reset code/);
  });

  it("sends OTP emails through the Resend HTTP API", async () => {
    const previousApiKey = process.env.RESEND_API_KEY;
    const previousFrom = process.env.EMAIL_FROM;
    const originalFetch = global.fetch;
    let request;

    process.env.RESEND_API_KEY = "test-resend-key";
    process.env.EMAIL_FROM = "RentBazar <otp@example.com>";
    global.fetch = async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ id: "email-test-id" }) };
    };

    try {
      await sendEmailOtp("person@example.com", "123456");
    } finally {
      global.fetch = originalFetch;
      if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = previousApiKey;
      if (previousFrom === undefined) delete process.env.EMAIL_FROM;
      else process.env.EMAIL_FROM = previousFrom;
    }

    assert.equal(request.url, "https://api.resend.com/emails");
    assert.equal(
      request.options.headers.Authorization,
      "Bearer test-resend-key",
    );
    assert.deepEqual(JSON.parse(request.options.body).to, [
      "person@example.com",
    ]);
  });

  it("returns an explicit error when Resend rejects an email", async () => {
    const previousApiKey = process.env.RESEND_API_KEY;
    const previousFrom = process.env.EMAIL_FROM;
    const originalFetch = global.fetch;

    process.env.RESEND_API_KEY = "test-resend-key";
    process.env.EMAIL_FROM = "RentBazar <otp@example.com>";
    global.fetch = async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: "Invalid API key" }),
    });

    try {
      await assert.rejects(sendEmailOtp("person@example.com", "123456"), {
        code: "ERESEND",
        message: "Invalid API key",
      });
    } finally {
      global.fetch = originalFetch;
      if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = previousApiKey;
      if (previousFrom === undefined) delete process.env.EMAIL_FROM;
      else process.env.EMAIL_FROM = previousFrom;
    }
  });

  it("sends a hashed 2-minute OTP and does not expose it in the response", async () => {
    const account = createUser();
    installUser(account);
    sentOtp = null;
    const response = createResponse();

    await forgotPasswordUser(
      { body: { email: " PERSON@example.com " } },
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.resetToken, undefined);
    assert.match(sentOtp, /^\d{6}$/);
    assert.equal(account.resetPasswordOtpHash, hashToken(sentOtp));
    assert.equal(
      account.resetPasswordOtpExpires.getTime(),
      Date.now() + 120_000,
    );
    assert.equal(account.resetPasswordToken, null);
  });

  it("does not allow a password reset before OTP verification", async () => {
    const account = createUser();
    installUser(account);
    const response = createResponse();

    await resetPasswordUser(
      { body: { resetToken: "", password: "New!Password123" } },
      response,
    );

    assert.equal(response.statusCode, 400);
    assert.equal(account.password, "Old!Pass123");
  });

  it("requires the correct unexpired OTP before issuing a short-lived reset token", async () => {
    const account = createUser();
    account.resetPasswordOtpHash = hashToken("123456");
    account.resetPasswordOtpExpires = new Date(Date.now() + 120_000);
    installUser(account);
    const invalidResponse = createResponse();

    await verifyPasswordResetOtp(
      { body: { email: account.email, otp: "000000" } },
      invalidResponse,
    );
    assert.equal(invalidResponse.statusCode, 400);
    assert.equal(account.resetPasswordToken, null);

    const response = createResponse();
    await verifyPasswordResetOtp(
      { body: { email: account.email, otp: "123456" } },
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.ok(response.body.resetToken);
    assert.equal(account.resetPasswordOtpHash, null);
    assert.equal(
      account.resetPasswordExpires.getTime(),
      Date.now() + 10 * 60 * 1000,
    );

    const resetResponse = createResponse();
    await resetPasswordUser(
      {
        body: {
          resetToken: response.body.resetToken,
          password: "New!Password123",
        },
      },
      resetResponse,
    );
    assert.equal(resetResponse.statusCode, 200);
    assert.equal(
      await comparePassword("New!Password123", account.password),
      true,
    );
    assert.equal(account.resetPasswordToken, null);
  });

  it("rejects expired OTPs", async () => {
    const account = createUser();
    account.resetPasswordOtpHash = hashToken("123456");
    account.resetPasswordOtpExpires = new Date(Date.now() - 1);
    installUser(account);
    const response = createResponse();

    await verifyPasswordResetOtp(
      { body: { email: account.email, otp: "123456" } },
      response,
    );

    assert.equal(response.statusCode, 400);
    assert.equal(account.resetPasswordToken, null);
  });

  it("locks the OTP after five incorrect attempts", async () => {
    const account = createUser();
    account.resetPasswordOtpHash = hashToken("123456");
    account.resetPasswordOtpExpires = new Date(Date.now() + 120_000);
    installUser(account);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = createResponse();
      await verifyPasswordResetOtp(
        { body: { email: account.email, otp: "000000" } },
        response,
      );
      assert.equal(response.statusCode, 400);
    }

    assert.equal(account.resetPasswordOtpHash, null);
    const correctCodeResponse = createResponse();
    await verifyPasswordResetOtp(
      { body: { email: account.email, otp: "123456" } },
      correctCodeResponse,
    );
    assert.equal(correctCodeResponse.statusCode, 400);
    assert.equal(account.resetPasswordToken, null);
  });
});
