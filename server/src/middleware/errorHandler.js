export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  const uploadTooLarge = error.code === "LIMIT_FILE_SIZE";
  const invalidIdentifier = error.name === "CastError";
  const duplicate = error?.code === 11_000;
  const statusCode = uploadTooLarge
    ? 413
    : invalidIdentifier
      ? 400
      : duplicate
        ? 409
    : Number.isInteger(error.statusCode)
      ? error.statusCode
      : 500;
  const production = process.env.NODE_ENV === "production";

  if (!production && statusCode >= 500) {
    console.error(`[${req.id}]`, error);
  }

  res.status(statusCode).json({
    success: false,
    data: null,
    message:
      statusCode >= 500 && production
        ? "An unexpected server error occurred."
        : error.message || "An unexpected server error occurred.",
    error: uploadTooLarge ? "UPLOAD_TOO_LARGE" : invalidIdentifier ? "INVALID_IDENTIFIER" : duplicate ? "DUPLICATE_RESOURCE" : error.code || "INTERNAL_SERVER_ERROR",
    details: error.details ?? null,
    requestId: req.id,
  });
}
