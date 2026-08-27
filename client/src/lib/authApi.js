import { apiClient } from "./apiClient.js";

function responseUser(response) {
  return response.data.data.user;
}

export async function registerAccount(credentials) {
  return responseUser(await apiClient.post("/api/v1/auth/register", credentials));
}

export async function loginAccount(credentials) {
  return responseUser(await apiClient.post("/api/v1/auth/login", credentials));
}

export async function getSession() {
  return responseUser(await apiClient.get("/api/v1/auth/session"));
}

export async function refreshSession() {
  return responseUser(await apiClient.post("/api/v1/auth/refresh"));
}

export async function restoreSession() {
  try {
    return await getSession();
  } catch (error) {
    if (error?.response?.status !== 401) {
      throw error;
    }
  }

  try {
    return await refreshSession();
  } catch (error) {
    if (error?.response?.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function logoutAccount() {
  await apiClient.post("/api/v1/auth/logout");
}

export async function changeAccountPassword(passwords) {
  return responseUser(
    await apiClient.post("/api/v1/auth/change-password", passwords),
  );
}

export async function deleteAccount() {
  await apiClient.delete("/api/v1/account");
}

export async function exportAccountData() {
  const response = await apiClient.get("/api/v1/account/export");
  return response.data.data.export;
}
