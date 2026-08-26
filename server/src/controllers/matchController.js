import { sendSuccess } from "../utils/response.js";

export function createMatchController({ matches }) {
  return {
    createJob: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: { job: await matches.createJob(req.user.id, req.validatedBody) },
      message: req.validatedBody.confirmed ? "Job saved with owner-confirmed requirements." : "Job parsed. Review requirements before analysis.",
      requestId: req.id,
    }),
    listJobs: async (req, res) => sendSuccess(res, {
      data: { jobs: await matches.listJobs(req.user.id) }, message: "Jobs loaded.", requestId: req.id,
    }),
    getJob: async (req, res) => sendSuccess(res, {
      data: await matches.getJob(req.user.id, req.params.jobId), message: "Job and analysis history loaded.", requestId: req.id,
    }),
    updateJob: async (req, res) => sendSuccess(res, {
      data: { job: await matches.updateJob(req.user.id, req.params.jobId, req.validatedBody) },
      message: "Job requirements saved.", requestId: req.id,
    }),
    deleteJob: async (req, res) => {
      await matches.deleteJob(req.user.id, req.params.jobId);
      return sendSuccess(res, { message: "Job and its analyses deleted.", requestId: req.id });
    },
    analyze: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: { analysis: await matches.analyze(req.user.id, req.params.jobId) },
      message: "Deterministic match analysis completed.", requestId: req.id,
    }),
    getAnalysis: async (req, res) => sendSuccess(res, {
      data: { analysis: await matches.getAnalysis(req.user.id, req.params.analysisId) },
      message: "Match analysis loaded.", requestId: req.id,
    }),
  };
}
