# Backlog

<!-- IDEA: REST API server for AI-assisted academic translation checking with STEM glossary, style rules, and journal formatting -->

Tasks are worked top-down by the build agent, one per turn where possible.
Update the sections every turn: move finished items to Done, hold the item
you're actively working on in In Progress, add follow-ups to Todo.

## Done

- [x] Initial scaffold seeded by the arena (AGENTS.md, BACKLOG.md, .gitignore, .env.example, .github/workflows/ci.yml)
- [x] Implement the core feature from README.md — REST API with terminology checking, style checking, and journal export
- [x] Add a health endpoint (e.g. `GET /health` returning `{"status":"ok"}`) that proves the app runs
- [x] Add tests covering the core feature and the health endpoint (43 tests passing)
- [x] Update README.md with run instructions and environment variables
- [x] Add ESLint configuration so `npm run lint` passes
- [x] Optimize hot-path performance: pre-compile regexes in GlossaryService and StyleCheckerService
- [x] Add performance tests for terminology checking, style checking, and translation service

## In Progress

- (empty — the next build turn picks the top open task in Todo)

## Todo

- [ ] Keep `.github/workflows/ci.yml` green on every push (it runs tests)
- [ ] Add follow-up tasks here as the build progresses
- [ ] Wire product deploy: on CI green, build a preview (wrangler pages / docker image) and link it in README.md so judges can curl live product, not just repo
- [ ] Add browser-based UI for real-time AI correction (primary flow for UX)
- [ ] Implement browser plug-in scaffold for Trados/MemoQ integration
- [ ] Add STEM glossary and style rule set loading UI
- [ ] Implement single-click export to journal-style template in UI
- [ ] Add usage logging for premium human review service
