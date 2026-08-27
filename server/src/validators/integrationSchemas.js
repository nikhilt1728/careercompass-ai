import { z } from "zod";

export const codeforcesConnectionSchema = z.strictObject({
  handle: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/, "Invalid Codeforces handle."),
});

export const leetcodeImportSchema = z.strictObject({
  handle: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/, "Invalid LeetCode handle."),
  format: z.enum(["json", "csv"]),
  content: z.string().min(2).max(1_000_000),
  rating: z.number().min(0).max(10_000).optional(),
  contests: z.number().int().min(0).max(10_000).optional(),
  ranking: z.string().trim().max(100).optional(),
  totalSolved: z.number().int().min(0).max(100_000).optional(),
});

export const repositoryVisibilitySchema = z.strictObject({ publicSelected: z.boolean() });
