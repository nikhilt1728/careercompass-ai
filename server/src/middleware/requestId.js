import { randomUUID } from "node:crypto";

export function requestId(req, res, next) {
  const incomingRequestId = req.get("x-request-id")?.trim();
  req.id = incomingRequestId || randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
}
