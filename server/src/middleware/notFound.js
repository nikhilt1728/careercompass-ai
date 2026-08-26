export function notFound(req, res) {
  res.status(404).json({
    success: false,
    data: null,
    message: "The requested API route does not exist.",
    error: "NOT_FOUND",
    details: null,
    requestId: req.id,
  });
}
