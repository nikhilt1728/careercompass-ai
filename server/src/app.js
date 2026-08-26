import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { requestId } from "./middleware/requestId.js";
import { createApiRouter } from "./routes/index.js";
import { getDatabaseHealth } from "./services/databaseHealth.js";

export function createApp(overrides = {}) {
  const app = express();
  const dependencies = {
    databaseHealth: overrides.databaseHealth ?? getDatabaseHealth,
  };

  app.disable("x-powered-by");
  app.use(requestId);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.use("/api/v1", createApiRouter(dependencies));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
