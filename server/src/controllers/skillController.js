import { sendSuccess } from "../utils/response.js";

export function createSkillController({ skills, operations }) {
  return {
    get: async (req, res) => sendSuccess(res, {
      data: await skills.get(req.user.id), message: "Skill evidence loaded.", requestId: req.id,
    }),
    refresh: async (req, res) => {
      const outcome = await operations.run(req.user.id, "skill_refresh", {}, () => skills.refresh(req.user.id));
      return sendSuccess(res, {
        statusCode: 202,
        data: outcome.result ? { ...outcome.result, operation: outcome.operation } : { operation: outcome.operation },
        message: outcome.result ? "Skill evidence refreshed from eligible sources." : "Skill evidence refresh queued.", requestId: req.id,
      });
    },
    addManual: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: { evidence: await skills.addManual(req.user.id, req.validatedBody) },
      message: "Owner-entered evidence added.", requestId: req.id,
    }),
    update: async (req, res) => sendSuccess(res, {
      data: { evidence: await skills.update(req.user.id, req.params.evidenceId, req.validatedBody) },
      message: "Skill evidence review saved.", requestId: req.id,
    }),
    remove: async (req, res) => {
      await skills.removeManual(req.user.id, req.params.evidenceId);
      return sendSuccess(res, { message: "Manual evidence removed.", requestId: req.id });
    },
  };
}
