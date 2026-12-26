import http from "node:http";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { execute } from "./engine.js";
const port = Number(process.env.PORT || 4173),
  file = process.env.SAVE || ".sandbox.json";
http
  .createServer(async (req, res) => {
    try {
      if (
        !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)
      )
        throw Error("Local access only");
      let path = new URL(req.url, "http://localhost").pathname;
      if (path === "/api/game") {
        if (
          req.method !== "POST" ||
          req.headers["content-type"] !== "application/json" ||
          req.headers.origin !== "http://" + req.headers.host
        )
          throw Error("Invalid origin");
        let raw = "";
        for await (let b of req) {
          raw += b;
          if (raw.length > 32000) throw Error("Too large");
        }
        let db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
        db.sessions ??= {};
        let sid = req.headers.cookie?.match(/(?:^|; )session=([\da-f-]+)/)?.[1],
          x = JSON.parse(raw);
        if (x.op === "logout") {
          delete db.sessions[sid];
          res.setHeader("Set-Cookie", "session=; Max-Age=0; Path=/");
        } else if (!db.sessions[sid]) {
          if (x.op !== "login") return res.end('{"login":true}');
          sid = randomUUID();
          db.sessions[sid] = randomUUID();
          res.setHeader(
            "Set-Cookie",
            "session=" +
              sid +
              "; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000",
          );
        }
        let out =
          x.op === "logout"
            ? {}
            : execute(
                db,
                db.sessions[sid],
                x.op === "login" ? { op: "view" } : x,
              );
        fs.writeFileSync(file + ".tmp", JSON.stringify(db));
        fs.renameSync(file + ".tmp", file);
        return res.end(JSON.stringify(out));
      }
      if (
        !/^\/(?:index.html|[\w.-]+\.(?:css|js|woff2)|art\/\w+.webp)?$/.test(
          path,
        )
      )
        throw Error();
      res.setHeader(
        "Content-Type",
        path.endsWith(".js")
          ? "text/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : path.endsWith(".woff2")
              ? "font/woff2"
              : path.endsWith(".webp")
                ? "image/webp"
                : "text/html",
      );
      res.end(fs.readFileSync("dist" + (path === "/" ? "/index.html" : path)));
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: e.message }));
    }
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
