import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { JobDescription } from "../models/JobDescription.js";
import { MatchAnalysis } from "../models/MatchAnalysis.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { User } from "../models/User.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") throw new Error("Match tests refuse a non-test database.");
  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes(), JobDescription.syncIndexes(), MatchAnalysis.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({}), JobDescription.deleteMany({}), MatchAnalysis.deleteMany({})]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registeredAgent(email = "matches@example.com") {
  const agent = request.agent(app);
  await agent.post("/api/v1/auth/register").send({ email, password: "SecurePass123" });
  return agent;
}

function jobPayload(confirmed = true) {
  return {
    title: "Backend Engineer",
    company: "Example Systems",
    location: "Hyderabad",
    sourceText: "Must build Node.js and MongoDB services. React is preferred. Design and test secure REST APIs.",
    requiredSkills: [],
    preferredSkills: [],
    responsibilities: [],
    experienceYears: null,
    education: "",
    certifications: [],
    domainKeywords: ["security"],
    confirmed,
  };
}

describe("job analysis API", () => {
  it("parses aliases into reviewable required and preferred skills", async () => {
    const agent = await registeredAgent();
    const response = await agent.post("/api/v1/analysis/jobs").send(jobPayload(false)).expect(201);
    expect(response.body.data.job).toMatchObject({
      status: "review_required",
      parserVersion: "jd-parser-v1",
      requirements: {
        requiredSkills: expect.arrayContaining(["Node.js", "MongoDB", "REST APIs"]),
        preferredSkills: ["React"],
      },
    });
    await agent.post(`/api/v1/analysis/jobs/${response.body.data.job._id}/analyze`).expect(409);
  });

  it("persists immutable, versioned analysis snapshots", async () => {
    const agent = await registeredAgent();
    const created = await agent.post("/api/v1/analysis/jobs").send(jobPayload()).expect(201);
    const jobId = created.body.data.job._id;
    const first = await agent.post(`/api/v1/analysis/jobs/${jobId}/analyze`).expect(201);
    const second = await agent.post(`/api/v1/analysis/jobs/${jobId}/analyze`).expect(201);
    expect(first.body.data.analysis).toMatchObject({
      scoringVersion: "job-match-v1",
      overallScore: expect.any(Number),
      skillComparison: { missingRequired: expect.arrayContaining(["Node.js", "MongoDB"]) },
      inputSnapshot: { job: { title: "Backend Engineer" } },
    });
    expect(second.body.data.analysis._id).not.toBe(first.body.data.analysis._id);
    expect(await MatchAnalysis.countDocuments({ job: jobId })).toBe(2);
  });

  it("enforces ownership for jobs and saved match results", async () => {
    const owner = await registeredAgent("match-owner@example.com");
    const other = await registeredAgent("match-other@example.com");
    const created = await owner.post("/api/v1/analysis/jobs").send(jobPayload()).expect(201);
    const analyzed = await owner.post(`/api/v1/analysis/jobs/${created.body.data.job._id}/analyze`).expect(201);
    await other.get(`/api/v1/analysis/jobs/${created.body.data.job._id}`).expect(404);
    await other.get(`/api/v1/analysis/matches/${analyzed.body.data.analysis._id}`).expect(404);
  });
});
