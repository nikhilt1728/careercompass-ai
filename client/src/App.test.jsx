import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";
import { getHealth } from "./lib/healthApi.js";

vi.mock("./lib/healthApi.js", () => ({
  getHealth: vi.fn(),
}));

const healthyResponse = {
  success: true,
  data: {
    status: "healthy",
    service: "careercompass-api",
    version: "0.1.0",
    timestamp: "2026-08-25T18:30:00.000Z",
    uptimeSeconds: 42,
    database: {
      status: "connected",
      readyState: 1,
    },
  },
  message: "API and database are operational.",
  error: null,
  details: null,
  requestId: "request-id",
};

describe("App", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the live API and database health response", async () => {
    getHealth.mockResolvedValue(healthyResponse);

    render(<App />);

    expect(await screen.findByText("All systems operational")).toBeInTheDocument();
    expect(screen.getByText("API connected")).toBeInTheDocument();
    expect(screen.getByText("MongoDB connected")).toBeInTheDocument();
    expect(screen.getByText("Mongoose ready state: 1")).toBeInTheDocument();
  });

  it("shows an actionable error when the API is unavailable", async () => {
    getHealth.mockRejectedValue(new Error("Network error"));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The API did not respond",
    );
    expect(screen.getByText("Connection failed")).toBeInTheDocument();
  });

  it("allows the user to retry a failed health check", async () => {
    const user = userEvent.setup();
    getHealth
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(healthyResponse);

    render(<App />);

    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Check again" }));

    expect(await screen.findByText("All systems operational")).toBeInTheDocument();
    expect(getHealth).toHaveBeenCalledTimes(2);
  });
});
