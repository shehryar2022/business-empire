import test from "node:test";
import assert from "node:assert/strict";
import { execute } from "../engine.js";
import { randomUUID } from "node:crypto";
import { assets, upgrade } from "../catalog.js";
const A = "player001",
  B = "player002",
  C = "player003",
  m = 60000;
function fixture() {
  let db = {},
    time = 1700000000000;
  function act(op = "view", x = {}, uid = A, verified = true) {
    let next = structuredClone(db),
      out = execute(next, uid, { op, id: randomUUID(), ...x }, time, verified);
    db = next;
    return out;
  }
  for (let uid of [A, B, C]) act("view", {}, uid);
  return {
    act,
    buy: (ref) => act("buy", { ref }),
    p: () => db.users[A],
    advance: (n) => (time += n * m),
  };
}
test("single grant, replay, atomic decline, negative inputs, wallet", () => {
  let { act, buy } = fixture(),
    id = randomUUID();
  assert.equal(act().total, 1);
  for (let i = 0; i < 2; i++)
    assert.equal(act("buy", { ref: "B0", id }).me.BC, 580000);
  assert.throws(() => buy("B0"));
  assert.throws(() => buy("B9"));
  for (let qty of [-1, 0, 1.1, 1e10])
    assert.throws(() => act("deposit", { qty }));
  assert.throws(() => act("exchange", { qty: 6000 }));
  assert.equal(act().me.used, undefined);
  assert.equal(act("exchange", { qty: 100 }).me.WC, 2450);
  assert.equal(act("deposit", { qty: 200 }).me.bank, 20000);
  assert.equal(act("withdraw", { qty: 200 }).me.bank, 0);
  assert.throws(() => act("withdraw", { qty: 1 }));
  assert.equal(act().documents.length, 1);
});
test("business progression, delays and milestone cap", () => {
  let { act, buy, p, advance } = fixture();
  buy("B0");
  advance(1440);
  assert.ok(act().me.own.B0.profit > 0);
  p().WC = 10000000;
  p().BE = 2800;
  for (let level = 1; level < 10; level++) {
    let x = { ref: "B0", level };
    assert.equal(act("upgrade", x).me.own.B0.level, level);
    assert.throws(() => act("upgrade", x));
    advance(upgrade(assets[0], level).minutes);
    assert.equal(act().me.own.B0.level, level + 1);
  }
  assert.throws(() => act("upgrade", { ref: "B0", level: 10 }));
  for (let i = 0; i < 25; i++) {
    advance(1440);
    act();
  }
  assert.equal(p().own.B0.stars, 28);
});
test("real occupancy, upkeep, turnover, registration", () => {
  let { act, buy, advance } = fixture();
  buy("P0");
  buy("V11");
  assert.throws(() => buy("V11"));
  let vacant = 0,
    occupied = 0;
  for (let i = 0; i < 80; i++) {
    advance(10);
    let v = act(),
      l = v.trend.at(-1);
    assert.equal(l.expense, 0.8);
    assert.equal(l.gross, v.me.own.P0.tenant ? 3.8 : 0);
    l.gross ? occupied++ : vacant++;
  }
  assert.ok(vacant && occupied);
  assert.equal(act().me.BE, 0);
});
test("shared market, no round-trip profit or cross-currency proceeds", () => {
  let { act } = fixture();
  act("exchange", { qty: 1000 });
  for (let a of act().q) {
    let x = { ref: a.id, quote: a.quote, qty: 1, side: "Buy" };
    assert.equal(
      act("view", {}, B).q.find((s) => s.id === a.id).quote,
      a.quote,
    );
    let before = act().me;
    for (let qty of [-1, 0, 0.5, 1e9])
      assert.throws(() => act("trade", { ...x, qty }));
    assert.throws(() => act("trade", { ...x, quote: 1 }));
    act("trade", x);
    x.side = "Sell";
    let after = act("trade", x).me;
    assert.ok(after[a.c] < before[a.c]);
    assert.equal(
      after[a.c === "WC" ? "BC" : "WC"],
      before[a.c === "WC" ? "BC" : "WC"],
    );
    assert.throws(() => act("trade", x));
  }
});
test("transfers enforce earnings, authentication and participant privacy", () => {
  let { act, buy, advance } = fixture(),
    x = { to: B, c: "BC", qty: 1 };
  assert.throws(() => act("transfer", x));
  buy("B0");
  advance(1440);
  act();
  assert.throws(() => act("transfer", x, A, false));
  assert.throws(() => act("transfer", { ...x, c: "BE" }));
  assert.throws(() => act("transfer", { ...x, to: "invalid" }));
  act("transfer", x);
  assert.equal(act("view", {}, B).me.BC, 1000100);
  act("message", { to: B, text: "Private" });
  assert.throws(() => act("message", { to: B, text: "spam" }));
  assert.equal(act("view", {}, C).messages.length, 0);
  assert.equal(act("view", {}, B).unread, 1);
  act("block", { to: A }, B);
  advance(1);
  assert.throws(() => act("message", { to: B, text: "blocked" }));
});
test("call participants, missed calls, exact bilateral metering, expiry", () => {
  let { act, advance } = fixture();
  for (let uid of [A, B])
    for (let ref of ["S0", "D00"]) act("buy", { ref }, uid);
  let dial = () => act("dial", { to: B, sdp: "offer" }).calls[0].id;
  dial();
  advance(1);
  assert.equal(act().me.sim.ms, 60 * m);
  let ref = dial();
  for (let uid of [A, C])
    assert.throws(() => act("answer", { ref, sdp: "bad" }, uid));
  act("answer", { ref, sdp: "answer" }, B);
  act("connected", { ref });
  advance(0.1);
  act("connected", { ref }, B);
  advance(0.1);
  act("connected", { ref });
  act("end", { ref });
  for (let uid of [A, B])
    assert.equal(act("view", {}, uid).me.sim.ms, 60 * m - 6000);
  assert.throws(() => act("end", { ref }));
  advance(1440);
  assert.throws(dial);
});
test("property leasing, live rent collection, and mandatory update checks", async () => {
  const { APP_VERSION, checkClientVersion } = await import("../version.js");
  let { act, buy, advance } = fixture();
  buy("P0");
  assert.throws(() => act("collectRent", { ref: "P0" }));
  let res = act("lease", { ref: "P0" });
  assert.ok(res.me.own.P0.tenant);
  assert.throws(() => act("lease", { ref: "P0" }));
  advance(5);
  const before = act().me.BC;
  const after = act("collectRent", { ref: "P0" });
  assert.equal(after.me.BC, before + 150);
  assert.throws(() => act("collectRent", { ref: "all" }));

  const vOld = checkClientVersion({
    clientVersion: "2.0.0",
    buildId: "b1",
    serverBuildId: "b1",
  });
  assert.equal(vOld.updateRequired, true);
  const vBuild = checkClientVersion({
    clientVersion: APP_VERSION,
    buildId: "old",
    serverBuildId: "new",
  });
  assert.equal(vBuild.updateRequired, true);
  const vOk = checkClientVersion({
    clientVersion: APP_VERSION,
    buildId: "b1",
    serverBuildId: "b1",
  });
  assert.equal(vOk.updateRequired, false);
});
test("9-digit UID, 9-digit SIM number, and lookup routing", () => {
  let { act, buy, advance } = fixture();
  const aView = act();
  assert.match(aView.me.publicId, /^\d{9}$/);
  const bSim = act("buy", { ref: "S0" }, B).me.sim;
  assert.match(bSim.id, /^\d{9}$/);
  const bPub = act("view", {}, B).me.publicId;
  assert.match(bPub, /^\d{9}$/);
  buy("B0");
  advance(1440);
  act();
  act("transfer", { to: bSim.id, c: "BC", qty: 1 });
  assert.equal(act("view", {}, B).me.BC, 950100);
  act("message", { to: bPub, text: "Sent by 9-digit ID" });
  assert.equal(act("view", {}, B).unread, 1);
});
test("SIM tier pricing, custom 9-digit SIM number via WC, and Executive daily free pack", () => {
  let { act, p, advance } = fixture();
  assert.throws(() => act("customSim", { simNumber: "311223344" }));
  assert.throws(() => act("buy", { ref: "S0", simNumber: "355443322" }, C));
  let a = act("buy", { ref: "S0" }).me;
  assert.equal(a.BC, 1000000 - 50000);
  assert.match(a.sim.id, /^\d{9}$/);
  assert.throws(() => act("claimFreePack"));
  assert.throws(() => act("buy", { ref: "S1" })); // needs 5000 WC

  const wcStart = 2000000; // 20,000 WC
  p().WC = wcStart;
  assert.throws(() => act("customSim", { simNumber: "399887766" })); // Basic SIM cannot customize number

  // Upgrade S0 -> S1 (5,000 WC) and set custom 9-digit number for 500 WC
  const prevId = a.sim.id;
  a = act("buy", { ref: "S1" }).me;
  assert.equal(a.sim.type, "S1");
  assert.equal(a.sim.id, prevId);
  assert.equal(a.WC, wcStart - 500000);

  assert.throws(() => act("customSim", { simNumber: "12345" }));
  assert.throws(() => act("customSim", { simNumber: "311223344" }, B)); // B has no SIM
  act("buy", { ref: "S0" }, B);
  assert.throws(() => act("customSim", { simNumber: "399887766" }, B)); // B has Basic SIM only
  a = act("customSim", { simNumber: "399887766" }).me;
  assert.equal(a.sim.id, "399887766");
  assert.equal(a.WC, wcStart - 500000 - 50000);

  // Duplicate custom number rejected on S1 purchase too
  assert.throws(() => act("buy", { ref: "S1", simNumber: "399887766" }, C));

  // Routing by new custom 9-digit SIM number
  act("message", { to: "399887766", text: "Custom SIM works" }, B);
  assert.equal(act().unread, 1);

  assert.throws(() => act("buy", { ref: "S0" })); // downgrade blocked
  assert.throws(() => act("claimFreePack")); // S1 cannot claim Executive free pack

  // Upgrade S1 -> S2 (10,000 WC)
  a = act("buy", { ref: "S2" }).me;
  assert.equal(a.sim.type, "S2");
  assert.equal(a.WC, wcStart - 500000 - 50000 - 1000000);

  // Claim Executive daily free pack: 15 minutes valid 2 hours
  const res = act("claimFreePack");
  assert.equal(res.me.sim.ms, 15 * m);
  assert.equal(res.me.sim.expiry - res.t, 120 * m);
  assert.throws(() => act("claimFreePack")); // once per UTC day
  advance(30); // still same UTC day (22:13 + 30m = 22:43 UTC)
  assert.throws(() => act("claimFreePack"));
  advance(1440); // next UTC day after expiry
  const nextDay = act("claimFreePack");
  assert.equal(nextDay.me.sim.ms, 15 * m);
});
test("rent and profit WC yield, business/property taxes, and house maintenance", () => {
  let { act, buy, advance } = fixture();
  assert.throws(() => act("payTax", { ref: "all" }));
  buy("B0");
  buy("P0");
  act("lease", { ref: "P0" });
  advance(5);
  const wcBefore = act().me.WC;
  const collected = act("collectRent", { ref: "P0" });
  assert.ok(collected.me.WC > wcBefore, "collectRent awards WC currency");

  // Advance shifts so business & property profit earn WC and taxes/maintenance accrue
  advance(120);
  const mid = act();
  assert.ok(mid.me.tax.business > 0);
  assert.ok(mid.me.tax.property > 0);
  assert.ok(mid.me.tax.maintenance > 0);
  assert.ok(mid.me.own.P0.condition < 100);
  assert.ok(mid.me.WC > collected.me.WC);

  // Pay house maintenance individually and confirm condition returns to 100%
  const bcBeforeMaint = mid.me.BC;
  const afterMaint = act("payTax", { ref: "maintenance" });
  assert.equal(afterMaint.me.tax.maintenance, 0);
  assert.equal(afterMaint.me.own.P0.condition, 100);
  assert.equal(afterMaint.me.BC, bcBeforeMaint - mid.me.tax.maintenance);
  assert.throws(() => act("payTax", { ref: "maintenance" }));

  // Pay remaining business & property taxes together
  const afterAll = act("payTax", { ref: "all" });
  assert.equal(afterAll.me.tax.business, 0);
  assert.equal(afterAll.me.tax.property, 0);
  assert.ok(afterAll.me.tax.paid > 0);
});


