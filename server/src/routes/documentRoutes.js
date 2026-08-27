import { Router } from "express";
import multer from "multer";
import { env } from "../config/env.js";
import { createDocumentController } from "../controllers/documentController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate.js";
import {
  certificateUpdateSchema,
  certificateUploadSchema,
  resumeReviewSchema,
} from "../validators/documentSchemas.js";
import { uploadRateLimit } from "../middleware/rateLimits.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { files: 1, fileSize: env.MAX_UPLOAD_BYTES } });

export function createDocumentRouter(dependencies) {
  const router = Router();
  const controller = createDocumentController(dependencies);
  router.use(createAuthenticate(dependencies));
  router.get("/resumes", controller.listResumes);
  router.post("/resumes", uploadRateLimit, upload.single("file"), controller.uploadResume);
  router.get("/resumes/:resumeId", controller.getResume);
  router.patch("/resumes/:resumeId", validateBody(resumeReviewSchema), controller.reviewResume);
  router.post("/resumes/:resumeId/confirm", controller.confirmResume);
  router.delete("/resumes/:resumeId", controller.deleteResume);
  router.get("/certificates", controller.listCertificates);
  router.post("/certificates", uploadRateLimit, upload.single("file"), validateBody(certificateUploadSchema), controller.uploadCertificate);
  router.patch("/certificates/:certificateId", validateBody(certificateUpdateSchema), controller.updateCertificate);
  router.delete("/certificates/:certificateId", controller.deleteCertificate);
  router.get("/resumes/:documentId/download", controller.download);
  router.get("/certificates/:documentId/download", controller.download);
  return router;
}
