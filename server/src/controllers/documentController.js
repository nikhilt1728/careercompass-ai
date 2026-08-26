import { sendSuccess } from "../utils/response.js";

function disposition(name) {
  return `attachment; filename="${name.replace(/["\\\r\n]/g, "_")}"`;
}

export function createDocumentController({ documents }) {
  return {
    uploadResume: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: { resume: await documents.uploadResume(req.user.id, req.file) },
      message: "Resume uploaded. Review extracted text before confirming it.",
      requestId: req.id,
    }),
    listResumes: async (req, res) => sendSuccess(res, {
      data: { resumes: await documents.listResumes(req.user.id) },
      message: "Resumes loaded.", requestId: req.id,
    }),
    getResume: async (req, res) => sendSuccess(res, {
      data: { resume: await documents.getResume(req.user.id, req.params.resumeId) },
      message: "Resume loaded.", requestId: req.id,
    }),
    reviewResume: async (req, res) => sendSuccess(res, {
      data: { resume: await documents.reviewResume(req.user.id, req.params.resumeId, req.validatedBody) },
      message: "Resume review saved.", requestId: req.id,
    }),
    confirmResume: async (req, res) => sendSuccess(res, {
      data: { resume: await documents.confirmResume(req.user.id, req.params.resumeId) },
      message: "Resume text confirmed by its owner.", requestId: req.id,
    }),
    deleteResume: async (req, res) => {
      await documents.remove(req.user.id, "resume", req.params.resumeId);
      return sendSuccess(res, { message: "Resume and private file deleted.", requestId: req.id });
    },
    uploadCertificate: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: { certificate: await documents.uploadCertificate(req.user.id, req.file, req.validatedBody) },
      message: "Certificate uploaded as owner-supplied evidence.", requestId: req.id,
    }),
    listCertificates: async (req, res) => sendSuccess(res, {
      data: { certificates: await documents.listCertificates(req.user.id) },
      message: "Certificates loaded.", requestId: req.id,
    }),
    updateCertificate: async (req, res) => sendSuccess(res, {
      data: { certificate: await documents.updateCertificate(req.user.id, req.params.certificateId, req.validatedBody) },
      message: "Certificate review saved.", requestId: req.id,
    }),
    deleteCertificate: async (req, res) => {
      await documents.remove(req.user.id, "certificate", req.params.certificateId);
      return sendSuccess(res, { message: "Certificate and private file deleted.", requestId: req.id });
    },
    download: async (req, res) => {
      const kind = req.path.startsWith("/resumes/") ? "resume" : "certificate";
      const result = await documents.download(req.user.id, kind, req.params.documentId);
      res.set("Content-Type", result.document.mimeType);
      res.set("Content-Disposition", disposition(result.document.originalName));
      res.set("Cache-Control", "private, no-store");
      res.send(result.buffer);
    },
  };
}
