import axios from "axios";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const apiClient = axios.create({
  baseURL: configuredBaseUrl ? configuredBaseUrl.replace(/\/$/, "") : "",
  timeout: 8_000,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export function apiErrorMessage(error, fallback) {
  return error?.response?.data?.message ?? fallback;
}
