import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { createHash, randomInt, randomUUID } from "node:crypto";
import { apiKey, project } from "../firebase-project.js";
import { runWorld } from "../world.js";
import { execute, nineDigit } from "../engine.js";
import {
  APP_VERSION,
  UPDATE_NOTES,
  checkClientVersion,
  errorCodeFor,
  getMinVersion,
} from "../version.js";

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

function readServerMeta(identity) {
  let serverBuildId = identity?.buildId || "";
  if (!serverBuildId) {
    try {
      const vp = process.cwd() + "/dist/version.json";
      if (existsSync(vp)) {
        serverBuildId = JSON.parse(readFileSync(vp, "utf8")).buildId || "";
      }
    } catch {}
  }
  return {
    version: APP_VERSION,
    minVersion: getMinVersion(),
    buildId: serverBuildId,
    notes: UPDATE_NOTES,
  };
}

function handleStandalone(req, res, body, meta) {
  if (req.method === "GET") return res.json({ mode: "standalone", meta });
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(400).json({
      error: "JSON required",
      code: "ERR_INVALID_CONTENT",
      source: "server",
      time: Date.now(),
      meta,
    });
  let x;
  try {
    x = typeof body === "string" ? JSON.parse(body || "{}") : body || {};
  } catch {
    return res.status(400).json({
      error: "Malformed JSON request",
      code: "ERR_INVALID_JSON",
      source: "server",
      time: Date.now(),
      meta,
    });
  }
  const vCheck = checkClientVersion({
    clientVersion: req.headers["x-app-version"] || x.clientVersion,
    buildId: req.headers["x-build-id"] || x.buildId,
    serverBuildId: meta.buildId,
  });
  if (vCheck.updateRequired) {
    return res.status(426).json({
      updateRequired: true,
      error: vCheck.reason || "Mandatory app update required",
      code: "ERR_UPDATE_REQUIRED",
      source: "update",
      time: Date.now(),
      meta,
    });
  }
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
  const cookieFlags = "; HttpOnly; SameSite=None; Secure; Path=/";
  if (x.op === "logout") {
    if (sid) delete db.sessions[sid];
    res.setHeader("Set-Cookie", "session=; Max-Age=0" + cookieFlags);
    res.setHeader("X-Session-Id", "");
  } else if (x.op === "googleLogin") {
    const email = String(x.email || "")
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({
        error: "Valid Google email required",
        code: "ERR_GOOGLE_ACCOUNT",
        source: "auth",
        time: Date.now(),
        meta,
      });
    db.googleMap ??= {};
    let gUid = db.googleMap[email];
    const wasGuest = Boolean(uid && (typeof sess === "string" || sess?.isGuest) && db.users?.[uid]);
    if (wasGuest && (!gUid || gUid === uid)) {
      gUid = db.googleMap[email] = uid;
    } else if (wasGuest && gUid && gUid !== uid && !x.forceSwitch) {
      return res.status(409).json({
        error: "This Google email is already linked to another saved empire.",
        code: "ERR_GOOGLE_CONFLICT",
        source: "auth",
        time: Date.now(),
        meta,
      });
    } else if (!gUid) {
      let candidate = nineDigit("google:" + email);
      let salt = 0;
      while (db.users?.[candidate]) {
        candidate = nineDigit("google:" + email + ":" + ++salt);
      }
      gUid = db.googleMap[email] = candidate;
    }
    uid = gUid;
    sid = wasGuest && gUid === uid && sid ? sid : randomUUID();
    db.sessions[sid] = { uid, email, isGuest: false };
    sess = db.sessions[sid];
    res.setHeader(
      "Set-Cookie",
      "session=" + sid + cookieFlags + "; Max-Age=31536000",
    );
    res.setHeader("X-Session-Id", sid);
  } else if (!uid) {
    if (x.op !== "login") return res.status(200).json({ login: true, meta });
    sid = randomUUID();
    do {
      uid = String(randomInt(100000000, 1000000000));
    } while (db.users?.[uid]);
    db.sessions[sid] = { uid, email: "", isGuest: true };
    sess = db.sessions[sid];
    res.setHeader(
      "Set-Cookie",
      "session=" + sid + cookieFlags + "; Max-Age=31536000",
    );
    res.setHeader("X-Session-Id", sid);
  }
  const isLogin = x.op === "login" || x.op === "googleLogin";
  const tabId = req.headers["x-tab-id"] || x.tabId;
  const cmd = isLogin ? { op: "view", ...(tabId ? { tabId } : {}) } : { ...x, ...(tabId ? { tabId } : {}) };
  let out;
  try {
    out = x.op === "logout" ? {} : execute(db, uid, cmd);
  } catch (err) {
    return res.status(400).json({
      error: err.message,
      code: errorCodeFor(err.message, "ERR_GAME_ACTION"),
      source: "engine",
      time: Date.now(),
      meta,
    });
  }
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
  out.meta = meta;
  try {
    writeFileSync(tmpSave + ".tmp", JSON.stringify(db));
    renameSync(tmpSave + ".tmp", tmpSave);
  } catch (err) {
    console.error("Failed to persist standalone save:", err);
  }
  return res.status(out.error ? 400 : 200).json(out);
}

export default async function game(req, res) {
  res.setHeader("Cache-Control", "no-store");
  let meta;
  try {
    const runtimePath = process.cwd() + "/.runtime/world.json";
    const identity = existsSync(runtimePath)
      ? JSON.parse(readFileSync(runtimePath, "utf8"))
      : { mode: "standalone" };
    meta = readServerMeta(identity);
    const useFirebase =
      Boolean(project && apiKey && identity.refreshToken) &&
      process.env.EMPIRE_FIRESTORE_PROJECT === project;

    if (!useFirebase) {
      return handleStandalone(req, res, req.body, meta);
    }

    if (req.method === "GET")
      return res.json({ serverUID: identity.localId, mode: "online", meta });
    if (
      req.method !== "POST" ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return res.status(400).json({
        error: "JSON required",
        code: "ERR_INVALID_CONTENT",
        source: "server",
        time: Date.now(),
        meta,
      });

    const vCheck = checkClientVersion({
      clientVersion: req.headers["x-app-version"] || req.body?.clientVersion,
      buildId: req.headers["x-build-id"] || req.body?.buildId,
      serverBuildId: meta.buildId,
    });
    if (vCheck.updateRequired) {
      return res.status(426).json({
        updateRequired: true,
        error: vCheck.reason || "Mandatory app update required",
        code: "ERR_UPDATE_REQUIRED",
        source: "update",
        time: Date.now(),
        meta,
      });
    }

    if (!req.headers.authorization?.startsWith("Bearer "))
      return res.status(401).json({
        error: "Sign in again",
        code: "ERR_AUTH_REQUIRED",
        source: "auth",
        time: Date.now(),
        meta,
      });
    const user = await verify(req.headers.authorization.slice(7));
    if (user.uid === identity.localId)
      return res.status(403).json({
        error: "Player account required",
        code: "ERR_PLAYER_REQUIRED",
        source: "auth",
        time: Date.now(),
        meta,
      });
    const tabId = req.headers["x-tab-id"] || req.body?.tabId;
    const cmd = { ...req.body, ...(tabId ? { tabId } : {}) };
    const result = await runWorld({
      project,
      token: await credential(identity),
      uid: user.uid,
      google: user.google,
      cmd,
    });
    if (result.error) {
      return res.status(400).json({
        error: result.error,
        code: errorCodeFor(result.error, "ERR_GAME_ACTION"),
        source: "engine",
        time: Date.now(),
        meta,
      });
    }
    result.meta = meta;
    return res.status(200).json(result);
  } catch (e) {
    const expired = e.code?.startsWith("auth/");
    console.error("World request failed", expired ? "auth" : e.code || e.name, e.message);
    return res.status(expired ? 401 : 503).json({
      error: expired
        ? "Session expired. Sign in again."
        : e.message || "Online world is unavailable. Retry shortly.",
      code: expired ? "ERR_INVALID_SESSION" : "ERR_WORLD_UNAVAILABLE",
      source: expired ? "auth" : "server",
      time: Date.now(),
      meta,
    });
  }
}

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
