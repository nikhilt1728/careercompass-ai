import mongoose from "mongoose";

const repositorySnapshotSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    linkedAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LinkedAccount",
      required: true,
    },
    repositoryId: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    fullName: { type: String, required: true, trim: true, maxlength: 300 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    description: { type: String, trim: true, maxlength: 1_000, default: "" },
    topics: { type: [String], default: [] },
    languages: { type: Map, of: Number, default: {} },
    stars: { type: Number, min: 0, default: 0 },
    forks: { type: Number, min: 0, default: 0 },
    archived: { type: Boolean, default: false },
    fork: { type: Boolean, default: false },
    defaultBranch: { type: String, maxlength: 200, default: "" },
    pushedAt: { type: Date, default: null },
    providerUpdatedAt: { type: Date, default: null },
    capturedAt: { type: Date, default: Date.now },
    publicSelected: { type: Boolean, default: false },
    provenance: { type: String, enum: ["github_api"], default: "github_api" },
  },
  { timestamps: true, versionKey: false },
);

repositorySnapshotSchema.index({ user: 1, repositoryId: 1 }, { unique: true });

export const RepositorySnapshot =
  mongoose.models.RepositorySnapshot ??
  mongoose.model("RepositorySnapshot", repositorySnapshotSchema);
