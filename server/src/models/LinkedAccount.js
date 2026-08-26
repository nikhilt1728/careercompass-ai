import mongoose from "mongoose";

const linkedAccountSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    provider: {
      type: String,
      enum: ["github", "codeforces", "leetcode"],
      required: true,
    },
    externalId: { type: String, trim: true, maxlength: 200, default: "" },
    handle: { type: String, trim: true, maxlength: 100, required: true },
    profileUrl: { type: String, trim: true, maxlength: 500, default: "" },
    avatarUrl: { type: String, trim: true, maxlength: 500, default: "" },
    displayName: { type: String, trim: true, maxlength: 200, default: "" },
    encryptedAccessToken: { type: String, select: false, default: "" },
    tokenIv: { type: String, select: false, default: "" },
    tokenTag: { type: String, select: false, default: "" },
    syncStatus: {
      type: String,
      enum: ["queued", "running", "complete", "partial", "failed", "unavailable"],
      default: "queued",
    },
    lastSyncedAt: { type: Date, default: null },
    lastErrorCode: { type: String, maxlength: 80, default: "" },
    lastErrorMessage: { type: String, maxlength: 400, default: "" },
    source: { type: String, enum: ["oauth", "public_api", "manual"], required: true },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returned) => {
        delete returned.encryptedAccessToken;
        delete returned.tokenIv;
        delete returned.tokenTag;
        return returned;
      },
    },
  },
);

linkedAccountSchema.index({ user: 1, provider: 1 }, { unique: true });

export const LinkedAccount =
  mongoose.models.LinkedAccount ?? mongoose.model("LinkedAccount", linkedAccountSchema);
