import { apiClient } from "./apiClient.js";

export async function getHealth({ signal } = {}) {
  const response = await apiClient.get("/api/v1/health", { signal });
  return response.data;
}
