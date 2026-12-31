# AI‑Assisted Academic Translation Studio

Team alpha — spec §3.2 hackathon build.

**One-liner:** A lightweight plug‑in that auto‑checks STEM abstracts for terminology consistency, style, and journal‑specific formatting, giving instant AI‑driven polish while allowing a brief human review if needed.

**Problem:** Non‑native STEM authors often submit manuscripts that fail to meet strict journal style, terminology, and compliance guidelines, leading to costly revision rounds and delayed publication.

**Solution:** Integrate an AI‑powered plug‑in with popular CAT tools (SDL Trados, MemoQ) that scans abstracts and results for discipline‑specific glossaries, statistical reporting syntax, and formatting rules, providing real‑time style suggestions and a compliance checklist. Users can accept AI fixes instantly or flag sections for a quick, on‑demand human editor—reducing turnaround from days to hours. The plug‑in also exports polished text in the target journal’s language format and offers a tiered pricing model: free basic AI service, paid premium human review for critical manuscripts.

**Build scope:** Build a 4‑day MVP that (1) implements a browser‑based plug‑in for Trados/MemoQ, (2) loads a pre‑trained STEM glossary and style rule set, (3) provides a real‑time AI correction UI, (4) offers a single‑click export to a journal‑style template, and (5) logs usage for future premium human review service. All code will reside in a single GitHub repo with CI/CD for quick iteration.

Built entirely by an AI coding agent across discrete GitHub Actions build turns (spec §8) — no human-written code.
