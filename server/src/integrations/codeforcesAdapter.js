import { env } from "../config/env.js";
import { ProviderError } from "./providerError.js";

async function readMethod(method, parameters) {
  const url = new URL(`${env.CODEFORCES_API_URL}/${method}`);
  for (const [key, value] of Object.entries(parameters)) url.searchParams.set(key, value);
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(env.PROVIDER_TIMEOUT_MS) });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new ProviderError("PROVIDER_TIMEOUT", "Codeforces did not respond in time.", { retryable: true });
    }
    throw new ProviderError("PROVIDER_UNAVAILABLE", "Codeforces could not be reached.", { retryable: true });
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError("PROVIDER_MALFORMED_RESPONSE", "Codeforces returned malformed data.");
  }
  if (!response.ok || payload.status !== "OK") {
    const missing = String(payload.comment ?? "").toLowerCase().includes("not found");
    throw new ProviderError(
      missing ? "PROVIDER_PROFILE_NOT_FOUND" : "PROVIDER_UNAVAILABLE",
      missing ? "That Codeforces handle was not found." : "Codeforces rejected the request.",
      { statusCode: missing ? 404 : 502 },
    );
  }
  return payload.result;
}

function bucket(rating) {
  if (!rating) return "unrated";
  if (rating < 1_200) return "easy";
  if (rating < 1_900) return "medium";
  return "hard";
}

export const codeforcesAdapter = {
  async fetchProfile(handle) {
    const [users, submissions, ratings] = await Promise.all([
      readMethod("user.info", { handles: handle }),
      readMethod("user.status", { handle, from: "1", count: "10000" }),
      readMethod("user.rating", { handle }),
    ]);
    const user = users[0];
    if (!user) throw new ProviderError("PROVIDER_PROFILE_NOT_FOUND", "That Codeforces handle was not found.", { statusCode: 404 });

    const accepted = submissions.filter((submission) => submission.verdict === "OK");
    const solved = new Map();
    for (const submission of accepted) {
      const problem = submission.problem ?? {};
      const key = `${problem.contestId ?? ""}:${problem.index ?? problem.name}`;
      if (!solved.has(key)) solved.set(key, { problem, created: submission.creationTimeSeconds });
    }
    const difficulty = { easy: 0, medium: 0, hard: 0, unrated: 0 };
    const topics = {};
    let recentSolvedAt = null;
    for (const { problem, created } of solved.values()) {
      difficulty[bucket(problem.rating)] += 1;
      for (const tag of problem.tags ?? []) topics[tag] = (topics[tag] ?? 0) + 1;
      const date = new Date(created * 1_000);
      if (!recentSolvedAt || date > recentSolvedAt) recentSolvedAt = date;
    }
    return {
      identity: {
        externalId: handle.toLowerCase(),
        handle,
        profileUrl: `https://codeforces.com/profile/${encodeURIComponent(handle)}`,
        avatarUrl: user.titlePhoto ?? user.avatar ?? "",
        displayName: [user.firstName, user.lastName].filter(Boolean).join(" ") || handle,
      },
      snapshot: {
        provider: "codeforces",
        handle,
        rating: user.rating ?? null,
        maxRating: user.maxRating ?? null,
        rank: user.rank ?? "unrated",
        contests: ratings.length,
        solvedTotal: solved.size,
        solvedByDifficulty: difficulty,
        topicCounts: topics,
        recentSolvedAt,
        provenance: "codeforces_api",
        limitations: ["Codeforces sync analyses the latest 10,000 submissions."],
      },
    };
  },
};
