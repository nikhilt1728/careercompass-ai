import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

describe("GET /api/v1/health", () => {
  it("returns the common envelope and connected database state", async () => {
    const app = createApp({
      databaseHealth: () => ({ status: "connected", readyState: 1 }),
    });

    const response = await request(app)
      .get("/api/v1/health")
      .set("x-request-id", "test-request-id")
      .expect(200);

    expect(response.headers["x-request-id"]).toBe("test-request-id");
    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: "healthy",
        service: "careercompass-api",
        version: "1.0.0",
        database: {
          status: "connected",
          readyState: 1,
        },
      },
      message: "API and database are operational.",
      error: null,
      details: null,
      requestId: "test-request-id",
    });
    expect(response.body.data.timestamp).toEqual(expect.any(String));
    expect(response.body.data.uptimeSeconds).toEqual(expect.any(Number));
  });

  it("truthfully reports a degraded database state", async () => {
    const app = createApp({
      databaseHealth: () => ({ status: "disconnected", readyState: 0 }),
    });

    const response = await request(app).get("/api/v1/health").expect(200);

    expect(response.body.data).toMatchObject({
      status: "degraded",
      database: {
        status: "disconnected",
        readyState: 0,
      },
    });
    expect(response.body.message).toContain("database is not connected");
  });
});

describe("unknown API routes", () => {
  it("returns a safe 404 response envelope", async () => {
    const app = createApp();
    const response = await request(app).get("/api/v1/unknown").expect(404);

    expect(response.body).toMatchObject({
      success: false,
      data: null,
      error: "NOT_FOUND",
      details: null,
    });
    expect(response.body.requestId).toEqual(expect.any(String));
  });
});
