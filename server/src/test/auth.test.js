import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { User } from "../models/User.js";
import { UserProfile } from "../models/UserProfile.js";

const app = createApp();
const password = "SecurePass123";

function cookieFrom(response, name) {
  const setCookie = response.headers["set-cookie"] ?? [];
  const cookie = setCookie.find((value) => value.startsWith(`${name}=`));
  return cookie?.split(";")[0];
}

beforeAll(async () => {
  await connectDatabase();

  if (mongoose.connection.name !== "careercompass_test") {
    throw new Error("Authentication tests refuse to use a non-test database.");
  }

  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({}), UserProfile.deleteMany({})]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDatabase();
});

describe("authentication lifecycle", () => {
  it("registers a student, hashes the password, and restores the protected session", async () => {
    const agent = request.agent(app);
    const registration = await agent
      .post("/api/v1/auth/register")
      .send({ email: "Student@Example.com", password })
      .expect(201);

    expect(registration.body.data.user).toMatchObject({
      email: "student@example.com",
      roles: ["student"],
      status: "active",
    });
    expect(registration.body.data.user).not.toHaveProperty("passwordHash");
    expect(registration.headers["set-cookie"]).toEqual(
      expect.arrayContaining([
        expect.stringContaining("cc_access="),
        expect.stringContaining("cc_refresh="),
      ]),
    );
    expect(registration.headers["set-cookie"].join(" ")).toContain("HttpOnly");
    expect(registration.headers["set-cookie"].join(" ")).toContain("SameSite=Lax");

    const storedUser = await User.findOne({ email: "student@example.com" }).select(
      "+passwordHash",
    );
    expect(storedUser.passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, storedUser.passwordHash)).toBe(true);

    const session = await agent.get("/api/v1/auth/session").expect(200);
    expect(session.body.data.user.email).toBe("student@example.com");
  });

  it("rejects duplicate registration without exposing a password hash", async () => {
    await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(201);

    const duplicate = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(409);

    expect(duplicate.body).toMatchObject({
      success: false,
      error: "EMAIL_ALREADY_REGISTERED",
    });
    expect(JSON.stringify(duplicate.body)).not.toContain("passwordHash");
  });

  it("denies invalid credentials and unauthenticated protected requests", async () => {
    await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(201);

    const invalidLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "student@example.com", password: "Incorrect123" })
      .expect(401);

    expect(invalidLogin.body.error).toBe("INVALID_CREDENTIALS");

    const unauthorized = await request(app)
      .get("/api/v1/auth/session")
      .expect(401);
    expect(unauthorized.body.error).toBe("AUTHENTICATION_REQUIRED");
  });

  it("rotates refresh tokens and rejects replay of an already-used token family", async () => {
    const registration = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(201);
    const originalRefreshCookie = cookieFrom(registration, "cc_refresh");

    const rotation = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", originalRefreshCookie)
      .expect(200);
    const rotatedRefreshCookie = cookieFrom(rotation, "cc_refresh");

    expect(rotatedRefreshCookie).toBeTruthy();
    expect(rotatedRefreshCookie).not.toBe(originalRefreshCookie);

    const replay = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", originalRefreshCookie)
      .expect(401);
    expect(replay.body.error).toBe("REUSED_SESSION");

    await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", rotatedRefreshCookie)
      .expect(401);
    expect(await RefreshSession.countDocuments({ revokedAt: null })).toBe(0);
  });

  it("logs out idempotently and clears access to the protected session", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(201);

    const logout = await agent.post("/api/v1/auth/logout").expect(200);
    expect(logout.headers["set-cookie"].join(" ")).toContain("cc_access=;");
    await agent.get("/api/v1/auth/session").expect(401);
    await agent.post("/api/v1/auth/logout").expect(200);
  });

  it("changes the password, revokes older sessions, and permits the new password", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(201);

    await agent
      .post("/api/v1/auth/change-password")
      .send({ currentPassword: password, newPassword: "NewSecurePass456" })
      .expect(200);

    await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "student@example.com", password })
      .expect(401);
    await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "student@example.com", password: "NewSecurePass456" })
      .expect(200);
  });

  it("deletes the authenticated account and its refresh sessions", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/register")
      .send({ email: "student@example.com", password })
      .expect(201);

    const user = await User.findOne({ email: "student@example.com" });
    await UserProfile.create({ user: user._id, fullName: "Private Student" });

    const exported = await agent.get("/api/v1/account/export").expect(200);
    expect(exported.body.data.export).toMatchObject({
      format: "careercompass-account-export-v1",
      account: { email: "student@example.com" },
      profile: { fullName: "Private Student" },
    });
    expect(JSON.stringify(exported.body)).not.toContain("passwordHash");

    await agent.delete("/api/v1/account").expect(200);

    expect(await User.countDocuments()).toBe(0);
    expect(await RefreshSession.countDocuments()).toBe(0);
    expect(await UserProfile.countDocuments()).toBe(0);
    await agent.get("/api/v1/auth/session").expect(401);
  });
});

describe("authentication validation", () => {
  it("rejects nested NoSQL operator keys before authentication queries", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: { $ne: null }, password })
      .expect(400);

    expect(response.body.error).toBe("UNSAFE_REQUEST_KEY");
  });

  it("returns field-safe validation details for weak registration input", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "not-an-email", password: "weak" })
      .expect(400);

    expect(response.body.error).toBe("VALIDATION_ERROR");
    expect(response.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "email" }),
        expect.objectContaining({ field: "password" }),
      ]),
    );
  });
});
