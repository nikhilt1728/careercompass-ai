import { CodingProfileSnapshot } from "../models/CodingProfileSnapshot.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { ReadinessSnapshot } from "../models/ReadinessSnapshot.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { Resume } from "../models/Resume.js";
import { SkillEvidence } from "../models/SkillEvidence.js";
import { UserProfile } from "../models/UserProfile.js";
import { calculateReadiness } from "../scoring/readinessEngine.js";

async function inputSnapshot(userId, evaluatedAt) {
  const [codingProfiles, repositories, evidence, resumes, profile, roadmaps] = await Promise.all([
    CodingProfileSnapshot.find({ user: userId }),
    RepositorySnapshot.find({ user: userId }),
    SkillEvidence.find({ user: userId }).populate("skill"),
    Resume.find({ user: userId, status: "confirmed" }),
    UserProfile.findOne({ user: userId }),
    LearningRoadmap.find({ user: userId }),
  ]);
  return {
    evaluatedAt,
    codingProfiles: codingProfiles.map((item) => ({ provider: item.provider, provenance: item.provenance, rating: item.rating, solvedTotal: item.solvedTotal, solvedByDifficulty: item.solvedByDifficulty?.toObject?.() ?? item.solvedByDifficulty, contests: item.contests, recentSolvedAt: item.recentSolvedAt })),
    repositories: repositories.map((item) => ({ id: item._id.toString(), name: item.name, description: item.description, topics: item.topics, languages: [...item.languages.keys()], pushedAt: item.pushedAt, fork: item.fork, archived: item.archived })),
    evidence: evidence.map((item) => ({ id: item._id.toString(), skillName: item.skill.canonicalName, category: item.skill.category, sourceType: item.sourceType, strength: item.strength, confidence: item.confidence, reviewState: item.reviewState, observedAt: item.observedAt })),
    resumes: resumes.map((item) => ({ id: item._id.toString(), version: item.version, extractedText: item.extractedText, confirmedAt: item.confirmedAt })),
    profileCompletion: profile?.completion?.percentage ?? 0,
    roadmaps: roadmaps.map((roadmap) => ({ id: roadmap._id.toString(), tasks: roadmap.phases.flatMap((phase) => phase.tasks).map((task) => ({ status: task.status, completedAt: task.completedAt })) })),
  };
}

export const readinessService = {
  async calculate(userId) {
    const evaluatedAt = new Date();
    const inputs = await inputSnapshot(userId, evaluatedAt);
    const result = calculateReadiness(inputs);
    return ReadinessSnapshot.create({ user: userId, ...result, inputSnapshot: inputs });
  },

  async get(userId) {
    const history = await ReadinessSnapshot.find({ user: userId }).sort({ evaluatedAt: -1 }).limit(50);
    return { latest: history[0] ?? null, history };
  },
};
