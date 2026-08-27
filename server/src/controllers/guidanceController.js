import { sendSuccess } from "../utils/response.js";

export function createGuidanceController({ guidance, operations }) {
  return {
    overview: async (req, res) => sendSuccess(res, {
      data: await guidance.overview(req.user.id), message: "Guidance workspace loaded.", requestId: req.id,
    }),
    generate: async (req, res) => {
      const payload = { analysisId: req.params.analysisId };
      const outcome = await operations.run(req.user.id, "guidance_generate", payload, () => guidance.generate(req.user.id, payload.analysisId));
      return sendSuccess(res, {
        statusCode: outcome.result ? 201 : 202,
        data: outcome.result ? { ...outcome.result, operation: outcome.operation } : { operation: outcome.operation },
        message: outcome.result ? "Evidence-backed guidance and roadmap generated." : "Guidance generation queued.", requestId: req.id,
      });
    },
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
