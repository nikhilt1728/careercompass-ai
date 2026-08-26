import { apiClient } from "./apiClient.js";

export async function getProfile() {
  const response = await apiClient.get("/api/v1/profile");
  return response.data.data.profile;
}

export async function updateProfile(profile) {
  const response = await apiClient.patch("/api/v1/profile", profile);
  return response.data.data.profile;
}
