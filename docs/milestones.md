# Implementation milestones

- [x] **1. Foundation** - npm workspaces, React/Vite/Tailwind, Express, MongoDB connection, CORS, common errors, health endpoint, real client-server call, documentation, tests, and builds.
- [x] **2. Authentication** - user model, register/login/logout/refresh, secure cookies, ownership middleware, and protected client routes.
- [x] **3. Profile** - profile, education, links, visibility, settings, completion, and complete UI states.
- [x] **4. Providers** - GitHub OAuth, Codeforces API, isolated LeetCode/manual adapter, snapshots, and classified synchronization jobs.
- [x] **5. Documents** - private resume/certificate storage, PDF/DOCX validation and parsing, review, and confirmation.
- [x] **6. Skill evidence** - taxonomy, aliases, evidence provenance, confidence, and inspection/correction UI.
- [x] **7. Job matching** - job parsing, deterministic versioned score, category breakdown, missing skills, history, and boundary tests.
- [x] **8. AI guidance** - Responses API, strict structured extraction, explanations, recommendations, and roadmap language with safe fallbacks.
- [x] **9. Readiness and portfolio** - readiness snapshots/charts plus an owner-controlled public portfolio.
- [x] **10. Production quality** - security review, full test suite, CI, Docker, accessibility, measured request latency, deployment, worker operations, account portability/deletion, and complete documentation.

Milestones were completed and verified one at a time. Every checked item has implementation, tests, builds, and documentation in this release; future changes must preserve these contracts or introduce an explicit version.
