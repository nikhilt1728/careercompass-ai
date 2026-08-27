import mongoose from "mongoose";

const operationJobSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["github_sync", "codeforces_connect", "codeforces_sync", "skill_refresh", "guidance_generate", "readiness_calculate"],
      required: true,
    },
    state: { type: String, enum: ["queued", "running", "complete", "failed"], default: "queued", index: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    attempts: { type: Number, min: 0, default: 0 },
    safeErrorCode: { type: String, maxlength: 100, default: "" },
    message: { type: String, maxlength: 500, default: "Queued." },
    outcomeReference: { type: mongoose.Schema.Types.Mixed, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

operationJobSchema.index({ user: 1, createdAt: -1 });

export const OperationJob =
  mongoose.models.OperationJob ?? mongoose.model("OperationJob", operationJobSchema);
