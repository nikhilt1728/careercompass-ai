import { Router } from "express";
import { createIntegrationController } from "../controllers/integrationController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import {
  codeforcesConnectionSchema,
  leetcodeImportSchema,
  repositoryVisibilitySchema,
} from "../validators/integrationSchemas.js";

export function createIntegrationRouter(dependencies) {
  const router = Router();
  const controller = createIntegrationController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/", controller.overview);
  router.get("/github/start", controller.githubStart);
  router.get("/github/callback", controller.githubCallback);
  router.post("/github/sync", controller.githubSync);
  router.delete("/github", controller.githubDisconnect);
  router.put("/codeforces", validateBody(codeforcesConnectionSchema), controller.codeforcesConnect);
  router.post("/codeforces/sync", controller.codeforcesSync);
  router.post("/leetcode/manual-import", validateBody(leetcodeImportSchema), controller.leetcodeImport);
  router.patch(
    "/github/repositories/:repositoryId/visibility",
    validateBody(repositoryVisibilitySchema),
    controller.repositoryVisibility,
  );
  router.get("/jobs/:jobId", controller.job);
  return router;
}
