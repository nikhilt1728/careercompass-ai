# Environment configuration

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`. Never commit either resulting file.

## Required application values

| Variable | Purpose | Local default / production rule |
| --- | --- | --- |
| `NODE_ENV` | Runtime policy | `development`; production must use `production` |
| `PORT` | API port | `4000` |
| `CLIENT_URL` | Exact allowed browser origin | `http://localhost:5173`; set deployed HTTPS client origin |
| `SERVE_CLIENT` | Serve the built React client from the API origin | `false`; the zero-cost Render demo sets `true` |
| `CLIENT_DIST_PATH` | Built client directory used when serving the client | `client/dist` |
| `MONGODB_URI` | MongoDB database | Local URI is supplied; use managed/private production URI |
| `JWT_ACCESS_SECRET` | Access-token signing | Replace with an independent random value of at least 32 characters |
| `JWT_REFRESH_SECRET` | Refresh-token signing | Replace with a different independent random value of at least 32 characters |
| `INTEGRATION_ENCRYPTION_KEY` | Encrypt provider tokens at rest | Replace with a stable random value of at least 32 characters; rotation disconnects stored tokens |

## Cookie and proxy topology

`ACCESS_TOKEN_TTL_MINUTES`, `REFRESH_TOKEN_TTL_DAYS`, and `BCRYPT_ROUNDS` have safe defaults. Set `COOKIE_SECURE=true` behind production HTTPS. Use `COOKIE_SAME_SITE=lax` for a same-site client/API, or `none` only for a necessary cross-site HTTPS topology. Set `COOKIE_DOMAIN` only when sharing cookies across intended subdomains. Set `TRUST_PROXY=true` behind a trusted reverse proxy.

## Provider integrations

GitHub requires `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and the exact registered `GITHUB_CALLBACK_URL`. `GITHUB_API_URL`, `CODEFORCES_API_URL`, and `PROVIDER_TIMEOUT_MS` normally keep their defaults. LeetCode requires no secret because this release accepts only owner-supplied data.

## Private object storage

Local development uses `STORAGE_DRIVER=local` and `LOCAL_STORAGE_PATH`. The zero-cost Render demo uses `STORAGE_DRIVER=mongodb` and stores private bytes in the `GRIDFS_BUCKET_NAME` bucket inside the configured MongoDB database. A scaled production deployment should use `STORAGE_DRIVER=s3` plus `S3_BUCKET`, `S3_REGION`, and credentials supplied through the platform (`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`). Set `S3_ENDPOINT` and `S3_FORCE_PATH_STYLE` only for a compatible non-AWS provider. `MAX_UPLOAD_BYTES` defaults to 5 MB; GridFS uploads count toward the Atlas database storage quota.

## Background worker

Local development defaults to `QUEUE_DRIVER=inline`. Production validation requires `QUEUE_DRIVER=redis`; set `REDIS_URL`, run the worker process, and optionally tune `JOB_QUEUE_NAME` and `WORKER_CONCURRENCY`.

## Optional AI

Without `GEMINI_API_KEY`, deterministic extraction/guidance remains available. To enable structured enhancement, create a server-side key in Google AI Studio and set `GEMINI_API_KEY`. `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`, and `GEMINI_MAX_OUTPUT_TOKENS` have documented defaults in the example file. Never expose this key in a client variable or browser bundle. `ERROR_MONITORING_DSN` is reserved for a deployment monitoring adapter and may remain blank.

## Client build

`VITE_API_BASE_URL` is blank in local development so Vite proxies `/api`. Set it to the deployed API origin only when client and API are hosted separately. Never put secrets in a `VITE_` variable because browser bundles are public.
