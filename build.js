import { build } from "esbuild";
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { apiKey, project } from "./firebase-project.js";
import { APP_VERSION, UPDATE_NOTES, getMinVersion } from "./version.js";

const onlineReady =
  process.env.VERCEL_ENV === "production" && Boolean(apiKey && project);
const buildId =
  Date.now().toString(36) + "-" + randomBytes(3).toString("hex");
const minVersion = getMinVersion();

fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
await build({
  entryPoints: ["client.js"],
  outdir: "dist",
  bundle: true,
  minify: true,
  format: "esm",
  splitting: true,
  target: "es2021",
  define: {
    __EMPIRE_ONLINE__: JSON.stringify(Boolean(process.env.VERCEL_ENV)),
    __FIREBASE_API_KEY__: JSON.stringify(onlineReady ? apiKey : ""),
    __FIREBASE_PROJECT__: JSON.stringify(onlineReady ? project : ""),
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __BUILD_ID__: JSON.stringify(buildId),
  },
});

fs.writeFileSync(
  "dist/version.json",
  JSON.stringify({
    version: APP_VERSION,
    minVersion,
    buildId,
    notes: UPDATE_NOTES,
    builtAt: new Date().toISOString(),
  }),
);

fs.mkdirSync(".runtime", { recursive: true, mode: 0o700 });
// Only production builds with Firebase env vars receive a Firebase server identity.
// Never ship refresh material to dist/.
if (onlineReady) {
  if(project!=="pakora-message") throw Error("Unexpected Firebase project");
  const response = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + apiKey,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnSecureToken: true }),
    },
  );
  if (!response.ok)
    throw Error("Server identity provisioning failed: " + response.status);
  const { localId, refreshToken } = await response.json();
  if (!localId || !refreshToken) throw Error("Server identity missing");
  fs.writeFileSync(
    ".runtime/world.json",
    JSON.stringify({
      mode: "firebase",
      localId,
      refreshToken,
      version: APP_VERSION,
      buildId,
    }),
    { mode: 0o600 },
  );
  console.log("Production server UID (public identifier only):", localId);
} else {
  fs.writeFileSync(
    ".runtime/world.json",
    JSON.stringify({
      mode: "standalone",
      version: APP_VERSION,
      buildId,
    }),
    { mode: 0o600 },
  );
}

