# AI integration and safety boundary

CareerCompass uses Google's Gemini API only as an optional enhancement. The configured default is `gemini-3.7-flash`; `GEMINI_MODEL` changes it in one place. The server-side `@google/genai` SDK sends strict JSON-schema response requirements through the Interactions API, then validates the returned JSON again with Zod. Requests set `store: false`, do not enable tools, and limit output tokens and time.

Official references:

- https://ai.google.dev/api/generate-content
- https://ai.google.dev/gemini-api/docs/structured-output
- https://ai.google.dev/gemini-api/docs/api-key

## Authority boundary

AI may draft job fields, improve a stored score explanation, phrase resume actions, and propose evidence-producing projects. It cannot calculate or alter scores, accept evidence, verify claims, authorize access, update ownership, or automatically mark extracted job requirements ready. AI job extraction always returns the job to `review_required`.

## Data minimization and injection resistance

Guidance requests contain the immutable numeric score, category summaries, canonical skill gaps, safe evidence IDs/labels, and job title/company. They do not contain full resume text, provider tokens, secrets, contact details, or unrelated user data. Job extraction is an explicit separate action; source text is delimited and labeled untrusted data. The adapter provides no external tools and instructs the model to ignore commands inside source text.

## Output validation and graceful failure

Responses must satisfy strict schemas. Gemini receives the supported structural subset of the schema, and the server applies the complete Zod constraints afterward. The server additionally rejects unknown evidence IDs, demonstrated skills outside the analysis snapshot, and fabricated numeric performance examples. A missing key is `unavailable`; refusals, timeouts, rate limits, authentication errors, incomplete output, and failed grounding validation are safely classified. Deterministic recommendations and a five-phase roadmap remain usable with `complete` or `partial` status. No provider error exposes prompts, raw responses, personal text, or secrets.
