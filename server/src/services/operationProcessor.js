import { OperationJob } from "../models/OperationJob.js";
import { guidanceService } from "./guidanceService.js";
import { integrationService } from "./integrationService.js";
import { readinessService } from "./readinessService.js";
import { skillService } from "./skillService.js";

function reference(type, result) {
  if (type === "guidance_generate") return { reportId: result.report._id, roadmapId: result.roadmap._id };
  if (type === "readiness_calculate") return { snapshotId: result._id };
  if (type === "skill_refresh") return { evidenceItems: result.evidence.length };
  return { providerJobId: result.job?._id ?? null };
}

export async function processOperation(operationId, bullJob) {
  const operation = await OperationJob.findById(operationId);
  if (!operation) throw new Error("Operation record is missing.");
  operation.state = "running";
  operation.startedAt ??= new Date();
  operation.attempts = bullJob.attemptsMade + 1;
  operation.message = "Worker is processing the operation.";
  await operation.save();
  try {
    const userId = operation.user.toString();
    let result;
    if (operation.type === "github_sync") result = await integrationService.syncGitHub(userId);
    else if (operation.type === "codeforces_connect") result = await integrationService.connectCodeforces(userId, operation.payload.handle);
    else if (operation.type === "codeforces_sync") result = await integrationService.syncCodeforces(userId);
    else if (operation.type === "skill_refresh") result = await skillService.refresh(userId);
    else if (operation.type === "guidance_generate") result = await guidanceService.generate(userId, operation.payload.analysisId);
    else if (operation.type === "readiness_calculate") result = await readinessService.calculate(userId);
    else throw new Error("Unsupported operation type.");
    operation.state = "complete";
    operation.message = "Operation completed.";
    operation.outcomeReference = reference(operation.type, result);
    operation.completedAt = new Date();
    operation.safeErrorCode = "";
    await operation.save();
    return operation.outcomeReference;
  } catch (error) {
    operation.attempts = bullJob.attemptsMade + 1;
    operation.safeErrorCode = error.code ?? "OPERATION_FAILED";
    operation.message = "The background operation failed safely.";
    if (bullJob.attemptsMade + 1 >= (bullJob.opts.attempts ?? 1)) {
      operation.state = "failed";
      operation.completedAt = new Date();
    } else {
      operation.state = "queued";
    }
    await operation.save();
    throw error;
  }
}
