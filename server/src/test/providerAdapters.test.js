import { afterEach, describe, expect, it, vi } from "vitest";
import { codeforcesAdapter } from "../integrations/codeforcesAdapter.js";
import { leetcodeManualAdapter } from "../integrations/leetcodeManualAdapter.js";
import { githubAdapter } from "../integrations/githubAdapter.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("GitHub provider adapter", () => {
  it("normalizes a revalidated OAuth identity", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({
      id: 42,
      login: "evidence-user",
      html_url: "https://github.com/evidence-user",
      avatar_url: "https://avatars.githubusercontent.com/u/42",
      name: "Evidence User",
    })));

    await expect(githubAdapter.fetchIdentity("secret-token")).resolves.toEqual({
      externalId: "42",
      handle: "evidence-user",
      profileUrl: "https://github.com/evidence-user",
      avatarUrl: "https://avatars.githubusercontent.com/u/42",
      displayName: "Evidence User",
    });
  });

  it("classifies revoked authorization without exposing upstream data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ token: "must-not-leak" }, 401)));
    await expect(githubAdapter.fetchIdentity("secret-token")).rejects.toMatchObject({
      code: "PROVIDER_AUTH_REVOKED",
      statusCode: 401,
    });
  });
});

describe("Codeforces provider adapter", () => {
  it("deduplicates accepted problems and derives explainable aggregates", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input) => {
      const url = String(input);
      if (url.includes("user.info")) {
        return jsonResponse({ status: "OK", result: [{ handle: "student", rating: 1400, maxRating: 1500, rank: "specialist" }] });
      }
      if (url.includes("user.rating")) {
        return jsonResponse({ status: "OK", result: [{ contestId: 1 }, { contestId: 2 }] });
      }
      return jsonResponse({
        status: "OK",
        result: [
          { verdict: "OK", creationTimeSeconds: 1_700_000_000, problem: { contestId: 1, index: "A", rating: 800, tags: ["math"] } },
          { verdict: "OK", creationTimeSeconds: 1_700_000_100, problem: { contestId: 1, index: "A", rating: 800, tags: ["math"] } },
          { verdict: "WRONG_ANSWER", creationTimeSeconds: 1_700_000_200, problem: { contestId: 2, index: "B", rating: 2000, tags: ["graphs"] } },
          { verdict: "OK", creationTimeSeconds: 1_700_000_300, problem: { contestId: 3, index: "C", rating: 2000, tags: ["graphs"] } },
        ],
      });
    }));

    const result = await codeforcesAdapter.fetchProfile("student");
    expect(result.snapshot).toMatchObject({
      rating: 1400,
      maxRating: 1500,
      contests: 2,
      solvedTotal: 2,
      solvedByDifficulty: { easy: 1, hard: 1 },
      topicCounts: { math: 1, graphs: 1 },
      provenance: "codeforces_api",
    });
  });
});

describe("LeetCode manual adapter", () => {
  it("normalizes owner-supplied ratings, contests, and problem topics", () => {
    const snapshot = leetcodeManualAdapter.parse({
      handle: "student",
      format: "json",
      rating: 1725,
      contests: 14,
      ranking: "84000",
      totalSolved: 450,
      content: JSON.stringify({
        solved: [
          { slug: "two-sum", difficulty: "Easy", tags: ["Array", "Hash Table"] },
          { slug: "island-count", difficulty: "Medium", tags: ["Graph", "Array"] },
        ],
      }),
    });

    expect(snapshot).toMatchObject({
      provider: "leetcode",
      rating: 1725,
      contests: 14,
      rank: "84000",
      solvedTotal: 450,
      topicCounts: { Array: 2, "Hash Table": 1, Graph: 1 },
      provenance: "manual_json",
    });
  });
});
