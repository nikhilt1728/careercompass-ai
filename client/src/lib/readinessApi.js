import { apiClient } from "./apiClient.js";

export async function getReadiness() {
  const response = await apiClient.get("/api/v1/readiness");
  return response.data.data;
}

export async function calculateReadiness() {
  const response = await apiClient.post("/api/v1/readiness/calculate");
  return response.data.data.snapshot;
}
