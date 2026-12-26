import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { apiKey, project } from "../firebase-project.js";
import { runWorld } from "../world.js";
import { execute } from "../engine.js";

let session;
const tmpSave = "/tmp/.empire-sandbox.json";

async function credential(identity) {
  if (session && session.until > Date.now()) return session.token;
  const res = await fetch(
    "https://securetoken.googleapis.com/v1/token?key=" + apiKey,
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: identity.refreshToken,
      }),
    },
  );
  if (!res.ok) throw Error("Identity refresh failed");
  const data = await res.json();
  if (!data.id_token || data.user_id !== identity.localId)
    throw Error("Identity mismatch");
  session = { token: data.id_token, until: Date.now() + 3000000 };
  return session.token;
}

function handleStandalone(req, res, body) {
  if (req.method === "GET") return res.json({ mode: "standalone" });
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(400).json({ error: "JSON required" });
  let db = {};
  try {
    if (existsSync(tmpSave)) db = JSON.parse(readFileSync(tmpSave, "utf8"));
  } catch {
    db = {};
  }
  db.sessions ??= {};
  const headerSid = req.headers["x-session-id"];
  const cookieSid = req.headers.cookie?.match(
    /(?:^|; )session=([\da-f-]+)/,
  )?.[1];
  let sid =
    (typeof headerSid === "string" && /^[\da-f-]+$/.test(headerSid)
      ? headerSid
      : null) || cookieSid;
  let sess = sid ? db.sessions[sid] : null;
  let uid = typeof sess === "string" ? sess : sess?.uid;
  const x = typeof body === "string" ? JSON.parse(body || "{}") : body || {};
  const cookieFlags = "; HttpOnly; SameSite=Lax; Secure; Path=/";
  if (x.op === "logout") {
    if (sid) delete db.sessions[sid];
    res.setHeader("Set-Cookie", "session=; Max-Age=0" + cookieFlags);
    res.setHeader("X-Session-Id", "");
  } else if (x.op === "googleLogin") {
    const email = String(x.email || "")
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: "Valid Google email required" });
    uid = "g_" + createHash("sha256").update(email).digest("hex").slice(0, 20);
    sid = randomUUID();
    db.sessions[sid] = { uid, email, isGuest: false };
    sess = db.sessions[sid];
    res.setHeader(
      "Set-Cookie",
      "session=" + sid + cookieFlags + "; Max-Age=31536000",
    );
    res.setHeader("X-Session-Id", sid);
  } else if (!uid) {
    if (x.op !== "login") return res.status(200).json({ login: true });
    sid = randomUUID();
    uid = randomUUID();
    db.sessions[sid] = { uid, email: "", isGuest: true };
    sess = db.sessions[sid];
    res.setHeader(
      "Set-Cookie",
      "session=" + sid + cookieFlags + "; Max-Age=31536000",
    );
    res.setHeader("X-Session-Id", sid);
  }
  const isLogin = x.op === "login" || x.op === "googleLogin";
  const out =
    x.op === "logout"
      ? {}
      : execute(db, uid, isLogin ? { op: "view" } : x);
  if (x.op === "googleLogin" && x.name && db.users?.[uid]) {
    const cleanName = String(x.name).trim().slice(0, 24);
    if (cleanName && db.users[uid].name.startsWith("Founder ")) {
      db.users[uid].name = cleanName;
      out.me.name = cleanName;
    }
  }
  if (out.me) {
    out.account = {
      isGuest: typeof sess === "string" ? true : !!sess?.isGuest,
      email: typeof sess === "object" ? sess?.email || "" : "",
    };
  }
  try {
    writeFileSync(tmpSave + ".tmp", JSON.stringify(db));
    renameSync(tmpSave + ".tmp", tmpSave);
  } catch {}
  return res.status(out.error ? 400 : 200).json(out);
}

export default async function game(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const runtimePath = process.cwd() + "/.runtime/world.json";
    const identity = existsSync(runtimePath)
      ? JSON.parse(readFileSync(runtimePath, "utf8"))
      : { mode: "standalone" };
    const useFirebase =
      Boolean(project && apiKey && identity.refreshToken) &&
      process.env.EMPIRE_FIRESTORE_PROJECT === project;

    if (!useFirebase) {
      return handleStandalone(req, res, req.body);
    }

    if (req.method === "GET")
      return res.json({ serverUID: identity.localId, mode: "online" });
    if (
      req.method !== "POST" ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return res.status(400).json({ error: "JSON required" });
    if (!req.headers.authorization?.startsWith("Bearer "))
      return res.status(401).json({ error: "Sign in again" });
    const user = await verify(req.headers.authorization.slice(7));
    if (user.uid === identity.localId)
      return res.status(403).json({ error: "Player account required" });
    const result = await runWorld({
      project,
      token: await credential(identity),
      uid: user.uid,
      google: user.google,
      cmd: req.body,
    });
    return res.status(result.error ? 400 : 200).json(result);
  } catch (e) {
    const expired = e.code?.startsWith("auth/");
    console.error("World request failed", expired ? "auth" : e.code || e.name);
    return res.status(expired ? 401 : 503).json({
      error: expired
        ? "Session expired. Sign in again."
        : "Online world is unavailable. Retry shortly.",
    });
  }
}

// Firebase Auth checks the token against this project. Retain only a short-lived
// digest and the public identity needed by the command engine.
const verified = new Map();
async function verify(idToken) {
  const key = createHash("sha256").update(idToken).digest("hex");
  const hit = verified.get(key);
  if (hit && hit.until > Date.now()) return hit;
  const res = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + apiKey,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
  );
  if (res.status >= 500 || res.status === 429)
    throw Error("Auth temporarily unavailable");
  const u = (await res.json()).users?.[0];
  if (!u?.localId || u.disabled)
    throw Object.assign(Error("Invalid session"), {
      code: "auth/invalid-token",
    });
  const player = {
    uid: u.localId,
    google: !!u.providerUserInfo?.some((v) => v.providerId === "google.com"),
    until: Date.now() + 30000,
  };
  if (verified.size > 500) verified.clear();
  verified.set(key, player);
  return player;
}
