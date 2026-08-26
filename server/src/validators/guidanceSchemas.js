import { z } from "zod";

export const roadmapTaskStatusSchema = z.strictObject({
  status: z.enum(["not_started", "in_progress", "completed", "skipped"]),
});
