import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    storageKey: { type: String, required: true, unique: true, select: false },
    mimeType: {
      type: String,
      enum: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
      required: true,
    },
    size: { type: Number, min: 1, required: true },
    sha256: { type: String, required: true, index: true },
    version: { type: Number, min: 1, default: 1 },
    status: {
      type: String,
      enum: ["review_required", "confirmed", "insufficient_text", "failed"],
      default: "review_required",
    },
    extractedText: { type: String, maxlength: 200_000, default: "" },
    ownerNotes: { type: String, maxlength: 2_000, default: "" },
    extraction: {
      method: { type: String, enum: ["pdf_parse", "docx_mammoth"], required: true },
      extractedAt: { type: Date, default: Date.now },
      warnings: { type: [String], default: [] },
    },
    confirmedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returned) => {
        delete returned.storageKey;
        return returned;
      },
    },
  },
);

resumeSchema.index({ user: 1, version: -1 });
resumeSchema.index({ user: 1, sha256: 1 });

export const Resume = mongoose.models.Resume ?? mongoose.model("Resume", resumeSchema);
