import mongoose from "mongoose";

const portfolioSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 60 },
    published: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date, default: null },
    theme: { type: String, enum: ["slate", "blue", "emerald"], default: "slate" },
    summary: { type: String, maxlength: 1_000, default: "" },
    sectionOrder: {
      type: [String],
      enum: ["skills", "projects", "coding", "certificates"],
      default: ["skills", "projects", "coding", "certificates"],
    },
    selectedSkillEvidence: [{ type: mongoose.Schema.Types.ObjectId, ref: "SkillEvidence" }],
    selectedRepositories: [{ type: mongoose.Schema.Types.ObjectId, ref: "RepositorySnapshot" }],
    selectedCertificates: [{ type: mongoose.Schema.Types.ObjectId, ref: "Certificate" }],
    selectedResume: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", default: null },
    visibility: {
      showEmail: { type: Boolean, default: false },
      showPhone: { type: Boolean, default: false },
      showLocation: { type: Boolean, default: false },
      showLinks: { type: Boolean, default: false },
      showCodingStats: { type: Boolean, default: false },
      resumeDownload: { type: Boolean, default: false },
    },
  },
  { timestamps: true, versionKey: false },
);

export const Portfolio = mongoose.models.Portfolio ?? mongoose.model("Portfolio", portfolioSchema);
