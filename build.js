import { build } from "esbuild";
import fs from "node:fs";
import { apiKey, project } from "./firebase-project.js";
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
    __EMPIRE_ONLINE__: JSON.stringify(process.env.VERCEL_ENV === "production"),
  },
});
// Only production builds receive an identity. No privileges until explicitly
// pinned by UID in Firestore rules. Never ship refresh material to dist/.
if (process.env.VERCEL_ENV === "production") {
  if (process.env.EMPIRE_FIRESTORE_PROJECT !== project)
    throw Error("Incorrect Firebase project");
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
  fs.mkdirSync(".runtime", { recursive: true, mode: 0o700 });
  fs.writeFileSync(
    ".runtime/world.json",
    JSON.stringify({ localId, refreshToken }),
    { mode: 0o600 },
  );
  console.log("Production server UID (public identifier only):", localId);
}
