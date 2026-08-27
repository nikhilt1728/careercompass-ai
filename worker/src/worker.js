import { Worker } from "bullmq";
import { connectDatabase, disconnectDatabase } from "../../server/src/config/database.js";
import { env } from "../../server/src/config/env.js";
import { WorkerHeartbeat } from "../../server/src/models/WorkerHeartbeat.js";
import { redisConnectionOptions } from "../../server/src/queue/redisConnection.js";
import { processOperation } from "../../server/src/services/operationProcessor.js";

if (env.QUEUE_DRIVER !== "redis") {
  throw new Error("The worker requires QUEUE_DRIVER=redis.");
}

await connectDatabase();

const workerName = `worker-${process.pid}`;
const heartbeat = async () => WorkerHeartbeat.findOneAndUpdate(
  { name: workerName },
  { name: workerName, processId: process.pid, queue: env.JOB_QUEUE_NAME, lastSeenAt: new Date() },
  { upsert: true, returnDocument: "after" },
);

await heartbeat();
const heartbeatTimer = setInterval(() => heartbeat().catch(() => {}), 15_000);
heartbeatTimer.unref();

const worker = new Worker(
  env.JOB_QUEUE_NAME,
  async (job) => processOperation(job.data.operationId, job),
  { connection: redisConnectionOptions(), concurrency: env.WORKER_CONCURRENCY },
);

worker.on("completed", (job) => console.info(JSON.stringify({ event: "operation.completed", jobId: job.id, type: job.name })));
worker.on("failed", (job, error) => console.error(JSON.stringify({ event: "operation.failed", jobId: job?.id, type: job?.name, errorClass: error.code ?? error.name })));

console.info(`CareerCompass worker listening on ${env.JOB_QUEUE_NAME}.`);

async function shutdown(signal) {
  console.info(`${signal} received. Shutting down worker.`);
  clearInterval(heartbeatTimer);
  await worker.close();
  await WorkerHeartbeat.deleteOne({ name: workerName });
  await disconnectDatabase();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
