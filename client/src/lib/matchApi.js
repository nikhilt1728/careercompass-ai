import { apiClient } from "./apiClient.js";

export async function listJobs() {
  const response = await apiClient.get("/api/v1/analysis/jobs");
  return response.data.data.jobs;
}

export async function createJob(payload) {
  const response = await apiClient.post("/api/v1/analysis/jobs", payload);
  return response.data.data.job;
}

export async function updateJob(jobId, payload) {
  const response = await apiClient.patch(`/api/v1/analysis/jobs/${jobId}`, payload);
  return response.data.data.job;
}

export async function analyzeJob(jobId) {
  const response = await apiClient.post(`/api/v1/analysis/jobs/${jobId}/analyze`);
  return response.data.data.analysis;
}

export async function deleteJob(jobId) {
  await apiClient.delete(`/api/v1/analysis/jobs/${jobId}`);
}
