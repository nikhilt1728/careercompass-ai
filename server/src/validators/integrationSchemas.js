import { z } from "zod";

export const codeforcesConnectionSchema = z.strictObject({
  handle: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/, "Invalid Codeforces handle."),
});

export const leetcodeImportSchema = z.strictObject({
  handle: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/, "Invalid LeetCode handle."),
  format: z.enum(["json", "csv"]),
  content: z.string().min(2).max(1_000_000),
});

export const repositoryVisibilitySchema = z.strictObject({ publicSelected: z.boolean() });
