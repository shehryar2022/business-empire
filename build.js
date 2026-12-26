import { build } from "esbuild";
import fs from "node:fs";
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
await build({
  entryPoints: ["client.js"],
  plugins: [
    {
      name: "isolate-practice",
      setup(b) {
        b.onResolve({ filter: /^\.\/entropy\.js$/ }, () => ({
          path: process.cwd() + "/practice-random.js",
        }));
      },
    },
  ],
  outdir: "dist",
  bundle: true,
  minify: true,
  format: "esm",
  splitting: true,
  target: "es2021",
});
