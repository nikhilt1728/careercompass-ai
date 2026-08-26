import { Router } from "express";
import { createPortfolioController } from "../controllers/portfolioController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import { portfolioSchema } from "../validators/portfolioSchemas.js";

export function createPortfolioRouter(dependencies) {
  const router = Router();
  const controller = createPortfolioController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/", controller.editor);
  router.patch("/", validateBody(portfolioSchema), controller.update);
  router.post("/publish", controller.publish);
  router.post("/unpublish", controller.unpublish);
  return router;
}

export function createPublicPortfolioRouter(dependencies) {
  const router = Router();
  const controller = createPortfolioController(dependencies);
  router.get("/:slug", controller.publicView);
  router.get("/:slug/resume", controller.publicResume);
  return router;
}
