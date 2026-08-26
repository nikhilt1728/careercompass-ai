import mongoose from "mongoose";

const codingProfileSnapshotSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    linkedAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LinkedAccount",
      required: true,
    },
    provider: { type: String, enum: ["codeforces", "leetcode"], required: true },
    handle: { type: String, required: true, trim: true, maxlength: 100 },
    rating: { type: Number, default: null },
    maxRating: { type: Number, default: null },
    rank: { type: String, maxlength: 100, default: "" },
    contests: { type: Number, min: 0, default: 0 },
    solvedTotal: { type: Number, min: 0, default: 0 },
    solvedByDifficulty: {
      easy: { type: Number, min: 0, default: 0 },
      medium: { type: Number, min: 0, default: 0 },
      hard: { type: Number, min: 0, default: 0 },
      unrated: { type: Number, min: 0, default: 0 },
    },
    topicCounts: { type: Map, of: Number, default: {} },
    recentSolvedAt: { type: Date, default: null },
    capturedAt: { type: Date, default: Date.now },
    provenance: { type: String, enum: ["codeforces_api", "manual_json", "manual_csv"], required: true },
    limitations: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

codingProfileSnapshotSchema.index({ user: 1, provider: 1 }, { unique: true });

export const CodingProfileSnapshot =
  mongoose.models.CodingProfileSnapshot ??
  mongoose.model("CodingProfileSnapshot", codingProfileSnapshotSchema);
