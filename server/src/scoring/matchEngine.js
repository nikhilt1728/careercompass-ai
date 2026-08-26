export const matchScoringVersion = "job-match-v1";

export const matchWeights = Object.freeze({
  requiredTechnicalSkills: 35,
  preferredTechnicalSkills: 10,
  projectRelevance: 20,
  experienceRelevance: 15,
  codingProfileEvidence: 10,
  educationAndCertifications: 10,
});

function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

function recencyFactor(observedAt, evaluatedAt) {
  if (!observedAt) return 0.75;
  const days = Math.max(0, (evaluatedAt.valueOf() - new Date(observedAt).valueOf()) / 86_400_000);
  if (days <= 180) return 1;
  if (days <= 365) return 0.9;
  if (days <= 730) return 0.75;
  return 0.6;
}

export function evidenceQuality(item, evaluatedAt) {
  return clamp((item.strength * 14 + item.confidence * 30) * recencyFactor(item.observedAt, evaluatedAt));
}

function bestEvidence(skillName, evidence, evaluatedAt, sourceTypes) {
  const candidates = evidence
    .filter((item) => item.skillName === skillName && item.reviewState !== "owner_rejected")
    .filter((item) => !sourceTypes || sourceTypes.includes(item.sourceType))
    .map((item) => ({ ...item, quality: evidenceQuality(item, evaluatedAt) }))
    .sort((a, b) => b.quality - a.quality);
  return candidates[0] ?? null;
}

function scoreSkillList(skills, evidence, evaluatedAt, sourceTypes, emptyScore = 0) {
  if (!skills.length) return { score: emptyScore, items: [] };
  const items = skills.map((skillName) => ({ skillName, evidence: bestEvidence(skillName, evidence, evaluatedAt, sourceTypes) }));
  return {
    score: items.reduce((sum, item) => sum + (item.evidence?.quality ?? 0), 0) / items.length,
    items,
  };
}

function meaningfulTokens(values) {
  const ignored = new Set(["with", "from", "that", "this", "will", "your", "have", "using", "team", "work", "role"]);
  return [...new Set(values.join(" ").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((token) => token.length >= 4 && !ignored.has(token)))];
}

function tokenCoverage(tokens, text) {
  if (!tokens.length) return null;
  const normalized = String(text).toLowerCase();
  return (tokens.filter((token) => normalized.includes(token)).length / tokens.length) * 100;
}

function maximumYears(texts) {
  let maximum = 0;
  for (const text of texts) {
    for (const match of String(text).matchAll(/(\d{1,2})\+?\s*(?:years?|yrs?)/gi)) maximum = Math.max(maximum, Number(match[1]));
  }
  return maximum;
}

function category(score, weight, evidence, missingData = false, note = "") {
  const normalized = clamp(score);
  return {
    score: Math.round(normalized),
    weight,
    contribution: Number((normalized * weight / 100).toFixed(2)),
    evidence,
    missingData,
    note,
  };
}

export function calculateMatch(inputs) {
  const evaluatedAt = new Date(inputs.evaluatedAt);
  const accepted = inputs.evidence.filter((item) => item.reviewState !== "owner_rejected");
  const required = scoreSkillList(inputs.job.requiredSkills, accepted, evaluatedAt, null, 0);
  const preferred = scoreSkillList(inputs.job.preferredSkills, accepted, evaluatedAt, null, 100);
  const projectSkills = [...new Set([...inputs.job.requiredSkills, ...inputs.job.preferredSkills])];
  const project = scoreSkillList(projectSkills, accepted, evaluatedAt, ["github"], 0);
  const domainTokens = inputs.job.domainKeywords.map((value) => value.toLowerCase());
  const repositoryText = inputs.repositories.map((repository) => [repository.name, repository.description, ...(repository.topics ?? []), ...(repository.languages ?? [])].join(" ")).join(" ");
  const domainScore = tokenCoverage(domainTokens, repositoryText);
  const projectScore = domainScore === null ? project.score : project.score * 0.7 + domainScore * 0.3;

  const resumeSkills = scoreSkillList(inputs.job.requiredSkills, accepted, evaluatedAt, ["resume"], 0);
  const responsibilityTokens = meaningfulTokens(inputs.job.responsibilities);
  const resumeText = inputs.resumes.map((resume) => resume.extractedText).join(" ");
  const responsibilityScore = tokenCoverage(responsibilityTokens, resumeText);
  const yearsFound = maximumYears(inputs.resumes.map((resume) => resume.extractedText));
  const yearsScore = inputs.job.experienceYears === null
    ? null
    : clamp((yearsFound / Math.max(1, inputs.job.experienceYears)) * 100);
  const experienceParts = [resumeSkills.score];
  if (responsibilityScore !== null) experienceParts.push(responsibilityScore);
  if (yearsScore !== null) experienceParts.push(yearsScore);
  const experienceScore = inputs.resumes.length
    ? experienceParts.reduce((sum, value) => sum + value, 0) / experienceParts.length
    : 0;

  const codingScores = inputs.codingProfiles.map((profile) => {
    const solved = Math.min(60, (profile.solvedTotal / 200) * 60);
    const contests = Math.min(25, (profile.contests / 20) * 25);
    const recency = profile.recentSolvedAt ? 15 * recencyFactor(profile.recentSolvedAt, evaluatedAt) : 0;
    return solved + contests + recency;
  });
  const codingScore = codingScores.length ? Math.max(...codingScores) : 0;

  const educationRequired = Boolean(inputs.job.education.trim());
  const certificatesRequired = inputs.job.certifications.length > 0;
  const degrees = inputs.profile.education.map((item) => `${item.degree} ${item.fieldOfStudy}`.toLowerCase());
  const educationText = inputs.job.education.toLowerCase();
  const degreeChecks = [];
  if (/bachelor|b\.tech|btech|undergraduate/.test(educationText)) degreeChecks.push((degree) => /bachelor|b\.?tech|btech|b\.?e\b|bsc/.test(degree));
  if (/master|m\.tech|mtech|postgraduate/.test(educationText)) degreeChecks.push((degree) => /master|m\.?tech|mtech|msc/.test(degree));
  if (/computer science|\bcs\b/.test(educationText)) degreeChecks.push((degree) => /computer science|\bcs\b/.test(degree));
  if (!degreeChecks.length && educationRequired) degreeChecks.push((degree) => degree.length > 0);
  const degreeScore = !educationRequired
    ? null
    : degreeChecks.every((check) => degrees.some(check)) ? 100 : 0;
  const confirmedCertificateText = inputs.certificates.map((item) => `${item.title} ${item.issuer}`.toLowerCase()).join(" ");
  const certificationScore = !certificatesRequired
    ? null
    : (inputs.job.certifications.filter((item) => confirmedCertificateText.includes(item.toLowerCase())).length / inputs.job.certifications.length) * 100;
  const educationParts = [degreeScore, certificationScore].filter((value) => value !== null);
  const educationScore = educationParts.length ? educationParts.reduce((sum, value) => sum + value, 0) / educationParts.length : 100;

  const categories = {
    requiredTechnicalSkills: category(required.score, matchWeights.requiredTechnicalSkills, required.items, !inputs.job.requiredSkills.length, inputs.job.requiredSkills.length ? "Evidence quality includes strength, confidence, and recency." : "No required technical skills were identified."),
    preferredTechnicalSkills: category(preferred.score, matchWeights.preferredTechnicalSkills, preferred.items, false, inputs.job.preferredSkills.length ? "Preferred skills are bonus-oriented." : "No preferred skills were stated; this category is neutral."),
    projectRelevance: category(projectScore, matchWeights.projectRelevance, project.items, !inputs.repositories.length, domainScore === null ? "Repository skill evidence was compared." : "Repository skills and domain keywords were compared."),
    experienceRelevance: category(experienceScore, matchWeights.experienceRelevance, resumeSkills.items, !inputs.resumes.length, "Confirmed resume evidence, responsibilities, and stated years were compared."),
    codingProfileEvidence: category(codingScore, matchWeights.codingProfileEvidence, inputs.codingProfiles.map((profile) => ({ provider: profile.provider, solvedTotal: profile.solvedTotal, contests: profile.contests, recentSolvedAt: profile.recentSolvedAt })), !inputs.codingProfiles.length, "Solved count, contests, and recency are capped; ratings do not become skills."),
    educationAndCertifications: category(educationScore, matchWeights.educationAndCertifications, { degrees, confirmedCertificates: inputs.certificates.map((item) => item.title) }, false, educationParts.length ? "Only job-stated education and certification requirements were compared." : "No education or certification requirement was stated; this category is neutral."),
  };

  const total = Object.values(categories).reduce((sum, item) => sum + item.contribution, 0);
  const allSkillItems = [...required.items, ...preferred.items];
  const matching = allSkillItems.filter((item) => item.evidence?.quality >= 60).map((item) => item.skillName);
  const partial = allSkillItems.filter((item) => item.evidence && item.evidence.quality < 60).map((item) => item.skillName);
  const missingRequired = required.items.filter((item) => !item.evidence).map((item) => item.skillName);
  const missingPreferred = preferred.items.filter((item) => !item.evidence).map((item) => item.skillName);
  const evidenceUsed = allSkillItems.filter((item) => item.evidence).map((item) => ({
    skillName: item.skillName,
    evidenceId: item.evidence.id,
    sourceType: item.evidence.sourceType,
    sourceLabel: item.evidence.sourceLabel,
    quality: Math.round(item.evidence.quality),
    confidence: item.evidence.confidence,
  }));
  const missingDataFlags = Object.entries(categories).filter(([, value]) => value.missingData).map(([key]) => key);
  const overallScore = Math.round(clamp(total));
  return {
    scoringVersion: matchScoringVersion,
    evaluatedAt,
    overallScore,
    categories,
    skillComparison: {
      matching: [...new Set(matching)],
      partial: [...new Set(partial)],
      missingRequired,
      missingPreferred,
    },
    evidenceUsed,
    missingDataFlags,
    explanation: `The deterministic ${matchScoringVersion} score is ${overallScore}/100. Required technical evidence contributes up to 35 points, projects 20, experience 15, preferred skills 10, coding evidence 10, and job-stated education or certifications 10. ${missingRequired.length ? `${missingRequired.length} required skill${missingRequired.length === 1 ? " is" : "s are"} missing evidence.` : "All identified required skills have at least one evidence item."}`,
  };
}
