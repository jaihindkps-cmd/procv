// ProCV AI proxy – Cloudflare Worker. Keeps the AI key on the server and limits use per device and per IP per day.
export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
    };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'content-type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    if (!env.GEMINI_KEY) return json({ error: 'Server not configured (GEMINI_KEY missing)' }, 500);

    let body;
    try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
    const prompt = String(body.prompt || '');
    const device = String(body.device || '').slice(0, 64);
    if (!prompt || prompt.length > 20000) return json({ error: 'Prompt missing or too long' }, 400);
    if (!device) return json({ error: 'device missing' }, 400);

    if (env.QUOTA) {
      const day = new Date().toISOString().slice(0, 10);
      const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
      const checks = [[`d:${day}:${device}`, +(env.DAILY_LIMIT || 20)], [`ip:${day}:${ip}`, +(env.IP_DAILY_LIMIT || 60)]];
      const counts = await Promise.all(checks.map(([k]) => env.QUOTA.get(k)));
      for (let i = 0; i < checks.length; i++) {
        if (+(counts[i] || 0) >= checks[i][1]) return json({ error: `आज की AI सीमा पूरी हो गई (${checks[i][1]})। कल फिर कोशिश करें।` }, 429);
      }
      await Promise.all(checks.map(([k], i) => env.QUOTA.put(k, String(+(counts[i] || 0) + 1), { expirationTtl: 172800 })));
    }

    const model = env.MODEL || 'gemini-2.0-flash';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return json({ error: j.error?.message || 'AI provider error' }, 502);
    return json({ text: j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '' });
  },
};
