# REST API contract

All endpoints are versioned under `/api/v1`. Only the health endpoint is implemented in Milestone 1; the remaining routes reserve the planned product boundaries.

## Response envelope

```json
{
  "success": true,
  "data": {},
  "message": "Human-readable summary",
  "error": null,
  "details": null,
  "requestId": "stable-request-id"
}
```

## Implemented operations endpoint

### `GET /api/v1/health`

Returns API availability and the real Mongoose connection state. The endpoint itself returns HTTP 200 when Express can answer; callers must inspect `data.status` and `data.database.status` to distinguish `healthy` from `degraded`.

Example connected response:

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "service": "careercompass-api",
    "version": "0.1.0",
    "timestamp": "2026-08-25T18:30:00.000Z",
    "uptimeSeconds": 42,
    "database": {
      "status": "connected",
      "readyState": 1
    }
  },
  "message": "API and database are operational.",
  "error": null,
  "details": null,
  "requestId": "c84886bb-7263-4a3c-aaba-85bd201b50b7"
}
```

## Planned endpoint groups

| Group | Representative endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh` |
| Profile | `GET/PATCH /profile`, `DELETE /account`, `GET /data-export` |
| GitHub | `GET /integrations/github/start`, callback; `POST /sync`; `DELETE /connection` |
| Coding | `PUT /coding-profiles/:provider`, `POST /sync`, `POST /manual-import` |
| Resumes | `POST /resumes`, `GET/PATCH/DELETE /resumes/:id`, `POST /resumes/:id/confirm` |
| Certificates | `POST/GET/PATCH/DELETE /certificates` |
| Jobs | `POST/GET/PATCH/DELETE /jobs`, `POST /jobs/:id/analyze` |
| Analysis | `GET /matches/:id`, `GET /readiness/latest`, `GET /readiness/history` |
| Guidance | `POST /recommendations`, `POST/GET/PATCH /roadmaps` |
| Portfolio | `GET/PATCH /portfolio`, `POST /portfolio/publish`, `GET /public/:slug` |
| Operations | `GET /jobs/:jobId/status`, `POST /jobs/:jobId/retry`, `GET /health` |

## Contract rules

- Validate input at every boundary and use appropriate HTTP status codes.
- Controllers translate HTTP; services implement behavior.
- Long-running work returns an accepted job identifier and runs asynchronously.
- Later milestones will add synchronized OpenAPI documentation with the route schemas.
