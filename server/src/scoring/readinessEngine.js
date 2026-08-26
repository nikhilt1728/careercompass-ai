export const readinessScoringVersion = "readiness-v1";

export const readinessWeights = Object.freeze({
  dsaAndCodingPerformance: 30,
  projectQualityAndDepth: 25,
  technicalSkillCoverage: 20,
  resumeCompletenessAndQuality: 15,
  learningConsistencyAndActivity: 10,
});

function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

function daysSince(date, evaluatedAt) {
  if (!date) return null;
  return Math.max(0, (evaluatedAt.valueOf() - new Date(date).valueOf()) / 86_400_000);
}

function activityScore(date, evaluatedAt) {
  const days = daysSince(date, evaluatedAt);
  if (days === null) return 0;
  if (days <= 30) return 100;
  if (days <= 90) return 80;
  if (days <= 180) return 60;
  if (days <= 365) return 35;
  return 10;
}

function latestDate(values) {
  return values.filter(Boolean).map((value) => new Date(value)).sort((a, b) => a - b).at(-1) ?? null;
}

function category(score, weight, confidence, evidence, strengths, weaknesses, missingData, nextAction) {
  const normalized = clamp(score);
  return {
    score: Math.round(normalized),
    weight,
    contribution: Number((normalized * weight / 100).toFixed(2)),
    confidence: Number(clamp(confidence * 100).toFixed(0)) / 100,
    evidence,
    strengths,
    weaknesses,
    missingData,
    nextAction,
  };
}

function codingCategory(inputs, evaluatedAt) {
  const scores = inputs.codingProfiles.map((profile) => {
    const difficulty = profile.solvedByDifficulty ?? { medium: 0, hard: 0 };
    return {
      provider: profile.provider,
      provenance: profile.provenance,
      score:
        Math.min(45, (profile.solvedTotal / 200) * 45) +
        Math.min(20, ((difficulty.medium ?? 0) + (difficulty.hard ?? 0) * 2) / 100 * 20) +
        Math.min(15, (profile.contests / 20) * 15) +
        activityScore(profile.recentSolvedAt, evaluatedAt) * 0.15 +
        Math.min(5, ((profile.rating ?? 0) / 2_000) * 5),
    };
  });
  const best = scores.sort((a, b) => b.score - a.score)[0];
  return category(
    best?.score ?? 0,
    readinessWeights.dsaAndCodingPerformance,
    best ? (best.provenance === "codeforces_api" ? 1 : 0.6) : 0,
    inputs.codingProfiles.map((item) => ({ provider: item.provider, solvedTotal: item.solvedTotal, contests: item.contests, recentSolvedAt: item.recentSolvedAt, provenance: item.provenance })),
    best?.score >= 65 ? ["Coding evidence shows sustained depth or activity."] : [],
    best ? (best.score < 65 ? ["Coding depth, contest practice, or recent activity is below the current readiness threshold."] : []) : ["No coding-profile evidence is available."],
    !best,
    best ? "Practice role-relevant problems consistently and sync the provider after new accepted work." : "Connect Codeforces or import clearly labeled LeetCode evidence, then refresh readiness.",
  );
}

function repositoryScore(repository, evaluatedAt) {
  return (
    (repository.description ? 20 : 0) +
    Math.min(15, (repository.topics.length / 3) * 15) +
    Math.min(20, (repository.languages.length / 3) * 20) +
    activityScore(repository.pushedAt, evaluatedAt) * 0.3 +
    (!repository.fork && !repository.archived ? 15 : 0)
  );
}

function projectCategory(inputs, evaluatedAt) {
  const ranked = inputs.repositories.map((repository) => ({ ...repository, score: repositoryScore(repository, evaluatedAt) })).sort((a, b) => b.score - a.score);
  const selected = ranked.slice(0, 3);
  const score = selected.length ? selected.reduce((sum, item) => sum + item.score, 0) / 3 : 0;
  return category(
    score,
    readinessWeights.projectQualityAndDepth,
    Math.min(1, selected.length / 3),
    selected.map((item) => ({ id: item.id, name: item.name, score: Math.round(item.score), pushedAt: item.pushedAt })),
    selected.filter((item) => item.score >= 70).map((item) => `${item.name} has recent, described, multi-signal repository evidence.`),
    selected.length < 3 ? ["Fewer than three substantial repository snapshots are available."] : selected.filter((item) => item.score < 50).map((item) => `${item.name} lacks description, topics, technical breadth, ownership, or recency signals.`),
    !selected.length,
    selected.length ? "Strengthen one selected project with a clear problem, architecture, tests, documentation, and recent implementation evidence." : "Connect GitHub and build one non-trivial, documented project with a complete workflow.",
  );
}

function skillCategory(inputs) {
  const accepted = inputs.evidence.filter((item) => item.reviewState !== "owner_rejected");
  const skills = new Map();
  for (const item of accepted) {
    const current = skills.get(item.skillName) ?? { category: item.category, sources: new Set(), maximumStrength: 0 };
    current.sources.add(item.sourceType);
    current.maximumStrength = Math.max(current.maximumStrength, item.strength);
    skills.set(item.skillName, current);
  }
  const categoryCoverage = new Set([...skills.values()].map((item) => item.category)).size;
  const strong = [...skills.values()].filter((item) => item.maximumStrength >= 4).length;
  const multiSource = [...skills.values()].filter((item) => item.sources.size >= 2).length;
  const score = categoryCoverage / 6 * 60 + Math.min(25, strong / 10 * 25) + Math.min(15, multiSource / 5 * 15);
  const sourceCount = new Set(accepted.map((item) => item.sourceType)).size;
  return category(
    score,
    readinessWeights.technicalSkillCoverage,
    accepted.length ? Math.min(1, 0.4 + sourceCount * 0.15) : 0,
    [...skills.entries()].map(([skillName, item]) => ({ skillName, category: item.category, sources: [...item.sources], maximumStrength: item.maximumStrength })),
    strong ? [`${strong} skill${strong === 1 ? " has" : "s have"} strong evidence.`] : [],
    accepted.length ? (categoryCoverage < 4 ? ["Accepted evidence covers fewer than four technical categories."] : []) : ["No accepted skill evidence is available."],
    !accepted.length,
    accepted.length ? "Add or strengthen one evidence item in the least-covered technical category." : "Refresh skill evidence after confirming a resume or synchronizing a provider.",
  );
}

function resumeCategory(inputs) {
  const resume = inputs.resumes.sort((a, b) => b.version - a.version)[0];
  const text = resume?.extractedText ?? "";
  const sections = ["education", "experience", "project", "skill", "achievement", "certification"].filter((section) => new RegExp(`\\b${section}s?\\b`, "i").test(text));
  const score = resume
    ? 40 + Math.min(25, text.length / 4_000 * 25) + sections.length / 6 * 25 + (inputs.profileCompletion / 100) * 10
    : (inputs.profileCompletion / 100) * 10;
  return category(
    score,
    readinessWeights.resumeCompletenessAndQuality,
    resume ? 1 : inputs.profileCompletion ? 0.3 : 0,
    { confirmedResumeVersion: resume?.version ?? null, extractedCharacters: text.length, detectedSections: sections, profileCompletion: inputs.profileCompletion },
    resume && sections.length >= 4 ? ["The latest confirmed resume contains several expected sections."] : [],
    resume ? (sections.length < 4 ? ["The confirmed resume has limited detectable section coverage."] : []) : ["No owner-confirmed resume is available."],
    !resume,
    resume ? "Review the confirmed resume for concrete, evidence-linked bullets and missing core sections." : "Upload, review, and confirm a resume before recalculating readiness.",
  );
}

function learningCategory(inputs, evaluatedAt) {
  const latestCoding = latestDate(inputs.codingProfiles.map((item) => item.recentSolvedAt));
  const latestRepo = latestDate(inputs.repositories.map((item) => item.pushedAt));
  const tasks = inputs.roadmaps.flatMap((roadmap) => roadmap.tasks);
  const completion = tasks.length ? tasks.filter((task) => task.status === "completed").length / tasks.length * 100 : null;
  const signals = [activityScore(latestCoding, evaluatedAt), activityScore(latestRepo, evaluatedAt)];
  if (completion !== null) signals.push(completion);
  const score = signals.reduce((sum, value) => sum + value, 0) / signals.length;
  const presentSignals = [latestCoding, latestRepo, completion !== null].filter(Boolean).length;
  return category(
    score,
    readinessWeights.learningConsistencyAndActivity,
    presentSignals / 3,
    { latestCodingActivity: latestCoding ?? null, latestRepositoryActivity: latestRepo ?? null, roadmapCompletion: completion === null ? null : Math.round(completion) },
    score >= 70 ? ["Recent activity or roadmap completion indicates learning consistency."] : [],
    score < 70 ? ["Recent implementation, coding practice, or tracked roadmap completion is limited."] : [],
    presentSignals === 0,
    tasks.length ? "Complete the next roadmap task and synchronize the resulting evidence." : "Generate a roadmap and record progress alongside recent coding or project work.",
  );
}

export function calculateReadiness(inputs) {
  const evaluatedAt = new Date(inputs.evaluatedAt);
  const categories = {
    dsaAndCodingPerformance: codingCategory(inputs, evaluatedAt),
    projectQualityAndDepth: projectCategory(inputs, evaluatedAt),
    technicalSkillCoverage: skillCategory(inputs),
    resumeCompletenessAndQuality: resumeCategory(inputs),
    learningConsistencyAndActivity: learningCategory(inputs, evaluatedAt),
  };
  const overallScore = Math.round(clamp(Object.values(categories).reduce((sum, item) => sum + item.contribution, 0)));
  const overallConfidence = Number((Object.values(categories).reduce((sum, item) => sum + item.confidence * item.weight, 0) / 100).toFixed(2));
  const missingDataFlags = Object.entries(categories).filter(([, item]) => item.missingData).map(([key]) => key);
  const nextCategory = Object.entries(categories).sort(([, a], [, b]) => a.score - b.score)[0];
  return {
    scoringVersion: readinessScoringVersion,
    evaluatedAt,
    overallScore,
    overallConfidence,
    categories,
    missingDataFlags,
    nextAction: nextCategory[1].nextAction,
  };
}
