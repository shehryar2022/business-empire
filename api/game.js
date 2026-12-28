import { existsSync, readFileSync } from "node:fs";
import { createHash, createHmac } from "node:crypto";
import { apiKey, project } from "../firebase-project.js";
import { runWorld } from "../world.js";

import {
  APP_VERSION,
  UPDATE_NOTES,
  checkClientVersion,
  errorCodeFor,
  getMinVersion,
} from "../version.js";

let session;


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
      project === "pakora-message";

    if (!useFirebase) {
      return res.status(503).json({error:"Online service unavailable",meta});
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
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(tabId || "") || typeof tabId !== "string")
      return res.status(400).json({error:"Session tab required",meta});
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
    // Optional TURN REST credentials. Never expose the shared key or store it in player data.
    const urls=(process.env.EMPIRE_TURN_URLS||"").split(",").map(s=>s.trim()).filter(s=>/^turns?:[a-z0-9.-]+(:[0-9]{1,5})?(\?transport=(udp|tcp))?$/i.test(s));
    const secret=process.env.EMPIRE_TURN_SECRET;
    if(urls.length&&secret&&(result.me?.sim?.ms>0||result.me?.sim?.prepaid>0)){
      const username=Math.floor(Date.now()/1000+3600)+":"+user.uid;
      result.relay={urls,username,credential:createHmac("sha1",secret).update(username).digest("base64")};
    }
    result.meta = meta;
    return res.status(200).json(result);
  } catch (e) {
    const expired = e.code?.startsWith("auth/");
    console.error("World request failed", expired ? "auth" : e.code || e.name, e.message);
    return res.status(expired ? 401 : 503).json({
      error: expired
        ? "Session expired. Sign in again."
        : "Online world is unavailable. Retry shortly.",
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
  // accounts:lookup has already authenticated this exact ID token.
  const claims = JSON.parse(Buffer.from(idToken.split(".")[1],"base64url"));
  const provider = claims.firebase?.sign_in_provider;
  if (claims.aud !== project || claims.sub !== u.localId ||
      !["anonymous","google.com"].includes(provider) ||
      (provider==="google.com" && !u.providerUserInfo?.some(v=>v.providerId==="google.com")))
    throw Object.assign(Error("Unsupported account"),{code:"auth/invalid-token"});
  const player = {
    uid: u.localId,
    google: provider === "google.com",
    until: Math.min(claims.exp*1000, Date.now() + 30000),
  };
  if (verified.size > 500) verified.clear();
  verified.set(key, player);
  return player;
}

