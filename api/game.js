import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { apiKey, project } from "../firebase-project.js";
import { runWorld } from "../world.js";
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
export default async function game(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (process.env.EMPIRE_FIRESTORE_PROJECT !== project)
      throw Error("Production required");
    const identity = JSON.parse(
      readFileSync(process.cwd() + "/.runtime/world.json", "utf8"),
    );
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
