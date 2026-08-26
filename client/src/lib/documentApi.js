import { apiClient } from "./apiClient.js";

function multipart(formData) {
  return { headers: { "Content-Type": "multipart/form-data" }, data: formData };
}

export async function listDocuments() {
  const [resumes, certificates] = await Promise.all([
    apiClient.get("/api/v1/documents/resumes"),
    apiClient.get("/api/v1/documents/certificates"),
  ]);
  return {
    resumes: resumes.data.data.resumes,
    certificates: certificates.data.data.certificates,
  };
}

export async function uploadResume(file) {
  const form = new FormData();
  form.append("file", file);
  const options = multipart(form);
  const response = await apiClient.post("/api/v1/documents/resumes", options.data, { headers: options.headers });
  return response.data.data.resume;
}

export async function reviewResume(resumeId, payload) {
  const response = await apiClient.patch(`/api/v1/documents/resumes/${resumeId}`, payload);
  return response.data.data.resume;
}

export async function confirmResume(resumeId) {
  const response = await apiClient.post(`/api/v1/documents/resumes/${resumeId}/confirm`);
  return response.data.data.resume;
}

export async function deleteResume(resumeId) {
  await apiClient.delete(`/api/v1/documents/resumes/${resumeId}`);
}

export async function uploadCertificate(file, metadata) {
  const form = new FormData();
  form.append("file", file);
  for (const [key, value] of Object.entries(metadata)) form.append(key, value);
  const options = multipart(form);
  const response = await apiClient.post("/api/v1/documents/certificates", options.data, { headers: options.headers });
  return response.data.data.certificate;
}

export async function updateCertificate(certificateId, payload) {
  const response = await apiClient.patch(`/api/v1/documents/certificates/${certificateId}`, payload);
  return response.data.data.certificate;
}

export async function deleteCertificate(certificateId) {
  await apiClient.delete(`/api/v1/documents/certificates/${certificateId}`);
}

export function downloadUrl(kind, documentId) {
  const base = import.meta.env.VITE_API_BASE_URL?.trim()?.replace(/\/$/, "") ?? "";
  return `${base}/api/v1/documents/${kind}/${documentId}/download`;
}
