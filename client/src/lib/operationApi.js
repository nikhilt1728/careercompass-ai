import { apiClient } from "./apiClient.js";

const pause = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

export async function waitForOperation(operation, { timeoutMs = 120_000 } = {}) {
  if (!operation || operation.state === "complete") return operation;
  if (operation.state === "failed") throw new Error(operation.message || "The background operation failed.");
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await pause(1_000);
    const response = await apiClient.get(`/api/v1/operations/${operation._id}`);
    const current = response.data.data.operation;
    if (current.state === "complete") return current;
    if (current.state === "failed") throw new Error(current.message || "The background operation failed.");
  }
  throw new Error("The operation is still running. Its result will remain available in your account.");
}
