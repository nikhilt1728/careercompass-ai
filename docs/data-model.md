# Initial data model

The models below are the planned MongoDB boundaries from the product specification. Milestone 1 establishes only the connection; schemas begin with the milestone that owns their behavior.

| Model | Key responsibilities |
| --- | --- |
| User | Email, password hash, roles, session metadata, status |
| RefreshSession | Hashed token identifier, user, rotation family, expiry, revocation, replacement reference |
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

## Implemented in Milestone 2

`User` stores normalized unique email addresses, bcrypt hashes, roles, status, a token-version counter, and password-change time. Password hashes and token versions are excluded from normal queries.

`RefreshSession` stores only a SHA-256 hash of the JWT identifier, never the raw refresh token. Each session belongs to a rotation family and records expiry, revocation, and replacement. A TTL index removes expired sessions, while replay detection revokes the active family.

## Implemented in Milestone 3

`UserProfile` is a separate one-to-one owner document containing basic profile data, education, links, career preferences, explicit visibility flags, and a deterministic completion snapshot. Contact visibility defaults to false.

## Implemented in Milestone 4

- `LinkedAccount` stores one owner/provider connection, sync state, public identity metadata, and encrypted OAuth material. Sensitive token fields are excluded from normal queries and JSON.
- `RepositorySnapshot` stores the latest normalized GitHub repository evidence per owner and provider repository ID. `publicSelected` is an owner-controlled preference; snapshots remain private until portfolio publication.
- `CodingProfileSnapshot` stores the latest normalized Codeforces or owner-supplied LeetCode metrics with provenance and limitations.
- `SyncJob` records provider, operation, attempts, status, timing, and a safe error classification. Active duplicate provider jobs are rejected.

## Implemented in Milestone 5

`Resume` versions preserve the private storage key, content digest, byte-validated file type, extracted text, parser provenance, review state, and owner confirmation time. `Certificate` stores private file metadata, owner-reviewed issuer/date details, an explicit owner-supplied verification state, and a future public-selection flag that defaults to false. Storage keys never appear in API JSON.

## Implemented in Milestone 6

`Skill` is a versioned canonical taxonomy record with category and aliases. `SkillEvidence` links an owner and canonical skill to a source reference, label, excerpt, provenance, strength, confidence, observation date, review state, and persistent owner override. Generated keys make refresh idempotent; owner corrections survive refresh while stale source evidence is removed. Rejection excludes an item without erasing provenance.

## Implemented in Milestone 7

`JobDescription` stores original untrusted text plus an owner-reviewable `jd-parser-v1` requirement structure. `MatchAnalysis` is immutable: it stores `job-match-v1`, evaluation time, input snapshots, category scores/contributions, skill comparisons, evidence IDs, missing-data flags, and explanation. Re-running analysis never mutates history.

## Implemented in Milestone 8

`GuidanceReport` links one immutable analysis to deterministic priorities, resume/project recommendations, AI mode/status/model, safe failure code, evidence IDs, and the unchanged scoring version. `LearningRoadmap` stores five ordered phases with evidence-aware tasks, prerequisites, effort, target dates, progress, completion timestamps, and expected later impact. Regeneration preserves task progress.

## Implemented in Milestone 9

`ReadinessSnapshot` is an immutable `readiness-v1` result with five category contracts, confidence, missing-data flags, next action, and normalized inputs. `Portfolio` stores one unique owner slug, publication state, theme, order, selected entity IDs, selected confirmed resume, and explicit field-level visibility. Public responses are projections, never raw private documents.
