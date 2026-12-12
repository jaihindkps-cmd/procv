# ProCV gap analysis (living document — product-owner keeps it current)
Status as of 2026-12-12 (v11). See docs/RESEARCH-2026-12-12.md. ✅ done · 🟡 partial · ❌ missing · 🔒 needs human

| Area | Status | Gap / note |
|---|---|---|
| CV builder, 16 templates, fonts, icons, skill bars, photo crop | ✅ | More templates welcome (Canva has far more) |
| ATS score, X-Ray parser, timeline gap check, ATS text PDF | ✅ | ATS text PDF is English-letters only, single column |
| 25-industry library | ✅ | Add more roles per industry; state/govt exam formats |
| Job tracker, tailored copies, match score | ✅ | No reminders/notifications (needs a plugin) |
| Hindi/Hinglish → English CV, mock interview, translate | ✅ | AI needs a key or the server proxy |
| Biodata maker | ✅ | 5 designs + Hindi/English labels |
| Cover letter (3 offline tones), visiting cards + QR, Studio (undo, saved designs) | ✅ | Studio: no layer lock/groups yet |
| AI server proxy (Cloudflare Worker) | 🔒 | Written + unit-tested, NOT deployed (owner account) |
| Play Billing / Pro plan | 🔒❌ | Needs Play Console products, pricing decision |
| Signed AAB release workflow | 🔒🟡 | Written, never run (needs keystore secrets) |
| Real-device testing | ❌ | Only headless-browser tested; APK not run on a phone by the team |
| Android back button closes dialogs | ❌ | Back may exit the app while a dialog is open |
| Cloud backup / sync across devices | ❌ | Only JSON backup files |
| Voice input inside app | 🟡 | Uses the phone keyboard's mic; no in-app speech plugin |
| Notifications for job follow-ups | ❌ | Needs @capacitor/local-notifications (🔒 dependency) |
| Authenticity / BGV readiness (LinkedIn match, claims, document list) | ✅ | Text match only; no OCR of documents (by design, privacy) |
| Pricing transparency (free download promise) | ✅ | docs/PRICING-POLICY.md binding |
