import { ApiError } from "../utils/ApiError.js";

export function validateBody(schema) {
  return function bodyValidation(req, res, next) {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          "The request body is invalid.",
          result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        ),
      );
      return;
    }

    req.validatedBody = result.data;
    next();
  };
}
