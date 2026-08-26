import mongoose from "mongoose";

const skillEvidenceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    skill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true, index: true },
    sourceType: {
      type: String,
      enum: ["github", "codeforces", "leetcode_manual", "resume", "certificate", "manual"],
      required: true,
    },
    sourceId: { type: String, maxlength: 100, default: "" },
    sourceLabel: { type: String, required: true, trim: true, maxlength: 300 },
    excerpt: { type: String, trim: true, maxlength: 1_000, default: "" },
    provenance: { type: String, trim: true, maxlength: 200, required: true },
    strength: { type: Number, min: 1, max: 5, required: true },
    confidence: { type: Number, min: 0, max: 1, required: true },
    observedAt: { type: Date, default: null },
    reviewState: {
      type: String,
      enum: ["system_extracted", "owner_confirmed", "owner_rejected"],
      default: "system_extracted",
    },
    ownerNote: { type: String, maxlength: 1_000, default: "" },
    ownerOverride: { type: Boolean, default: false },
    generatedKey: { type: String, required: true },
    taxonomyVersion: { type: String, default: "skills-v1" },
  },
  { timestamps: true, versionKey: false },
);

skillEvidenceSchema.index({ user: 1, generatedKey: 1 }, { unique: true });
skillEvidenceSchema.index({ user: 1, reviewState: 1 });

export const SkillEvidence =
  mongoose.models.SkillEvidence ?? mongoose.model("SkillEvidence", skillEvidenceSchema);
