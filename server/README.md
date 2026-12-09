# ProCV AI server (Cloudflare Worker) – सबके लिए बिना API key AI

Free plan पर चलता है। Key सिर्फ़ सर्वर पर रहती है; हर device/IP की रोज़ की सीमा है।

1. Google AI Studio से Gemini API key लें।
2. PC पर (Node 20+):
   ```
   cd server
   npx wrangler login
   npx wrangler kv namespace create QUOTA      # मिला id wrangler.toml में डालें
   npx wrangler secret put GEMINI_KEY          # key paste करें
   npx wrangler deploy                         # URL मिलेगा: https://procv-ai.<you>.workers.dev
   ```
3. `index.html` में `const PROXY='';` को `const PROXY='https://procv-ai.<you>.workers.dev';` करें और push करें — नया APK सबके लिए AI चालू कर देगा।
4. Limits `wrangler.toml` में बदलें। `ALLOW_ORIGIN` var से सिर्फ़ अपनी site को अनुमति दे सकते हैं।

ध्यान दें: device-id ऐप भेजता है, इसलिए कोई चालाक यूज़र उसे बदल सकता है — इसी लिए IP की सीमा भी है। Paid plan/Play Billing जोड़ने पर limit user के plan से तय करें।
