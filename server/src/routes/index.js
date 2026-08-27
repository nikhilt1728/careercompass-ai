import { Router } from "express";
import { createAccountRouter } from "./accountRoutes.js";
import { createAuthRouter } from "./authRoutes.js";
import { createHealthRouter } from "./healthRoutes.js";
import { createProfileRouter } from "./profileRoutes.js";
import { createIntegrationRouter } from "./integrationRoutes.js";
import { createDocumentRouter } from "./documentRoutes.js";
import { createSkillRouter } from "./skillRoutes.js";
import { createMatchRouter } from "./matchRoutes.js";
import { createGuidanceRouter } from "./guidanceRoutes.js";
import { createReadinessRouter } from "./readinessRoutes.js";
import { createPortfolioRouter, createPublicPortfolioRouter } from "./portfolioRoutes.js";
import { createOperationRouter } from "./operationRoutes.js";
import { openapiDocument } from "../openapiDocument.js";

export function createApiRouter(dependencies) {
  const router = Router();
  router.get("/openapi.json", (_req, res) => res.json(openapiDocument));
  router.use("/account", createAccountRouter(dependencies));
  router.use("/auth", createAuthRouter(dependencies));
  router.use("/health", createHealthRouter(dependencies));
  router.use("/profile", createProfileRouter(dependencies));
  router.use("/integrations", createIntegrationRouter(dependencies));
  router.use("/documents", createDocumentRouter(dependencies));
  router.use("/skills", createSkillRouter(dependencies));
  router.use("/analysis", createMatchRouter(dependencies));
  router.use("/guidance", createGuidanceRouter(dependencies));
  router.use("/readiness", createReadinessRouter(dependencies));
  router.use("/portfolio", createPortfolioRouter(dependencies));
  router.use("/public", createPublicPortfolioRouter(dependencies));
  router.use("/operations", createOperationRouter(dependencies));
  return router;
}
