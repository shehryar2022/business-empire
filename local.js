import http from "node:http";
import fs from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { execute } from "./engine.js";
const port = Number(process.env.PORT || 3000),
  file = process.env.SAVE || ".sandbox.json";
http
  .createServer(async (req, res) => {
    try {
      let path = new URL(req.url, "http://localhost").pathname;
      if (path === "/api/game") {
        const originHost = req.headers.origin
          ? new URL(req.headers.origin).host
          : "";
        if (
          req.method !== "POST" ||
          !req.headers["content-type"]?.startsWith("application/json") ||
          (originHost && originHost !== req.headers.host)
        )
          throw Error("Invalid origin");
        let raw = "";
        for await (let b of req) {
          raw += b;
          if (raw.length > 32000) throw Error("Too large");
        }
        let db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
        db.sessions ??= {};
        const headerSid = req.headers["x-session-id"];
        const cookieSid = req.headers.cookie?.match(
          /(?:^|; )session=([\da-f-]+)/,
        )?.[1];
        let sid =
            (typeof headerSid === "string" && /^[\da-f-]+$/.test(headerSid)
              ? headerSid
              : null) || cookieSid,
          x = JSON.parse(raw);
        const secure =
          req.headers["x-forwarded-proto"] === "https" || req.socket.encrypted;
        const cookieFlags = secure
          ? "; HttpOnly; SameSite=None; Secure; Path=/"
          : "; HttpOnly; SameSite=Lax; Path=/";
        let sess = db.sessions[sid];
        let uid = typeof sess === "string" ? sess : sess?.uid;
        if (x.op === "logout") {
          delete db.sessions[sid];
          res.setHeader("Set-Cookie", "session=; Max-Age=0" + cookieFlags);
          res.setHeader("X-Session-Id", "");
        } else if (x.op === "googleLogin") {
          const email = String(x.email || "")
            .trim()
            .toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            throw Error("Valid Google email required");
          const gUid =
            "g_" + createHash("sha256").update(email).digest("hex").slice(0, 20);
          sid = randomUUID();
          db.sessions[sid] = { uid: gUid, email, isGuest: false };
          sess = db.sessions[sid];
          uid = gUid;
          res.setHeader(
            "Set-Cookie",
            "session=" + sid + cookieFlags + "; Max-Age=31536000",
          );
          res.setHeader("X-Session-Id", sid);
        } else if (!uid) {
          res.setHeader("Content-Type", "application/json");
          if (x.op !== "login") return res.end('{"login":true}');
          sid = randomUUID();
          uid = randomUUID();
          db.sessions[sid] = { uid, email: "", isGuest: true };
          sess = db.sessions[sid];
          res.setHeader(
            "Set-Cookie",
            "session=" + sid + cookieFlags + "; Max-Age=31536000",
          );
          res.setHeader("X-Session-Id", sid);
        }
        const isLogin = x.op === "login" || x.op === "googleLogin";
        let out =
          x.op === "logout"
            ? {}
            : execute(db, uid, isLogin ? { op: "view" } : x);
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
        fs.writeFileSync(file + ".tmp", JSON.stringify(db));
        fs.renameSync(file + ".tmp", file);
        res.setHeader("Content-Type", "application/json");
        return res.end(JSON.stringify(out));
      }
      if (path === "/favicon.ico") {
        res.statusCode = 204;
        return res.end();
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
  .listen(port, "0.0.0.0", () => console.log("http://0.0.0.0:" + port));
