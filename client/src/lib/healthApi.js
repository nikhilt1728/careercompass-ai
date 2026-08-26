import axios from "axios";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

const apiClient = axios.create({
  baseURL: configuredBaseUrl ? configuredBaseUrl.replace(/\/$/, "") : "",
  timeout: 8_000,
  headers: {
    Accept: "application/json",
  },
});

export async function getHealth({ signal } = {}) {
  const response = await apiClient.get("/api/v1/health", { signal });
  return response.data;
}
