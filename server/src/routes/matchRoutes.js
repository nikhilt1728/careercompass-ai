import { Router } from "express";
import { createMatchController } from "../controllers/matchController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import { jobDescriptionSchema } from "../validators/jobSchemas.js";

export function createMatchRouter(dependencies) {
  const router = Router();
  const controller = createMatchController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/jobs", controller.listJobs);
  router.post("/jobs", validateBody(jobDescriptionSchema), controller.createJob);
  router.get("/jobs/:jobId", controller.getJob);
  router.patch("/jobs/:jobId", validateBody(jobDescriptionSchema), controller.updateJob);
  router.delete("/jobs/:jobId", controller.deleteJob);
  router.post("/jobs/:jobId/analyze", controller.analyze);
  router.get("/matches/:analysisId", controller.getAnalysis);
  return router;
}
