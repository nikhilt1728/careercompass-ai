import mongoose from "mongoose";

const syncJobSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    provider: { type: String, enum: ["github", "codeforces", "leetcode"], required: true },
    state: {
      type: String,
      enum: ["queued", "running", "complete", "partial", "failed", "unavailable"],
      default: "queued",
    },
    operation: { type: String, enum: ["connect", "sync", "import"], required: true },
    attempts: { type: Number, min: 0, default: 0 },
    errorCode: { type: String, maxlength: 80, default: "" },
    message: { type: String, maxlength: 500, default: "" },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

syncJobSchema.index({ user: 1, createdAt: -1 });

export const SyncJob = mongoose.models.SyncJob ?? mongoose.model("SyncJob", syncJobSchema);
