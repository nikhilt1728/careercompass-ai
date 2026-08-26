import { z } from "zod";

const objectIds = z.array(z.string().regex(/^[a-f0-9]{24}$/i)).max(100);

export const portfolioSchema = z.strictObject({
  slug: z.string().trim().toLowerCase().min(3).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens."),
  theme: z.enum(["slate", "blue", "emerald"]),
  summary: z.string().trim().max(1_000),
  sectionOrder: z.array(z.enum(["skills", "projects", "coding", "certificates"])).length(4).refine((items) => new Set(items).size === 4, "Include each section once."),
  selectedSkillEvidence: objectIds,
  selectedRepositories: objectIds,
  selectedCertificates: objectIds,
  selectedResume: z.string().regex(/^[a-f0-9]{24}$/i).nullable(),
  visibility: z.strictObject({
    showEmail: z.boolean(),
    showPhone: z.boolean(),
    showLocation: z.boolean(),
    showLinks: z.boolean(),
    showCodingStats: z.boolean(),
    resumeDownload: z.boolean(),
  }),
});
