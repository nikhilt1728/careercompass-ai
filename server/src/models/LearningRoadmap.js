import mongoose from "mongoose";

const roadmapTaskSchema = new mongoose.Schema(
  {
    skill: { type: String, maxlength: 120, required: true },
    reason: { type: String, maxlength: 1_000, required: true },
    currentEvidence: { type: String, maxlength: 1_000, required: true },
    targetOutcome: { type: String, maxlength: 1_000, required: true },
    prerequisites: { type: [String], default: [] },
    practicalTask: { type: String, maxlength: 1_000, required: true },
    projectMilestone: { type: String, maxlength: 1_000, default: "" },
    estimatedHours: { type: Number, min: 1, max: 500, required: true },
    targetDate: { type: Date, required: true },
    status: { type: String, enum: ["not_started", "in_progress", "completed", "skipped"], default: "not_started" },
    completedAt: { type: Date, default: null },
    expectedImpact: { type: String, maxlength: 500, required: true },
  },
  { _id: true, versionKey: false },
);

const roadmapPhaseSchema = new mongoose.Schema(
  {
    order: { type: Number, min: 1, max: 5, required: true },
    title: { type: String, maxlength: 200, required: true },
    focus: { type: String, maxlength: 500, required: true },
    tasks: { type: [roadmapTaskSchema], default: [] },
  },
  { _id: true, versionKey: false },
);

const learningRoadmapSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    analysis: { type: mongoose.Schema.Types.ObjectId, ref: "MatchAnalysis", required: true, index: true },
    guidanceReport: { type: mongoose.Schema.Types.ObjectId, ref: "GuidanceReport", required: true },
    generationVersion: { type: String, default: "roadmap-v1" },
    weeklyLearningHours: { type: Number, min: 1, max: 80, required: true },
    phases: { type: [roadmapPhaseSchema], required: true },
  },
  { timestamps: true, versionKey: false },
);

learningRoadmapSchema.index({ user: 1, analysis: 1 }, { unique: true });

export const LearningRoadmap =
  mongoose.models.LearningRoadmap ?? mongoose.model("LearningRoadmap", learningRoadmapSchema);
