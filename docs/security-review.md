# Security review

The production milestone includes strict origin CORS, Helmet headers, HTTP-only rotating cookies, refresh replay revocation, a state-change origin marker, request size limits, Zod validation, recursive NoSQL operator-key rejection, API ownership checks, sanitized error envelopes, provider/upload/AI/auth rate limits, MIME magic-byte checks, randomized private filenames, private object storage, encrypted GitHub tokens, safe structured logs, and complete account export/deletion.

Public portfolio output is an allowlisted projection. Contact data needs both profile and portfolio consent. Resume bytes require a confirmed selected version plus an explicit public-download switch. Unpublishing revokes both portfolio and public resume access.

Untrusted resume, job, repository, and provider content is never executed as instruction. AI requests use minimized delimited context, strict structured schemas, grounding checks, refusal/timeout handling, and `store: false`. Deterministic engines alone decide numeric scores.

## Deployment owner checklist

- Generate independent JWT and encryption secrets; store them in a managed secret manager.
- Enforce HTTPS, `COOKIE_SECURE=true`, exact origins, trusted proxy/network boundaries, and private database/cache/bucket access.
- Add platform WAF/DDoS controls, dependency/container scanning, centralized alerting, backups, restore drills, and retention policy.
- Confirm bucket public access is blocked and service credentials are least privilege.
- Review cookie same-site/domain settings for the actual topology and perform penetration/accessibility testing before a high-risk launch.
- Replace or connect `ERROR_MONITORING_DSN`; the core build intentionally does not send data to an undeclared third party.
