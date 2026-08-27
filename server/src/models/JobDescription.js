import mongoose from "mongoose";

const jobDescriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    company: { type: String, trim: true, maxlength: 200, default: "" },
    location: { type: String, trim: true, maxlength: 200, default: "" },
    sourceText: { type: String, required: true, maxlength: 100_000 },
    requirements: {
      requiredSkills: { type: [String], default: [] },
      preferredSkills: { type: [String], default: [] },
      responsibilities: { type: [String], default: [] },
      experienceYears: { type: Number, min: 0, max: 50, default: null },
      education: { type: String, maxlength: 1_000, default: "" },
      certifications: { type: [String], default: [] },
      domainKeywords: { type: [String], default: [] },
    },
    status: { type: String, enum: ["review_required", "ready"], default: "review_required" },
    parserVersion: { type: String, default: "jd-parser-v1" },
    extraction: {
      mode: { type: String, enum: ["deterministic", "ai_draft"], default: "deterministic" },
      provider: { type: String, default: "" },
      model: { type: String, default: "" },
      warnings: { type: [String], default: [] },
    },
    confirmedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

jobDescriptionSchema.index({ user: 1, updatedAt: -1 });

export const JobDescription =
  mongoose.models.JobDescription ?? mongoose.model("JobDescription", jobDescriptionSchema);
