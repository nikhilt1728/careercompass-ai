# CareerCompass AI

CareerCompass AI consolidates developer evidence from resumes, certificates, GitHub, and coding platforms. It will use that evidence to produce explainable, deterministic job-match and readiness scores, prioritized recommendations, a learning roadmap, and an owner-controlled public portfolio.

This repository currently implements **Milestone 1: Foundation**. The verified slice is:

```text
Browser -> React API service -> GET /api/v1/health -> Express -> MongoDB status -> rendered response
```

No authentication, provider integration, document processing, scoring, or OpenAI behavior is implemented yet.

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- Docker Desktop, or another MongoDB instance reachable by the API

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local environment files:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

3. Start MongoDB:

   ```bash
   docker compose up -d mongodb
   ```

4. Start the client and API together:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173). The page should report that both the API and MongoDB are operational.

The API health response is also available at [http://localhost:4000/api/v1/health](http://localhost:4000/api/v1/health).

## Verification commands

```bash
npm run lint
npm run test
npm run build
npm run check
```

## Repository map

```text
client/              React + Vite + Tailwind CSS client
server/              Express + Mongoose API
docs/                Architecture, API, data model, decisions, and milestones
.github/workflows/    Continuous integration
docker-compose.yml    Local MongoDB service
```

## Environment and secrets

Only `.env.example` files are committed. Server secrets must never be exposed through `VITE_` variables. The Milestone 1 MongoDB URI is local by default; use an environment-specific connection string for another deployment.

## Documentation

- [Architecture](docs/architecture.md)
- [Initial data model](docs/data-model.md)
- [REST API contract](docs/api-contract.md)
- [Implementation milestones](docs/milestones.md)
- [Open decisions and risks](docs/decisions.md)
