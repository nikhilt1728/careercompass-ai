import { GuidanceReport } from "../models/GuidanceReport.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { MatchAnalysis } from "../models/MatchAnalysis.js";
import { UserProfile } from "../models/UserProfile.js";
import { geminiAdapter } from "../integrations/geminiAdapter.js";
import { ApiError } from "../utils/ApiError.js";
import { canonicalizeSkillNames } from "./jobParser.js";

const guidanceVersion = "guidance-v1";

async function ownedAnalysis(userId, analysisId) {
  const analysis = await MatchAnalysis.findOne({ _id: analysisId, user: userId });
  if (!analysis) throw new ApiError(404, "MATCH_NOT_FOUND", "Match analysis was not found.");
  return analysis;
}

function evidenceFor(analysis, skill) {
  return analysis.evidenceUsed.filter((item) => item.skillName === skill);
}

function priorities(analysis) {
  return [
    ...analysis.skillComparison.missingRequired.map((skill) => ({ skill, priority: "high", gapType: "missing_required", reason: "The job marks this as required and the analysis found no accepted evidence." })),
    ...analysis.skillComparison.partial.map((skill) => ({ skill, priority: "medium", gapType: "partial", reason: "Evidence exists but its strength, confidence, or recency is below the full-match threshold." })),
    ...analysis.skillComparison.missingPreferred.map((skill) => ({ skill, priority: "low", gapType: "missing_preferred", reason: "This is a preferred requirement and can be addressed after required gaps." })),
  ];
}

function deterministicResumeRecommendations(analysis, items) {
  if (!items.length) {
    return [{
      problem: "The analysis found no missing or partial technical requirement.",
      reason: "Resume changes should strengthen provenance and clarity rather than add unsupported keywords.",
      evidenceIds: analysis.evidenceUsed.map((item) => item.evidenceId).slice(0, 10),
      priority: "low",
      action: "Review each relevant bullet and link it to an existing project, responsibility, or measurable result you can verify.",
      example: "Built [feature] using [supported technology] to achieve [verified result].",
    }];
  }
  return items.slice(0, 8).map((item) => ({
    problem: `${item.skill} has ${item.gapType === "partial" ? "partial" : "no"} accepted evidence for this job.`,
    reason: item.reason,
    evidenceIds: evidenceFor(analysis, item.skill).map((evidence) => evidence.evidenceId),
    priority: item.priority,
    action: `Do not add ${item.skill} as a claim unless you can link it to real work. If you have relevant experience, describe the concrete task and attach its existing evidence; otherwise complete the roadmap task first.`,
    example: `Implemented [real feature] with ${item.skill} and verified it using [real test or artifact].`,
  }));
}

function deterministicProjectRecommendations(jobTitle, items, analysis) {
  const gaps = items.filter((item) => item.priority !== "low").slice(0, 3);
  if (!gaps.length) return [];
  return gaps.map((item) => ({
    title: `${item.skill} evidence project for ${jobTitle}`,
    problem: `Create credible, reviewable evidence for the ${item.skill} requirement through a non-trivial working system.`,
    users: ["A clearly defined user group affected by the selected real problem"],
    features: ["A complete primary workflow with validation", "Authentication, ownership, errors, and observable operations", "Automated tests and deployment documentation"],
    technicalChallenges: [`Apply ${item.skill} to a core behavior rather than a decorative demo`, "Design data boundaries and failure recovery"],
    architecture: "Use the smallest architecture that proves the requirement with a real API, persisted state, testable services, and documented tradeoffs.",
    technologies: [item.skill],
    demonstratedSkills: [item.skill],
    difficulty: item.priority === "high" ? "advanced" : "intermediate",
    milestones: ["Define users, problem, evidence criteria, and acceptance tests", "Implement the core workflow and failure paths", "Add tests, deployment, README, and an evidence-linked demo"],
    jobFitRationale: `The deterministic analysis identifies ${item.skill} as ${item.gapType.replace("_", " ")}; this project is intended to produce inspectable evidence, not a résumé-only keyword.`,
    evidenceIds: evidenceFor(analysis, item.skill).map((evidence) => evidence.evidenceId),
  }));
}

function addTargetDate(start, cumulativeHours, weeklyHours) {
  const date = new Date(start);
  date.setUTCDate(date.getUTCDate() + Math.max(1, Math.ceil(cumulativeHours / weeklyHours)) * 7);
  return date;
}

function roadmapPhases(analysis, report, weeklyHours, generatedAt) {
  let cumulativeHours = 0;
  const makeTask = (skill, reason, hours, practicalTask, projectMilestone, expectedImpact, prerequisites = []) => {
    cumulativeHours += hours;
    const current = evidenceFor(analysis, skill);
    return {
      skill,
      reason,
      currentEvidence: current.length ? current.map((item) => `${item.sourceType}: ${item.sourceLabel}`).join("; ") : "Insufficient accepted evidence.",
      targetOutcome: `Produce owner-reviewable evidence that demonstrates ${skill} in a real task.`,
      prerequisites,
      practicalTask,
      projectMilestone,
      estimatedHours: hours,
      targetDate: addTargetDate(generatedAt, cumulativeHours, weeklyHours),
      status: "not_started",
      completedAt: null,
      expectedImpact,
    };
  };
  const high = report.priorities.filter((item) => item.priority === "high");
  const partial = report.priorities.filter((item) => item.gapType === "partial");
  const preferred = report.priorities.filter((item) => item.priority === "low");
  return [
    {
      order: 1,
      title: "Immediate resume and evidence improvements",
      focus: "Correct evidence gaps before adding new claims.",
      tasks: high.slice(0, 4).map((item) => makeTask(item.skill, item.reason, 2, `Audit existing work for truthful ${item.skill} evidence; link a repository, resume section, or owner note if one exists.`, "Document the evidence acceptance criteria.", "May improve technical coverage only after evidence is accepted.")),
    },
    {
      order: 2,
      title: "Core missing skills and prerequisites",
      focus: "Learn required skills through practical, verifiable work.",
      tasks: [...high, ...partial].slice(0, 6).map((item) => makeTask(item.skill, item.reason, item.priority === "high" ? 12 : 8, `Complete a focused implementation exercise for ${item.skill} with tests and a short design note.`, `Commit a working ${item.skill} vertical slice.`, "Can strengthen required-skill and experience evidence after review.")),
    },
    {
      order: 3,
      title: "Project implementation or strengthening",
      focus: "Turn priority gaps into inspectable project evidence.",
      tasks: report.projectRecommendations.slice(0, 3).map((project) => makeTask(project.demonstratedSkills[0] ?? project.title, project.jobFitRationale, 24, `Implement ${project.title} for the stated users and problem.`, project.milestones.join("; "), "Can strengthen project relevance and related technical evidence.", project.demonstratedSkills.slice(1))),
    },
    {
      order: 4,
      title: "Interview preparation and role-specific practice",
      focus: "Practice explaining evidence and solving role-relevant problems.",
      tasks: [makeTask("Interview practice", `Prepare for ${analysis.inputSnapshot.job.title} interviews using only claims supported by the evidence snapshot.`, 12, "Complete timed problem-solving sessions and prepare concise evidence-backed project explanations.", "Record a mock interview and review weak explanations.", "Can improve later coding-activity and learning-consistency evidence.")],
    },
    {
      order: 5,
      title: "Optional advanced skills",
      focus: "Address preferred requirements after required gaps.",
      tasks: preferred.slice(0, 4).map((item) => makeTask(item.skill, item.reason, 8, `Build a small extension that applies ${item.skill} to an existing project.`, `Add and test one production-relevant ${item.skill} feature.`, "May strengthen preferred-skill coverage.")),
    },
  ];
}

function preserveRoadmapProgress(phases, existing) {
  if (!existing) return phases;
  const progress = new Map();
  for (const phase of existing.phases) {
    for (const task of phase.tasks) {
      progress.set(`${phase.order}:${task.skill}`, { status: task.status, completedAt: task.completedAt });
    }
  }
  return phases.map((phase) => ({
    ...phase,
    tasks: phase.tasks.map((task) => ({ ...task, ...(progress.get(`${phase.order}:${task.skill}`) ?? {}) })),
  }));
}

function validateAiGuidance(output, analysis) {
  const evidenceIds = new Set(analysis.evidenceUsed.map((item) => item.evidenceId));
  const allowedSkills = new Set([
    ...analysis.skillComparison.matching,
    ...analysis.skillComparison.partial,
    ...analysis.skillComparison.missingRequired,
    ...analysis.skillComparison.missingPreferred,
  ]);
  const recommendations = [...output.resumeRecommendations, ...output.projectRecommendations];
  if (recommendations.some((item) => item.evidenceIds.some((id) => !evidenceIds.has(id)))) return false;
  if (output.projectRecommendations.some((item) => item.demonstratedSkills.some((skill) => !allowedSkills.has(skill)))) return false;
  if (output.resumeRecommendations.some((item) => /\b\d+(?:\.\d+)?[%x]\b/i.test(item.example))) return false;
  return true;
}

function aiContext(analysis, report) {
  return {
    immutableScore: analysis.overallScore,
    scoringVersion: analysis.scoringVersion,
    job: { title: analysis.inputSnapshot.job.title, company: analysis.inputSnapshot.job.company },
    categories: Object.fromEntries(Object.entries(analysis.categories).map(([key, value]) => [key, { score: value.score, note: value.note, missingData: value.missingData }])),
    skillComparison: analysis.skillComparison,
    priorities: report.priorities,
    eligibleEvidence: analysis.evidenceUsed.map((item) => ({ id: item.evidenceId, skillName: item.skillName, sourceType: item.sourceType, sourceLabel: item.sourceLabel, quality: item.quality })),
  };
}

export function createGuidanceService(ai = geminiAdapter) {
  return {
    async generate(userId, analysisId) {
      const analysis = await ownedAnalysis(userId, analysisId);
      const job = await JobDescription.findOne({ _id: analysis.job, user: userId });
      const profile = await UserProfile.findOne({ user: userId });
      const items = priorities(analysis);
      const base = {
        priorities: items,
        explanation: analysis.explanation,
        resumeRecommendations: deterministicResumeRecommendations(analysis, items),
        projectRecommendations: deterministicProjectRecommendations(job?.title ?? "target role", items, analysis),
      };
      let output = base;
      let aiState = { provider: ai.provider ?? "", status: "unavailable", model: ai.model ?? "", safeErrorCode: "AI_NOT_CONFIGURED" };
      let mode = "deterministic";
      let status = "complete";
      if (ai.isConfigured()) {
        try {
          const enhanced = await ai.generateGuidance(aiContext(analysis, base));
          if (!validateAiGuidance(enhanced, analysis)) throw new Error("ungrounded output");
          output = { ...base, ...enhanced };
          aiState = { provider: ai.provider ?? "", status: "complete", model: ai.model, safeErrorCode: "" };
          mode = "ai_augmented";
        } catch (error) {
          aiState = { provider: ai.provider ?? "", status: "failed", model: ai.model ?? "", safeErrorCode: error.code ?? "AI_INVALID_OUTPUT" };
          status = "partial";
        }
      }
      const report = await GuidanceReport.findOneAndUpdate(
        { user: userId, analysis: analysis._id },
        {
          user: userId,
          analysis: analysis._id,
          job: analysis.job,
          scoringVersion: analysis.scoringVersion,
          generationVersion: guidanceVersion,
          mode,
          status,
          ai: aiState,
          ...output,
          evidenceIds: analysis.evidenceUsed.map((item) => item.evidenceId),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      const weeklyHours = Math.max(1, profile?.preferences?.weeklyLearningHours ?? 5);
      const generatedAt = new Date();
      const existingRoadmap = await LearningRoadmap.findOne({ user: userId, analysis: analysis._id });
      const phases = preserveRoadmapProgress(
        roadmapPhases(analysis, report, weeklyHours, generatedAt),
        existingRoadmap,
      );
      const roadmap = await LearningRoadmap.findOneAndUpdate(
        { user: userId, analysis: analysis._id },
        {
          user: userId,
          analysis: analysis._id,
          guidanceReport: report._id,
          generationVersion: "roadmap-v1",
          weeklyLearningHours: weeklyHours,
          phases,
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      return { report, roadmap };
    },

    async overview(userId) {
      const [analyses, reports, roadmaps] = await Promise.all([
        MatchAnalysis.find({ user: userId }).sort({ createdAt: -1 }).limit(20).populate("job", "title company"),
        GuidanceReport.find({ user: userId }).sort({ updatedAt: -1 }),
        LearningRoadmap.find({ user: userId }).sort({ updatedAt: -1 }),
      ]);
      return { aiConfigured: ai.isConfigured(), aiProvider: ai.provider ?? "", aiModel: ai.model ?? "", analyses, reports, roadmaps };
    },

    async updateTask(userId, roadmapId, taskId, status) {
      const roadmap = await LearningRoadmap.findOne({ _id: roadmapId, user: userId });
      if (!roadmap) throw new ApiError(404, "ROADMAP_NOT_FOUND", "Learning roadmap was not found.");
      const task = roadmap.phases.flatMap((phase) => phase.tasks).find((item) => item._id.toString() === taskId);
      if (!task) throw new ApiError(404, "ROADMAP_TASK_NOT_FOUND", "Roadmap task was not found.");
      task.status = status;
      task.completedAt = status === "completed" ? new Date() : null;
      await roadmap.save();
      return roadmap;
    },

    async extractJob(userId, jobId) {
      const job = await JobDescription.findOne({ _id: jobId, user: userId });
      if (!job) throw new ApiError(404, "JOB_NOT_FOUND", "Job description was not found.");
      if (!ai.isConfigured()) throw new ApiError(503, "AI_NOT_CONFIGURED", "AI extraction is not configured. The deterministic draft remains available.");
      let extracted;
      try {
        extracted = await ai.extractJob(job.sourceText);
      } catch (error) {
        throw new ApiError(502, error.code ?? "AI_UNAVAILABLE", error.message);
      }
      const requiredSkills = canonicalizeSkillNames(extracted.requiredSkills);
      const preferredSkills = canonicalizeSkillNames(extracted.preferredSkills).filter((skill) => !requiredSkills.includes(skill));
      const dropped = [...extracted.requiredSkills, ...extracted.preferredSkills].filter((skill) => !canonicalizeSkillNames([skill]).length);
      job.requirements = { ...extracted, requiredSkills, preferredSkills };
      job.status = "review_required";
      job.confirmedAt = null;
      job.parserVersion = "jd-ai-draft-v1";
      job.extraction = {
        mode: "ai_draft",
        provider: ai.provider ?? "",
        model: ai.model,
        warnings: dropped.length ? [`Unrecognized skills omitted: ${dropped.join(", ")}`] : [],
      };
      await job.save();
      return job;
    },
  };
}

export const guidanceService = createGuidanceService();
