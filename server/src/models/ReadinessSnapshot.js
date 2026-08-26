import mongoose from "mongoose";

const readinessSnapshotSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    scoringVersion: { type: String, required: true },
    evaluatedAt: { type: Date, required: true },
    overallScore: { type: Number, min: 0, max: 100, required: true },
    overallConfidence: { type: Number, min: 0, max: 1, required: true },
    categories: { type: mongoose.Schema.Types.Mixed, required: true },
    missingDataFlags: { type: [String], default: [] },
    nextAction: { type: String, maxlength: 1_000, required: true },
    inputSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, versionKey: false },
);

readinessSnapshotSchema.index({ user: 1, evaluatedAt: -1 });

export const ReadinessSnapshot =
  mongoose.models.ReadinessSnapshot ?? mongoose.model("ReadinessSnapshot", readinessSnapshotSchema);
