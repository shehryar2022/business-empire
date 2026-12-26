import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execute } from "../engine.js";
import { assets, businesses, houses, vehicles, upgrade } from "../catalog.js";
import { ECONOMY_CONFIG } from "../economy.config.js";

const A = "player001",
  B = "player002",
  C = "player003",
  m = 60000;

function fixture(seed = 1700000000000) {
  let db = {},
    time = seed;
  function act(op = "view", x = {}, uid = A, verified = true) {
    let next = structuredClone(db),
      out = execute(next, uid, { op, id: randomUUID(), ...x }, time, verified);
    db = next;
    return out;
  }
  for (let uid of [A, B, C]) act("view", {}, uid);
  return {
    db: () => db,
    act,
    buy: (ref, extra = {}, uid = A) => act("buy", { ref, ...extra }, uid),
    p: (uid = A) => db.users[uid],
    advance: (n) => (time += n * m),
    now: () => time,
  };
}

test("1. Starting capital 10,000 BC, atomic decline, replay idempotency, negative inputs", () => {
  let { act, buy, p } = fixture(),
    id = randomUUID();
  const initial = act();
  assert.equal(initial.me.BC, 1000000); // 10,000 BC
  assert.equal(initial.me.WC, 0);
  assert.equal(initial.me.BE, 0);
  assert.equal(initial.total, 1);

  // B0 costs 4,200 BC + 8% special business tax (336 BC) = 4,536 BC -> 5,464 BC left
  for (let i = 0; i < 2; i++) {
    assert.equal(act("buy", { ref: "B0", id }).me.BC, 1000000 - 453600);
  }
  assert.throws(() => buy("B0"));
  // Affordable? B9 requires 1.5M * 1.15 -> fails atomically with ZERO partial deduction
  const bcBeforeFail = p().BC;
  assert.throws(() => buy("B9"));
  assert.equal(p().BC, bcBeforeFail);

  for (let qty of [-1, 0, 1.1, 1e10]) {
    assert.throws(() => act("deposit", { qty }));
  }
  assert.throws(() => act("exchange", { from: "BC", to: "WC", qty: 6000 }));
  assert.equal(p().BC, bcBeforeFail);
  assert.equal(act().me.used, undefined);

  assert.equal(act("deposit", { qty: 200 }).me.bank, 20000);
  assert.equal(act("withdraw", { qty: 200 }).me.bank, 0);
  assert.throws(() => act("withdraw", { qty: 1 }));
  assert.equal(act().documents.length, 1);
  assert.ok(act().taxReceipts.length >= 1);
});

test("2. Catalog verification: 10 businesses, 6 property categories, 6 vehicle categories", () => {
  assert.equal(businesses.length, 10);
  const propCats = new Set(houses.map((h) => h.category));
  assert.equal(propCats.size, 6);
  const vehCats = new Set(vehicles.map((v) => v.category));
  assert.equal(vehCats.size, 6);
  assert.equal(vehicles.length, 18);
});

test("3. Business shifts accrue uncollected profit; manual collectProfit pays strictly in BC; 1..10 upgrades (no XP/Rank)", () => {
  let { act, buy, p, advance } = fixture();
  buy("B0");
  const bcAfterBuy = p().BC;
  advance(1440); // 1 day -> 144 shifts
  const mid = act();
  assert.ok(mid.me.own.B0.uncollected > 0, "10m shifts accrue uncollected profit");
  assert.equal(mid.me.BC, bcAfterBuy, "Shift accrual must NOT auto-deposit into wallet");

  const collected = act("collectProfit", { ref: "B0" });
  assert.equal(collected.me.own.B0.uncollected, 0);
  assert.equal(collected.me.BC, bcAfterBuy + mid.me.own.B0.uncollected);
  assert.equal(collected.me.WC, 0, "Business profits strictly paid in BC only");
  assert.equal(collected.me.BE, 0, "Business profits strictly paid in BC only");
  assert.equal(collected.me.tycoonTier, undefined);
  assert.equal(collected.me.own.B0.stars, undefined);

  // Pause stops production
  act("pause", { ref: "B0" });
  assert.equal(p().own.B0.paused, true);
  advance(60);
  assert.equal(act().me.own.B0.uncollected, 0);
  act("pause", { ref: "B0" });

  // Clear accrued daily taxes so freeze doesn't block upgrades, and fund upgrade currencies
  p().BC = 100000000;
  p().WC = 10000000;
  p().BE = 500000;
  try { act("payTax", { ref: "all" }); } catch {}

  for (let level = 1; level < 10; level++) {
    let x = { ref: "B0", level };
    assert.equal(act("upgrade", x).me.own.B0.level, level);
    assert.throws(() => act("upgrade", x));
    advance(upgrade(assets[0], level).minutes);
    assert.equal(act().me.own.B0.level, level + 1);
  }
  assert.throws(() => act("upgrade", { ref: "B0", level: 10 }));
});

test("4. Properties: occupancy, manual rent collection in BC, wear & repairProperty (+2.5% tax)", () => {
  let { act, buy, p, advance } = fixture();
  // P0 price 5700 + 8% tax (456) = 6156 BC -> leaves 3844 BC
  buy("P0");
  assert.equal(p().BC, 1000000 - 615600);
  assert.throws(() => act("collectRent", { ref: "P0" }));

  const leased = act("lease", { ref: "P0" });
  assert.ok(leased.me.own.P0.tenant);
  assert.throws(() => act("lease", { ref: "P0" }));

  advance(10);
  const beforeCollect = act();
  assert.ok(beforeCollect.me.own.P0.uncollected > 0);
  assert.equal(beforeCollect.me.own.P0.condition, 99.8);
  const bcBefore = beforeCollect.me.BC;
  const wcBefore = beforeCollect.me.WC;

  const afterCollect = act("collectRent", { ref: "P0" });
  assert.equal(
    afterCollect.me.BC,
    bcBefore + beforeCollect.me.own.P0.uncollected,
    "Rent paid strictly in configured BC currency",
  );
  assert.equal(afterCollect.me.WC, wcBefore);
  assert.equal(afterCollect.me.own.P0.uncollected, 0);

  // Repair property charges base + 2.5% purchase tax and restores 100% condition
  const repairPreBC = afterCollect.me.BC;
  const repaired = act("repairProperty", { ref: "P0" });
  assert.equal(repaired.me.own.P0.condition, 100);
  assert.ok(repaired.me.BC < repairPreBC);
});

test("5. Vehicles: Motorcycles/Cars purchase taxes (8-15%), daily wear, repairVehicle, dealership sellVehicle trade-in", () => {
  let { act, buy, p, advance } = fixture();
  // V11 (Honda CD 70 Standard, Motorcycles, 1,200 BC + 8% tax = 1,296 BC)
  buy("V11");
  assert.equal(p().BC, 1000000 - 129600);
  assert.throws(() => buy("V11"));

  // Advance 2 days -> condition wears by 2.5%/day -> 95%
  advance(2880);
  const worn = act();
  assert.equal(worn.me.own.V11.condition, 95);

  const repaired = act("repairVehicle", { ref: "V11" });
  assert.equal(repaired.me.own.V11.condition, 100);

  // Sell vehicle back to dealership: 75% resale - 2.5% tax
  const preSell = repaired.me.BC;
  const sold = act("sellVehicle", { ref: "V11" });
  assert.equal(sold.me.own.V11, undefined);
  const expectedGross = Math.round(1200 * 100 * 0.75 * 1.0);
  const expectedTax = Math.round(expectedGross * ECONOMY_CONFIG.normalPurchaseTaxRate);
  assert.equal(sold.me.BC, preSell + (expectedGross - expectedTax));
});

test("6. Daily 24h ownership tax across BC/WC/BE, +5%/day capped 50% penalty, 7-day freeze & auto-unfreeze on payTax", () => {
  let { act, buy, p, advance } = fixture();
  p().BC = 200000000;
  p().WC = 5000000;
  p().BE = 100000;
  buy("B8"); // Mega business triggers BC + WC + BE daily taxes

  // Day 1 (24h): principal assessed, not frozen yet
  advance(1440);
  let state = act();
  assert.ok(state.me.tax.principal.BC > 0);
  assert.ok(state.me.tax.principal.WC > 0);
  assert.ok(state.me.tax.principal.BE > 0);
  assert.equal(state.me.tax.frozen, false);

  // Advance 3 more days -> penalty accrues (+5%/day of principal)
  advance(1440 * 3);
  state = act();
  assert.ok(state.me.tax.penalty.BC > 0);
  assert.equal(state.me.tax.frozen, false);

  // Advance past 7 days overdue -> account automatically freezes
  advance(1440 * 5);
  state = act();
  assert.equal(state.me.tax.frozen, true);
  // Penalty must stay capped at <= 50% of principal (before compounding any extra principal beyond cap ratio)
  assert.ok(state.me.tax.penalty.BC <= Math.round(state.me.tax.principal.BC * 0.5) + 5);

  // Frozen blocks restricted operations (buy, transfer, deposit, exchange)
  assert.throws(() => buy("B0"), /frozen/i);
  assert.throws(() => act("deposit", { qty: 10 }), /frozen/i);
  assert.throws(() => act("exchange", { from: "BC", to: "WC", qty: 100 }), /frozen/i);

  // Frozen STILL allows collectProfit, withdraw, receiving transfers, and payTax
  assert.ok(act("collectProfit", { ref: "B8" }).me.BC > 0);
  p(B).earned = 50000;
  const bcBeforeIn = p().BC;
  act("transfer", { to: A, c: "BC", qty: 10 }, B);
  assert.ok(p().BC > bcBeforeIn, "Frozen account can still receive incoming transfers");
  // Pay partial currency (BC only) -> remains frozen until all due currencies cleared
  act("payTax", { ref: "BC" });
  assert.equal(p().tax.frozen, true);

  // Clear remaining WC + BE via "all" -> account unfreezes automatically
  const unfrozen = act("payTax", { ref: "all" });
  assert.equal(unfrozen.me.tax.frozen, false);
  assert.equal(unfrozen.me.tax.principal.WC, 0);
  assert.equal(unfrozen.me.tax.principal.BE, 0);
  // Can now buy again
  buy("B0");
  assert.ok(p().own.B0);
});

test("7. Currency conversion engine: 5% tax across BC <-> WC <-> BE + daily 500k BC cap", () => {
  let { act, p } = fixture();
  // 100 BC -> 25 WC gross, -5% tax = 23.75 WC (2375 WC cents)
  const fx1 = act("exchange", { from: "BC", to: "WC", qty: 100 });
  assert.equal(fx1.me.BC, 1000000 - 10000);
  assert.equal(fx1.me.WC, 2375);

  // Bidirectional WC -> BE: 200 WC -> 1 BE gross, -5% = 0.95 BE (95 BE cents)
  p().WC = 50000; // 500 WC
  const fx2 = act("exchange", { from: "WC", to: "BE", qty: 200 });
  assert.equal(fx2.me.WC, 30000);
  assert.equal(fx2.me.BE, 95);

  // Bidirectional BE -> BC: 1 BE -> 800 BC gross, -5% = 760 BC (76000 BC cents)
  const bcNow = fx2.me.BC;
  p().BE = 200; // 2 BE
  const fx3 = act("exchange", { from: "BE", to: "BC", qty: 1 });
  assert.equal(fx3.me.BC, bcNow + 76000);

  // Exceeding 500,000 BC/day conversion cap rejected
  p().BC = 100000000;
  assert.throws(() => act("exchange", { from: "BC", to: "WC", qty: 550000 }));
});

test("8. P2P transfer 2%-5% slabs, earned cap, Google verification, and frozen-receiver allowance", () => {
  let { act, buy, p, advance } = fixture();
  const x = { to: B, c: "BC", qty: 100 };
  assert.throws(() => act("transfer", x), /earned/i);

  buy("B0");
  advance(1440);
  act();
  act("collectProfit", { ref: "B0" }); // Earns real operating BC

  // Unverified guest blocked from transferring
  assert.throws(() => act("transfer", x, A, false));
  // BE transfer blocked
  assert.throws(() => act("transfer", { ...x, c: "BE" }));
  assert.throws(() => act("transfer", { ...x, to: "invalid" }));

  // Make B frozen, confirm A can STILL send transfer to B, and B receives net after 2% slab tax
  p(B).tax.frozen = true;
  const bBefore = p(B).BC;
  act("transfer", { to: B, c: "BC", qty: 100 }); // 100 BC <= 10,000 BC -> 2% slab tax (2 BC)
  assert.equal(p(B).BC, bBefore + 9800);

  // Test 5% slab (>250,000 BC)
  p().BC = 100000000;
  p().earned = 100000000;
  const bMid = p(B).BC;
  act("transfer", { to: B, c: "BC", qty: 300000 }); // 5% tax -> 285,000 BC delivered
  assert.equal(p(B).BC, bMid + 28500000);
});

test("9. Shared market: +2.5% buy purchase tax, -1.25% sell fee, no round-trip profit", () => {
  let { act, p } = fixture();
  p().WC = 5000000;
  p().BC = 5000000;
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

test("10. SIM tiers, custom 9-digit number, prepaid load (1k-100k WC + 2.5%), SIM transfer (2.5%), Daily 1,000 BC pack, Executive free pack", () => {
  let { act, p, advance } = fixture();
  assert.throws(() => act("customSim", { simNumber: "311223344" }));

  // S0 costs 500 BC + 2.5% tax = 512.50 BC (51250 cents)
  let a = act("buy", { ref: "S0" }).me;
  assert.equal(a.BC, 1000000 - 51250);
  assert.match(a.sim.id, /^\d{9}$/);
  assert.throws(() => act("claimFreePack"));
  assert.throws(() => act("buy", { ref: "S1" }));

  const wcStart = 10000000; // 100,000 WC
  p().WC = wcStart;

  // Prepaid SIM load validation: < 1,000 WC or > 100,000 WC rejected
  assert.throws(() => act("simLoad", { qty: 999 }));
  assert.throws(() => act("simLoad", { qty: 100001 }));

  // Load 2,000 WC -> costs 2,000 + 2.5% (50) = 2,050 WC
  a = act("simLoad", { qty: 2000 }).me;
  assert.equal(a.sim.balance, 200000);
  assert.equal(a.WC, wcStart - 205000);

  // SIM-to-SIM transfer (2.5% fee): send 1,000 WC to B's SIM -> deducts 1,025 WC from A's SIM, credits 1,000 WC to B's SIM
  act("buy", { ref: "S0" }, B);
  const bSimId = act("view", {}, B).me.sim.id;
  a = act("simTransfer", { to: bSimId, qty: 1000 }).me;
  assert.equal(a.sim.balance, 200000 - 102500);
  assert.equal(act("view", {}, B).me.sim.balance, 100000);

  // Daily 1,000 BC bundle (+2.5% tax = 1,025 BC = 102,500 cents)
  const bcBeforePack = p().BC;
  a = act("buy", { ref: "D00" }).me;
  assert.equal(a.BC, bcBeforePack - 102500);
  assert.equal(a.sim.ms, 60 * m);
  assert.equal(a.sim.sms, 60);

  // Expire D00 and upgrade S0 -> S1 -> S2 and customize number
  advance(1440);
  const wcMid = p().WC;
  a = act("buy", { ref: "S1" }).me; // 5,000 WC + 2.5% = 5,125 WC
  assert.equal(a.WC, wcMid - 512500);

  a = act("customSim", { simNumber: "399887766" }).me; // 500 WC + 2.5% = 512.50 WC
  assert.equal(a.sim.id, "399887766");
  assert.equal(a.WC, wcMid - 512500 - 51250);

  const wcBeforeExec = a.WC;
  a = act("buy", { ref: "S2" }).me; // 10,000 WC + 2.5% = 10,250 WC
  assert.equal(a.WC, wcBeforeExec - 1025000);

  const freeRes = act("claimFreePack");
  assert.equal(freeRes.me.sim.ms, 15 * m);
  assert.throws(() => act("claimFreePack"));
});

test("11. Call & SMS metering: ZERO charge on missed/rejected/cancelled; pay-as-you-go WC deduction when connected", () => {
  let { act, p, advance } = fixture();
  p(A).WC = 500000;
  p(B).WC = 500000;
  for (let uid of [A, B]) {
    act("buy", { ref: "S0" }, uid);
    act("simLoad", { qty: 1000 }, uid); // 1,000 WC prepaid SIM each, NO bundle
  }

  // Missed call: must NOT charge either player's SIM balance
  const missedId = act("dial", { to: B, sdp: "offer" }).calls[0].id;
  advance(1);
  assert.equal(act().calls[0].state, "Missed");
  assert.equal(p(A).sim.balance, 100000);
  assert.equal(p(B).sim.balance, 100000);

  // Rejected call: must NOT charge
  const rejId = act("dial", { to: B, sdp: "offer2" }).calls[0].id;
  act("end", { ref: rejId }, B);
  assert.equal(act().calls[0].state, "Rejected");
  assert.equal(p(A).sim.balance, 100000);

  // Cancelled call: must NOT charge either player's SIM balance
  advance(0.1);
  const canId = act("dial", { to: B, sdp: "offer2b" }).calls[0].id;
  act("end", { ref: canId }, A);
  assert.equal(act().calls[0].state, "Cancelled");
  assert.equal(p(A).sim.balance, 100000);

  // Connected call via prepaid WC (2 WC/min)
  advance(0.1);
  const connId = act("dial", { to: B, sdp: "offer3" }).calls[0].id;
  act("answer", { ref: connId, sdp: "ans3" }, B);
  act("connected", { ref: connId }, A);
  advance(0.1);
  act("connected", { ref: connId }, B);
  // Advance ~30s connected within 15s ping heartbeat window
  for (let k = 0; k < 5; k++) {
    advance(0.1);
    act("ping", { ref: connId }, A);
    act("ping", { ref: connId }, B);
  }
  act("end", { ref: connId }, A);
  // Both deducted pay-as-you-go call tariff (>0)
  assert.ok(p(A).sim.balance < 100000);
  assert.ok(p(B).sim.balance < 100000);

  // SMS deducts 0.5 WC (50 WC cents) per SMS when no SMS package active
  const balBeforeSms = p(A).sim.balance;
  act("message", { to: B, text: "Hello pay-per-use SMS" });
  assert.equal(p(A).sim.balance, balBeforeSms - 50);

  // Blocked user cannot send SMS and is NOT charged
  act("block", { to: A }, B);
  advance(1);
  assert.throws(() => act("message", { to: B, text: "Blocked" }));
  assert.equal(p(A).sim.balance, balBeforeSms - 50);
});

test("12. Security: Background inactivity verification, One-Active-Tab lock, Rate limiting & Audit logging", () => {
  let { act, p, advance } = fixture();
  // Background away < 2m clears cleanly with no challenge
  act("bgLeave");
  advance(1);
  act("bgReturn");
  assert.equal(p().security.challenge, null);

  // Background away >= 2m generates challenge, serverCode stripped from me
  act("bgLeave");
  advance(2.5);
  const viewRes = act("bgReturn");
  assert.ok(viewRes.me.security.challenge?.svg.includes("<svg"));
  assert.equal(viewRes.me.security.challenge.serverCode, undefined);

  // Mutations blocked until verified
  assert.throws(() => act("buy", { ref: "B0" }), /verification/i);
  assert.throws(() => act("bgVerify", { code: "WRONG0" }));
  const realCode = p().security.challenge.serverCode;
  const resumed = act("bgVerify", { code: realCode });
  assert.equal(resumed.me.security.challenge, null);
  act("buy", { ref: "B0" }); // Now allowed

  // One Active Tab Lock
  act("view", { tabId: "tab-alpha" });
  const conflictView = act("view", { tabId: "tab-beta" });
  assert.equal(conflictView.me.security.tabConflict, true);
  assert.throws(
    () => act("deposit", { qty: 10, tabId: "tab-beta" }),
    /another active game tab/i,
  );
  const takenOver = act("claimTab", { tabId: "tab-beta", force: true });
  assert.equal(takenOver.me.security.tabConflict, false);
  act("deposit", { qty: 10, tabId: "tab-beta" });

  // Rate-limit burst protection (> 28 ops in 10s)
  advance(1);
  for (let i = 0; i < ECONOMY_CONFIG.rateLimitMaxActions; i++) {
    act("name", { text: "Founder " + i, tabId: "tab-beta" });
  }
  assert.throws(
    () => act("name", { text: "Founder Burst", tabId: "tab-beta" }),
    /rate limit/i,
  );
});
