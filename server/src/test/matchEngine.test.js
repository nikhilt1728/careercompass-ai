import { describe, expect, it } from "vitest";
import { calculateMatch, evidenceQuality, matchWeights } from "../scoring/matchEngine.js";

const evaluatedAt = "2026-08-26T00:00:00.000Z";

function inputs(overrides = {}) {
  return {
    evaluatedAt,
    job: {
      title: "Backend Engineer",
      company: "Example",
      requiredSkills: ["JavaScript"],
      preferredSkills: ["React"],
      responsibilities: ["Build secure services"],
      experienceYears: null,
      education: "",
      certifications: [],
      domainKeywords: [],
    },
    evidence: [
      { id: "required", skillName: "JavaScript", sourceType: "manual", sourceLabel: "Owner evidence", strength: 5, confidence: 1, observedAt: evaluatedAt, reviewState: "owner_confirmed" },
      { id: "preferred", skillName: "React", sourceType: "manual", sourceLabel: "Owner evidence", strength: 5, confidence: 1, observedAt: evaluatedAt, reviewState: "owner_confirmed" },
      { id: "project-required", skillName: "JavaScript", sourceType: "github", sourceLabel: "owner/api", strength: 5, confidence: 1, observedAt: evaluatedAt, reviewState: "system_extracted" },
      { id: "project-preferred", skillName: "React", sourceType: "github", sourceLabel: "owner/web", strength: 5, confidence: 1, observedAt: evaluatedAt, reviewState: "system_extracted" },
      { id: "resume-required", skillName: "JavaScript", sourceType: "resume", sourceLabel: "Resume v1", strength: 5, confidence: 1, observedAt: evaluatedAt, reviewState: "owner_confirmed" },
    ],
    repositories: [{ id: "repo", name: "secure-services", description: "Build secure services", topics: ["backend"], languages: ["JavaScript"] }],
    codingProfiles: [{ provider: "codeforces", solvedTotal: 200, contests: 20, recentSolvedAt: evaluatedAt }],
    profile: { education: [] },
    resumes: [{ id: "resume", version: 1, extractedText: "Build secure services using JavaScript.", confirmedAt: evaluatedAt }],
    certificates: [],
    ...overrides,
  };
}

describe("job-match-v1 engine", () => {
  it("uses the specification weights and reaches the upper boundary", () => {
    expect(Object.values(matchWeights).reduce((sum, value) => sum + value, 0)).toBe(100);
    const result = calculateMatch(inputs());
    expect(result.overallScore).toBe(100);
    expect(result.scoringVersion).toBe("job-match-v1");
    expect(result.categories.requiredTechnicalSkills).toMatchObject({ score: 100, weight: 35, contribution: 35 });
  });

  it("reports insufficient evidence instead of inventing a zero-score explanation", () => {
    const result = calculateMatch(inputs({ evidence: [], repositories: [], codingProfiles: [], resumes: [] }));
    expect(result.overallScore).toBe(10);
    expect(result.skillComparison).toMatchObject({ missingRequired: ["JavaScript"], missingPreferred: ["React"] });
    expect(result.missingDataFlags).toEqual(expect.arrayContaining(["projectRelevance", "experienceRelevance", "codingProfileEvidence"]));
    expect(result.categories.educationAndCertifications.score).toBe(100);
    expect(result.categories.educationAndCertifications.note).toContain("neutral");
  });

  it("excludes rejected evidence and produces identical output for identical snapshots", () => {
    const rejected = inputs();
    rejected.evidence = rejected.evidence.map((item) => ({ ...item, reviewState: "owner_rejected" }));
    const first = calculateMatch(rejected);
    const second = calculateMatch(rejected);
    expect(second).toEqual(first);
    expect(first.evidenceUsed).toEqual([]);
  });

  it("applies explicit recency boundary factors", () => {
    const base = { strength: 5, confidence: 1 };
    expect(evidenceQuality({ ...base, observedAt: "2026-02-27T00:00:00.000Z" }, new Date(evaluatedAt))).toBe(100);
    expect(evidenceQuality({ ...base, observedAt: "2025-08-26T00:00:00.000Z" }, new Date(evaluatedAt))).toBe(90);
    expect(evidenceQuality({ ...base, observedAt: null }, new Date(evaluatedAt))).toBe(75);
  });
});
