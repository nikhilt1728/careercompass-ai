# Initial data model

The models below are the planned MongoDB boundaries from the product specification. Milestone 1 establishes only the connection; schemas begin with the milestone that owns their behavior.

| Model | Key responsibilities |
| --- | --- |
| User | Email, password hash, roles, session metadata, status |
| UserProfile | Name, headline, education, links, contact visibility, preferences |
| LinkedAccount | Provider identity, encrypted tokens where required, synchronization status |
| RepositorySnapshot | Repository evidence, topics, languages, metrics, capture time |
| CodingProfileSnapshot | Ratings, solved statistics, topics, activity, capture time |
| Resume | Private storage key, source text, reviewable structured data, version |
| Certificate | Private storage key, issuer, dates, credential URL, visibility |
| Skill | Canonical name, category, aliases, taxonomy version |
| SkillEvidence | Owner, skill, source reference, strength, recency, confirmation |
| JobDescription | Owner, source text, structured requirements, processing status |
| MatchAnalysis | Immutable profile/JD references, scoring version, breakdown, evidence |
| ReadinessSnapshot | Scoring version, category scores, evidence, missing-data flags |
| LearningRoadmap | Phases, tasks, dependencies, progress, target dates |
| Portfolio | Unique slug, visibility, selected entities, theme, section order |
| SyncJob | Provider/type, state, attempts, classified error, timestamps |
| AuditLog | Actor, action, target, request ID, timestamp, safe metadata |

## Modeling rules

- Do not store the whole application inside one user document.
- Every private entity receives an owner reference and API-level ownership enforcement.
- Use timestamps, indexes, unique constraints, status enums, and explicit schema versions.
- Store analysis snapshots immutably so a result can be reproduced and explained later.
- Preserve evidence provenance, recency, confidence, and user confirmation separately from a canonical skill.
