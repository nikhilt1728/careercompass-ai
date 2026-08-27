import mongoose from "mongoose";

const guidanceReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    analysis: { type: mongoose.Schema.Types.ObjectId, ref: "MatchAnalysis", required: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "JobDescription", required: true },
    scoringVersion: { type: String, required: true },
    generationVersion: { type: String, default: "guidance-v1" },
    mode: { type: String, enum: ["deterministic", "ai_augmented"], required: true },
    status: { type: String, enum: ["complete", "partial"], required: true },
    ai: {
      provider: { type: String, default: "" },
      status: { type: String, enum: ["complete", "unavailable", "failed"], required: true },
      model: { type: String, default: "" },
      safeErrorCode: { type: String, default: "" },
    },
    explanation: { type: String, maxlength: 5_000, required: true },
    priorities: { type: [mongoose.Schema.Types.Mixed], default: [] },
    resumeRecommendations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    projectRecommendations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    evidenceIds: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

guidanceReportSchema.index({ user: 1, analysis: 1 }, { unique: true });

export const GuidanceReport =
  mongoose.models.GuidanceReport ?? mongoose.model("GuidanceReport", guidanceReportSchema);
