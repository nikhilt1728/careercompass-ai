import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadinessPage } from "./pages/ReadinessPage.jsx";
import { getReadiness } from "./lib/readinessApi.js";

vi.mock("./lib/readinessApi.js", () => ({ getReadiness: vi.fn(), calculateReadiness: vi.fn() }));
vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  BarChart: ({ children }) => <div>{children}</div>,
  LineChart: ({ children }) => <div>{children}</div>,
  Bar: () => null,
  Line: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

const category = (score, missingData = false) => ({ score, weight: 20, contribution: score / 5, confidence: 0.8, evidence: [], strengths: ["Grounded strength"], weaknesses: missingData ? ["Evidence gap"] : [], missingData, nextAction: "Add evidence." });

describe("readiness score presentation", () => {
  beforeEach(() => {
    getReadiness.mockResolvedValue({
      latest: {
        scoringVersion: "readiness-v1",
        overallScore: 72,
        overallConfidence: 0.8,
        evaluatedAt: "2026-08-27T00:00:00.000Z",
        nextAction: "Strengthen one project with measurable outcomes.",
        missingDataFlags: ["resumeCompletenessAndQuality"],
        categories: {
          dsaAndCodingPerformance: category(75),
          projectQualityAndDepth: category(70),
          technicalSkillCoverage: category(80),
          resumeCompletenessAndQuality: category(55, true),
          learningConsistencyAndActivity: category(80),
        },
      },
      history: [],
    });
  });

  it("renders the versioned score, confidence, evidence gap, and next action", async () => {
    render(<ReadinessPage />);
    expect(await screen.findByText("72")).toBeInTheDocument();
    expect(screen.getByText("readiness-v1")).toBeInTheDocument();
    expect(screen.getByText("Confidence 80%")).toBeInTheDocument();
    expect(screen.getByText(/Insufficient evidence: Resume/)).toBeInTheDocument();
    expect(screen.getByText("Strengthen one project with measurable outcomes.")).toBeInTheDocument();
  });
});
