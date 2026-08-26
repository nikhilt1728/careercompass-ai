import { Router } from "express";
import { createSkillController } from "../controllers/skillController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import { manualSkillEvidenceSchema, updateSkillEvidenceSchema } from "../validators/skillSchemas.js";

export function createSkillRouter(dependencies) {
  const router = Router();
  const controller = createSkillController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/", controller.get);
  router.post("/refresh", controller.refresh);
  router.post("/evidence", validateBody(manualSkillEvidenceSchema), controller.addManual);
  router.patch("/evidence/:evidenceId", validateBody(updateSkillEvidenceSchema), controller.update);
  router.delete("/evidence/:evidenceId", controller.remove);
  return router;
}
