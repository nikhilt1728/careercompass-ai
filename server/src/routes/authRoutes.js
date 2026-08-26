import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { createAuthController } from "../controllers/authController.js";
import { env } from "../config/env.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from "../validators/authSchemas.js";

export function createAuthRouter(dependencies) {
  const router = Router();
  const controller = createAuthController(dependencies);
  const authenticate = createAuthenticate(dependencies);
  const authenticationLimiter = rateLimit({
    windowMs: 15 * 60 * 1_000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    message: {
      success: false,
      data: null,
      message: "Too many authentication attempts. Try again later.",
      error: "RATE_LIMITED",
      details: null,
      requestId: null,
    },
  });

  router.post(
    "/register",
    authenticationLimiter,
    validateBody(registerSchema),
    controller.register,
  );
  router.post(
    "/login",
    authenticationLimiter,
    validateBody(loginSchema),
    controller.login,
  );
  router.post("/refresh", authenticationLimiter, controller.refresh);
  router.post("/logout", controller.logout);
  router.get("/session", authenticate, controller.session);
  router.post(
    "/change-password",
    authenticate,
    validateBody(changePasswordSchema),
    controller.changePassword,
  );
  return router;
}
