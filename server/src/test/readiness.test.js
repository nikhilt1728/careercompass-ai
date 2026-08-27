import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { ReadinessSnapshot } from "../models/ReadinessSnapshot.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { User } from "../models/User.js";
import { OperationJob } from "../models/OperationJob.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") throw new Error("Readiness tests refuse a non-test database.");
  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes(), ReadinessSnapshot.syncIndexes(), OperationJob.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({}), ReadinessSnapshot.deleteMany({}), OperationJob.deleteMany({})]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registeredAgent(email = "readiness@example.com") {
  const agent = request.agent(app);
  await agent.post("/api/v1/auth/register").send({ email, password: "SecurePass123" });
  return agent;
}

describe("readiness API", () => {
  it("persists immutable readiness history with truthful missing-data flags", async () => {
    const agent = await registeredAgent();
    const first = await agent.post("/api/v1/readiness/calculate").expect(201);
    const second = await agent.post("/api/v1/readiness/calculate").expect(201);
    expect(first.body.data.snapshot).toMatchObject({
      scoringVersion: "readiness-v1",
      overallScore: 0,
      overallConfidence: 0,
      missingDataFlags: expect.arrayContaining(["dsaAndCodingPerformance", "projectQualityAndDepth"]),
    });
    expect(first.body.data.operation).toMatchObject({ type: "readiness_calculate", state: "complete" });
    await agent.get(`/api/v1/operations/${first.body.data.operation._id}`).expect(200);
    const other = await registeredAgent("other-readiness@example.com");
    await other.get(`/api/v1/operations/${first.body.data.operation._id}`).expect(404);
    expect(second.body.data.snapshot._id).not.toBe(first.body.data.snapshot._id);
    const history = await agent.get("/api/v1/readiness").expect(200);
    expect(history.body.data.history).toHaveLength(2);
  });

  it("keeps readiness private", async () => {
    await request(app).get("/api/v1/readiness").expect(401);
  });
});
