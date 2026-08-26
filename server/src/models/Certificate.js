import mongoose from "mongoose";

const certificateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    issuer: { type: String, required: true, trim: true, maxlength: 200 },
    issueDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    credentialUrl: { type: String, trim: true, maxlength: 500, default: "" },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    storageKey: { type: String, required: true, unique: true, select: false },
    mimeType: {
      type: String,
      enum: ["application/pdf", "image/png", "image/jpeg"],
      required: true,
    },
    size: { type: Number, min: 1, required: true },
    sha256: { type: String, required: true, index: true },
    extractedText: { type: String, maxlength: 100_000, default: "" },
    status: { type: String, enum: ["review_required", "confirmed"], default: "review_required" },
    publicSelected: { type: Boolean, default: false },
    verification: {
      state: { type: String, enum: ["owner_supplied", "externally_verified"], default: "owner_supplied" },
      note: { type: String, maxlength: 500, default: "Not independently verified." },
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

certificateSchema.index({ user: 1, createdAt: -1 });

export const Certificate =
  mongoose.models.Certificate ?? mongoose.model("Certificate", certificateSchema);
