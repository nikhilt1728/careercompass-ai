import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { User } from "../models/User.js";
import { UserProfile } from "../models/UserProfile.js";
import { calculateProfileCompletion } from "../services/profileService.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") {
    throw new Error("Profile tests refuse to use a non-test database.");
  }
  await Promise.all([
    User.syncIndexes(),
    RefreshSession.syncIndexes(),
    UserProfile.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    RefreshSession.deleteMany({}),
    UserProfile.deleteMany({}),
  ]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDatabase();
});

async function registeredAgent() {
  const agent = request.agent(app);
  await agent.post("/api/v1/auth/register").send({
    email: "profile@example.com",
    password: "SecurePass123",
  });
  return agent;
}

describe("profile API", () => {
  it("denies unauthenticated profile access", async () => {
    const response = await request(app).get("/api/v1/profile").expect(401);
    expect(response.body.error).toBe("AUTHENTICATION_REQUIRED");
  });

  it("creates a private empty profile with an explainable completion state", async () => {
    const agent = await registeredAgent();
    const response = await agent.get("/api/v1/profile").expect(200);

    expect(response.body.data.profile).toMatchObject({
      fullName: "",
      visibility: { email: false, phone: false, location: false },
      completion: {
        percentage: 0,
        missingFields: expect.arrayContaining(["fullName", "education"]),
      },
    });
  });

  it("updates only the authenticated student's profile and recalculates completion", async () => {
    const agent = await registeredAgent();
    const response = await agent
      .patch("/api/v1/profile")
      .send({
        fullName: "Nikhil Reddy",
        headline: "Software engineering student",
        bio: "Building reliable developer tools and learning systems.",
        location: "Hyderabad, India",
        education: [
          {
            institution: "Example University",
            degree: "B.Tech",
            fieldOfStudy: "Computer Science",
            startYear: 2023,
            endYear: 2027,
            current: true,
          },
        ],
        links: { github: "https://github.com/example" },
        preferences: {
          targetRoles: ["Backend Engineer"],
          workModes: ["hybrid", "remote"],
          weeklyLearningHours: 8,
        },
        visibility: { location: true },
      })
      .expect(200);

    expect(response.body.data.profile).toMatchObject({
      fullName: "Nikhil Reddy",
      visibility: { email: false, phone: false, location: true },
      completion: { percentage: 100, missingFields: [] },
    });

    const stored = await UserProfile.findOne({});
    expect(stored.user.toString()).toBe(response.body.data.profile.user);
  });

  it("rejects unsafe link values and unknown fields", async () => {
    const agent = await registeredAgent();
    const response = await agent
      .patch("/api/v1/profile")
      .send({ links: { github: "javascript:alert(1)" }, owner: "other" })
      .expect(400);

    expect(response.body.error).toBe("VALIDATION_ERROR");
  });
});

describe("profile completion", () => {
  it("is deterministic for the same normalized profile", () => {
    const profile = {
      fullName: "Student",
      headline: "Engineer",
      bio: "Bio",
      location: "India",
      education: [{}],
      links: { github: "https://github.com/student" },
      preferences: { targetRoles: ["SDE"], workModes: ["remote"] },
    };

    const first = calculateProfileCompletion(profile);
    const second = calculateProfileCompletion(profile);
    expect(first.percentage).toBe(100);
    expect(second.percentage).toBe(first.percentage);
    expect(second.missingFields).toEqual(first.missingFields);
  });
});
