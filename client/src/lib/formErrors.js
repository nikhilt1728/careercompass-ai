import { apiErrorMessage } from "./apiClient.js";

export function applyApiFormError(error, setError, fallbackMessage) {
  const details = error?.response?.data?.details;

  if (Array.isArray(details)) {
    for (const detail of details) {
      if (detail.field) {
        setError(detail.field, { type: "server", message: detail.message });
      }
    }
  }

  setError("root", {
    type: "server",
    message: apiErrorMessage(error, fallbackMessage),
  });
}
