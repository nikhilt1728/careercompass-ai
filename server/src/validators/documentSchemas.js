import { z } from "zod";

const optionalDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.").or(z.literal("")).default("");
const optionalUrl = z.string().trim().url().or(z.literal("")).default("");

export const resumeReviewSchema = z.strictObject({
  extractedText: z.string().trim().max(200_000),
  ownerNotes: z.string().trim().max(2_000).default(""),
});

export const certificateUploadSchema = z.object({
  title: z.string().trim().min(1).max(200),
  issuer: z.string().trim().min(1).max(200),
  issueDate: optionalDate,
  expiryDate: optionalDate,
  credentialUrl: optionalUrl,
});

export const certificateUpdateSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  issuer: z.string().trim().min(1).max(200),
  issueDate: optionalDate,
  expiryDate: optionalDate,
  credentialUrl: optionalUrl,
  publicSelected: z.boolean().default(false),
  confirmed: z.boolean().default(false),
}).refine((value) => !value.issueDate || !value.expiryDate || value.expiryDate >= value.issueDate, {
  message: "Expiry date cannot be before issue date.",
  path: ["expiryDate"],
});
