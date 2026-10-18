const { after, before, describe, it } = require("node:test");
const assert = require("node:assert/strict");

process.env.CLOUD_NAME ||= "test-cloud";
process.env.CLOUD_API_KEY ||= "test-key";
process.env.CLOUD_API_SECRET ||= "test-secret";

const Admin = require("../models/Admin");
const User = require("../models/User");
const MeetingAppointment = require("../models/MeetingAppointment");
const setupMeetingSocket = require("../realtime/meetingSocket");
const originalAdminFind = Admin.find;
const originalUserFindById = User.findById;
const originalMeetingFindOne = MeetingAppointment.findOne;
const originalMeetingCreate = MeetingAppointment.create;
const originalMeetingUpdateOne = MeetingAppointment.updateOne;
const emailModulePath = require.resolve("../utils/email");
const previousEmailModule = require.cache[emailModulePath];
const controllerPath = require.resolve("../controllers/meetingController");

let savedAppointment;
let sentEmails;
let controller;
let previousFrontendUrl;
let activeAdmins;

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

before(() => {
  previousFrontendUrl = process.env.FRONTEND_URLS;
  process.env.FRONTEND_URLS = "https://rentbazar.example";
  activeAdmins = [
    { _id: "admin-test-id", email: "admin@example.com", firstName: "Admin" },
    { _id: "admin-two-test-id", email: "admin2@example.com", firstName: "Admin Two" },
  ];
  Admin.find = () => ({ select: async () => activeAdmins });
  MeetingAppointment.findOne = async () => null;
  MeetingAppointment.create = async (appointment) => {
    savedAppointment = {
      ...appointment,
      _id: "meeting-test-id",
      status: "scheduled",
    };
    return savedAppointment;
  };
  MeetingAppointment.updateOne = async () => ({ modifiedCount: 1 });
  sentEmails = [];
  require.cache[emailModulePath] = {
    id: emailModulePath,
    filename: emailModulePath,
    loaded: true,
    exports: {
      sendEmail: async (email) => sentEmails.push(email),
    },
  };
  controller = require(controllerPath);
});

after(() => {
  Admin.find = originalAdminFind;
  User.findById = originalUserFindById;
  MeetingAppointment.findOne = originalMeetingFindOne;
  MeetingAppointment.create = originalMeetingCreate;
  MeetingAppointment.updateOne = originalMeetingUpdateOne;
  if (previousEmailModule) {
    require.cache[emailModulePath] = previousEmailModule;
  } else {
    delete require.cache[emailModulePath];
  }
  delete require.cache[controllerPath];
  if (previousFrontendUrl === undefined) delete process.env.FRONTEND_URLS;
  else process.env.FRONTEND_URLS = previousFrontendUrl;
});

describe("verification meeting scheduling", () => {
  it("schedules the call and sends separate secure links to the user and admin", async () => {
    const response = createResponse();
    const scheduledAt = new Date(Date.now() + 60 * 60 * 1000);

    await controller.createMeetingAppointment(
      {
        user: {
          _id: "user-test-id",
          email: "user@example.com",
          firstName: "RentBazar User",
          emailVerified: true,
        },
        body: { scheduledAt: scheduledAt.toISOString() },
      },
      response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.success, true);
    assert.equal(savedAppointment.user, "user-test-id");
    assert.equal(savedAppointment.scheduledAt.getTime(), scheduledAt.getTime());
    assert.equal(savedAppointment.adminJoinTokenHash[0].admin, activeAdmins[0]._id);
    assert.equal(sentEmails.length, 3);
    assert.equal(sentEmails[0].recipient, "user@example.com");
    assert.equal(sentEmails[1].recipient, "admin@example.com");
    assert.equal(sentEmails[2].recipient, "admin2@example.com");

    const userUrl = new URL(sentEmails[0].text.match(/https:\/\/\S+/)[0]);
    const adminUrl = new URL(sentEmails[1].text.match(/https:\/\/\S+/)[0]);
    const secondAdminUrl = new URL(sentEmails[2].text.match(/https:\/\/\S+/)[0]);
    const userToken = userUrl.searchParams.get("token");
    const adminToken = adminUrl.searchParams.get("token");
    const secondAdminToken = secondAdminUrl.searchParams.get("token");
    assert.equal(userToken.length, 64);
    assert.equal(adminToken.length, 64);
    assert.equal(secondAdminToken.length, 64);
    assert.notEqual(userToken, adminToken);
    assert.notEqual(adminToken, secondAdminToken);
    assert.equal(
      savedAppointment.userJoinTokenHash,
      require("../utils/password").hashToken(userToken),
    );
    assert.equal(
      savedAppointment.adminJoinTokenHash[0].tokenHash,
      require("../utils/password").hashToken(adminToken),
    );
    assert.equal(
      savedAppointment.adminJoinTokenHash[1].tokenHash,
      require("../utils/password").hashToken(secondAdminToken),
    );
    assert.equal(
      savedAppointment.expiresAt.getTime(),
      scheduledAt.getTime() + controller.MEETING_DURATION_MS,
    );
    assert.equal(response.body.meetingUrl, userUrl.toString());
    assert.equal(sentEmails[0].subject, "Your Meeting Has Been Successfully Scheduled");
    assert.equal(sentEmails[1].subject, sentEmails[0].subject);
    assert.match(sentEmails[0].html, /Join Meeting/);
    assert.match(sentEmails[1].html, /Join Meeting/);
    assert.match(sentEmails[2].html, /Join Meeting/);
    assert.match(sentEmails[0].html, new RegExp(userToken));
    assert.match(sentEmails[1].html, new RegExp(adminToken));
    assert.match(sentEmails[2].html, new RegExp(secondAdminToken));
  });

  it("requires email verification and a future meeting time", async () => {
    const notVerifiedResponse = createResponse();
    await controller.createMeetingAppointment(
      {
        user: { emailVerified: false },
        body: { scheduledAt: new Date(Date.now() + 60_000).toISOString() },
      },
      notVerifiedResponse,
    );
    assert.equal(notVerifiedResponse.statusCode, 403);

    const pastResponse = createResponse();
    await controller.createMeetingAppointment(
      {
        user: { emailVerified: true },
        body: { scheduledAt: new Date(Date.now() - 60_000).toISOString() },
      },
      pastResponse,
    );
    assert.equal(pastResponse.statusCode, 400);

    const noTimezoneResponse = createResponse();
    await controller.createMeetingAppointment(
      {
        user: { emailVerified: true },
        body: { scheduledAt: "2026-10-20T10:00:00" },
      },
      noTimezoneResponse,
    );
    assert.equal(noTimezoneResponse.statusCode, 400);
  });

  it("shows a pre-start state for valid links and rejects invalid, expired, or ended links", async () => {
    const adminUrl = new URL(sentEmails[1].text.match(/https:\/\/\S+/)[0]);
    const adminToken = adminUrl.searchParams.get("token");
    const appointmentForToken = (tokenHash) => {
      if (savedAppointment.userJoinTokenHash === tokenHash) return savedAppointment;
      if (
        savedAppointment.adminJoinTokenHash.some(
          (invite) => invite.tokenHash === tokenHash,
        )
      ) {
        return savedAppointment;
      }
      return null;
    };
    MeetingAppointment.findOne = (filter) => {
      if (!filter.$or) return Promise.resolve(null);
      const requestedHash = filter.$or[0].userJoinTokenHash ||
        filter.$or[1]["adminJoinTokenHash.tokenHash"];
      const match = appointmentForToken(requestedHash);
      return {
        select() {
          return this;
        },
        populate: async () => match,
      };
    };
    const response = createResponse();

    await controller.getMeetingInvite(
      { params: { token: adminToken } },
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.role, "admin");
    assert.equal(response.body.canJoin, false);
    assert.equal(response.body.iceServers[0].urls[0], "stun:stun.l.google.com:19302");
    assert.equal(response.body.turnConfigured, false);

    const invalidResponse = createResponse();
    await controller.getMeetingInvite(
      { params: { token: "a".repeat(64) } },
      invalidResponse,
    );
    assert.equal(invalidResponse.statusCode, 404);

    const pastStart = savedAppointment.scheduledAt;
    const futureExpiry = savedAppointment.expiresAt;
    savedAppointment.scheduledAt = new Date(Date.now() - 60_000);
    savedAppointment.expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const availableResponse = createResponse();
    await controller.getMeetingInvite(
      { params: { token: adminToken } },
      availableResponse,
    );
    assert.equal(availableResponse.statusCode, 200);
    assert.equal(availableResponse.body.canJoin, true);

    savedAppointment.scheduledAt = new Date(Date.now() - 60_000);
    savedAppointment.expiresAt = new Date(Date.now() - 1);
    const expiredResponse = createResponse();
    await controller.getMeetingInvite(
      { params: { token: adminToken } },
      expiredResponse,
    );
    assert.equal(expiredResponse.statusCode, 410);
    assert.match(expiredResponse.body.message, /expired/);

    savedAppointment.status = "ended";
    savedAppointment.expiresAt = futureExpiry;
    const endedResponse = createResponse();
    await controller.getMeetingInvite(
      { params: { token: adminToken } },
      endedResponse,
    );
    assert.equal(endedResponse.statusCode, 410);
    assert.match(endedResponse.body.message, /ended/);
    savedAppointment.status = "scheduled";
    savedAppointment.scheduledAt = pastStart;
    savedAppointment.expiresAt = futureExpiry;
  });

  it("allows an authenticated admin to schedule for a verified user", async () => {
    const verifiedUser = {
      _id: "scheduled-user-id",
      email: "scheduled-user@example.com",
      firstName: "Scheduled",
      emailVerified: true,
    };
    User.findById = async () => verifiedUser;
    sentEmails = [];
    const response = createResponse();

    await controller.createMeetingAppointment(
      {
        admin: { _id: "admin-test-id" },
        params: { userId: verifiedUser._id },
        body: { scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() },
      },
      response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(savedAppointment.user, verifiedUser._id);
    assert.equal(sentEmails[0].recipient, verifiedUser.email);
    assert.equal(sentEmails[1].recipient, "admin@example.com");
    assert.equal(sentEmails.length, activeAdmins.length + 1);
  });

  it("authenticates the WebRTC signaling room, relays calls, and lets either participant end it", async () => {
    const userToken = "1".repeat(64);
    const adminToken = "2".repeat(64);
    const { hashToken } = require("../utils/password");
    savedAppointment = {
      _id: "socket-meeting-id",
      roomId: "socket-room-id",
      status: "scheduled",
      scheduledAt: new Date(Date.now() - 60_000),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      userJoinTokenHash: hashToken(userToken),
      adminJoinTokenHash: [
        { admin: "admin-test-id", tokenHash: hashToken(adminToken) },
      ],
    };
    MeetingAppointment.findOne = (filter) => {
      const queryHash =
        filter.$or[0].userJoinTokenHash ||
        filter.$or[1]["adminJoinTokenHash.tokenHash"];
      const matchesToken =
        savedAppointment.userJoinTokenHash === queryHash ||
        savedAppointment.adminJoinTokenHash.some(
          (invite) => invite.tokenHash === queryHash,
        );
      return {
        select: async () => (matchesToken ? savedAppointment : null),
      };
    };

    let authenticate;
    let onConnection;
    const emittedToRooms = [];
    const io = {
      use(handler) {
        authenticate = handler;
      },
      on(event, handler) {
        if (event === "connection") onConnection = handler;
      },
      to(room) {
        return {
          emit(event, payload) {
            emittedToRooms.push({ room, event, payload });
          },
        };
      },
      in(room) {
        return {
          disconnectSockets() {
            emittedToRooms.push({ room, event: "disconnectSockets" });
          },
        };
      },
    };
    setupMeetingSocket(io);

    const authorize = (token) =>
      new Promise((resolve) => {
        const socket = {
          handshake: { auth: { token } },
          data: {},
        };
        authenticate(socket, (error) => resolve({ error, socket }));
      });

    const tooEarlyAppointment = savedAppointment.scheduledAt;
    const validExpiry = savedAppointment.expiresAt;
    savedAppointment.scheduledAt = new Date(Date.now() + 60_000);
    const earlyResult = await authorize(userToken);
    assert.match(earlyResult.error.message, /not started/);

    savedAppointment.scheduledAt = tooEarlyAppointment;
    savedAppointment.expiresAt = new Date(Date.now() - 1);
    const expiredResult = await authorize(userToken);
    assert.match(expiredResult.error.message, /expired/);

    savedAppointment.expiresAt = validExpiry;
    savedAppointment.status = "ended";
    const endedResult = await authorize(userToken);
    assert.match(endedResult.error.message, /invalid or has ended/);
    savedAppointment.status = "scheduled";

    const invalidResult = await authorize("f".repeat(64));
    assert.match(invalidResult.error.message, /invalid or has ended/);
    const userResult = await authorize(userToken);
    const adminResult = await authorize(adminToken);
    assert.equal(userResult.error, undefined);
    assert.equal(adminResult.error, undefined);
    assert.equal(userResult.socket.data.roomId, adminResult.socket.data.roomId);
    assert.equal(userResult.socket.data.role, "user");
    assert.equal(adminResult.socket.data.role, "admin");

    const makeClientSocket = (id, data) => ({
      id,
      data,
      handlers: {},
      emitted: [],
      on(event, handler) {
        this.handlers[event] = handler;
      },
      emit(event, payload) {
        this.emitted.push({ event, payload });
      },
      join(room) {
        this.room = room;
      },
      to(room) {
        return {
          emit: (event, payload) => emittedToRooms.push({ room, event, payload }),
        };
      },
      disconnect() {
        this.disconnected = true;
      },
    });

    const userSocket = makeClientSocket("user-socket", userResult.socket.data);
    const adminSocket = makeClientSocket("admin-socket", adminResult.socket.data);
    onConnection(userSocket);
    onConnection(adminSocket);
    assert.equal(userSocket.room, adminSocket.room);
    assert.equal(
      userSocket.emitted.some((event) => event.event === "meeting-ready"),
      true,
    );
    adminSocket.handlers.offer({ type: "offer", sdp: "test-sdp" });
    assert.equal(
      emittedToRooms.some(
        (event) => event.room === savedAppointment.roomId && event.event === "offer",
      ),
      true,
    );

    await adminSocket.handlers["end-meeting"]();
    assert.equal(
      emittedToRooms.some(
        (event) =>
          event.room === savedAppointment.roomId &&
          event.event === "meeting-ended",
      ),
      true,
    );
    assert.equal(
      emittedToRooms.some((event) => event.event === "disconnectSockets"),
      true,
    );
    savedAppointment.status = "ended";
    const endedMeetingResult = await authorize(userToken);
    assert.match(endedMeetingResult.error.message, /invalid or has ended/);
  });

  it("escapes user-provided names in meeting email HTML", () => {
    const email = controller.buildMeetingEmail({
      name: "<script>alert(1)</script>",
      scheduledAt: new Date("2026-10-20T10:00:00.000Z"),
      meetingUrl: "https://rentbazar.example/verification/meeting?token=abc",
      isAdmin: false,
    });

    assert.doesNotMatch(email.html, /<script>/);
    assert.match(email.html, /&lt;script&gt;/);
  });
});
