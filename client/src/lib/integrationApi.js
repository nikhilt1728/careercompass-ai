import { apiClient } from "./apiClient.js";

export async function getIntegrations() {
  const response = await apiClient.get("/api/v1/integrations");
  return response.data.data;
}

export async function startGitHubConnection() {
  const response = await apiClient.get("/api/v1/integrations/github/start");
  return response.data.data.authorizationUrl;
}

export async function syncGitHub() {
  await apiClient.post("/api/v1/integrations/github/sync");
}

export async function disconnectGitHub() {
  await apiClient.delete("/api/v1/integrations/github");
}

export async function connectCodeforces(handle) {
  await apiClient.put("/api/v1/integrations/codeforces", { handle });
}

export async function syncCodeforces() {
  await apiClient.post("/api/v1/integrations/codeforces/sync");
}

export async function importLeetCode(payload) {
  await apiClient.post("/api/v1/integrations/leetcode/manual-import", payload);
}

export async function setRepositoryVisibility(repositoryId, publicSelected) {
  await apiClient.patch(`/api/v1/integrations/github/repositories/${repositoryId}/visibility`, {
    publicSelected,
  });
}
