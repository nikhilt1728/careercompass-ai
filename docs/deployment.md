# Deployment runbook

## Container deployment

1. Provision MongoDB, Redis, and private object storage. Use an S3-compatible bucket for a scaled production deployment, or MongoDB GridFS for a constrained single-database deployment.
2. Inject the production variables from `docs/environment.md` through a secret manager. Do not reuse Compose placeholders.
3. Build the three images from `client/Dockerfile`, `server/Dockerfile`, and `worker/Dockerfile`.
4. Run one API and at least one worker. Point both at the same MongoDB, Redis queue, encryption key, and object store.
5. Route HTTPS traffic to the client and `/api` to the API, or set exact cross-origin values. Set secure cookie and trusted-proxy policy.
6. Register the exact GitHub OAuth callback.
7. Verify `/api/v1/health` reports database `connected`, queue `connected`, and worker `active`; verify `/api/v1/openapi.json`.
8. Run a private smoke account through registration, profile, document upload/review, job analysis, readiness, portfolio preview/publish/unpublish, export, and deletion.

`docker compose up --build` provides an evaluation topology at <http://localhost:8080>. Its placeholders and non-secure localhost cookie policy are not public-production configuration.

## Zero-cost Render demo

`render.yaml` defines a free Render Key Value instance and one free web service. The web service serves the built React client and runs the Express API plus BullMQ worker together so the browser and authentication cookies stay on one HTTPS origin. Secrets are prompted for during initial Blueprint creation; generated JWT and encryption secrets never enter source control. MongoDB Atlas remains external and GridFS keeps private uploads persistent without relying on Render's ephemeral filesystem or a usage-billed object-storage subscription.

This topology is for a public portfolio demo, not reliable production. Render free web services sleep after 15 idle minutes, can take about one minute to wake, have an ephemeral filesystem, and do not support a separate free background worker. The co-located worker pauses while the web service sleeps. Free Render Key Value is in-memory only, so pending queue data can be lost during a restart. MongoDB operation records remain the application source of truth, but a lost queued job might need to be retried by its owner.

## Scaling and resilience

The API is stateless apart from HTTP-only cookies and can run multiple replicas. BullMQ prevents queue job ID duplication, while the application also rejects equivalent queued/running operations. Workers retry provider and AI operations up to three times with exponential backoff. MongoDB unique/index constraints make evidence refresh idempotent. Provider failures are classified and previous snapshots remain visible as stale evidence rather than being replaced with invented data.

Back up MongoDB and the object bucket together when S3 storage is used. GridFS deployments include upload bytes in the MongoDB backup. Redis jobs can be recreated from application operation records, but Redis persistence is still recommended. Before a restore, stop workers; restore data and objects; then restart API and workers and validate health.

## Rollback

Deploy immutable image tags. A code rollback is safe only while its models understand the current stored scoring/evidence versions. Never rewrite existing immutable analyses or readiness snapshots; introduce new algorithm versions instead.
