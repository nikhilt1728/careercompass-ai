import { sendSuccess } from "../utils/response.js";

export function createGuidanceController({ guidance }) {
  return {
    overview: async (req, res) => sendSuccess(res, {
      data: await guidance.overview(req.user.id), message: "Guidance workspace loaded.", requestId: req.id,
    }),
    generate: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: await guidance.generate(req.user.id, req.params.analysisId),
      message: "Evidence-backed guidance and roadmap generated.", requestId: req.id,
    }),
    updateTask: async (req, res) => sendSuccess(res, {
      data: { roadmap: await guidance.updateTask(req.user.id, req.params.roadmapId, req.params.taskId, req.validatedBody.status) },
      message: "Roadmap task status saved.", requestId: req.id,
    }),
    extractJob: async (req, res) => sendSuccess(res, {
      data: { job: await guidance.extractJob(req.user.id, req.params.jobId) },
      message: "AI extraction draft created. Owner review is required before scoring.", requestId: req.id,
    }),
  };
}
