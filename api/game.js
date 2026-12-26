// Private multiplayer world. Personal practice saves never enter this route.
export default async function game(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(400).json({ error: "JSON required" });
  const { FIREBASE_ADMIN_JSON, GAME_SECRET, ECONOMY_MODE } = process.env;
  if (!FIREBASE_ADMIN_JSON || !GAME_SECRET || ECONOMY_MODE !== "sandbox")
    return res.status(200).json({ mode: "practice" });
  if (!req.headers.authorization?.startsWith("Bearer "))
    return res.status(401).json({ error: "Sign in again" });
  try {
    const { cert, initializeApp, getApps } = await import("firebase-admin/app");
    const { getAuth } = await import("firebase-admin/auth");
    const { getFirestore } = await import("firebase-admin/firestore");
    const { execute } = await import("../engine.js");
    const app =
      getApps()[0] ||
      initializeApp({
        credential: cert(JSON.parse(FIREBASE_ADMIN_JSON)),
        projectId: "pakora-message",
      });
    const user = await getAuth(app).verifyIdToken(
      req.headers.authorization.slice(7),
      true,
    );
    const store = getFirestore(app);
    const ref = store.doc("empireWorlds/founders");
    const result = await store.runTransaction(async (tx) => {
      const doc = await tx.get(ref),
        before = doc.data()?.state || "{}",
        world = JSON.parse(before);
      let out;
      try {
        out = execute(
          world,
          user.uid,
          req.body,
          Date.now(),
          !!user.firebase.identities["google.com"],
        );
      } catch (e) {
        return { error: e.message };
      }
      const after = JSON.stringify(world);
      if (after !== before) tx.set(ref, { state: after });
      return out;
    });
    return res.status(result.error ? 400 : 200).json(result);
  } catch (e) {
    const expired = e.code?.startsWith("auth/");
    return res
      .status(expired ? 401 : 503)
      .json({
        error: expired
          ? "Session expired. Sign in again."
          : "Online world is unavailable. Retry shortly.",
      });
  }
}
