import { apiClient } from "./apiClient.js";
import { waitForOperation } from "./operationApi.js";

export async function getSkills() {
  const response = await apiClient.get("/api/v1/skills");
  return response.data.data;
}

export async function refreshSkills() {
  const response = await apiClient.post("/api/v1/skills/refresh");
  await waitForOperation(response.data.data.operation);
  return response.data.data.evidence ? response.data.data : getSkills();
}

export async function addSkillEvidence(payload) {
  const response = await apiClient.post("/api/v1/skills/evidence", payload);
  return response.data.data.evidence;
}

export async function updateSkillEvidence(evidenceId, payload) {
  const response = await apiClient.patch(`/api/v1/skills/evidence/${evidenceId}`, payload);
  return response.data.data.evidence;
}

export async function deleteManualSkillEvidence(evidenceId) {
  await apiClient.delete(`/api/v1/skills/evidence/${evidenceId}`);
}
