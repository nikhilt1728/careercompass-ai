import { createHash } from "node:crypto";
import { env } from "../config/env.js";

function safeUserId(userId) {
  return userId ? createHash("sha256").update(String(userId)).digest("hex").slice(0, 12) : null;
}

export function requestLogger(req, res, next) {
  if (env.NODE_ENV === "test") return next();
  const started = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1_000_000;
    console.info(JSON.stringify({
      event: "http.request",
      requestId: req.id,
      method: req.method,
      route: req.route?.path ?? req.path,
      status: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      user: safeUserId(req.user?.id),
    }));
  });
  next();
}
