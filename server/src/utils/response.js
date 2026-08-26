export function sendSuccess(
  res,
  { statusCode = 200, data = null, message, requestId },
) {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
    error: null,
    details: null,
    requestId,
  });
}
