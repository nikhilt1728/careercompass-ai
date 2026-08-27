import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { requestId } from "./middleware/requestId.js";
import { createApiRouter } from "./routes/index.js";
import { authService } from "./services/authService.js";
import { getDatabaseHealth } from "./services/databaseHealth.js";
import { profileService } from "./services/profileService.js";
import { integrationService } from "./services/integrationService.js";
import { documentService } from "./services/documentService.js";
import { skillService } from "./services/skillService.js";
import { matchService } from "./services/matchService.js";
import { guidanceService } from "./services/guidanceService.js";
import { readinessService } from "./services/readinessService.js";
import { portfolioService } from "./services/portfolioService.js";
import { operationService } from "./services/operationService.js";
import { rejectUnsafeKeys, requireRequestedWith } from "./middleware/requestSafety.js";
import { requestLogger } from "./middleware/requestLogger.js";

export function createApp(overrides = {}) {
  const app = express();
  const dependencies = {
    auth: overrides.auth ?? authService,
    databaseHealth: overrides.databaseHealth ?? getDatabaseHealth,
    profiles: overrides.profiles ?? profileService,
    integrations: overrides.integrations ?? integrationService,
    documents: overrides.documents ?? documentService,
    skills: overrides.skills ?? skillService,
    matches: overrides.matches ?? matchService,
    guidance: overrides.guidance ?? guidanceService,
    readiness: overrides.readiness ?? readinessService,
    portfolios: overrides.portfolios ?? portfolioService,
    operations: overrides.operations ?? operationService,
  };

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY ? 1 : false);
  app.use(requestId);
  app.use(requestLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(rejectUnsafeKeys);
  app.use(requireRequestedWith);

  app.use("/api/v1", createApiRouter(dependencies));

  if (env.SERVE_CLIENT) {
    const clientDistPath = path.resolve(env.CLIENT_DIST_PATH);
    const clientIndexPath = path.join(clientDistPath, "index.html");
    app.use(express.static(clientDistPath, { index: false }));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) {
        next();
        return;
      }
      res.sendFile(clientIndexPath, (error) => {
        if (error) next(error);
      });
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
