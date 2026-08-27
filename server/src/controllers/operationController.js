import { sendSuccess } from "../utils/response.js";

export function createOperationController({ operations }) {
  return {
    list: async (req, res) => sendSuccess(res, {
      data: { operations: await operations.list(req.user.id) }, message: "Recent operations loaded.", requestId: req.id,
    }),
    get: async (req, res) => sendSuccess(res, {
      data: { operation: await operations.get(req.user.id, req.params.operationId) }, message: "Operation status loaded.", requestId: req.id,
    }),
  };
}
