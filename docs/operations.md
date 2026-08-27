# Operations and observability

Every API response carries `x-request-id` and the common envelope echoes it. JSON request logs record the request ID, method, safe route, status, measured duration, and a one-way shortened user identifier. Bodies, cookies, tokens, upstream payloads, and document text are never logged.

`GET /api/v1/health` reports API uptime, MongoDB state, queue counts, queue driver, and recent worker heartbeat. Inline local mode reports that a worker is not required. Redis production mode is degraded when Redis is unavailable or no worker heartbeat has appeared for 45 seconds.

Background operations persist `queued`, `running`, `complete`, or `failed`, retry count, a safe error code/message, and outcome references. Owners can poll `/api/v1/operations/:operationId`; one owner cannot inspect another owner's job. BullMQ uses three attempts with exponential backoff and stable application operation IDs.

Alert on repeated 5xx responses, health degradation, queue backlog/failed counts, absent worker heartbeat, provider rate-limit/auth failure spikes, and storage errors. Measure user-facing latency from the emitted duration rather than claiming synthetic numbers.
