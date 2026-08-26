import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { GuidanceReport } from "../models/GuidanceReport.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { MatchAnalysis } from "../models/MatchAnalysis.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { User } from "../models/User.js";
import { UserProfile } from "../models/UserProfile.js";
import { createGuidanceService } from "../services/guidanceService.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") throw new Error("Guidance tests refuse a non-test database.");
  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes(), UserProfile.syncIndexes(), JobDescription.syncIndexes(), MatchAnalysis.syncIndexes(), GuidanceReport.syncIndexes(), LearningRoadmap.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({}), UserProfile.deleteMany({}), JobDescription.deleteMany({}), MatchAnalysis.deleteMany({}), GuidanceReport.deleteMany({}), LearningRoadmap.deleteMany({})]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registeredAgent(email = "guidance@example.com") {
  const agent = request.agent(app);
  const response = await agent.post("/api/v1/auth/register").send({ email, password: "SecurePass123" });
  return { agent, userId: response.body.data.user.id };
}

async function analysisFixture(userId) {
  const job = await JobDescription.create({
    user: userId,
    title: "Backend Engineer",
    sourceText: "Build Node.js services. React is preferred for internal tools.",
    requirements: { requiredSkills: ["Node.js"], preferredSkills: ["React"], responsibilities: ["Build services"], experienceYears: null, education: "", certifications: [], domainKeywords: [] },
    status: "ready",
    confirmedAt: new Date(),
  });
  const analysis = await MatchAnalysis.create({
    user: userId,
    job: job._id,
    scoringVersion: "job-match-v1",
    evaluatedAt: new Date("2026-08-26"),
    overallScore: 20,
    categories: {
      requiredTechnicalSkills: { score: 0, note: "No evidence", missingData: false },
      preferredTechnicalSkills: { score: 0, note: "No evidence", missingData: false },
    },
    skillComparison: { matching: [], partial: [], missingRequired: ["Node.js"], missingPreferred: ["React"] },
    evidenceUsed: [],
    missingDataFlags: ["projectRelevance"],
    explanation: "The deterministic job-match-v1 score is 20/100 and does not depend on AI.",
    inputSnapshot: { job: { title: "Backend Engineer", company: "Example" } },
  });
  return { job, analysis };
}

describe("guidance API", () => {
  it("generates complete deterministic fallback guidance without an API key", async () => {
    const { agent, userId } = await registeredAgent();
    await UserProfile.create({ user: userId, preferences: { weeklyLearningHours: 8 } });
    const { analysis } = await analysisFixture(userId);
    const response = await agent.post(`/api/v1/guidance/analyses/${analysis._id}/generate`).expect(201);
    expect(response.body.data.report).toMatchObject({
      scoringVersion: "job-match-v1",
      generationVersion: "guidance-v1",
      mode: "deterministic",
      status: "complete",
      ai: { status: "unavailable", safeErrorCode: "AI_NOT_CONFIGURED" },
    });
    expect(response.body.data.roadmap).toMatchObject({ generationVersion: "roadmap-v1", weeklyLearningHours: 8 });
    expect(response.body.data.roadmap.phases.map((phase) => phase.order)).toEqual([1, 2, 3, 4, 5]);
    expect(response.body.data.report.resumeRecommendations[0].action).toContain("Do not add Node.js");
  });

  it("preserves task progress when guidance is regenerated", async () => {
    const { agent, userId } = await registeredAgent();
    const { analysis } = await analysisFixture(userId);
    const generated = await agent.post(`/api/v1/guidance/analyses/${analysis._id}/generate`).expect(201);
    const roadmap = generated.body.data.roadmap;
    const task = roadmap.phases[0].tasks[0];
    await agent.patch(`/api/v1/guidance/roadmaps/${roadmap._id}/tasks/${task._id}`).send({ status: "completed" }).expect(200);
    const regenerated = await agent.post(`/api/v1/guidance/analyses/${analysis._id}/generate`).expect(201);
    expect(regenerated.body.data.roadmap.phases[0].tasks[0].status).toBe("completed");
    expect(regenerated.body.data.roadmap.phases[0].tasks[0].completedAt).toBeTruthy();
  });

  it("keeps analyses and roadmaps owner-only", async () => {
    const owner = await registeredAgent("guidance-owner@example.com");
    const other = await registeredAgent("guidance-other@example.com");
    const { analysis } = await analysisFixture(owner.userId);
    await other.agent.post(`/api/v1/guidance/analyses/${analysis._id}/generate`).expect(404);
  });

  it("retains deterministic output when an AI enhancement is ungrounded", async () => {
    const { userId } = await registeredAgent();
    const { analysis } = await analysisFixture(userId);
    const fakeAi = {
      model: "test-model",
      isConfigured: () => true,
      generateGuidance: async () => ({
        explanation: "A sufficiently long but deliberately ungrounded test explanation.",
        resumeRecommendations: [],
        projectRecommendations: [{
          title: "Bad project", problem: "Ungrounded", users: ["users"], features: ["one", "two"], technicalChallenges: ["challenge"], architecture: "architecture", technologies: ["Unknown"], demonstratedSkills: ["Unknown"], difficulty: "intermediate", milestones: ["one", "two"], jobFitRationale: "none", evidenceIds: [],
        }],
      }),
    };
    const result = await createGuidanceService(fakeAi).generate(userId, analysis._id);
    expect(result.report).toMatchObject({ mode: "deterministic", status: "partial", ai: { status: "failed", safeErrorCode: "AI_INVALID_OUTPUT" } });
    expect(result.report.projectRecommendations[0].demonstratedSkills).toEqual(["Node.js"]);
  });

  it("keeps AI job extraction as an owner-reviewable draft", async () => {
    const { userId } = await registeredAgent();
    const { job } = await analysisFixture(userId);
    const fakeAi = {
      model: "test-model",
      isConfigured: () => true,
      extractJob: async () => ({
        requiredSkills: ["NodeJS", "Imaginary Framework"],
        preferredSkills: ["ReactJS"],
        responsibilities: ["Build services"],
        experienceYears: 2,
        education: "Bachelor degree",
        certifications: [],
        domainKeywords: ["backend"],
      }),
    };
    const extracted = await createGuidanceService(fakeAi).extractJob(userId, job._id);
    expect(extracted).toMatchObject({
      status: "review_required",
      parserVersion: "jd-ai-draft-v1",
      requirements: { requiredSkills: ["Node.js"], preferredSkills: ["React"] },
      extraction: { mode: "ai_draft", model: "test-model" },
    });
    expect(extracted.extraction.warnings[0]).toContain("Imaginary Framework");
  });
});
