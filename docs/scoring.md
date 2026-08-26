# Deterministic scoring contracts

## Job match `job-match-v1`

The engine receives an immutable normalized input snapshot plus an explicit evaluation timestamp. It never calls an AI model. The weighted formula is:

```text
round(
  requiredTechnicalSkills × 0.35 +
  preferredTechnicalSkills × 0.10 +
  projectRelevance × 0.20 +
  experienceRelevance × 0.15 +
  codingProfileEvidence × 0.10 +
  educationAndCertifications × 0.10
)
```

Each category is clamped to 0–100. Contributions are calculated from unrounded category values; the overall result is rounded once and clamped to 0–100.

### Evidence quality

For a canonical-skill evidence item:

```text
baseQuality = strength × 14 + confidence × 30
quality = clamp(baseQuality × recencyFactor)
```

Strength is 1–5 and confidence is 0–1. Recency factors are 1.00 through 180 days, 0.90 through 365 days, 0.75 through 730 days, 0.60 after 730 days, and 0.75 when no observation date exists. Rejected evidence is excluded. The best eligible evidence item per required skill is used and retained in the explanation snapshot.

### Category behavior

- Required and preferred technical scores average the best evidence quality for each canonical requirement. A missing item contributes zero. Preferred skills are neutral (100) when the job states none.
- Project relevance uses GitHub-source skill evidence, with a 70/30 skill/domain-keyword split when domain keywords are stated. It reports missing data when no repositories exist.
- Experience relevance averages required-skill resume evidence, responsibility-token coverage, and stated-years coverage when those inputs apply. Only owner-confirmed resume versions are eligible.
- Coding evidence caps solved-problem depth at 60 points, contest participation at 25, and activity recency at 15. Rating is preserved as evidence but is not silently converted into a skill.
- Education and certificates compare only requirements explicitly stated by the job. The category is neutral (100) when neither is stated.

Every analysis stores the score version, evaluation time, complete normalized inputs, categories, contributions, matching/partial/missing skills, evidence used, missing-data flags, and deterministic explanation. Re-analysis creates a new immutable record.
