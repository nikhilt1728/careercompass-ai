import { apiClient } from "./apiClient.js";
import { waitForOperation } from "./operationApi.js";

export async function getReadiness() {
  const response = await apiClient.get("/api/v1/readiness");
  return response.data.data;
}

export async function calculateReadiness() {
  const response = await apiClient.post("/api/v1/readiness/calculate");
  await waitForOperation(response.data.data.operation);
  if (response.data.data.snapshot) return response.data.data.snapshot;
  const readiness = await getReadiness();
  return readiness.latest;
}
