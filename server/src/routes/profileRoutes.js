import { Router } from "express";
import { createProfileController } from "../controllers/profileController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import { updateProfileSchema } from "../validators/profileSchemas.js";

export function createProfileRouter(dependencies) {
  const router = Router();
  const controller = createProfileController(dependencies);
  const authenticate = createAuthenticate(dependencies);

  router.use(authenticate);
  router.get("/", controller.get);
  router.patch("/", validateBody(updateProfileSchema), controller.update);

  return router;
}
