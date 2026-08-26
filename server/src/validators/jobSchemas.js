import { z } from "zod";

const shortList = z.array(z.string().trim().min(1).max(200)).max(50).default([]);

export const jobDescriptionSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().max(200).default(""),
  location: z.string().trim().max(200).default(""),
  sourceText: z.string().trim().min(30).max(100_000),
  requiredSkills: shortList,
  preferredSkills: shortList,
  responsibilities: z.array(z.string().trim().min(1).max(1_000)).max(50).default([]),
  experienceYears: z.number().min(0).max(50).nullable().default(null),
  education: z.string().trim().max(1_000).default(""),
  certifications: shortList,
  domainKeywords: shortList,
  confirmed: z.boolean().default(false),
});
