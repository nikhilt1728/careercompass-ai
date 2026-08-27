# System architecture

## Product goal

CareerCompass AI combines verified developer evidence into an explainable profile, compares that profile with a job description, calculates deterministic job-match and readiness scores, recommends evidence-backed improvements, creates a learning roadmap, and publishes only owner-selected portfolio information.

## First-release non-goals

- A recruiter applicant-tracking system, job marketplace, or automatic job applications
- A custom-trained language model
- Autonomous multi-agent behavior
- Scraping protected pages or collecting provider passwords or session cookies
- Social networking, payments, or native mobile applications

## Target component architecture

```text
React client ------> Express REST API ------> Core services ------> MongoDB
                           |                       |
                           |                       +--> Scoring engines
                           |                       +--> Evidence normalization
                           |                       +--> Recommendations
                           |
                           +--> Provider adapters (GitHub, Codeforces, LeetCode/manual)
                           +--> BullMQ worker ----> Redis
                           +--> Document parsing -> Private object storage
                           +--> Gemini (Milestone 8 only)
```

The API is the trust boundary. React visibility does not grant access; later private routes must authenticate the request and verify entity ownership at the API layer.

## Foundation request slice

```text
Browser
  -> React `healthApi`
  -> GET /api/v1/health
  -> Express health controller
  -> database health service
  -> Mongoose connection state
  -> common JSON response envelope
  -> accessible client status cards
```

The client uses the Vite development proxy by default. Production deployments set `VITE_API_BASE_URL` to the API origin. The API allows only the configured `CLIENT_URL` through CORS.

## Authentication flow

```text
Register or login
  -> validate request with Zod
  -> hash/compare password with bcrypt
  -> issue short-lived access JWT + rotating refresh JWT
  -> store only hashed refresh identifier in MongoDB
  -> set both tokens as HTTP-only cookies

Protected request
  -> verify access signature, issuer, audience, type, and expiry
  -> reload active user and compare token version
  -> apply role and entity-ownership authorization

Refresh
  -> verify refresh JWT and stored session
  -> atomically revoke used session
  -> persist replacement in the same family
  -> reject replay and revoke the active family
```

The client restores a session on startup and retries once through the refresh endpoint when its access cookie has expired. Tokens are never written to local storage or returned in response JSON.

## Module boundaries

- Routes map URLs to controllers.
- Controllers translate HTTP input and output only.
- Services own application and integration behavior.
- Models own persistence schemas, indexes, and constraints; they do not call providers.
- Provider adapters will normalize external systems behind a common contract.
- Scoring engines will be deterministic, versioned, and isolated from AI output.
- Long-running provider, evidence, guidance, and readiness work uses persisted operations and BullMQ/Redis in production; local development can execute the same services inline.

## Production operation flow

```text
Browser -> authenticated API request -> persisted OperationJob -> BullMQ/Redis
   ^                                                         -> worker service
   +---- owner-only polling <- safe state/outcome reference <- service result
```

Equivalent queued/running operations are rejected, BullMQ retries with exponential backoff, and a MongoDB worker heartbeat participates in health reporting. The API and worker share service modules so queued and inline behavior use the same ownership and business rules.

## External provider boundary

Provider-specific HTTP and normalization live in isolated adapters. Controllers translate HTTP, while `integrationService` owns connection, ownership, snapshot, and sync-job behavior. GitHub uses OAuth with encrypted tokens; Codeforces uses only its public API; LeetCode has a manual-import adapter with explicit provenance. Provider content is treated as untrusted data and never as instructions.

## Private document boundary

Multipart files are size-limited in memory, checked by bytes rather than filename, parsed by an isolated PDF/DOCX service, and stored under randomized owner-scoped keys outside the public client directory. The private-storage service supports a local filesystem for development, MongoDB GridFS for the zero-cost demo, and S3-compatible storage for scaled deployment. API ownership is rechecked for every read, review, confirmation, download, and deletion. Parsed text is evidence awaiting owner review, not a verified claim.

## Skill normalization pipeline

The `skills-v1` taxonomy normalizes known aliases deterministically. Eligible snapshots and owner-confirmed documents create source-specific evidence candidates with explicit confidence and strength; an idempotent generated key prevents duplicate refreshes. Owner review can confirm, reject, or correct each item. The source provenance remains attached and is not promoted to independent verification.

## Match-analysis pipeline

Job text is stored as untrusted data and parsed into `jd-parser-v1` requirements. The owner can review explicit skill lists before setting the job ready. `matchService` snapshots eligible evidence and calls the pure `job-match-v1` engine; it then persists a new immutable result. Numeric scoring has no AI dependency. Later explanation or guidance can describe this stored result but cannot change it.

## Optional AI and roadmap pipeline

`guidanceService` derives ordered gaps and safe fallback recommendations directly from an immutable analysis, then optionally sends a minimized context to the isolated Gemini adapter. Strict JSON-schema output receives Zod validation and a second grounding validation before it can replace wording. The unchanged score version remains linked to the report. A deterministic five-phase roadmap turns priorities into tasks and preserves owner progress across regeneration. See `docs/ai-safety.md`.

## Readiness and publication boundaries

`readinessService` snapshots current normalized evidence and calls the pure `readiness-v1` engine; history never mutates. Confidence and missing-data flags stay separate from performance. `portfolioService` validates every selected entity against the owner before saving, then builds a public projection from only those IDs. Contact fields use double opt-in, publication can be revoked, and public resume bytes are never exposed without a selected confirmed version plus an explicit download switch.

## Data pipeline

1. Ingest provider data, private files, and user corrections with source timestamps.
2. Normalize skills and evidence into stable, versioned schemas.
3. Extract deterministically first, using structured AI only for appropriate unstructured text.
4. Score with persisted inputs, evidence, category contributions, and algorithm versions.
5. Recommend actions grounded in the selected evidence.
6. Present dashboard, history, roadmap, and explicitly public portfolio data.
