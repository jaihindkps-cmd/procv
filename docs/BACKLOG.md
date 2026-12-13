# ProCV backlog (product-owner owns; top = next). One item = one PR ≤ 400 lines. 🔒 = needs human approval.
Each item: problem → acceptance criteria (observable, mapped to a test in tests/app.spec.js).

## P0 — launch blockers
1. 🔒 **Deploy AI proxy** (`server/`) and set `PROXY` — AC: AI buttons work with no user key; daily limit message shown at limit. *Owner must create Cloudflare + Gemini accounts.*
2. 🔒 **First Play Store release** — AC: privacy email filled, Pages on, `Release AAB` workflow green, internal testing track live (`docs/PLAY_STORE.md`).
3. ✅ (v10, adds @capacitor/app — needs-human) **Android back button** — AC: Back closes open dialog / returns from Preview / previous tab before exiting. (Needs @capacitor/app → 🔒 dependency.)

## P1 — make users choose ProCV
4. **Job follow-up reminders** (🔒 dep: local-notifications) — AC: "Applied" job older than 7 days shows a phone notification once.
5. ✅ (16 templates, v9) **More templates** — AC: each new template passes the all-templates test and fits 1 page with sample data.
6. ✅ (v9) **Hindi-label biodata preset + 2 more biodata designs** — AC: one tap switches labels to Hindi; test renders rows.
7. ✅ (v9) **Studio undo + save/load designs** — AC: undo restores last layer change; designs persist after reload.
8. 🟡 (v10: 10+ roles per industry, 257 total; govt exam formats open) **Library depth: 10 roles per industry + govt exam formats (SSC/Railway/State PSC)** — AC: library test counts.
9. **Recruiter share link** (🔒 hosting decision) — AC: one link opens the web resume; no CV data stored without consent.

## P2 — polish
10. ✅ (v9) Cover letter templates (3 tones) offline — AC: three distinct outputs without AI.
11. 🟡 (v9: offline basic CV import; LinkedIn-specific mapping still open) LinkedIn profile PDF import mapping — AC: sample LinkedIn PDF fills exp/edu.
12. Performance budget: first render < 1.5 s on low-end Android (measure, then fix).
13. 🔒 Play Billing + Pro plan (pricing decision by owner).

## How items get here
- `feedback` GitHub issues from the in-app "💬 Feedback" button (data-analyst groups them weekly).
- Play Store reviews (owner pastes export into an issue).
- Competitor scan in `docs/MARKET.md` (weekly research cycle).

## Added in v9 (done)
- Profile completeness meter, STAR bullet builder (offline), writing checks (passive voice, repeated verbs, fillers), offline CV import, bug fix: offline cover letter crashed.
- v10: one-tap Example CV per role (library), Android back: closes dialog → preview → tab → double-press exit.
- v11 (research 2026-12-12): Authenticity & BGV check (LinkedIn match, exaggeration, BGV document list), phrase bank (48), section rename, visible autosave, pricing promise; QA fixes: mobile header CV name, FAB covering buttons.

## 2026-12-13 — Smart CV import (done in this PR)
- [x] Choosing a file now imports automatically (no extra button) into a NEW CV when the current one has data (↩ back button).
- [x] `importer.js`: PDF line/column reconstruction (two-column sidebar CVs), DOCX (built-in unzip, tables, text boxes), RTF, HTML, ProCV JSON, TXT.
- [x] Multiple jobs / education / projects, dates (Jan 2020, 03/2020, 2019 to Present, since 2020), durations stripped, role vs company detection, location, CGPA/%/division, personal details (DOB, father, address, marital, nationality), Hindi headings, CVs with no headings.
- [x] Offline OCR for photo / scanned CVs (tesseract.js 5.1.1, Apache-2.0, bundled in lib/ocr, ~11 MB) — **dependency addition, needs-human review**.
- [x] Import report: what was filled, what is still missing, per-job ⇄ swap, AI re-check (faithful extraction, merged with offline result).
- [ ] Hindi OCR language pack (hin.traineddata, +~2–10 MB) — decide size vs need.
- [ ] Photo extraction from PDF/DOCX CVs (put the candidate's photo in automatically).
- [ ] Old binary .doc (Word 97) — ask user to save as .docx/PDF for now.
