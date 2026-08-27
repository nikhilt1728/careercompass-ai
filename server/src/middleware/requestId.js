import { randomUUID } from "node:crypto";

export function requestId(req, res, next) {
  const candidate = req.get("x-request-id")?.trim();
  const incomingRequestId = candidate && /^[A-Za-z0-9._:-]{1,100}$/.test(candidate) ? candidate : null;
  req.id = incomingRequestId || randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
}
