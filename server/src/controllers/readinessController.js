import { sendSuccess } from "../utils/response.js";

export function createReadinessController({ readiness }) {
  return {
    get: async (req, res) => sendSuccess(res, {
      data: await readiness.get(req.user.id), message: "Readiness history loaded.", requestId: req.id,
    }),
    calculate: async (req, res) => sendSuccess(res, {
      statusCode: 201,
      data: { snapshot: await readiness.calculate(req.user.id) },
      message: "Deterministic readiness snapshot calculated.", requestId: req.id,
    }),
  };
}
