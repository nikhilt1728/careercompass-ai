const serviceName = "careercompass-api";
const serviceVersion = "1.0.0";

export function createHealthController({ databaseHealth, operations }) {
  return async function healthController(req, res) {
    const [database, queue] = await Promise.all([databaseHealth(), operations.health()]);
    const healthy = database.status === "connected" && !["degraded", "unavailable"].includes(queue.status);

    res.status(200).json({
      success: true,
      data: {
        status: healthy ? "healthy" : "degraded",
        service: serviceName,
        version: serviceVersion,
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        database,
        queue,
      },
      message: healthy
        ? "API and database are operational."
        : database.status !== "connected"
          ? "API is operational, but the database is not connected."
          : "API is operational, but the background worker is degraded.",
      error: null,
      details: null,
      requestId: req.id,
    });
  };
}
