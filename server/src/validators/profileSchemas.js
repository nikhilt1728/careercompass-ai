import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), {
    message: "Use a complete http:// or https:// URL.",
  });

const educationSchema = z
  .object({
    institution: z.string().trim().min(1).max(160),
    degree: z.string().trim().min(1).max(120),
    fieldOfStudy: z.string().trim().max(120).default(""),
    startYear: z.number().int().min(1950).max(2100).nullable().default(null),
    endYear: z.number().int().min(1950).max(2100).nullable().default(null),
    current: z.boolean().default(false),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().max(120).optional(),
    headline: z.string().trim().max(180).optional(),
    bio: z.string().trim().max(1_200).optional(),
    location: z.string().trim().max(120).optional(),
    phone: z.string().trim().max(30).optional(),
    education: z.array(educationSchema).max(10).optional(),
    links: z
      .object({
        github: optionalUrl.optional(),
        linkedin: optionalUrl.optional(),
        website: optionalUrl.optional(),
      })
      .strict()
      .optional(),
    visibility: z
      .object({
        email: z.boolean().optional(),
        phone: z.boolean().optional(),
        location: z.boolean().optional(),
      })
      .strict()
      .optional(),
    preferences: z
      .object({
        targetRoles: z.array(z.string().trim().min(1).max(100)).max(10).optional(),
        workModes: z.array(z.enum(["remote", "hybrid", "onsite"])).max(3).optional(),
        weeklyLearningHours: z.number().min(0).max(80).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
