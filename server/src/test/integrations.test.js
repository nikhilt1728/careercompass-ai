import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { CodingProfileSnapshot } from "../models/CodingProfileSnapshot.js";
import { LinkedAccount } from "../models/LinkedAccount.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { SyncJob } from "../models/SyncJob.js";
import { User } from "../models/User.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") {
    throw new Error("Integration tests refuse to use a non-test database.");
  }
  await Promise.all([
    User.syncIndexes(),
    RefreshSession.syncIndexes(),
    LinkedAccount.syncIndexes(),
    RepositorySnapshot.syncIndexes(),
    CodingProfileSnapshot.syncIndexes(),
    SyncJob.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    RefreshSession.deleteMany({}),
    LinkedAccount.deleteMany({}),
    RepositorySnapshot.deleteMany({}),
    CodingProfileSnapshot.deleteMany({}),
    SyncJob.deleteMany({}),
  ]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registeredAgent(email = "integrations@example.com") {
  const agent = request.agent(app);
  const response = await agent.post("/api/v1/auth/register").send({
    email,
    password: "SecurePass123",
  });
  return { agent, userId: response.body.data.user.id };
}

describe("integration API", () => {
  it("keeps provider evidence behind authentication", async () => {
    await request(app).get("/api/v1/integrations").expect(401);
  });

  it("truthfully reports provider availability without fabricating connections", async () => {
    const { agent } = await registeredAgent();
    const response = await agent.get("/api/v1/integrations").expect(200);
    expect(response.body.data).toMatchObject({
      providers: {
        github: { configured: false, connected: false },
        codeforces: { configured: true, connected: false },
        leetcode: { configured: false, connected: false, mode: "manual_import_only" },
      },
      accounts: [],
      repositories: [],
    });
  });

  it("rejects GitHub connection attempts when OAuth is not configured", async () => {
    const { agent } = await registeredAgent();
    const response = await agent.get("/api/v1/integrations/github/start").expect(503);
    expect(response.body.error).toBe("PROVIDER_NOT_CONFIGURED");
  });

  it("imports owner-supplied LeetCode JSON with explicit provenance", async () => {
    const { agent } = await registeredAgent();
    await agent
      .post("/api/v1/integrations/leetcode/manual-import")
      .send({
        handle: "evidence_user",
        format: "json",
        rating: 1580,
        contests: 11,
        ranking: "125000",
        totalSolved: 320,
        content: JSON.stringify({
          solved: [
            { slug: "two-sum", difficulty: "Easy", tags: ["Array"], submittedAt: "2026-08-20" },
            { slug: "graph-path", difficulty: "Hard", tags: ["Graph"] },
          ],
        }),
      })
      .expect(202);

    const response = await agent.get("/api/v1/integrations").expect(200);
    expect(response.body.data.codingProfiles[0]).toMatchObject({
      provider: "leetcode",
      rating: 1580,
      contests: 11,
      rank: "125000",
      solvedTotal: 320,
      solvedByDifficulty: { easy: 1, hard: 1 },
      topicCounts: { Array: 1, Graph: 1 },
      provenance: "manual_json",
    });
    expect(response.body.data.codingProfiles[0].limitations[0]).toContain("manually supplied");
  });

  it("enforces repository ownership when selecting future public evidence", async () => {
    const owner = await registeredAgent("owner@example.com");
    const other = await registeredAgent("other@example.com");
    const account = await LinkedAccount.create({
      user: owner.userId,
      provider: "github",
      externalId: "1",
      handle: "owner",
      source: "oauth",
    });
    const repository = await RepositorySnapshot.create({
      user: owner.userId,
      linkedAccount: account._id,
      repositoryId: "100",
      name: "private-evidence",
      fullName: "owner/private-evidence",
      url: "https://github.com/owner/private-evidence",
    });

    await other.agent
      .patch(`/api/v1/integrations/github/repositories/${repository._id}/visibility`)
      .send({ publicSelected: true })
      .expect(404);
    const unchanged = await RepositorySnapshot.findById(repository._id);
    expect(unchanged.publicSelected).toBe(false);
  });

  it("rejects malformed manual imports without saving claims", async () => {
    const { agent } = await registeredAgent();
    const response = await agent
      .post("/api/v1/integrations/leetcode/manual-import")
      .send({ handle: "student", format: "json", content: "not-json" })
      .expect(400);
    expect(response.body.error).toBe("MANUAL_IMPORT_INVALID");
    expect(await CodingProfileSnapshot.countDocuments()).toBe(0);
  });
});
