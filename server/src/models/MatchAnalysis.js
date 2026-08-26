import mongoose from "mongoose";

const matchAnalysisSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "JobDescription", required: true, index: true },
    scoringVersion: { type: String, required: true },
    evaluatedAt: { type: Date, required: true },
    overallScore: { type: Number, min: 0, max: 100, required: true },
    categories: { type: mongoose.Schema.Types.Mixed, required: true },
    skillComparison: { type: mongoose.Schema.Types.Mixed, required: true },
    evidenceUsed: { type: [mongoose.Schema.Types.Mixed], default: [] },
    missingDataFlags: { type: [String], default: [] },
    explanation: { type: String, maxlength: 4_000, required: true },
    inputSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, versionKey: false },
);

matchAnalysisSchema.index({ user: 1, job: 1, createdAt: -1 });

export const MatchAnalysis =
  mongoose.models.MatchAnalysis ?? mongoose.model("MatchAnalysis", matchAnalysisSchema);
