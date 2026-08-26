import { ProviderError } from "./providerError.js";

function difficultyBucket(value) {
  const normalized = String(value ?? "").toLowerCase();
  return ["easy", "medium", "hard"].includes(normalized) ? normalized : "unrated";
}

function snapshotFromProblems(handle, problems, provenance, totals = {}) {
  const unique = new Map();
  for (const problem of problems) {
    const key = problem.slug ?? problem.title ?? problem.questionTitleSlug;
    if (key) unique.set(String(key), problem);
  }
  const solvedByDifficulty = { easy: 0, medium: 0, hard: 0, unrated: 0 };
  const topicCounts = {};
  let recentSolvedAt = null;
  for (const problem of unique.values()) {
    solvedByDifficulty[difficultyBucket(problem.difficulty)] += 1;
    const tags = Array.isArray(problem.tags) ? problem.tags : String(problem.tags ?? "").split("|");
    for (const rawTag of tags) {
      const tag = String(rawTag).trim();
      if (tag) topicCounts[tag] = (topicCounts[tag] ?? 0) + 1;
    }
    const date = problem.submittedAt ? new Date(problem.submittedAt) : null;
    if (date && !Number.isNaN(date.valueOf()) && (!recentSolvedAt || date > recentSolvedAt)) recentSolvedAt = date;
  }
  return {
    provider: "leetcode",
    handle,
    rating: Number.isFinite(Number(totals.rating)) ? Number(totals.rating) : null,
    maxRating: null,
    rank: totals.ranking ? String(totals.ranking) : "",
    contests: Number(totals.contests ?? 0),
    solvedTotal: Number(totals.totalSolved ?? unique.size),
    solvedByDifficulty,
    topicCounts,
    recentSolvedAt,
    provenance,
    limitations: [
      "LeetCode data was manually supplied by the account owner and is not provider-verified.",
      "CareerCompass does not request or store LeetCode passwords or session cookies.",
    ],
  };
}

export const leetcodeManualAdapter = {
  parse({ handle, format, content }) {
    if (format === "json") {
      try {
        const parsed = JSON.parse(content);
        const problems = Array.isArray(parsed) ? parsed : parsed.solved ?? parsed.problems ?? [];
        if (!Array.isArray(problems)) throw new Error("Problems must be an array");
        return snapshotFromProblems(handle, problems, "manual_json", parsed);
      } catch {
        throw new ProviderError("MANUAL_IMPORT_INVALID", "The LeetCode JSON import is invalid.", { statusCode: 400 });
      }
    }

    const [headerLine, ...rows] = content.trim().split(/\r?\n/);
    const headers = headerLine?.split(",").map((value) => value.trim());
    if (!headers?.includes("title") && !headers?.includes("slug")) {
      throw new ProviderError("MANUAL_IMPORT_INVALID", "CSV must include a title or slug column.", { statusCode: 400 });
    }
    const problems = rows.filter(Boolean).map((row) => {
      const values = row.split(",").map((value) => value.trim());
      return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
    });
    return snapshotFromProblems(handle, problems, "manual_csv");
  },
};
