import { describe, expect, it, vi } from "vitest";
import { createGeminiAdapter } from "../integrations/geminiAdapter.js";

function validGuidance() {
  return {
    explanation: "This explanation is grounded only in the supplied deterministic analysis context.",
    resumeRecommendations: [],
    projectRecommendations: [],
  };
}

describe("Gemini Interactions adapter", () => {
  it("uses JSON-schema structured output with storage and tools disabled", async () => {
    const create = vi.fn().mockResolvedValue({ status: "completed", output_text: JSON.stringify(validGuidance()) });
    const adapter = createGeminiAdapter({ interactions: { create } });
    await expect(adapter.generateGuidance({ immutableScore: 42 })).resolves.toEqual(validGuidance());
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      model: "gemini-3.7-flash",
      store: false,
      tools: [],
      generation_config: { max_output_tokens: 4_000 },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: expect.objectContaining({ type: "object", additionalProperties: false }),
      },
    }), { timeout: 30_000, maxRetries: 1 });
    expect(create.mock.calls[0][0].input).not.toContain("user-1");
  });

  it("classifies a safety refusal without exposing provider output", async () => {
    const adapter = createGeminiAdapter({ interactions: { create: vi.fn().mockResolvedValue({
      status: "failed",
      output_text: "",
      errors: [{ code: "SAFETY", message: "blocked by safety policy" }],
    }) } });
    await expect(adapter.generateGuidance({})).rejects.toMatchObject({ code: "AI_REFUSED" });
  });

  it("rejects schema-invalid JSON", async () => {
    const adapter = createGeminiAdapter({ interactions: { create: vi.fn().mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({ explanation: "too short", resumeRecommendations: [], projectRecommendations: [] }),
    }) } });
    await expect(adapter.generateGuidance({})).rejects.toMatchObject({ code: "AI_INVALID_OUTPUT" });
  });
});
