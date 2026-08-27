import { Queue } from "bullmq";
import { env } from "../config/env.js";
import { OperationJob } from "../models/OperationJob.js";
import { WorkerHeartbeat } from "../models/WorkerHeartbeat.js";
import { redisConnectionOptions } from "../queue/redisConnection.js";
import { ApiError } from "../utils/ApiError.js";

let queue;

function operationQueue() {
  if (!queue) queue = new Queue(env.JOB_QUEUE_NAME, { connection: redisConnectionOptions() });
  return queue;
}

function safeFailure(error) {
  return {
    code: error.code ?? "OPERATION_FAILED",
    message: error.statusCode && error.statusCode < 500 ? error.message : "The background operation failed safely.",
  };
}

function resultReference(type, result) {
  if (type === "guidance_generate") return { reportId: result.report?._id, roadmapId: result.roadmap?._id };
  if (type === "readiness_calculate") return { snapshotId: result?._id };
  if (type === "skill_refresh") return { evidenceItems: result.evidence?.length ?? 0 };
  return { providerJobId: result.job?._id ?? null };
}

async function withTimeout(promise, milliseconds) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Queue health timed out.")), milliseconds); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export const operationService = {
  async run(userId, type, payload, inlineProcessor) {
    const duplicate = await OperationJob.findOne({ user: userId, type, state: { $in: ["queued", "running"] } });
    if (duplicate) throw new ApiError(409, "OPERATION_ALREADY_RUNNING", "An equivalent operation is already queued or running.", { operationId: duplicate._id });
    const operation = await OperationJob.create({ user: userId, type, payload, state: "queued" });
    if (env.QUEUE_DRIVER === "redis") {
      try {
        await operationQueue().add(type, { operationId: operation._id.toString() }, {
          jobId: operation._id.toString(),
          attempts: 3,
          backoff: { type: "exponential", delay: 1_000 },
          removeOnComplete: 500,
          removeOnFail: 1_000,
        });
      } catch {
        operation.state = "failed";
        operation.safeErrorCode = "QUEUE_UNAVAILABLE";
        operation.message = "The background queue is temporarily unavailable.";
        operation.completedAt = new Date();
        await operation.save();
        throw new ApiError(503, "QUEUE_UNAVAILABLE", "The background queue is temporarily unavailable. Try again later.");
      }
      return { operation, result: null };
    }
    operation.state = "running";
    operation.startedAt = new Date();
    operation.attempts = 1;
    await operation.save();
    try {
      const result = await inlineProcessor();
      operation.state = "complete";
      operation.message = "Operation completed.";
      operation.outcomeReference = resultReference(type, result);
      operation.completedAt = new Date();
      await operation.save();
      return { operation, result };
    } catch (error) {
      const failure = safeFailure(error);
      operation.state = "failed";
      operation.safeErrorCode = failure.code;
      operation.message = failure.message;
      operation.completedAt = new Date();
      await operation.save();
      throw error;
    }
  },

  async get(userId, operationId) {
    const operation = await OperationJob.findOne({ _id: operationId, user: userId });
    if (!operation) throw new ApiError(404, "OPERATION_NOT_FOUND", "Background operation was not found.");
    return operation;
  },

  async list(userId) {
    return OperationJob.find({ user: userId }).sort({ createdAt: -1 }).limit(30);
  },

  async health() {
    if (env.QUEUE_DRIVER === "inline") return { status: "inline", driver: "inline", waiting: 0, active: 0, worker: "not-required" };
    try {
      const counts = await withTimeout(operationQueue().getJobCounts("waiting", "active", "failed"), 3_000);
      const heartbeat = await WorkerHeartbeat.findOne({ queue: env.JOB_QUEUE_NAME }).sort({ lastSeenAt: -1 });
      const workerAlive = heartbeat && Date.now() - heartbeat.lastSeenAt.valueOf() < 45_000;
      return { status: workerAlive ? "connected" : "degraded", driver: "redis", waiting: counts.waiting, active: counts.active, failed: counts.failed, worker: workerAlive ? "active" : "missing" };
    } catch {
      return { status: "unavailable", driver: "redis", waiting: null, active: null, failed: null, worker: "unknown" };
    }
  },

  async close() {
    if (queue) await queue.close();
    queue = null;
  },
};
