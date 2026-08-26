import { apiClient } from "./apiClient.js";

export async function getGuidanceOverview() {
  const response = await apiClient.get("/api/v1/guidance");
  return response.data.data;
}

export async function generateGuidance(analysisId) {
  const response = await apiClient.post(`/api/v1/guidance/analyses/${analysisId}/generate`);
  return response.data.data;
}

export async function updateRoadmapTask(roadmapId, taskId, status) {
  const response = await apiClient.patch(`/api/v1/guidance/roadmaps/${roadmapId}/tasks/${taskId}`, { status });
  return response.data.data.roadmap;
}

export async function extractJobWithAi(jobId) {
  const response = await apiClient.post(`/api/v1/guidance/jobs/${jobId}/ai-extract`);
  return response.data.data.job;
}
