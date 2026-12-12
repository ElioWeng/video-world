/* Video World API Worker — Phase 1 skeleton, NOT deployed.
   Backend: Cloudflare Workers + D1 (plan v3.2).
   Auth decision (2026-12-12, real-device tested): PBKDF2-SHA256
   100,000 iterations (platform hard cap) + per-user salt + server
   pepper from Workers Secret + strict login rate limiting.
   Below OWASP 600k recommendation — residual risk documented. */

const PBKDF2_ITERATIONS = 100000;
const SESSION_DAYS = 7;

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

function b64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
function unb64(s) {
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}
async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* Password hashing: PBKDF2-SHA256(pepper + password), versioned record. */
async function hashPassword(password, pepper, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(pepper + "\n" + password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS }, key, 256);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${b64(salt)}$${b64(bits)}`;
}
async function verifyPassword(password, pepper, record) {
  const [algo, iter, saltB64, hashB64] = String(record).split("$");
  if (algo !== "pbkdf2-sha256") return false;
  const salt = unb64(saltB64);
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(pepper + "\n" + password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: Number(iter) }, key, 256);
  const a = new Uint8Array(bits), b = unb64(hashB64);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function clientIp(request) {
  /* Trusted client IP only: CF-Connecting-IP. Never X-Forwarded-For. */
  return request.headers.get("CF-Connecting-IP") || "";
}

async function requireUser(request, env) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.match(/(?:^|;\s*)vw_session=([^;]+)/)?.[1];
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.revoked = 0 AND s.expires_at > ?`
  ).bind(tokenHash, Date.now()).first();
  return row || null;
}

const routes = {
  "GET /api/health": async () => json({ ok: true, service: "video-world-api", phase: "skeleton" }),

  "POST /api/auth/register": async (request, env) => {
    const { email, password } = await request.json().catch(() => ({}));
    if (!email || !password || password.length < 8)
      return json({ error: "邮箱和至少 8 位密码必填" }, 400);
    /* Rate limit: 3/hour/IP via D1 login_attempts-style counter (TODO Phase 2). */
    const id = crypto.randomUUID();
    const hash = await hashPassword(password, env.PASSWORD_PEPPER);
    try {
      await env.DB.prepare(
        `INSERT INTO users (id, email, password_hash, password_updated_at, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).bind(id, email.toLowerCase(), hash, Date.now(), Date.now()).run();
    } catch {
      return json({ error: "注册失败，请检查邮箱是否已注册" }, 409); // anti-enumeration wording
    }
    return json({ ok: true, note: "邮箱验证邮件先不开（无自有发信域名）" }, 201);
  },

  "POST /api/auth/login": async (request, env) => {
    const { email, password } = await request.json().catch(() => ({}));
    if (!email || !password) return json({ error: "邮箱和密码必填" }, 400);
    const ipHash = await sha256Hex(clientIp(request));
    const user = await env.DB.prepare(
      "SELECT id, email, password_hash, locked_until FROM users WHERE email = ?"
    ).bind(email.toLowerCase()).first();
    const ok = user && (!user.locked_until || user.locked_until < Date.now()) &&
      await verifyPassword(password, env.PASSWORD_PEPPER, user.password_hash);
    await env.DB.prepare(
      "INSERT INTO login_attempts (email, ip_hash, success, created_at) VALUES (?, ?, ?, ?)"
    ).bind(email.toLowerCase(), ipHash, ok ? 1 : 0, Date.now()).run();
    if (!ok) return json({ error: "邮箱或密码不正确" }, 401); // anti-enumeration
    const token = b64(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, ip_hash, user_agent, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(crypto.randomUUID(), user.id, await sha256Hex(token), ipHash,
      request.headers.get("User-Agent") || "",
      Date.now() + SESSION_DAYS * 86400e3, Date.now()).run();
    return new Response(JSON.stringify({ ok: true, email: user.email }), {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": `vw_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`,
      },
    });
  },

  "GET /api/me": async (request, env) => {
    const user = await requireUser(request, env);
    return user ? json({ ok: true, user }) : json({ error: "未登录" }, 401);
  },

  /* Discovery: YouTube official API first; Bilibili/Tencent embed-only.
     No fake results — returns explicit not-wired status until keys exist. */
  "GET /api/discover": async () =>
    json({ ok: false, status: "待接入", sources: ["youtube", "bilibili-embed", "tencent-embed"] }, 501),
  "GET /api/search": async () =>
    json({ ok: false, status: "待接入", note: "YouTube 搜索每日配额 100 次，服务端计数限流" }, 501),
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const handler = routes[`${request.method} ${url.pathname}`];
    if (!handler) return json({ error: "Not found" }, 404);
    try {
      return await handler(request, env);
    } catch (err) {
      /* D1 quota errors surface here: degrade, never auto-upgrade. */
      return json({ error: "服务暂时不可用，请稍后再试" }, 503);
    }
  },
};
