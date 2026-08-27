# REST API contract

All endpoints are versioned under `/api/v1` and implemented. The machine-readable OpenAPI 3.1 overview is served at `/api/v1/openapi.json`.

## Response envelope

```json
{
  "success": true,
  "data": {},
  "message": "Human-readable summary",
  "error": null,
  "details": null,
  "requestId": "stable-request-id"
}
```

## Implemented endpoints

### Authentication

| Method | Route | Authentication | Behavior |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public, rate limited | Validate, create student, set access/refresh cookies |
| `POST` | `/api/v1/auth/login` | Public, rate limited | Verify bcrypt password and create a refresh family |
| `POST` | `/api/v1/auth/refresh` | Refresh cookie | Rotate the refresh session and replace both cookies |
| `POST` | `/api/v1/auth/logout` | Optional refresh cookie | Revoke the presented session and clear cookies |
| `GET` | `/api/v1/auth/session` | Access cookie | Return the active public user record |
| `POST` | `/api/v1/auth/change-password` | Access cookie | Verify current password, revoke older sessions, rotate current session |
| `GET` | `/api/v1/account/export` | Access cookie | Export all owned application data without credentials or secrets |
| `DELETE` | `/api/v1/account` | Access cookie | Delete all owned records, private objects, account, and sessions |

Authentication responses never include raw JWTs or password hashes.

### Profile

| Method | Route | Behavior |
| --- | --- | --- |
| `GET` | `/api/v1/profile` | Load or initialize the authenticated owner's private profile |
| `PATCH` | `/api/v1/profile` | Validate and update profile, education, links, goals, visibility, and completion |

Profile completion is deterministic and reports both a percentage and the exact missing fields.

### External integrations

All integration routes require an authenticated owner session.

| Method | Route | Behavior |
| --- | --- | --- |
| `GET` | `/api/v1/integrations` | Provider availability, private accounts, snapshots, and recent jobs |
| `GET` | `/api/v1/integrations/github/start` | Create user-bound OAuth state and return the authorization URL |
| `GET` | `/api/v1/integrations/github/callback` | Validate state, exchange the code, revalidate identity, encrypt token, and sync |
| `POST/DELETE` | `/api/v1/integrations/github/sync`, `/api/v1/integrations/github` | Sync or remove GitHub connection and snapshots |
| `PUT/POST` | `/api/v1/integrations/codeforces`, `/api/v1/integrations/codeforces/sync` | Link and sync a public Codeforces handle |
| `POST` | `/api/v1/integrations/leetcode/manual-import` | Import explicitly owner-supplied JSON or CSV plus optional rating, contest, ranking, and solved totals; problem tags become topic evidence |
| `PATCH` | `/api/v1/integrations/github/repositories/:repositoryId/visibility` | Owner-only future portfolio selection |
| `GET` | `/api/v1/integrations/jobs/:jobId` | Owner-only sync job status |

Provider failures use stable classifications such as `PROVIDER_TIMEOUT`, `PROVIDER_RATE_LIMITED`, `PROVIDER_AUTH_REVOKED`, `PROVIDER_MALFORMED_RESPONSE`, and `PROVIDER_UNAVAILABLE` without leaking tokens or upstream response bodies.

### Private documents

| Method | Route | Behavior |
| --- | --- | --- |
| `POST/GET` | `/api/v1/documents/resumes` | Upload a byte-validated PDF/DOCX or list private versions |
| `GET/PATCH/DELETE` | `/api/v1/documents/resumes/:resumeId` | Load, owner-review, or remove resume text and file |
| `POST` | `/api/v1/documents/resumes/:resumeId/confirm` | Confirm reviewed text when sufficient evidence exists |
| `POST/GET` | `/api/v1/documents/certificates` | Upload a PDF/image with metadata or list private certificates |
| `PATCH/DELETE` | `/api/v1/documents/certificates/:certificateId` | Review/confirm metadata or remove the certificate |
| `GET` | `/api/v1/documents/{resumes|certificates}/:documentId/download` | Owner-only attachment response with private no-store caching |

Uploads use memory-bounded multipart handling, magic-byte type detection, randomized private keys, and a configurable size limit. Resume extraction is always reviewable and cannot be confirmed with insufficient text. Download responses are binary and therefore intentionally do not use the JSON response envelope.

### Skill evidence

| Method | Route | Behavior |
| --- | --- | --- |
| `GET` | `/api/v1/skills` | Load the current taxonomy, evidence, and explainable counts |
| `POST` | `/api/v1/skills/refresh` | Idempotently rebuild eligible generated evidence |
| `POST` | `/api/v1/skills/evidence` | Add explicitly owner-entered, lower-confidence evidence |
| `PATCH` | `/api/v1/skills/evidence/:evidenceId` | Confirm, reject, or correct mapping/strength with an owner note |
| `DELETE` | `/api/v1/skills/evidence/:evidenceId` | Remove owner-entered evidence only |

Provider snapshots, confirmed resume text, and confirmed certificate metadata are eligible sources. Unconfirmed documents and rejected evidence never become accepted scoring inputs.

### Jobs and deterministic matches

| Method | Route | Behavior |
| --- | --- | --- |
| `POST/GET` | `/api/v1/analysis/jobs` | Parse/save owner-reviewed job requirements or list jobs with latest analysis |
| `GET/PATCH/DELETE` | `/api/v1/analysis/jobs/:jobId` | Load history, revise/reconfirm requirements, or remove a job and analyses |
| `POST` | `/api/v1/analysis/jobs/:jobId/analyze` | Create a new immutable `job-match-v1` analysis |
| `GET` | `/api/v1/analysis/matches/:analysisId` | Load an owner-only immutable result |

An unconfirmed parsed draft returns `JOB_REVIEW_REQUIRED` when analysis is attempted. Every result includes the overall score, six weighted categories, contributions, matching/partial/missing skills, selected evidence, confidence, missing-data flags, scoring version, and input snapshot. See `docs/scoring.md` for the exact contract.

### Guidance and roadmap

| Method | Route | Behavior |
| --- | --- | --- |
| `GET` | `/api/v1/guidance` | Load analyses, guidance reports, roadmaps, and truthful AI availability |
| `POST` | `/api/v1/guidance/analyses/:analysisId/generate` | Generate deterministic priorities/recommendations/roadmap, optionally AI-augment wording |
| `PATCH` | `/api/v1/guidance/roadmaps/:roadmapId/tasks/:taskId` | Persist owner-only task progress and completion time |
| `POST` | `/api/v1/guidance/jobs/:jobId/ai-extract` | Create a strict structured AI draft and return the job to review-required state |

AI absence or failure never blocks deterministic guidance and never changes a score. See `docs/ai-safety.md` for request minimization, schema validation, grounding, and failure classifications.

### Readiness and portfolio

| Method | Route | Behavior |
| --- | --- | --- |
| `GET/POST` | `/api/v1/readiness`, `/api/v1/readiness/calculate` | Load up to 50 private snapshots or create a new immutable `readiness-v1` result |
| `GET/PATCH` | `/api/v1/portfolio` | Load editor options or validate/save an explicit private publication draft |
| `POST` | `/api/v1/portfolio/publish`, `/api/v1/portfolio/unpublish` | Publish the current selection or remove all public access |
| `GET` | `/api/v1/public/:slug` | Public safe projection for a currently published portfolio |
| `GET` | `/api/v1/public/:slug/resume` | Public no-store attachment only when a confirmed version is explicitly enabled |

Contact fields require both portfolio visibility and the matching profile visibility flag. Skills cannot be rejected, certificates must be confirmed, and every selected entity must belong to the editor. Unpublishing immediately makes both projection and resume unavailable.

### Operations

| Method | Route | Behavior |
| --- | --- | --- |
| `GET` | `/api/v1/operations` | List up to 30 recent owner-only background operations |
| `GET` | `/api/v1/operations/:operationId` | Poll an owner-only queued/running/completed/failed operation |

Production provider sync, evidence refresh, guidance, and readiness endpoints return `202` with an operation when queued. The client polls to completion and refreshes the owned resource. Inline development preserves the same operation record and returns the completed result immediately.

### `GET /api/v1/health`

Returns API availability and the real Mongoose connection state. The endpoint itself returns HTTP 200 when Express can answer; callers must inspect `data.status` and `data.database.status` to distinguish `healthy` from `degraded`.

Example connected response:

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "service": "careercompass-api",
    "version": "1.0.0",
    "timestamp": "2026-08-25T18:30:00.000Z",
    "uptimeSeconds": 42,
    "database": {
      "status": "connected",
      "readyState": 1
    },
    "queue": { "status": "inline", "driver": "inline", "worker": "not-required" }
  },
  "message": "API and database are operational.",
  "error": null,
  "details": null,
  "requestId": "c84886bb-7263-4a3c-aaba-85bd201b50b7"
}
```

## Contract rules

- Validate input at every boundary and use appropriate HTTP status codes.
- Controllers translate HTTP; services implement behavior.
- Long-running work returns an accepted job identifier and runs asynchronously.
- OpenAPI documentation is versioned with the application and must be updated when public routes change.
