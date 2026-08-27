# Known limitations

- LeetCode has no stable official public submissions API used here; ratings, contest counts, solved totals, and tagged problems are owner-supplied JSON/CSV and explicitly labeled, never presented as live verified provider data. Imported problem tags are normalized into topic evidence.
- GitHub OAuth must be configured by the deployer. Provider availability and rate limits remain external dependencies.
- PDF extraction is text-based and does not OCR image-only resumes. Such files are reported as insufficient evidence for owner review.
- AI is optional. Safe deterministic fallback wording is less nuanced, but all core scores and roadmaps remain functional.
- Redis queues provider, skill, guidance, and readiness operations. Initial file parsing remains request-bound within a strict 5 MB memory/file limit; moving malware scanning and OCR to a dedicated document worker is recommended for large institutional deployments.
- `ERROR_MONITORING_DSN` is configuration reserved for a deployment adapter; structured stdout logs are implemented, but no vendor receives telemetry by default.
- Compose is an evaluation topology, not a managed high-availability design. The deployment owner supplies TLS, secrets, backups, scaling, alerting, object-store lifecycle, WAF, and disaster recovery.
- Automated API/unit/client coverage is extensive; the final Chrome smoke checks cover production landing-page desktop/mobile rendering while the container HTTP smoke covers registration, profile, queue/worker, readiness, export, and deletion. It does not replace testing with every assistive technology or a live third-party OAuth account.
