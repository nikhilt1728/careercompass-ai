import mongoose from "mongoose";

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true, maxlength: 160 },
    degree: { type: String, required: true, trim: true, maxlength: 120 },
    fieldOfStudy: { type: String, trim: true, maxlength: 120, default: "" },
    startYear: { type: Number, min: 1950, max: 2100, default: null },
    endYear: { type: Number, min: 1950, max: 2100, default: null },
    current: { type: Boolean, default: false },
  },
  { _id: true, versionKey: false },
);

const userProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, trim: true, maxlength: 120, default: "" },
    headline: { type: String, trim: true, maxlength: 180, default: "" },
    bio: { type: String, trim: true, maxlength: 1_200, default: "" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    education: { type: [educationSchema], default: [] },
    links: {
      github: { type: String, trim: true, maxlength: 500, default: "" },
      linkedin: { type: String, trim: true, maxlength: 500, default: "" },
      website: { type: String, trim: true, maxlength: 500, default: "" },
    },
    visibility: {
      email: { type: Boolean, default: false },
      phone: { type: Boolean, default: false },
      location: { type: Boolean, default: false },
    },
    preferences: {
      targetRoles: { type: [String], default: [] },
      workModes: {
        type: [String],
        enum: ["remote", "hybrid", "onsite"],
        default: [],
      },
      weeklyLearningHours: { type: Number, min: 0, max: 80, default: 5 },
    },
    completion: {
      percentage: { type: Number, min: 0, max: 100, default: 0 },
      missingFields: { type: [String], default: [] },
      calculatedAt: { type: Date, default: Date.now },
    },
  },
  { timestamps: true, versionKey: false },
);

export const UserProfile =
  mongoose.models.UserProfile ?? mongoose.model("UserProfile", userProfileSchema);
