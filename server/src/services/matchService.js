import { Certificate } from "../models/Certificate.js";
import { CodingProfileSnapshot } from "../models/CodingProfileSnapshot.js";
import { JobDescription } from "../models/JobDescription.js";
import { MatchAnalysis } from "../models/MatchAnalysis.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { Resume } from "../models/Resume.js";
import { SkillEvidence } from "../models/SkillEvidence.js";
import { UserProfile } from "../models/UserProfile.js";
import { calculateMatch } from "../scoring/matchEngine.js";
import { ApiError } from "../utils/ApiError.js";
import { parseJobDescription } from "./jobParser.js";

async function ownedJob(userId, jobId) {
  const job = await JobDescription.findOne({ _id: jobId, user: userId });
  if (!job) throw new ApiError(404, "JOB_NOT_FOUND", "Job description was not found.");
  return job;
}

function jobFields(input) {
  return {
    title: input.title,
    company: input.company,
    location: input.location,
    sourceText: input.sourceText,
    requirements: parseJobDescription(input),
    status: input.confirmed ? "ready" : "review_required",
    confirmedAt: input.confirmed ? new Date() : null,
    parserVersion: "jd-parser-v1",
  };
}

async function analysisInputs(userId, job, evaluatedAt) {
  const [evidence, repositories, codingProfiles, profile, resumes, certificates] = await Promise.all([
    SkillEvidence.find({ user: userId }).populate("skill"),
    RepositorySnapshot.find({ user: userId }),
    CodingProfileSnapshot.find({ user: userId }),
    UserProfile.findOne({ user: userId }),
    Resume.find({ user: userId, status: "confirmed" }),
    Certificate.find({ user: userId, status: "confirmed" }),
  ]);
  return {
    evaluatedAt,
    job: {
      title: job.title,
      company: job.company,
      ...job.toObject().requirements,
    },
    evidence: evidence.map((item) => ({
      id: item._id.toString(),
      skillName: item.skill.canonicalName,
      sourceType: item.sourceType,
      sourceLabel: item.sourceLabel,
      strength: item.strength,
      confidence: item.confidence,
      observedAt: item.observedAt,
      reviewState: item.reviewState,
    })),
    repositories: repositories.map((item) => ({
      id: item._id.toString(),
      name: item.name,
      description: item.description,
      topics: item.topics,
      languages: [...item.languages.keys()],
      pushedAt: item.pushedAt,
    })),
    codingProfiles: codingProfiles.map((item) => ({
      provider: item.provider,
      solvedTotal: item.solvedTotal,
      contests: item.contests,
      recentSolvedAt: item.recentSolvedAt,
    })),
    profile: {
      education: (profile?.education ?? []).map((item) => ({ degree: item.degree, fieldOfStudy: item.fieldOfStudy })),
    },
    resumes: resumes.map((item) => ({ id: item._id.toString(), version: item.version, extractedText: item.extractedText, confirmedAt: item.confirmedAt })),
    certificates: certificates.map((item) => ({ id: item._id.toString(), title: item.title, issuer: item.issuer, issueDate: item.issueDate })),
  };
}

export const matchService = {
  async createJob(userId, input) {
    return JobDescription.create({ user: userId, ...jobFields(input) });
  },

  async updateJob(userId, jobId, input) {
    const job = await ownedJob(userId, jobId);
    Object.assign(job, jobFields(input));
    await job.save();
    return job;
  },

  async listJobs(userId) {
    const jobs = await JobDescription.find({ user: userId }).sort({ updatedAt: -1 });
    const analyses = await MatchAnalysis.find({ user: userId }).sort({ createdAt: -1 });
    return jobs.map((job) => ({
      ...job.toObject(),
      latestAnalysis: analyses.find((analysis) => analysis.job.toString() === job._id.toString()) ?? null,
      analysisCount: analyses.filter((analysis) => analysis.job.toString() === job._id.toString()).length,
    }));
  },

  async getJob(userId, jobId) {
    const job = await ownedJob(userId, jobId);
    const analyses = await MatchAnalysis.find({ user: userId, job: jobId }).sort({ createdAt: -1 });
    return { job, analyses };
  },

  async deleteJob(userId, jobId) {
    const job = await ownedJob(userId, jobId);
    await Promise.all([job.deleteOne(), MatchAnalysis.deleteMany({ user: userId, job: jobId })]);
  },

  async analyze(userId, jobId) {
    const job = await ownedJob(userId, jobId);
    if (job.status !== "ready") {
      throw new ApiError(409, "JOB_REVIEW_REQUIRED", "Review and confirm the parsed job requirements before analysis.");
    }
    const evaluatedAt = new Date();
    const inputs = await analysisInputs(userId, job, evaluatedAt);
    const result = calculateMatch(inputs);
    return MatchAnalysis.create({
      user: userId,
      job: job._id,
      ...result,
      inputSnapshot: inputs,
    });
  },

  async getAnalysis(userId, analysisId) {
    const analysis = await MatchAnalysis.findOne({ _id: analysisId, user: userId });
    if (!analysis) throw new ApiError(404, "MATCH_NOT_FOUND", "Match analysis was not found.");
    return analysis;
  },
};
