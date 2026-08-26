import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { Resume } from "../models/Resume.js";
import { Skill } from "../models/Skill.js";
import { SkillEvidence } from "../models/SkillEvidence.js";
import { User } from "../models/User.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") throw new Error("Skill tests refuse a non-test database.");
  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes(), Resume.syncIndexes(), Skill.syncIndexes(), SkillEvidence.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({}), Resume.deleteMany({}), Skill.deleteMany({}), SkillEvidence.deleteMany({})]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registeredAgent(email = "skills@example.com") {
  const agent = request.agent(app);
  const response = await agent.post("/api/v1/auth/register").send({ email, password: "SecurePass123" });
  return { agent, userId: response.body.data.user.id };
}

async function confirmedResume(userId) {
  return Resume.create({
    user: userId,
    originalName: "resume.docx",
    storageKey: `${userId}/resumes/test.docx`,
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    size: 100,
    sha256: "a".repeat(64),
    status: "confirmed",
    extractedText: "Built React applications with JavaScript, Node.js, Express, MongoDB, REST APIs, and integration testing.",
    extraction: { method: "docx_mammoth", extractedAt: new Date(), warnings: [] },
    confirmedAt: new Date("2026-08-20"),
  });
}

describe("skill evidence API", () => {
  it("extracts versioned evidence only from an eligible confirmed source", async () => {
    const { agent, userId } = await registeredAgent();
    await confirmedResume(userId);
    const response = await agent.post("/api/v1/skills/refresh").expect(202);
    const names = response.body.data.evidence.map((item) => item.skill.canonicalName);
    expect(names).toEqual(expect.arrayContaining(["React", "JavaScript", "Node.js", "Express", "MongoDB", "REST APIs", "Testing"]));
    expect(response.body.data.evidence[0]).toMatchObject({
      sourceType: "resume",
      provenance: "owner_confirmed_parser_text",
      confidence: 0.7,
      reviewState: "system_extracted",
      taxonomyVersion: "skills-v1",
    });
  });

  it("refreshes idempotently and preserves an owner correction", async () => {
    const { agent, userId } = await registeredAgent();
    await confirmedResume(userId);
    const first = await agent.post("/api/v1/skills/refresh").expect(202);
    const javascript = first.body.data.evidence.find((item) => item.skill.canonicalName === "JavaScript");
    await agent.patch(`/api/v1/skills/evidence/${javascript._id}`).send({
      skillName: "TypeScript",
      reviewState: "owner_confirmed",
      strength: 4,
      ownerNote: "The project was migrated to TypeScript.",
    }).expect(200);
    const second = await agent.post("/api/v1/skills/refresh").expect(202);
    expect(second.body.data.evidence).toHaveLength(first.body.data.evidence.length);
    const corrected = second.body.data.evidence.find((item) => item._id === javascript._id);
    expect(corrected).toMatchObject({
      skill: { canonicalName: "TypeScript" },
      strength: 4,
      ownerOverride: true,
      ownerNote: "The project was migrated to TypeScript.",
    });
  });

  it("labels manual evidence and rejects names outside the taxonomy", async () => {
    const { agent } = await registeredAgent();
    const created = await agent.post("/api/v1/skills/evidence").send({
      skillName: "Docker",
      sourceLabel: "Container lab",
      excerpt: "Built and ran a multi-container development environment.",
      ownerNote: "Course exercise",
      strength: 2,
      observedAt: "",
    }).expect(201);
    expect(created.body.data.evidence).toMatchObject({
      sourceType: "manual",
      provenance: "owner_entered",
      confidence: 0.5,
      reviewState: "owner_confirmed",
    });

    const invalid = await agent.post("/api/v1/skills/evidence").send({
      skillName: "Imaginary Framework",
      sourceLabel: "Claim",
      excerpt: "",
      ownerNote: "",
      strength: 1,
      observedAt: "",
    }).expect(400);
    expect(invalid.body.error).toBe("UNKNOWN_SKILL");
  });

  it("enforces evidence ownership for review", async () => {
    const owner = await registeredAgent("skill-owner@example.com");
    const other = await registeredAgent("skill-other@example.com");
    const created = await owner.agent.post("/api/v1/skills/evidence").send({
      skillName: "Git",
      sourceLabel: "Project history",
      excerpt: "Used feature branches.",
      ownerNote: "",
      strength: 2,
      observedAt: "",
    }).expect(201);
    await other.agent.patch(`/api/v1/skills/evidence/${created.body.data.evidence._id}`).send({
      reviewState: "owner_rejected",
      strength: 1,
      ownerNote: "",
    }).expect(404);
  });
});
