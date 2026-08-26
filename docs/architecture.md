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
                           +--> OpenAI (Milestone 8 only)
```

The API is the trust boundary. React visibility does not grant access; later private routes must authenticate the request and verify entity ownership at the API layer.

## Milestone 1 implemented slice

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

## Module boundaries

- Routes map URLs to controllers.
- Controllers translate HTTP input and output only.
- Services own application and integration behavior.
- Models own persistence schemas, indexes, and constraints; they do not call providers.
- Provider adapters will normalize external systems behind a common contract.
- Scoring engines will be deterministic, versioned, and isolated from AI output.
- Long-running provider, parsing, and AI work will move to BullMQ workers in later milestones.

## Data pipeline

1. Ingest provider data, private files, and user corrections with source timestamps.
2. Normalize skills and evidence into stable, versioned schemas.
3. Extract deterministically first, using structured AI only for appropriate unstructured text.
4. Score with persisted inputs, evidence, category contributions, and algorithm versions.
5. Recommend actions grounded in the selected evidence.
6. Present dashboard, history, roadmap, and explicitly public portfolio data.
