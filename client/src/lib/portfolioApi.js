import { apiClient } from "./apiClient.js";

export async function getPortfolioEditor() {
  const response = await apiClient.get("/api/v1/portfolio");
  return response.data.data;
}

export async function updatePortfolio(payload) {
  const response = await apiClient.patch("/api/v1/portfolio", payload);
  return response.data.data.portfolio;
}

export async function publishPortfolio() {
  const response = await apiClient.post("/api/v1/portfolio/publish");
  return response.data.data.portfolio;
}

export async function unpublishPortfolio() {
  const response = await apiClient.post("/api/v1/portfolio/unpublish");
  return response.data.data.portfolio;
}

export async function getPublicPortfolio(slug) {
  const response = await apiClient.get(`/api/v1/public/${slug}`);
  return response.data.data.portfolio;
}

export function publicResumeUrl(slug) {
  const base = import.meta.env.VITE_API_BASE_URL?.trim()?.replace(/\/$/, "") ?? "";
  return `${base}/api/v1/public/${slug}/resume`;
}
