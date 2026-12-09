# ProCV gap analysis (living document — product-owner keeps it current)
Status as of 2026-12-09 (v8). ✅ done · 🟡 partial · ❌ missing · 🔒 needs human

| Area | Status | Gap / note |
|---|---|---|
| CV builder, 12 templates, fonts, icons, skill bars, photo crop | ✅ | More templates welcome (Canva has far more) |
| ATS score, X-Ray parser, timeline gap check, ATS text PDF | ✅ | ATS text PDF is English-letters only, single column |
| 25-industry library | ✅ | Add more roles per industry; state/govt exam formats |
| Job tracker, tailored copies, match score | ✅ | No reminders/notifications (needs a plugin) |
| Hindi/Hinglish → English CV, mock interview, translate | ✅ | AI needs a key or the server proxy |
| Biodata maker | ✅ | Only 3 designs; no Hindi labels preset |
| Cover letter, visiting cards + QR, Studio | ✅ | Studio has no undo / no saved designs |
| AI server proxy (Cloudflare Worker) | 🔒 | Written + unit-tested, NOT deployed (owner account) |
| Play Billing / Pro plan | 🔒❌ | Needs Play Console products, pricing decision |
| Signed AAB release workflow | 🔒🟡 | Written, never run (needs keystore secrets) |
| Real-device testing | ❌ | Only headless-browser tested; APK not run on a phone by the team |
| Android back button closes dialogs | ❌ | Back may exit the app while a dialog is open |
| Cloud backup / sync across devices | ❌ | Only JSON backup files |
| Voice input inside app | 🟡 | Uses the phone keyboard's mic; no in-app speech plugin |
| Notifications for job follow-ups | ❌ | Needs @capacitor/local-notifications (🔒 dependency) |
