// Sadeem — one Worker: static site (ASSETS) + a tiny privacy-first API.
// Stores only what the visitor chooses to send. No IPs stored, no cookies, no accounts.
const KINDS = ["idea", "report", "message", "weekly"]; // 💡 suggestion | 👾 technical problem | 📝 message
const CARDS = ["guilt", "fade", "lone", "noise"];
const RESULTS = ["lighter", "notyet"];
const BASE = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "no-store",
};
const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...BASE, "Content-Type": "application/json" } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/")) {
      if (env.ASSETS) return env.ASSETS.fetch(req);
      return new Response("Sadeem is running.", { headers: { ...BASE, "Content-Type": "text/plain; charset=utf-8" } });
    }
    if (req.method !== "POST") return json({ ok: false }, 405);
    const origin = req.headers.get("Origin");
    if (origin) { try { if (new URL(origin).host !== u.host) return json({ ok: false }, 403); } catch { return json({ ok: false }, 403); } }
    if ((req.headers.get("Content-Type") || "").indexOf("application/json") < 0) return json({ ok: false }, 415);
    // Per-visitor rate limit. The address is used only for this check and is never stored.
    if (env.RL) {
      try {
        const { success } = await env.RL.limit({ key: req.headers.get("CF-Connecting-IP") || "unknown" });
        if (!success) return json({ ok: false }, 429);
      } catch { /* if the limiter is unavailable, keep working */ }
    }
    let b;
    try {
      const t = await req.text();
      if (t.length > 4000) return json({ ok: false }, 413);
      b = JSON.parse(t);
    } catch { return json({ ok: false }, 400); }
    if (!b || typeof b !== "object") return json({ ok: false }, 400);
    if (b.hp) return json({ ok: true }); // honeypot: bots get a fake success
    const day = new Date().toISOString().slice(0, 10);
    const lang = b.lang === "ar" ? "ar" : "en";
    try {
      if (u.pathname === "/api/report") {
        const kind = KINDS.includes(b.kind) ? b.kind : null;
        const msg = String(b.msg || "").trim().slice(0, 1000);
        if (!kind || msg.length < 3) return json({ ok: false }, 422);
        const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE day = ?").bind(day).first();
        if (c && c.n >= 300) return json({ ok: false }, 429);
        // OR IGNORE + UNIQUE(kind, msg, day): identical repeats on the same day are dropped silently
        await env.DB.prepare("INSERT OR IGNORE INTO reports (kind, msg, lang, day) VALUES (?, ?, ?, ?)").bind(kind, msg, lang, day).run();
        return json({ ok: true });
      }
      if (u.pathname === "/api/feedback") {
        if (!CARDS.includes(b.card) || !RESULTS.includes(b.result)) return json({ ok: false }, 422);
        const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE day = ?").bind(day).first();
        if (c && c.n >= 5000) return json({ ok: false }, 429);
        await env.DB.prepare("INSERT INTO feedback (card, result, lang, day) VALUES (?, ?, ?, ?)").bind(b.card, b.result, lang, day).run();
        return json({ ok: true });
      }
      if (u.pathname === "/api/usage") {
        const okKey = (v) => typeof v === "string" && /^[a-z0-9:_-]{1,24}$/i.test(v);
        const btn = b.btn || "", sec = b.sec || "";
        if ((!btn && !sec) || (btn && !okKey(btn)) || (sec && !okKey(sec))) return json({ ok: false }, 422);
        const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM usage WHERE day = ?").bind(day).first();
        if (c && c.n >= 5000) return json({ ok: false }, 429);
        await env.DB.prepare("INSERT INTO usage (btn, sec, lang, day) VALUES (?, ?, ?, ?)").bind(btn, sec, lang, day).run();
        return json({ ok: true });
      }
      return json({ ok: false }, 404);
    } catch { return json({ ok: false }, 500); }
  },
};