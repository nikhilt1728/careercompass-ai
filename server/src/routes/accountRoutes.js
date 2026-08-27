import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { createAuthenticate } from "../middleware/authenticate.js";

export function createAccountRouter(dependencies) {
  const router = Router();
  const controller = createAuthController(dependencies);
  const authenticate = createAuthenticate(dependencies);

  router.get("/export", authenticate, controller.exportAccount);
  router.delete("/", authenticate, controller.deleteAccount);

  return router;
}
