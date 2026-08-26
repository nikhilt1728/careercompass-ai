import { Router } from "express";
import { createAccountRouter } from "./accountRoutes.js";
import { createAuthRouter } from "./authRoutes.js";
import { createHealthRouter } from "./healthRoutes.js";
import { createProfileRouter } from "./profileRoutes.js";
import { createIntegrationRouter } from "./integrationRoutes.js";

export function createApiRouter(dependencies) {
  const router = Router();
  router.use("/account", createAccountRouter(dependencies));
  router.use("/auth", createAuthRouter(dependencies));
  router.use("/health", createHealthRouter(dependencies));
  router.use("/profile", createProfileRouter(dependencies));
  router.use("/integrations", createIntegrationRouter(dependencies));
  return router;
}
