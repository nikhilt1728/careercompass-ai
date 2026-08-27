import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

export function sensitiveRateLimit({ limit, windowMs = 15 * 60 * 1_000, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    handler: (req, res) => res.status(429).json({
      success: false,
      data: null,
      message,
      error: "RATE_LIMITED",
      details: null,
      requestId: req.id,
    }),
  });
}

export const uploadRateLimit = sensitiveRateLimit({ limit: 30, message: "Too many uploads. Try again later." });
export const providerRateLimit = sensitiveRateLimit({ limit: 30, message: "Too many provider operations. Try again later." });
export const aiRateLimit = sensitiveRateLimit({ limit: 10, windowMs: 60 * 60 * 1_000, message: "Too many AI operations. Try again later." });
