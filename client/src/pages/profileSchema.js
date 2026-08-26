import { z } from "zod";

const optionalYear = z.preprocess(
  (value) => (value === "" || Number.isNaN(value) ? null : value),
  z.number().int().min(1950).max(2100).nullable(),
);

const optionalUrl = z
  .string()
  .trim()
  .refine((value) => value === "" || /^https?:\/\//i.test(value), {
    message: "Use a complete http:// or https:// URL.",
  });

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120),
  headline: z.string().trim().max(180),
  bio: z.string().trim().max(1_200),
  location: z.string().trim().max(120),
  phone: z.string().trim().max(30),
  github: optionalUrl,
  linkedin: optionalUrl,
  website: optionalUrl,
  institution: z.string().trim().max(160),
  degree: z.string().trim().max(120),
  fieldOfStudy: z.string().trim().max(120),
  startYear: optionalYear,
  endYear: optionalYear,
  current: z.boolean(),
  targetRole: z.string().trim().max(100),
  workModes: z.array(z.enum(["remote", "hybrid", "onsite"])),
  weeklyLearningHours: z.number().min(0).max(80),
  showEmail: z.boolean(),
  showPhone: z.boolean(),
  showLocation: z.boolean(),
});
