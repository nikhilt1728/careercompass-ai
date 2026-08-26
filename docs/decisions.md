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
- Production cookie domain, same-site mode, HTTPS topology, and any additional CSRF mechanism remain an owner decision before deployment.

## Owner decisions required before later milestones

| Area | Decision needed |
| --- | --- |
| Storage | Cloudinary or an S3-compatible private object store |
| Sessions | Production client/API topology, cookie domain, and same-site policy |
| LeetCode | Actual provider source and the supported manual JSON/CSV schema |
| Scoring | Final weight configuration and initial taxonomy/scoring version |
| Portfolio | Default privacy and which contact fields may ever be published |
| Deployment | Hosts for the client, API, worker, MongoDB, Redis, and object storage |

## Known risks

- LeetCode has no guaranteed stable official public submissions interface for this product; the adapter must remain optional and isolated.
- Provider rate limits and revoked authorization must produce stale, partial, failed, or unavailable states rather than fabricated data.
- Resume and job-description content can contain prompt injection and must remain delimited, untrusted data.
- Deterministic scoring will require versioned fixtures before weights can safely evolve.
