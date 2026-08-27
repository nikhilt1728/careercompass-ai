import { Router } from "express";
import { createGuidanceController } from "../controllers/guidanceController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import { roadmapTaskStatusSchema } from "../validators/guidanceSchemas.js";
import { aiRateLimit } from "../middleware/rateLimits.js";

export function createGuidanceRouter(dependencies) {
  const router = Router();
  const controller = createGuidanceController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/", controller.overview);
  router.post("/analyses/:analysisId/generate", aiRateLimit, controller.generate);
  router.patch("/roadmaps/:roadmapId/tasks/:taskId", validateBody(roadmapTaskStatusSchema), controller.updateTask);
  router.post("/jobs/:jobId/ai-extract", aiRateLimit, controller.extractJob);
  return router;
}
