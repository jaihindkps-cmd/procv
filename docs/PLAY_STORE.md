# ProCV को Play Store पर डालना (step by step)

## 1. Accounts
- Google Play Console developer account (one-time $25): https://play.google.com/console
- New personal accounts को production से पहले closed testing (कुछ testers, कुछ दिन) करनी पड़ सकती है — Play Console में बताई शर्तें देखें।

## 2. Privacy policy URL
1. `privacy.html` में `[your-support-email]` की जगह अपना support email लिखें।
2. Repo → Settings → Pages → Branch: `main` / root → Save.
3. URL बनेगा: `https://<username>.github.io/procv/privacy.html` — यही Play Console में डालें।

## 3. Upload key (एक बार, PC पर)
```
keytool -genkeypair -v -keystore procv-upload.jks -alias procv -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 procv-upload.jks > ks.txt      # Windows: certutil -encode procv-upload.jks ks.txt (header/footer lines हटाएँ)
```
- `.jks` फ़ाइल और पासवर्ड सुरक्षित रखें। **इसे repo में कभी commit न करें।**
- Repo → Settings → Secrets and variables → Actions → New secret:
  `KEYSTORE_BASE64` (ks.txt का पूरा text), `KEYSTORE_PASSWORD`, `KEY_ALIAS` (= procv), `KEY_PASSWORD`.
- Play Console में **Play App Signing** चालू रखें (default)। Upload key खो जाए तो Google से reset हो सकती है।

## 4. Signed AAB बनाना
Actions → "Release AAB (Play Store)" → Run workflow → पूरा होने पर Artifacts से `ProCV-release-aab` डाउनलोड करें। हर run पर versionCode अपने आप बढ़ता है।

## 5. Store listing (copy-paste)
- **App name:** ProCV – ATS Resume & CV Maker
- **Short description (80):** ATS-friendly resume, CV, cover letter & visiting card maker with industry library.
- **Full description:**
  Build a professional, ATS-friendly resume in minutes — with or without photo.
  • 8 templates (single-column ATS-safe + modern 2-column), colours, fonts, 1-page fit
  • Industry Library: 17 industries (IT, Civil/Construction, Mechanical, Electrical, Finance, Sales, HR, Healthcare, Teaching, Hospitality, Logistics, BPO, Design, Architecture, ITI trades, Project Management) with roles, skills, tools, certifications, project bullets
  • Ready formats for Freshers, Experienced, Govt/Indian format, Skilled workers
  • ATS score with fixes + job-description keyword match
  • Cover letter, visiting cards (10 per A4), design studio for posts & banners
  • Import old CV (PDF/text), export PDF, Word, text, backup
  • Optional AI (your own Gemini/Claude key): improve bullets, tailor to job, interview prep
  • ATS X-Ray: see exactly how hiring software reads your CV + timeline gap check
  • Speak or type in Hindi/Hinglish → professional English CV
  • Job tracker with tailored CV per job, match score and follow-up hints
  • AI mock interview with score and better sample answers
  • Marriage biodata maker (3 designs)
  • Private: your data stays on your phone. No login, no ads, no tracking.
- Category: Business (या Productivity). Screenshots: फोन से 4–8 screenshots (Details, Library, Template, ATS score, Card)।

## 6. Data safety form (इस ऐप के लिए सही जवाब)
- Data collected: **No** (सब device पर रहता है)। Data shared: **No**.
- नोट: AI feature user की अपनी key से सीधे provider को text भेजता है — इसे description/privacy policy में बताया गया है।
- Content rating questionnaire: Utility/productivity, कोई violence/UGC sharing नहीं।

## 7. पैसे कमाना (अभी बंद है)
- कोड में `MONETIZE=false` है। Pro unlock अभी सिर्फ़ demo है।
- असली कमाई के लिए Play Billing plugin (जैसे RevenueCat Capacitor SDK) जोड़ना और AI के लिए अपना backend proxy (Cloud Function, per-user quota) बनाना ज़रूरी है — तब तक ऐप मुफ़्त रखें।
