import mongoose from "mongoose";

const skillSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true },
    canonicalName: { type: String, required: true, trim: true, maxlength: 100 },
    category: {
      type: String,
      enum: ["language", "framework", "database", "cloud_devops", "practice", "computer_science"],
      required: true,
    },
    aliases: { type: [String], default: [] },
    taxonomyVersion: { type: String, default: "skills-v1" },
  },
  { timestamps: true, versionKey: false },
);

export const Skill = mongoose.models.Skill ?? mongoose.model("Skill", skillSchema);
