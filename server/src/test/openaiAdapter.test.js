import { describe, expect, it, vi } from "vitest";
import { createOpenAIAdapter } from "../integrations/openaiAdapter.js";

function validGuidance() {
  return {
    explanation: "This explanation is grounded only in the supplied deterministic analysis context.",
    resumeRecommendations: [],
    projectRecommendations: [],
  };
}

describe("OpenAI Responses adapter", () => {
  it("uses strict structured output with storage disabled", async () => {
    const parse = vi.fn().mockResolvedValue({ output_parsed: validGuidance(), output: [] });
    const adapter = createOpenAIAdapter({ responses: { parse } });
    await expect(adapter.generateGuidance("user-1", { immutableScore: 42 })).resolves.toEqual(validGuidance());
    expect(parse).toHaveBeenCalledWith(expect.objectContaining({
      model: "gpt-5.6-terra",
      store: false,
      reasoning: { effort: "low" },
      text: { format: expect.objectContaining({ type: "json_schema", strict: true }) },
      safety_identifier: expect.stringMatching(/^[a-f0-9]{64}$/),
    }));
    expect(parse.mock.calls[0][0].input).not.toContain("user-1");
  });

  it("classifies a refusal without exposing model output", async () => {
    const adapter = createOpenAIAdapter({ responses: { parse: vi.fn().mockResolvedValue({
      output_parsed: null,
      output: [{ content: [{ type: "refusal", refusal: "not returned to client" }] }],
    }) } });
    await expect(adapter.generateGuidance("user-1", {})).rejects.toMatchObject({ code: "AI_REFUSED" });
  });
});
