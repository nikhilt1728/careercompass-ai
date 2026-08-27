import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

function containsUnsafeKey(value) {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(containsUnsafeKey);
  return Object.entries(value).some(([key, nested]) => key.startsWith("$") || key.includes(".") || containsUnsafeKey(nested));
}

export function rejectUnsafeKeys(req, _res, next) {
  if (containsUnsafeKey(req.body) || containsUnsafeKey(req.query) || containsUnsafeKey(req.params)) {
    next(new ApiError(400, "UNSAFE_REQUEST_KEY", "The request contains a disallowed key."));
    return;
  }
  next();
}

export function requireRequestedWith(req, _res, next) {
  if (env.NODE_ENV === "test" || safeMethods.has(req.method) || req.get("x-requested-with") === "CareerCompass") {
    next();
    return;
  }
  next(new ApiError(403, "REQUEST_ORIGIN_REQUIRED", "This state-changing request is missing the application origin marker."));
}
