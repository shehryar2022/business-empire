import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { APP_VERSION } from "../version.js";

test("13. Standalone HTTP server: separate authentication, tab lock, version gate & dist assets", async () => {
  const port = 4319;
  const saveFile = `/tmp/be_http_test_${process.pid}_${Date.now()}.json`;
  const proc = spawn("node", ["local.js"], {
    env: { ...process.env, PORT: String(port), SAVE: saveFile },
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("local.js startup timeout")), 45000);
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

    const initial = await (await fetch(base+"/")).text();
    assert.match(initial,/class="authButtons" inert/);
    assert.match(initial,/Continue as Guest/);
    assert.match(initial,/Sign in with Google/);
    assert.match(initial,/<svg /);
    assert.ok(initial.includes("v"+APP_VERSION));
    assert.doesNotMatch(initial,/Initializing Business Empire|<!--login-->/);
    // Verify dist static assets serve cleanly and no 3D city map files remain
    const distFiles = fs.readdirSync("dist");
    assert.equal(distFiles.some((f) => f.startsWith("scene3d-")), false, "scene3d bundle must not exist");
    assert.equal(fs.existsSync("dist/art/city.webp"), false, "city.webp must not exist");
    for (const p of ["/", "/style.css", "/client.js", "/art/B0.webp", "/art/V0.webp", "/version.json"]) {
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
    const stale = await callApi({ op: "login" }, "", "tab-1", "0.9.0", distInfo.buildId);
    assert.equal(stale.status, 426);
    assert.equal(stale.data.code, "ERR_UPDATE_REQUIRED");

    // 1. Guest login & buy B0
    const g1 = await callApi({ op: "login" });
    assert.equal(g1.status, 200);
    assert.equal(g1.data.me.BC, 1000000);
    const guestUid = g1.data.me.publicId;
    assert.equal((await callApi({op:"exchange",from:"BC",c:"WC",qty:4629},g1.sid,"tab-1")).status,200);
    const bought = await callApi({ op: "buy", ref: "B0" }, g1.sid, "tab-1");
    assert.equal(bought.status, 200);
    assert.equal(bought.data.me.BC, 537100);

    // 2. Google gets a separate save
    const linked = await callApi(
      { op: "googleLogin", email: "founder.one@example.com", name: "Founder Alpha" },
      g1.sid,
      "tab-1",
    );
    assert.equal(linked.status, 200);
    assert.notEqual(linked.data.me.publicId, guestUid);
    assert.ok(!linked.data.me.own.B0);
    assert.equal(linked.data.account.isGuest, false);

    const switched = linked;
    // 4. Tab conflict check & claimTab takeover
    const secondTabView = await callApi({ op: "view" }, switched.sid, "tab-other");
    assert.equal(secondTabView.data.me.security.tabConflict, true);
    const blockedMut = await callApi({ op: "deposit", qty: 10 }, switched.sid, "tab-other");
    assert.equal(blockedMut.status, 400);
    const takeover = await callApi({ op: "claimTab", force: true }, switched.sid, "tab-other");
    assert.equal(takeover.status, 200);
    assert.equal(takeover.data.me.security.tabConflict, false);

    // Verify split ESM chunks produced by esbuild load cleanly over HTTP
    const splitChunks = distFiles.filter((f) => f.endsWith(".js") && f !== "client.js");
    assert.ok(splitChunks.length >= 6, `Expected lazy split chunks in dist/, found ${splitChunks.length}`);
    for (const chunk of splitChunks) {
      const cr = await fetch(`${base}/${chunk}`);
      assert.equal(cr.status, 200, `Expected 200 for chunk ${chunk}`);
    }

    // 5. Verify SIM catalog offers & active-package data consumption over HTTP
    assert.ok(takeover.data.simOffers?.dailyRotating?.id);
    assert.ok(takeover.data.simOffers?.weeklyRotating?.id);
    assert.ok(takeover.data.simOffers?.monthlyRotating?.id);
    const simBuy = await callApi({ op: "buy", ref: "S0" }, switched.sid, "tab-other");
    assert.equal(simBuy.status, 200);
    assert.equal(simBuy.data.me.sim.offerRolls, undefined, "offerRolls must stay server-private");
    const packBuy = await callApi({ op: "buy", ref: "D00" }, switched.sid, "tab-other");
    assert.equal(packBuy.status, 200);
    assert.equal(packBuy.data.me.sim.dataMb, 500);
    assert.equal(packBuy.data.simPolicy.transfersPerDay, 3);
    const dataUse = await callApi({ op: "useData", qty: 100, text: "Empire Telemetry" }, switched.sid, "tab-other");
    assert.equal(dataUse.status, 200);
    assert.equal(dataUse.data.me.sim.dataMb, 400);

    // 6. Verify SIM-to-BC-Bank transfer over HTTP (recipient has NO SIM, recipient BC Bank credited)
    const sender = await callApi({ op: "googleLogin", email: "payments@example.com" }, "", "tab-sender");
    const recPlayer = await callApi({ op: "login" }, "", "tab-rec");
    const recUid = recPlayer.data.me.publicId;
    assert.equal(recPlayer.data.me.sim, undefined);
    const recBankBefore = recPlayer.data.me.bank || 0;

    assert.equal((await callApi({ op: "buy", ref: "S0" }, sender.sid, "tab-sender")).status, 200);
    assert.equal((await callApi({ op: "buy", ref: "D00" }, sender.sid, "tab-sender")).status, 200);
    const exRes = await callApi({ op: "exchange", from: "BC", c: "WC", qty: 3000 }, sender.sid, "tab-sender");
    assert.equal(exRes.status, 200);
    const simLoaded = await callApi({ op: "simLoad", qty: 1200 }, sender.sid, "tab-sender");
    assert.equal(simLoaded.status, 200);
    assert.equal(simLoaded.data.me.sim.prepaid, 117000);

    const lookup = await callApi({ op: "lookupRecipient", to: recUid }, sender.sid, "tab-sender");
    assert.equal(lookup.status, 200);
    assert.equal(lookup.data.validatedRecipient.publicId, recUid);
    assert.equal(lookup.data.validatedRecipient.destination, "BC Bank Account");

    const simTx = await callApi({ op: "simTransfer", to: recUid, qty: 1000 }, sender.sid, "tab-sender");
    assert.equal(simTx.status, 400);
    assert.match(simTx.data.error,/removed/);
    assert.equal((await callApi({op:"view"}, sender.sid,"tab-sender")).data.me.sim.prepaid,117000);

    const recAfter = await callApi({ op: "view" }, recPlayer.sid, "tab-rec");
    assert.equal(recAfter.data.me.bank, recBankBefore);
    assert.equal(recAfter.data.me.sim, undefined);
  } finally {
    proc.kill("SIGTERM");
    try { fs.unlinkSync(saveFile); } catch {}
    try { fs.unlinkSync(saveFile + ".tmp"); } catch {}
  }
});

