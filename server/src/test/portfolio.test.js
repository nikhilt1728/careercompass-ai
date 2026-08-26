import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { LinkedAccount } from "../models/LinkedAccount.js";
import { Portfolio } from "../models/Portfolio.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { Skill } from "../models/Skill.js";
import { SkillEvidence } from "../models/SkillEvidence.js";
import { User } from "../models/User.js";
import { UserProfile } from "../models/UserProfile.js";

const app = createApp();

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") throw new Error("Portfolio tests refuse a non-test database.");
  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes(), UserProfile.syncIndexes(), LinkedAccount.syncIndexes(), RepositorySnapshot.syncIndexes(), Skill.syncIndexes(), SkillEvidence.syncIndexes(), Portfolio.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({}), UserProfile.deleteMany({}), LinkedAccount.deleteMany({}), RepositorySnapshot.deleteMany({}), Skill.deleteMany({}), SkillEvidence.deleteMany({}), Portfolio.deleteMany({})]);
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registeredAgent(email) {
  const agent = request.agent(app);
  const response = await agent.post("/api/v1/auth/register").send({ email, password: "SecurePass123" });
  return { agent, userId: response.body.data.user.id };
}

async function evidenceFixture(userId) {
  await UserProfile.create({
    user: userId,
    fullName: "Public Student",
    headline: "Backend engineering student",
    bio: "Builds evidence-backed systems.",
    location: "Hyderabad",
    visibility: { email: false, phone: false, location: true },
  });
  const skill = await Skill.findOneAndUpdate(
    { key: "node-js" },
    { key: "node-js", canonicalName: "Node.js", category: "framework", aliases: ["nodejs"] },
    { upsert: true, returnDocument: "after" },
  );
  const evidence = await SkillEvidence.create({ user: userId, skill: skill._id, sourceType: "manual", sourceLabel: "Owner project", excerpt: "Built an API", provenance: "owner_entered", strength: 3, confidence: 0.5, reviewState: "owner_confirmed", ownerOverride: true, generatedKey: "manual:test" });
  const account = await LinkedAccount.create({ user: userId, provider: "github", externalId: "1", handle: "public-student", source: "oauth" });
  const repository = await RepositorySnapshot.create({ user: userId, linkedAccount: account._id, repositoryId: "1", name: "career-api", fullName: "public-student/career-api", url: "https://github.com/public-student/career-api", description: "Evidence-backed career API" });
  return { evidence, repository };
}

function draft(editor, fixture) {
  return {
    slug: editor.portfolio.slug,
    theme: "blue",
    summary: "Selected public evidence only.",
    sectionOrder: ["skills", "projects", "coding", "certificates"],
    selectedSkillEvidence: [fixture.evidence._id.toString()],
    selectedRepositories: [fixture.repository._id.toString()],
    selectedCertificates: [],
    selectedResume: null,
    visibility: { showEmail: true, showPhone: false, showLocation: true, showLinks: false, showCodingStats: false, resumeDownload: false },
  };
}

describe("public portfolio boundary", () => {
  it("publishes only explicit selections with double-opt-in contact privacy", async () => {
    const owner = await registeredAgent("public@example.com");
    const fixture = await evidenceFixture(owner.userId);
    const editor = (await owner.agent.get("/api/v1/portfolio").expect(200)).body.data;
    await owner.agent.patch("/api/v1/portfolio").send(draft(editor, fixture)).expect(200);
    await owner.agent.post("/api/v1/portfolio/publish").expect(200);

    const response = await request(app).get(`/api/v1/public/${editor.portfolio.slug}`).expect(200);
    expect(response.body.data.portfolio).toMatchObject({
      theme: "blue",
      profile: { fullName: "Public Student", location: "Hyderabad", email: "" },
      skills: [{ name: "Node.js", sourceLabel: "Owner project" }],
      repositories: [{ name: "career-api" }],
      certificates: [],
      coding: [],
      resumeDownload: false,
    });
  });

  it("rejects another user's selections and unpublishes immediately", async () => {
    const owner = await registeredAgent("portfolio-owner@example.com");
    const other = await registeredAgent("portfolio-other@example.com");
    const fixture = await evidenceFixture(owner.userId);
    await evidenceFixture(other.userId);
    const otherEditor = (await other.agent.get("/api/v1/portfolio").expect(200)).body.data;
    await other.agent.patch("/api/v1/portfolio").send(draft(otherEditor, fixture)).expect(400);

    const ownerEditor = (await owner.agent.get("/api/v1/portfolio").expect(200)).body.data;
    await owner.agent.patch("/api/v1/portfolio").send(draft(ownerEditor, fixture)).expect(200);
    await owner.agent.post("/api/v1/portfolio/publish").expect(200);
    await owner.agent.post("/api/v1/portfolio/unpublish").expect(200);
    await request(app).get(`/api/v1/public/${ownerEditor.portfolio.slug}`).expect(404);
  });
});
