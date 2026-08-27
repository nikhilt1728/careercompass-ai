import { Router } from "express";
import { createOperationController } from "../controllers/operationController.js";
import { createAuthenticate } from "../middleware/authenticate.js";

export function createOperationRouter(dependencies) {
  const router = Router();
  const controller = createOperationController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/", controller.list);
  router.get("/:operationId", controller.get);
  return router;
}
