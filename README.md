# AI‑Assisted Academic Translation Studio

Team alpha — spec §3.2 hackathon build.

**One-liner:** A lightweight plug‑in that auto‑checks STEM abstracts for terminology consistency, style, and journal‑specific formatting, giving instant AI‑driven polish while allowing a brief human review if needed.

**Problem:** Non‑native STEM authors often submit manuscripts that fail to meet strict journal style, terminology, and compliance guidelines, leading to costly revision rounds and delayed publication.

**Solution:** Integrate an AI‑powered plug‑in with popular CAT tools (SDL Trados, MemoQ) that scans abstracts and results for discipline‑specific glossaries, statistical reporting syntax, and formatting rules, providing real‑time style suggestions and a compliance checklist. Users can accept AI fixes instantly or flag sections for a quick, on‑demand human editor—reducing turnaround from days to hours. The plug‑in also exports polished text in the target journal's language format and offers a tiered pricing model: free basic AI service, paid premium human review for critical manuscripts.

**Build scope:** Build a 4‑day MVP that (1) implements a browser‑based plug‑in for Trados/MemoQ, (2) loads a pre‑trained STEM glossary and style rule set, (3) provides a real‑time AI correction UI, (4) offers a single‑click export to a journal‑style template, and (5) logs usage for future premium human review service. All code will reside in a single GitHub repo with CI/CD for quick iteration.

Built entirely by an AI coding agent across discrete GitHub Actions build turns (spec §8) — no human-written code.

---

## Quick Start

### Prerequisites
- Node.js 18+ and npm

### Installation
```bash
npm ci
```

### Development
```bash
npm run dev          # Start server with ts-node (watch mode)
# or
npm run build && node dist/server.js  # Production build
```

The server starts on `http://localhost:3000` (or `PORT` env var).

### Environment Variables
Copy `.env.example` to `.env` and adjust:
```bash
cp .env.example .env
```

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | HTTP server port | `3000` |

### Testing
```bash
npm test              # Run tests with coverage
npm run test:watch    # Watch mode
npm run typecheck     # TypeScript type checking
npm run lint          # ESLint (requires config)
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/api/check` | Check abstract for terminology/style issues |
| `POST` | `/api/export` | Export checked result to journal format |
| `GET` | `/api/journals` | List available journal templates |
| `GET` | `/api/disciplines` | List supported STEM disciplines |
| `POST` | `/api/log-usage` | Log usage analytics |
| `POST` | `/api/human-review` | Request premium human review |

### Example Usage

Check an abstract:
```bash
curl -X POST http://localhost:3000/api/check \
  -H "Content-Type: application/json" \
  -d '{"text": "The p-value was 0.03 and results were significant.", "discipline": "statistics"}'
```

Export to Nature format:
```bash
curl -X POST http://localhost:3000/api/export \
  -H "Content-Type: application/json" \
  -d '{"result": {...}, "journalId": "nature"}'
```

## Project Structure

```
src/
├── index.ts              # Main exports
├── server.ts             # Express REST API server
├── types.ts              # TypeScript interfaces
└── services/
    ├── glossary.ts       # STEM terminology glossary
    ├── style-checker.ts  # Style rule engine
    ├── journal-formatter.ts  # Journal template formatting
    └── translation-service.ts  # Orchestration service
```

## Data Files

- `src/data/stem-glossary.json` — 170+ STEM terminology entries
- `src/data/style-rules.json` — 18 style rules across disciplines
- `src/data/journal-templates.json` — 8 major journal templates

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push:
1. `npm ci` — Clean install
2. `npx tsc --noEmit` — Type checking
3. `npm test` — Full test suite with coverage