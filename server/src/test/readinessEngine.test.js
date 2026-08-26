import { describe, expect, it } from "vitest";
import { calculateReadiness, readinessWeights } from "../scoring/readinessEngine.js";

const evaluatedAt = "2026-08-26T00:00:00.000Z";

function fullInputs() {
  const categories = ["language", "framework", "database", "cloud_devops", "practice", "computer_science"];
  const evidence = Array.from({ length: 10 }, (_, index) => ({
    id: `e${index}`,
    skillName: `Skill ${index}`,
    category: categories[index % categories.length],
    sourceType: "github",
    strength: 5,
    confidence: 1,
    reviewState: "owner_confirmed",
    observedAt: evaluatedAt,
  }));
  for (let index = 0; index < 5; index += 1) {
    evidence.push({ ...evidence[index], id: `resume-${index}`, sourceType: "resume" });
  }
  const sectionText = "Education Experience Projects Skills Achievements Certifications ";
  return {
    evaluatedAt,
    codingProfiles: [{ provider: "codeforces", provenance: "codeforces_api", rating: 2000, solvedTotal: 200, solvedByDifficulty: { easy: 0, medium: 100, hard: 0, unrated: 0 }, contests: 20, recentSolvedAt: evaluatedAt }],
    repositories: [1, 2, 3].map((value) => ({ id: `r${value}`, name: `project-${value}`, description: "A documented production project", topics: ["api", "security", "testing"], languages: ["JavaScript", "HTML", "CSS"], pushedAt: evaluatedAt, fork: false, archived: false })),
    evidence,
    resumes: [{ id: "resume", version: 1, extractedText: sectionText.repeat(80), confirmedAt: evaluatedAt }],
    profileCompletion: 100,
    roadmaps: [{ id: "roadmap", tasks: [{ status: "completed" }, { status: "completed" }] }],
  };
}

describe("readiness-v1 engine", () => {
  it("uses the specification weights and reaches the upper boundary", () => {
    expect(Object.values(readinessWeights).reduce((sum, value) => sum + value, 0)).toBe(100);
    const result = calculateReadiness(fullInputs());
    expect(result.scoringVersion).toBe("readiness-v1");
    expect(result.overallScore).toBe(100);
    expect(result.overallConfidence).toBe(0.94);
  });

  it("reports missing evidence separately at the lower boundary", () => {
    const result = calculateReadiness({ evaluatedAt, codingProfiles: [], repositories: [], evidence: [], resumes: [], profileCompletion: 0, roadmaps: [] });
    expect(result.overallScore).toBe(0);
    expect(result.overallConfidence).toBe(0);
    expect(result.missingDataFlags).toEqual(Object.keys(readinessWeights));
    expect(result.categories.projectQualityAndDepth.weaknesses[0]).toContain("Fewer than three");
  });

  it("excludes rejected skills and is reproducible for the same snapshot", () => {
    const data = fullInputs();
    data.evidence = data.evidence.map((item) => ({ ...item, reviewState: "owner_rejected" }));
    const first = calculateReadiness(data);
    const second = calculateReadiness(data);
    expect(second).toEqual(first);
    expect(first.categories.technicalSkillCoverage.score).toBe(0);
    expect(first.categories.technicalSkillCoverage.missingData).toBe(true);
  });
});
