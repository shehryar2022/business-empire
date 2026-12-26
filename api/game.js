import { cert, initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { execute } from "../engine.js";
export default async function game(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(400).end();
  let {
    FIREBASE_ADMIN_JSON,
    FIREBASE_DATABASE_URL,
    GAME_SECRET,
    ECONOMY_MODE,
  } = process.env;
  if (
    !FIREBASE_ADMIN_JSON ||
    !GAME_SECRET ||
    !FIREBASE_DATABASE_URL ||
    ECONOMY_MODE !== "sandbox"
  )
    return res
      .status(503)
      .json({ error: "Private sandbox unavailable. Firebase setup required." });
  try {
    let credential = cert(JSON.parse(FIREBASE_ADMIN_JSON));
    let app =
      getApps()[0] ||
      initializeApp({ credential, projectId: "pakora-message" });
    let user = await getAuth(app).verifyIdToken(
      req.headers.authorization?.slice(7) || "",
      true,
    );
    let url = new URL("/businessEmpire/sandbox.json", FIREBASE_DATABASE_URL);
    if (
      url.protocol !== "https:" ||
      !/^pakora-message[-\w]*\.(?:[\w-]+\.)?(firebaseio\.com|firebasedatabase\.app)$/.test(
        url.hostname,
      )
    )
      throw Error();
    let headers = {
      Authorization:
        "Bearer " +
        (await app.options.credential.getAccessToken()).access_token,
    };
    for (let i = 0; i < 6; i++) {
      let get = await fetch(url, {
        headers: { ...headers, "X-Firebase-ETag": "true" },
      });
      if (!get.ok || !get.headers.has("etag")) throw Error();
      let data = (await get.json()) || {},
        before = JSON.stringify(data),
        out;
      try {
        out = execute(
          data,
          user.uid,
          req.body,
          Date.now(),
          !!user.firebase.identities["google.com"],
        );
      } catch (e) {
        return res.status(400).json({ error: e.message });
      }
      let body = JSON.stringify(data);
      if (body !== before) {
        let put = await fetch(url, {
          method: "PUT",
          headers: { ...headers, "if-match": get.headers.get("etag") },
          body,
        });
        if (put.status === 412) continue;
        if (!put.ok) throw Error();
      }
      return res.json(out);
    }
    res.status(503).json({ error: "Busy. Retry the same transaction." });
  } catch {
    res
      .status(503)
      .json({ error: "Check sign-in and Firebase configuration." });
  }
}
