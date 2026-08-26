const serviceName = "careercompass-api";
const serviceVersion = "0.1.0";

export function createHealthController({ databaseHealth }) {
  return function healthController(req, res) {
    const database = databaseHealth();
    const healthy = database.status === "connected";

    res.status(200).json({
      success: true,
      data: {
        status: healthy ? "healthy" : "degraded",
        service: serviceName,
        version: serviceVersion,
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        database,
      },
      message: healthy
        ? "API and database are operational."
        : "API is operational, but the database is not connected.",
      error: null,
      details: null,
      requestId: req.id,
    });
  };
}
