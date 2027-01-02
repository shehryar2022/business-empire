import {illustrate} from "./illustrate.js";
import {vehicles,houses,businesses} from "./catalog.js";
import {Landmark, Store, ShieldCheck} from "lucide";
import {loginScreen} from "./ui/login.js";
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
for(const a of [...vehicles,...houses,...businesses])
 if(a.vector)fs.writeFileSync("dist/art/"+a.id+".svg",illustrate(a));
const startPage=fs.readFileSync("public/index.html","utf8");
// Render the same icons before the browser receives the JS bundle.
const loginIcons={Landmark,Store,ShieldCheck};
const initial=loginScreen(APP_VERSION,false,"Connecting to your empire…",false,true)
  .replace(/<i data-lucide="(Landmark|Store|ShieldCheck)" aria-hidden="true"><\/i>/g, (_,name)=>{
    const shapes=loginIcons[name].map(([tag,attrs])=>{
      const props=Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(" ");
      return `<${tag} ${props}/>`;
    }).join("");
    return `<svg aria-hidden="true" class="lucide" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${shapes}</svg>`;
  });
fs.writeFileSync("dist/index.html", startPage.replace("<!--login-->",()=>initial));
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

