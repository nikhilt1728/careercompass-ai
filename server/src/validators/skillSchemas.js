import { z } from "zod";

export const manualSkillEvidenceSchema = z.strictObject({
  skillName: z.string().trim().min(1).max(100),
  sourceLabel: z.string().trim().min(1).max(300),
  excerpt: z.string().trim().max(1_000).default(""),
  ownerNote: z.string().trim().max(1_000).default(""),
  strength: z.number().int().min(1).max(5),
  observedAt: z.string().datetime().or(z.literal("")).default(""),
});

export const updateSkillEvidenceSchema = z.strictObject({
  skillName: z.string().trim().min(1).max(100).optional(),
  reviewState: z.enum(["system_extracted", "owner_confirmed", "owner_rejected"]),
  strength: z.number().int().min(1).max(5),
  ownerNote: z.string().trim().max(1_000).default(""),
});
