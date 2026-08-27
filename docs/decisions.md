# Open decisions, assumptions, and risks

## Milestone 1 decisions

- The monorepo uses npm workspaces because the repository begins with one client and one API and does not yet require a more complex build orchestrator.
- JavaScript and ES modules are used throughout.
- The API starts even when its initial MongoDB connection fails so `/health` can expose a truthful degraded state. Restart the API after MongoDB becomes available.
- Local development uses MongoDB through Docker Compose by default. No production hosting choice is implied.
- The health endpoint reports connection state without exposing database credentials, hostnames, or record data.

## Milestone 2 decisions

- Access and refresh tokens use separate HS256 secrets, strict issuer/audience/type validation, and configurable short lifetimes.
- Both tokens use HTTP-only cookies; application JavaScript cannot read them. SameSite is `lax` for the current same-site local topology.
- Raw refresh tokens are not persisted. MongoDB stores hashes of their random JWT identifiers and a rotation family.
- Refresh replay revokes the active family. Password changes increment the user's token version and revoke all older sessions.
- Public authentication endpoints are rate limited outside tests. Production mode refuses placeholder secrets or insecure cookies.
- Production cookie domain, same-site mode, and HTTPS topology remain deployment decisions. State-changing browser requests also require an application origin marker; strict CORS and SameSite cookies provide complementary controls.

## Deployment decisions

| Area | Decision needed |
| --- | --- |
| Storage | GridFS for the zero-cost demo; S3-compatible private object storage and retention/backups before scaling |
| Sessions | Production client/API topology, cookie domain, and same-site policy |
| LeetCode | Actual provider source and the supported manual JSON/CSV schema |
| Scoring | Governance for future versioned weight/taxonomy changes |
| Portfolio | Default privacy and which contact fields may ever be published |
| Deployment | Hosts for the client, API, worker, MongoDB, Redis, and object storage |

## Production milestone decisions

- Local development uses inline background operations; production configuration requires Redis and the separate worker.
- Operation records are user-owned and contain only safe status/outcome references. BullMQ job IDs reuse the operation ID for duplicate resistance.
- Public API documentation is served as OpenAPI 3.1 JSON without adding a runtime documentation UI dependency.
- Structured request logs go to stdout with measured duration and a hashed user reference. Vendor monitoring is deliberately opt-in.
- Account deletion removes all user-owned database records and best-effort deletes each private object before deleting the account. Export excludes password hashes, refresh secrets, encryption material, and provider token ciphertext.

## Known risks

- LeetCode has no guaranteed stable official public submissions interface for this product; the adapter must remain optional and isolated.
- Provider rate limits and revoked authorization must produce stale, partial, failed, or unavailable states rather than fabricated data.
- Resume and job-description content can contain prompt injection and must remain delimited, untrusted data.
- Deterministic scoring will require versioned fixtures before weights can safely evolve.
