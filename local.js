import http from "node:http";
import fs from "node:fs";
import { randomInt, randomUUID } from "node:crypto";
import { execute, nineDigit } from "./engine.js";
import {
  APP_VERSION,
  UPDATE_NOTES,
  checkClientVersion,
  errorCodeFor,
  getMinVersion,
} from "./version.js";

const port = Number(process.env.PORT || 3000),
  file = process.env.SAVE || ".sandbox.json";

function readBuildInfo() {
  try {
    if (fs.existsSync("dist/version.json")) {
      return JSON.parse(fs.readFileSync("dist/version.json", "utf8"));
    }
    if (fs.existsSync(".runtime/world.json")) {
      return JSON.parse(fs.readFileSync(".runtime/world.json", "utf8"));
    }
  } catch {}
  return {};
}

http
  .createServer(async (req, res) => {
    try {
      let path = new URL(req.url, "http://localhost").pathname;
      if (path === "/api/game") {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Content-Type", "application/json");
        const buildInfo = readBuildInfo();
        const serverBuildId = buildInfo.buildId || "";
        const meta = {
          version: APP_VERSION,
          minVersion: getMinVersion(),
          buildId: serverBuildId,
          notes: UPDATE_NOTES,
        };
        if (req.method === "GET") {
          return res.end(JSON.stringify({ mode: "standalone", meta }));
        }
        let originHost = "";
        try {
          originHost = req.headers.origin
            ? new URL(req.headers.origin).host
            : "";
        } catch {}
        const expectedHost = String(
          req.headers["x-forwarded-host"] || req.headers.host || "",
        )
          .split(",")[0]
          .trim();
        const isProxiedLoopback =
          !req.headers["x-forwarded-host"] &&
          Boolean(req.headers["x-forwarded-proto"] || req.headers["x-forwarded-for"]) &&
          /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(expectedHost);
        if (
          req.method !== "POST" ||
          !req.headers["content-type"]?.startsWith("application/json") ||
          (!isProxiedLoopback &&
            originHost &&
            expectedHost &&
            originHost !== expectedHost &&
            originHost !== req.headers.host)
        ) {
          res.statusCode = 400;
          return res.end(
            JSON.stringify({
              error: "Invalid request origin or content type",
              code: "ERR_INVALID_ORIGIN",
              source: "server",
              time: Date.now(),
              meta,
            }),
          );
        }
        let raw = "";
        for await (let b of req) {
          raw += b;
          if (raw.length > 32000) {
            res.statusCode = 413;
            return res.end(
              JSON.stringify({
                error: "Request payload too large",
                code: "ERR_PAYLOAD_TOO_LARGE",
                source: "server",
                time: Date.now(),
                meta,
              }),
            );
          }
        }
        let x;
        try {
          x = JSON.parse(raw || "{}");
        } catch {
          res.statusCode = 400;
          return res.end(
            JSON.stringify({
              error: "Malformed JSON request",
              code: "ERR_INVALID_JSON",
              source: "server",
              time: Date.now(),
              meta,
            }),
          );
        }
        const vCheck = checkClientVersion({
          clientVersion: req.headers["x-app-version"] || x.clientVersion,
          buildId: req.headers["x-build-id"] || x.buildId,
          serverBuildId,
        });
        if (vCheck.updateRequired) {
          res.statusCode = 426;
          return res.end(
            JSON.stringify({
              updateRequired: true,
              error: vCheck.reason || "Mandatory app update required",
              code: "ERR_UPDATE_REQUIRED",
              source: "update",
              time: Date.now(),
              meta,
            }),
          );
        }

        let db = fs.existsSync(file)
          ? JSON.parse(fs.readFileSync(file, "utf8"))
          : {};
        db.sessions ??= {};
        const headerSid = req.headers["x-session-id"];
        const cookieSid = req.headers.cookie?.match(
          /(?:^|; )session=([\da-f-]+)/,
        )?.[1];
        let sid =
            (typeof headerSid === "string" && /^[\da-f-]+$/.test(headerSid)
              ? headerSid
              : null) || cookieSid,
          sess = db.sessions[sid];
        let uid = typeof sess === "string" ? sess : sess?.uid;
        const secure =
          req.headers["x-forwarded-proto"] === "https" || req.socket.encrypted;
        const cookieFlags = secure
          ? "; HttpOnly; SameSite=None; Secure; Path=/"
          : "; HttpOnly; SameSite=Lax; Path=/";
        if (x.op === "logout") {
          delete db.sessions[sid];
          res.setHeader("Set-Cookie", "session=; Max-Age=0" + cookieFlags);
          res.setHeader("X-Session-Id", "");
        } else if (x.op === "googleLogin") {
          const email = String(x.email || "")
            .trim()
            .toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            res.statusCode = 400;
            return res.end(
              JSON.stringify({
                error: "Valid Google email required",
                code: "ERR_GOOGLE_ACCOUNT",
                source: "auth",
                time: Date.now(),
                meta,
              }),
            );
          }
          db.googleMap ??= {};
          let gUid = db.googleMap[email];
          const wasGuest = Boolean(uid && (typeof sess === "string" || sess?.isGuest) && db.users?.[uid]);
          if (wasGuest && (!gUid || gUid === uid)) {
            // Link Guest UID in-place so player retains 100% of Guest progress
            gUid = db.googleMap[email] = uid;
          } else if (wasGuest && gUid && gUid !== uid && !x.forceSwitch) {
            res.statusCode = 409;
            return res.end(
              JSON.stringify({
                error: "This Google email is already linked to another saved empire. Retry with switch confirmation to switch accounts.",
                code: "ERR_GOOGLE_CONFLICT",
                source: "auth",
                time: Date.now(),
                meta,
              }),
            );
          } else if (!gUid) {
            let candidate = nineDigit("google:" + email);
            let salt = 0;
            while (db.users?.[candidate]) {
              candidate = nineDigit("google:" + email + ":" + ++salt);
            }
            gUid = db.googleMap[email] = candidate;
          }
          sid = wasGuest && gUid === uid && sid ? sid : randomUUID();
          db.sessions[sid] = { uid: gUid, email, isGuest: false };
          sess = db.sessions[sid];
          uid = gUid;
          res.setHeader(
            "Set-Cookie",
            "session=" + sid + cookieFlags + "; Max-Age=31536000",
          );
          res.setHeader("X-Session-Id", sid);
        } else if (!uid) {
          if (x.op !== "login")
            return res.end(JSON.stringify({ login: true, meta }));
          sid = randomUUID();
          do {
            uid = String(randomInt(100000000, 1000000000));
          } while (db.users?.[uid]);
          db.sessions[sid] = { uid, email: "", isGuest: true };
          sess = db.sessions[sid];
          res.setHeader(
            "Set-Cookie",
            "session=" + sid + cookieFlags + "; Max-Age=31536000",
          );
          res.setHeader("X-Session-Id", sid);
        }
        const isLogin = x.op === "login" || x.op === "googleLogin";
        const tabId = req.headers["x-tab-id"] || x.tabId;
        const cmd = isLogin ? { op: "view", ...(tabId ? { tabId } : {}) } : { ...x, ...(tabId ? { tabId } : {}) };
        let out;
        try {
          out =
            x.op === "logout"
              ? {}
              : execute(db, uid, cmd);
        } catch (err) {
          res.statusCode = 400;
          return res.end(
            JSON.stringify({
              error: err.message,
              code: errorCodeFor(err.message, "ERR_GAME_ACTION"),
              source: "engine",
              time: Date.now(),
              meta,
            }),
          );
        }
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
        out.meta = meta;
        fs.writeFileSync(file + ".tmp", JSON.stringify(db));
        fs.renameSync(file + ".tmp", file);
        return res.end(JSON.stringify(out));
      }
      if (path === "/favicon.ico") {
        res.statusCode = 204;
        return res.end();
      }
      if (
        !/^\/(?:index.html|[\w.-]+\.(?:css|js|json|woff2)|art\/\w+.webp)?$/.test(
          path,
        )
      ) {
        res.statusCode = 404;
        return res.end("Not found");
      }
      if (path === "/version.json") {
        res.setHeader("Cache-Control", "no-store");
      }
      res.setHeader(
        "Content-Type",
        path.endsWith(".js")
          ? "text/javascript"
          : path.endsWith(".json")
            ? "application/json"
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
      console.error("Local server error:", e);
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: e.message || "Unexpected server error",
          code: errorCodeFor(e.message, "ERR_SERVER_FAILURE"),
          source: "server",
          time: Date.now(),
        }),
      );
    }
  })
  .listen(port, "0.0.0.0", () => console.log("http://0.0.0.0:" + port));
