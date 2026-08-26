import { Router } from "express";
import { createReadinessController } from "../controllers/readinessController.js";
import { createAuthenticate } from "../middleware/authenticate.js";

export function createReadinessRouter(dependencies) {
  const router = Router();
  const controller = createReadinessController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/", controller.get);
  router.post("/calculate", controller.calculate);
  return router;
}
