import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { APP_VERSION } from "../version.js";

test("13. Standalone HTTP server: Guest->Google UID link, conflict handling, tab lock, version gate & dist assets", async () => {
  const port = 4319;
  const saveFile = `/tmp/be_http_test_${process.pid}_${Date.now()}.json`;
  const proc = spawn("node", ["local.js"], {
    env: { ...process.env, PORT: String(port), SAVE: saveFile },
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("local.js startup timeout")), 6000);
      proc.stdout.on("data", (d) => {
        if (d.toString().includes(String(port))) {
          clearTimeout(timer);
          resolve();
        }
      });
      proc.stderr.on("data", (d) => {
        clearTimeout(timer);
        reject(new Error(d.toString()));
      });
    });

    const base = `http://127.0.0.1:${port}`;
    const distInfo = JSON.parse(fs.readFileSync("dist/version.json", "utf8"));

    // Verify dist static assets serve cleanly (including split Three.js chunk & art assets)
    const sceneChunk = fs.readdirSync("dist").find((f) => f.startsWith("scene3d-") && f.endsWith(".js"));
    assert.ok(sceneChunk, "scene3d split bundle exists in dist/");
    for (const p of ["/", "/style.css", "/client.js", "/" + sceneChunk, "/art/B0.webp", "/art/V0.webp", "/version.json"]) {
      const r = await fetch(base + p);
      assert.equal(r.status, 200, `Expected 200 for ${p}`);
    }

    const callApi = async (body, sid = "", tabId = "tab-1", version = APP_VERSION, buildId = distInfo.buildId) => {
      const r = await fetch(base + "/api/game", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sid ? { "X-Session-Id": sid } : {}),
          ...(tabId ? { "X-Tab-Id": tabId } : {}),
          "X-App-Version": version,
          "X-Build-Id": buildId,
        },
        body: JSON.stringify({ id: randomUUID(), ...body }),
      });
      return { status: r.status, sid: r.headers.get("x-session-id") || sid, data: await r.json() };
    };

    // Outdated client rejected with 426 mandatory update
    const stale = await callApi({ op: "login" }, "", "tab-1", "1.0.0", distInfo.buildId);
    assert.equal(stale.status, 426);
    assert.equal(stale.data.code, "ERR_UPDATE_REQUIRED");

    // 1. Guest login & buy B0
    const g1 = await callApi({ op: "login" });
    assert.equal(g1.status, 200);
    assert.equal(g1.data.me.BC, 1000000);
    const guestUid = g1.data.me.publicId;
    const bought = await callApi({ op: "buy", ref: "B0" }, g1.sid, "tab-1");
    assert.equal(bought.status, 200);
    assert.equal(bought.data.me.BC, 546400);

    // 2. Link Guest to Google in-place -> keeps exact UID and B0 ownership!
    const linked = await callApi(
      { op: "googleLogin", email: "founder.one@example.com", name: "Founder Alpha" },
      g1.sid,
      "tab-1",
    );
    assert.equal(linked.status, 200);
    assert.equal(linked.data.me.publicId, guestUid);
    assert.ok(linked.data.me.own.B0);
    assert.equal(linked.data.account.isGuest, false);

    // 3. Second guest tries linking to SAME Google email -> 409 conflict unless forceSwitch: true
    const g2 = await callApi({ op: "login" }, "", "tab-2");
    assert.notEqual(g2.data.me.publicId, guestUid);
    const conflict = await callApi(
      { op: "googleLogin", email: "founder.one@example.com" },
      g2.sid,
      "tab-2",
    );
    assert.equal(conflict.status, 409);
    assert.equal(conflict.data.code, "ERR_GOOGLE_CONFLICT");

    const switched = await callApi(
      { op: "googleLogin", email: "founder.one@example.com", forceSwitch: true },
      g2.sid,
      "tab-2",
    );
    assert.equal(switched.status, 200);
    assert.equal(switched.data.me.publicId, guestUid);

    // 4. Tab conflict check & claimTab takeover
    const secondTabView = await callApi({ op: "view" }, switched.sid, "tab-other");
    assert.equal(secondTabView.data.me.security.tabConflict, true);
    const blockedMut = await callApi({ op: "deposit", qty: 10 }, switched.sid, "tab-other");
    assert.equal(blockedMut.status, 400);
    const takeover = await callApi({ op: "claimTab", force: true }, switched.sid, "tab-other");
    assert.equal(takeover.status, 200);
    assert.equal(takeover.data.me.security.tabConflict, false);
  } finally {
    proc.kill("SIGTERM");
    try { fs.unlinkSync(saveFile); } catch {}
    try { fs.unlinkSync(saveFile + ".tmp"); } catch {}
  }
});
