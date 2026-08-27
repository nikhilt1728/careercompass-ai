import { sendSuccess } from "../utils/response.js";

export function createReadinessController({ readiness, operations }) {
  return {
    get: async (req, res) => sendSuccess(res, {
      data: await readiness.get(req.user.id), message: "Readiness history loaded.", requestId: req.id,
    }),
    calculate: async (req, res) => {
      const outcome = await operations.run(req.user.id, "readiness_calculate", {}, () => readiness.calculate(req.user.id));
      return sendSuccess(res, {
        statusCode: outcome.result ? 201 : 202,
        data: outcome.result ? { snapshot: outcome.result, operation: outcome.operation } : { operation: outcome.operation },
        message: outcome.result ? "Deterministic readiness snapshot calculated." : "Readiness calculation queued.", requestId: req.id,
      });
    },
  };
}
