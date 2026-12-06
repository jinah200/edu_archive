/* 오늘의 교실 '추천 사이트 신청함' (Cloudflare Worker)
   - 누구나: POST /submit  → 신청서를 신청함(KV)에 넣어요. 사이트에는 바로 보이지 않아요.
   - 선생님: GET /pending, DELETE /pending/<id>  → 신청함 보기·비우기.
     선생님 확인은 따로 비밀번호를 두지 않고, 선생님 브라우저에 있는 GitHub 열쇠로 해요.
     이 서버는 그 열쇠로 'edu_archive 저장소를 고칠 권한이 있는지'만 GitHub에 물어보고, 열쇠를 저장하지 않아요.
   필요한 설정: KV 이름표(binding) INBOX 하나. 비밀값(secret)은 없어요. */

const REPO = "jinah200/edu_archive";
const ORIGINS = ["https://jinah200.github.io"];
const CATS = ["사회","국어·글쓰기","수학","과학","예체능","창체·진로","생활·인성","수업도구"];
const LIMITS = { title:60, url:400, subject:20, sub:20, desc:80, creator:40, source:40, icon:8, note:200 };
const MAX_PENDING = 100;          // 신청함에 쌓일 수 있는 최대 개수
const PER_HOUR = 5;               // 같은 곳(IP)에서 1시간에 보낼 수 있는 신청 수
const KEEP_DAYS = 60;             // 처리하지 않은 신청은 60일 뒤 자동으로 사라져요

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
      status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const path = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
    try {
      if (!env.INBOX) return json({ ok:false, error:"setup", message:"KV 이름표 INBOX가 아직 연결되지 않았어요." }, 500);
      if (path === "/" && req.method === "GET") return json({ ok:true, service:"오늘의 교실 신청함" });
      if (path === "/submit" && req.method === "POST") return await submit(req, env, json);
      if (path === "/pending" && req.method === "GET") { await teacher(req); return json({ ok:true, items: await listPending(env) }); }
      const m = path.match(/^\/pending\/([a-f0-9]{16,64})$/);
      if (m && req.method === "DELETE") { await teacher(req); await env.INBOX.delete("p:" + m[1]); return json({ ok:true }); }
      return json({ ok:false, error:"not_found" }, 404);
    } catch (e) {
      if (e.status) return json({ ok:false, error:e.code || "error", message:e.message }, e.status);
      return json({ ok:false, error:"server", message:"잠시 뒤 다시 해 주세요." }, 500);
    }
  },
};

const fail = (status, code, message) => Object.assign(new Error(message), { status, code });

async function submit(req, env, json) {
  if ((req.headers.get("Content-Type") || "").indexOf("application/json") < 0) throw fail(415, "bad_type", "형식이 맞지 않아요.");
  const raw = await req.text();
  if (raw.length > 4000) throw fail(413, "too_big", "내용이 너무 길어요.");
  let b; try { b = JSON.parse(raw); } catch (e) { throw fail(400, "bad_json", "형식이 맞지 않아요."); }
  if (b.website) return json({ ok:true });               // 로봇 걸러내기용 숨은 칸에 글자가 있으면 조용히 버려요
  const it = {};
  for (const k of Object.keys(LIMITS)) it[k] = String(b[k] ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, LIMITS[k]);
  if (!it.title) throw fail(400, "missing", "'사이트 이름'을 적어 주세요.");
  if (!it.creator) throw fail(400, "missing", "'제작자'를 적어 주세요.");
  let u; try { u = new URL(it.url); } catch (e) { throw fail(400, "bad_url", "주소는 https://로 시작해야 해요."); }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.username || u.password) throw fail(400, "bad_url", "주소는 https://로 시작해야 해요.");
  if (!CATS.includes(it.subject)) it.subject = "수업도구";

  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const rk = "rl:" + (await sha(ip)).slice(0, 32);
  const n = parseInt(await env.INBOX.get(rk) || "0", 10);
  if (n >= PER_HOUR) throw fail(429, "slow_down", "신청을 너무 많이 보냈어요. 1시간 뒤에 다시 해 주세요.");
  const count = (await env.INBOX.list({ prefix:"p:", limit: MAX_PENDING + 1 })).keys.length;
  if (count >= MAX_PENDING) throw fail(503, "full", "신청함이 가득 찼어요. 선생님이 확인한 뒤에 다시 해 주세요.");

  const id = (await sha(it.url)).slice(0, 32);           // 같은 주소를 또 신청하면 새로 쌓이지 않고 덮어써요
  it.id = id; it.at = new Date().toISOString();
  await env.INBOX.put("p:" + id, JSON.stringify(it), { expirationTtl: KEEP_DAYS * 86400 });
  await env.INBOX.put(rk, String(n + 1), { expirationTtl: 3600 });
  return json({ ok:true });
}

async function listPending(env) {
  const keys = (await env.INBOX.list({ prefix:"p:", limit: 1000 })).keys;
  const items = await Promise.all(keys.map(async k => { try { return JSON.parse(await env.INBOX.get(k.name)); } catch (e) { return null; } }));
  return items.filter(Boolean).sort((a, b) => (a.at < b.at ? -1 : 1));
}

/* 선생님인지 확인: 보낸 GitHub 열쇠가 edu_archive를 고칠 수 있는 열쇠인지 GitHub에 물어봐요. */
async function teacher(req) {
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || tok.length > 300) throw fail(401, "teacher_only", "선생님만 볼 수 있어요.");
  const r = await fetch(`https://api.github.com/repos/${REPO}`, { headers: {
    Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "oneul-classroom-inbox" } });
  const j = r.ok ? await r.json() : null;
  if (!j || !j.permissions || !j.permissions.push) throw fail(401, "teacher_only", "선생님만 볼 수 있어요.");
}

async function sha(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
