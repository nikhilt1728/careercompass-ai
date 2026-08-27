# CareerCompass AI

CareerCompass AI is a complete private-by-default career-readiness application. Students connect GitHub and Codeforces evidence, import LeetCode activity, review resumes and certificates, normalize skills, compare their evidence with job descriptions, receive deterministic and explainable match/readiness scores, follow an evidence-grounded roadmap, and publish only explicitly selected portfolio fields.

## Live application

- Application: <https://careercompass-ai-nikhil.onrender.com>
- Health: <https://careercompass-ai-nikhil.onrender.com/api/v1/health>

The zero-cost Render instance sleeps when inactive, so its first response can take about one minute.

## What is implemented

- Rotating HTTP-only cookie authentication, role/ownership enforcement, account export, and full owned-data deletion
- Private profiles, education, preferences, field-level contact visibility, and completion status
- GitHub OAuth, Codeforces public API, and owner-supplied LeetCode JSON/CSV with ratings, contest counts, topic evidence, provenance, and classified failures
- Byte-validated PDF/DOCX resumes and PDF/image certificates in private local, MongoDB GridFS, or S3-compatible storage
- Versioned skill taxonomy, aliases, source confidence, evidence review/correction, and rejection
- Immutable `job-match-v1` scores with six weighted categories, evidence links, confidence, and missing-data flags
- Optional strict Gemini structured extraction/guidance with deterministic fallbacks; AI never sets a score or access decision
- Immutable `readiness-v1` scores, category/history charts, and prioritized next action
- Owner-curated public portfolio with double opt-in contact and resume controls
- Redis/BullMQ production worker, retrying operations, owner-only polling, health/heartbeat checks, structured request logs, OpenAPI JSON, Docker, CI, security checks, and route-level client code splitting

## Stack

React 19, Vite, Tailwind CSS, Node.js 22, Express 5, MongoDB/Mongoose with GridFS, Redis/BullMQ, optional S3-compatible object storage, and the optional Google Gemini API.

## Local development

Prerequisites: Node.js 22+, npm 10+, and MongoDB 8 (Docker is the easiest route).

```bash
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env
docker compose up -d mongodb
npm run dev
```

Open <http://localhost:5173>. Local development defaults to inline background operations, so Redis and the worker are optional. To exercise the production queue locally, set `QUEUE_DRIVER=redis`, start MongoDB and Redis, then run `npm run dev:full`.

The API is at <http://localhost:4000/api/v1>, health at `/health`, and the OpenAPI 3.1 document at `/openapi.json`.

## Verification

```bash
npm run check
npm run audit:production
docker compose config
```

`npm run check` performs a high-confidence secret scan, lint, client/API tests, and all production builds. Server tests use only the dedicated `careercompass_test` database and refuse another database name.

## Production deployment

The full container topology is available with `docker compose up --build`: MongoDB, Redis, API, worker, and Nginx-served client. The values embedded in Compose are development-only placeholders; inject real secrets through your deployment platform before exposing it publicly. Public deployments must use HTTPS, secure cookies, a private object store, backups, and managed secrets.

See [environment configuration](docs/environment.md), [deployment](docs/deployment.md), [security review](docs/security-review.md), [known limitations](docs/limitations.md), and [operations](docs/operations.md).

## Repository map

```text
client/              React client and Nginx image
server/              Express API, models, services, scoring, and tests
worker/              Redis/BullMQ background worker
docs/                Product, architecture, scoring, AI, API, and runbooks
scripts/             Repository verification utilities
.github/workflows/    CI verification
docker-compose.yml    Complete local/container topology
```

## Product invariants

All numeric scores are deterministic and versioned. AI can extract, explain, and recommend but cannot score, authorize, verify, or publish. Resume, repository, provider, and job-description text is untrusted. Evidence provenance is retained; insufficient evidence is reported rather than invented. Private data remains private until its owner explicitly publishes selected fields.
