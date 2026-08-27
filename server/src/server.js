import { createServer } from "node:http";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { operationService } from "./services/operationService.js";

const app = createApp();
const server = createServer(app);

server.listen(env.PORT, () => {
  console.info(`CareerCompass API listening on http://localhost:${env.PORT}`);
});

connectDatabase()
  .then(() => {
    console.info("MongoDB connection established.");
  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed. The health endpoint will report a degraded state.",
      error.message,
    );
  });

async function shutdown(signal) {
  console.info(`${signal} received. Shutting down gracefully.`);

  server.close(async () => {
    try {
      await disconnectDatabase();
      await operationService.close();
      process.exit(0);
    } catch (error) {
      console.error("Graceful shutdown failed.", error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
