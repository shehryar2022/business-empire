import {campaign} from "../campaigns.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execute, rollRareChance, getOfferSchedule, effectiveTransferPolicy } from "../engine.js";
import {
  assets,
  businesses,
  houses,
  vehicles,
  packs,
  ROTATING_PACK_TEMPLATES,
  RARE_BC_OFFERS,
  FREE_EXEC_PACK,
  upgrade,
} from "../catalog.js";
import { resale, maintenance, getPurchaseTaxRate, marketRate, ECONOMY_CONFIG } from "../economy.config.js";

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

function connect(act,uid=A){
 act("buy",{ref:"S0"},uid);
 act("simLoad",{qty:100},uid);
 return act("connectData",{cost:500},uid);
}

test("1. Starting capital 10,000 BC, atomic decline, replay idempotency, negative inputs", () => {
  let { act, buy, p } = fixture(),
    id = randomUUID();
  const initial = act();
  assert.equal(initial.me.BC, 1000000); // 10,000 BC
  assert.equal(initial.me.WC, 0);
  assert.equal(initial.me.BE, 0);
  assert.equal(initial.total, 1);

  act("exchange",{from:"BC",to:"WC",qty:4629});
  for (let i = 0; i < 2; i++) {
    assert.equal(act("buy", { ref: "B0", id }).me.BC, 1000000 - 462900 - 453600);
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
  assert.equal(act().me.used, 4629);

  assert.equal(act("deposit", { qty: 200 }).me.bank, 20000);
  assert.equal(act("withdraw", { qty: 200 }).me.bank, 0);
  assert.throws(() => act("withdraw", { qty: 1 }));
  assert.equal(act().documents.length, 1);
  assert.ok(act().taxReceipts.length >= 1);
});

test("2. Catalog verification: 143 businesses, 6 property categories, 6 vehicle categories", () => {
  assert.equal(businesses.length, 143);
  const propCats = new Set(houses.map((h) => h.category));
  assert.equal(propCats.size, 6);
  const vehCats = new Set(vehicles.map((v) => v.category));
  assert.equal(vehCats.size, 6);
  assert.equal(vehicles.length, 190);
});

test("3. Business shifts accrue uncollected profit; manual collectProfit pays strictly in WC; 1..10 upgrades (no XP/Rank)", () => {
  let { act, buy, p, advance } = fixture();
  act("exchange",{from:"BC",to:"WC",qty:4629});
  buy("B0");
  const bcAfterBuy = p().BC;
  advance(1440); // 1 day -> 144 shifts
  const mid = act();
  assert.ok(mid.me.own.B0.uncollected > 0, "10m shifts accrue uncollected profit");
  assert.equal(mid.me.BC, bcAfterBuy, "Shift accrual must NOT auto-deposit into wallet");

  const collected = act("collectProfit", { ref: "B0" });
  assert.equal(collected.me.own.B0.uncollected, 0);
  assert.equal(collected.me.BC, bcAfterBuy);
  assert.equal(collected.me.WC, mid.me.WC+mid.me.own.B0.uncollected, "Business profits strictly paid in WC only");
  assert.equal(collected.me.BE, 0, "No BE from BC assets");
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

test("4. Properties: occupancy, manual rent collection in WC, wear & repairProperty (+2.5% tax)", () => {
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
  assert.equal(beforeCollect.me.own.P0.condition, 99.92);
  const bcBefore = beforeCollect.me.BC;
  const wcBefore = beforeCollect.me.WC;

  const afterCollect = act("collectRent", { ref: "P0" });
  assert.equal(
    afterCollect.me.WC,
    wcBefore + beforeCollect.me.own.P0.uncollected,
    "Rent paid strictly in configured WC currency",
  );
  assert.equal(afterCollect.me.BC, bcBefore);
  assert.equal(afterCollect.me.own.P0.uncollected, 0);

  // Repair property charges base + 2.5% purchase tax and restores 100% condition
  const repairPreBC = afterCollect.me.BC;
  const repaired = act("repairProperty", { ref: "P0" });
  assert.equal(repaired.me.own.P0.condition, 100);
  assert.ok(repaired.me.BC < repairPreBC);
});

test("5. Vehicles: Motorcycles/Cars purchase taxes (8-12%), daily wear, repairVehicle, dealership sellVehicle trade-in", () => {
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

  const offer=act("prepareSale",{ref:"V11"}).me.saleOffer.id;
  advance(5/60);
  const preSell=p().BC;
  const sold=act("sellVehicle",{ref:"V11",offer});
  assert.equal(sold.me.own.V11,undefined);
  assert.equal(sold.me.BC,preSell+48000);
});

test("6. Daily 24h ownership tax across BC/WC/BE, +5%/day capped 50% penalty, 7-day freeze & auto-unfreeze on payTax", () => {
  let { act, buy, p, advance } = fixture();
  p().BC = 200000000;
  p().WC = 5000000;
  p().BE = 100000;
  buy("B8"); buy("P0"); buy("V31");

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
  connect(act,B);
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
  act("exchange",{from:"BC",to:"WC",qty:4629});
  buy("B0");
  assert.ok(p().own.B0);
});

test("7. Currency conversion engine: 5% FX tax and earned-only BE + daily 500k BC cap", () => {
  let { act, p } = fixture();
  const fx=act("exchange",{from:"BC",to:"WC",qty:100});
  assert.equal(fx.me.BC,990000);
  assert.equal(fx.me.WC,2375);
  assert.equal(fx.me.tax.paidByCur.BC,500);
  assert.throws(()=>act("exchange",{from:"WC",to:"BC",qty:25}),/Only BC/);
  assert.equal(p().tax.paidByCur.WC,0);
  p().BE=1000;
  for(const c of ["WC","BC"]){
    assert.throws(()=>act("exchange",{from:c,to:"BE",qty:1}),/earned/);
    assert.throws(()=>act("exchange",{from:"BE",to:c,qty:1}),/earned/);
  }
  // Exceeding 500,000 BC/day conversion cap rejected
  p().BC = 100000000;
  assert.throws(() => act("exchange", { from: "BC", to: "WC", qty: 550000 }));
});

test("8. P2P transfer 2.5% tax, earned cap, Google verification, and frozen-receiver allowance", () => {
  let { act, buy, p, advance } = fixture();
  const x = { to: B, c: "BC", qty: 100 };
  assert.throws(() => act("transfer", x), /earned/i);

  act("exchange",{from:"BC",to:"WC",qty:4629});
  buy("B0");
  advance(1440);
  act();
  act("collectProfit", { ref: "B0" }); // Earns real operating WC

  // Unverified guest blocked from transferring
  assert.throws(() => act("transfer", x, A, false));
  // BE transfer blocked
  assert.throws(() => act("transfer", { ...x, c: "BE" }));
  assert.throws(() => act("transfer", { ...x, to: "invalid" }));

  // Make B frozen, confirm A can STILL send transfer to B, and B receives net after 2.5% tax
  p(B).tax.frozen = true;
  connect(act);
  p().earned=10000;
  const bBefore = p(B).BC;
  act("transfer", { to: B, c: "BC", qty: 100 }); // 100 BC <= 10,000 BC -> 2% slab tax (2 BC)
  assert.equal(p(B).BC, bBefore + 9750);

  // Large sends use the same rate
  p().BC = 100000000;
  p().earned = 100000000;
  p().WC=1000000;buy("M02");
  const bMid = p(B).BC;
  act("transfer", { to: B, c: "BC", qty: 300000 }); // 2.5% tax -> 292,500 BC delivered
  assert.equal(p(B).BC, bMid + 29250000);
});

test("9. Shared market: 8% crypto and 2.5% shares, no round-trip profit", () => {
  let { act, p, advance } = fixture();
  p().WC = 5000000;
  p().BC = 5000000;
  const instruments=act().q;
  assert.equal(instruments.filter(m=>m.c==="WC").length,122);
  assert.equal(new Set(instruments.map(m=>m.id)).size,139);
  for (let {id} of instruments) {
    // Separate trading days so the daily limit remains in force for all 139 quotes.
    advance(1440-5/60);const a=act().q.find(v=>v.id===id);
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
    x.offer=act("prepareSale",x).me.saleOffer.id;
    advance(5/60);
    let after = act("trade", x).me;
    assert.ok(after[a.c] < before[a.c]);
    assert.equal(
      after[a.c === "WC" ? "BC" : "WC"],
      before[a.c === "WC" ? "BC" : "WC"],
    );
    assert.throws(() => act("trade", x));
  }
});

test("10. SIM tiers, custom 9-digit number, prepaid load, retired SIM transfers, D00 (3,000 BC + 2.5%), & Executive free pack", () => {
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

  const bPubId=act("view",{},B).me.publicId;
  const before=p().BC;
  assert.throws(()=>act("simLoad",{qty:99}));
  assert.throws(()=>act("simLoad",{qty:100001}));
  a=act("simLoad",{qty:2000}).me;
  assert.equal(a.sim.prepaid,195000);
  assert.equal(a.BC,before-200000);
  assert.equal(a.WC,wcStart);
  // Server-authoritative recipient lookup validates valid recipient and rejects unknown/self
  const lookupRes = act("lookupRecipient", { to: bPubId });
  assert.equal(lookupRes.validatedRecipient.publicId, bPubId);
  assert.equal(lookupRes.validatedRecipient.destination, "BC Bank Account");
  assert.throws(() => act("lookupRecipient", { to: "000000000" }), /unknown recipient/i);

  // Daily Basic D00: 3,000 BC + 2.5% tax = 3,075 BC (307,500 cents) -> 500 MB, 20 min, 15 SMS
  const bcBeforePack = p().BC;
  const packRes = act("buy", { ref: "D00" });
  a = packRes.me;
  assert.equal(a.BC, bcBeforePack - 307500);
  assert.equal(a.sim.dataMb, 500);
  assert.equal(a.sim.ms, 20 * m);
  assert.equal(a.sim.sms, 15);
  assert.equal(packRes.simPolicy.transfersPerDay, 3);
  assert.equal(packRes.simPolicy.maxPerTransfer, 10000);
  assert.equal(packRes.simPolicy.dailyAmount, 20000);

  assert.throws(()=>act("simTransfer",{to:bPubId,qty:100}),/removed/);
  assert.equal(p(B).bank,0);
  // Expire D00 after 24h -> unused balances zeroed with zero rollover & "Package Expired" logged
  advance(1440);
  a = act().me;
  assert.equal(a.sim.ms, 0);
  assert.equal(a.sim.sms, 0);
  assert.equal(a.sim.dataMb, 0);
  assert.ok(a.sim.usage.some((u) => u.type === "Package Expired"));

  // Upgrade S0 -> S1 -> S2 and customize number
  const wcMid = p().WC;
  a = act("buy", { ref: "S1" }).me; // 5,000 WC + 2.5% = 5,125 WC
  assert.equal(a.WC, wcMid - 512500);

  a = act("customSim", { simNumber: "399887766" }).me; // 500 WC + 2.5% = 512.50 WC
  assert.equal(a.sim.id, "399887766");
  assert.equal(a.WC, wcMid - 512500 - 51250);

  const wcBeforeExec = a.WC;p().BE=1000000;
  a = act("buy", { ref: "S2" }).me; // 35 BE + 2.5%
  assert.equal(a.WC, wcBeforeExec);assert.equal(a.BE,996412);

  const freeRes = act("claimFreePack");
  assert.equal(freeRes.me.sim.ms, FREE_EXEC_PACK.minutes * m);
  assert.equal(freeRes.me.sim.sms, FREE_EXEC_PACK.sms);
  assert.equal(freeRes.me.sim.dataMb, FREE_EXEC_PACK.dataMb);
  assert.equal(freeRes.simPolicy.transfersPerDay, 1);
  assert.throws(() => act("claimFreePack"));
});

test("11. Call, SMS & Data metering: prepaid or package required; ZERO charge on missed/rejected/cancelled; WC balance untouched", () => {
  let { act, p, advance } = fixture();
  p(A).WC = 500000;
  p(B).WC = 500000;
  for (let uid of [A, B]) {
    act("buy", { ref: "S0" }, uid);
    act("simLoad", { qty: 1000 }, uid); // 1,000 BC recharge SIM each, NO package
  }

  // A data-only bulk operation cannot silently consume prepaid.
  assert.throws(()=>act("useData",{qty:50}),/active sim package/i);
  assert.equal(p().sim.prepaid,97500);

  // Activate D00 (500 MB, 20 min, 15 SMS) on both players
  act("buy", { ref: "D00" }, A);
  act("buy", { ref: "D00" }, B);

  // Missed call: must NOT deduct package minutes or SIM monetary balance
  act("dial", { to: B, sdp: "offer" });
  advance(1);
  assert.equal(act().calls[0].state, "Missed");
  assert.equal(p(A).sim.ms, 20 * m);
  assert.equal(p(B).sim.ms, 20 * m);
  assert.equal(p(A).sim.prepaid, 97500);
  assert.equal(p(B).sim.prepaid, 97500);

  // Rejected call: must NOT deduct
  const rejId = act("dial", { to: B, sdp: "offer2" }).calls[0].id;
  act("end", { ref: rejId }, B);
  assert.equal(act().calls[0].state, "Rejected");
  assert.equal(p(A).sim.ms, 20 * m);

  // Cancelled call: must NOT deduct
  advance(0.1);
  const canId = act("dial", { to: B, sdp: "offer2b" }).calls[0].id;
  act("end", { ref: canId }, A);
  assert.equal(act().calls[0].state, "Cancelled");
  assert.equal(p(A).sim.ms, 20 * m);

  // Connected call deducts strictly from active package call minutes (WC monetary balance untouched)
  advance(0.1);
  const connId = act("dial", { to: B, sdp: "offer3" }).calls[0].id;
  act("answer", { ref: connId, sdp: "ans3" }, B);
  act("connected", { ref: connId }, A);
  advance(0.1);
  act("connected", { ref: connId }, B);
  for (let k = 0; k < 5; k++) {
    advance(0.1);
    act("ping", { ref: connId }, A);
    act("ping", { ref: connId }, B);
  }
  act("end", { ref: connId }, A);
  assert.ok(p(A).sim.ms < 20 * m && p(A).sim.ms > 0);
  assert.ok(p(B).sim.ms < 20 * m && p(B).sim.ms > 0);
  assert.equal(p(A).sim.prepaid, 97500);
  assert.equal(p(B).sim.prepaid, 97500);

  // SMS deducts strictly 1 package SMS; WC balance stays untouched
  act("message", { to: B, text: "Hello Package SMS" });
  assert.equal(p(A).sim.sms, 14);
  assert.equal(p(A).sim.prepaid, 97500);

  // Blocked user cannot send SMS and loses 0 SMS
  act("block", { to: A }, B);
  advance(1);
  assert.throws(() => act("message", { to: B, text: "Blocked" }));
  assert.equal(p(A).sim.sms, 14);

  // Data usage consumes package MB cleanly and keeps WC balance untouched
  const dataRes = act("useData", { qty: 120, text: "Terminal Sync" });
  assert.equal(dataRes.me.sim.dataMb, 380);
  assert.equal(dataRes.me.sim.prepaid, 97500);
  assert.ok(dataRes.me.sim.usage.some((u) => u.category === "data" && u.mb === 120));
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
  act("buy", { ref: "P0" }); // Now allowed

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
    act("deposit", { qty: 1, tabId: "tab-beta" });
  }
  assert.throws(
    () => act("deposit", { qty: 1, tabId: "tab-beta" }),
    /rate limit/i,
  );
});

test("14. SIM catalog (+2.5% tax), authoritative BC/WC cycle rotation, independent lifecycle & zero rollover", () => {
  // 1. Verify catalog structure: Daily BC only, Weekly & Monthly plans
  const dailyPacks = packs.filter((pk) => pk.period === "Daily");
  assert.equal(dailyPacks.length, 3);
  assert.ok(dailyPacks.every((pk) => pk.c === "BC"));

  // 2. Verify deterministic schedule alternation (Daily BC, Weekly BC <-> WC, Monthly BC <-> WC)
  const t0 = 1700000000000;
  const s0 = getOfferSchedule(t0);
  const s1Day = getOfferSchedule(t0 + 24 * 60 * m);
  assert.notEqual(s0.dailyRotating.id, s1Day.dailyRotating.id);
  assert.equal(s0.dailyRotating.c, "BC");
  assert.equal(s1Day.dailyRotating.c, "BC");

  const s1Week = getOfferSchedule(t0 + 7 * 24 * 60 * m);
  assert.notEqual(s0.weeklyRotating.c, s1Week.weeklyRotating.c, "Weekly rotating offer must alternate BC <-> WC");
  const s1Month = getOfferSchedule(t0 + 30 * 24 * 60 * m);
  assert.notEqual(s0.monthlyRotating.c, s1Month.monthlyRotating.c, "Monthly rotating offer must alternate BC <-> WC");

  // 3. Test 2.5% tax across standard + rotating packages and independent lifecycles
  let { act, p, advance, now } = fixture(t0);
  p().BC = 50000000; // 500,000 BC
  p().WC = 1000000;  // 10,000 WC
  act("buy", { ref: "S0" });

  // Off-cycle rotating offer cannot be bought directly
  const inactiveRotWeek =
    s0.weeklyRotating.id === "WR_BC" ? "WR_WC" : "WR_BC";
  assert.throws(() => act("buy", { ref: inactiveRotWeek }), /not active/i);

  // Active rotating weekly offer succeeds with exact 2.5% tax
  const rotCur = s0.weeklyRotating.c;
  const rotBefore = p()[rotCur];
  act("buy", { ref: s0.weeklyRotating.id });
  const rotExpectedTotal = Math.round(s0.weeklyRotating.price * 100 * 1.025);
  assert.equal(p()[rotCur], rotBefore - rotExpectedTotal);

  // Also buy D00 (1 day) -> must coexist independently alongside weekly package
  const bcBeforeD00 = p().BC;
  const coRes = act("buy", { ref: "D00" });
  assert.equal(p().BC, bcBeforeD00 - 307500); // 3,000 BC + 2.5% = 3,075 BC
  assert.equal(coRes.me.sim.packages.filter((pk) => pk.expiresAt > now()).length, 2);
  assert.equal(coRes.me.sim.dataMb, s0.weeklyRotating.dataMb + 500);

  // Advance 24h (1 day) -> D00 expires with ZERO rollover, weekly rotating package remains completely intact!
  advance(1440);
  const afterDay1 = act();
  const activeAfterDay1 = afterDay1.me.sim.packages.filter((pk) => pk.expiresAt > now());
  assert.equal(activeAfterDay1.length, 1);
  assert.equal(activeAfterDay1[0].id, s0.weeklyRotating.id);
  assert.equal(afterDay1.me.sim.dataMb, s0.weeklyRotating.dataMb, "Expired D00 allowance must NOT roll over");
  assert.ok(afterDay1.me.sim.usage.some((u) => u.type === "Package Expired"));

  // Weekly offer cycle rotates at day 7 -> expires the 7d package; balances drop to 0 and actions lock
  advance(1440 * 6);
  const afterWeek1 = act();
  assert.equal(afterWeek1.me.sim.packages.filter((pk) => pk.expiresAt > now()).length, 0);
  assert.equal(afterWeek1.me.sim.ms, 0);
  assert.equal(afterWeek1.me.sim.sms, 0);
  assert.equal(afterWeek1.me.sim.dataMb, 0);
  assert.throws(() => act("useData", { qty: 10 }), /active sim package/i);
});

test("15. Prepaid has a hard cap per recharge and cannot fund transfers",()=>{
 const {p,buy,act}=fixture();
 buy("S0");p().BC=20000000;
 const id=randomUUID();
 for(let i=0;i<2;i++)assert.equal(act("simLoad",{qty:100000,id}).me.sim.prepaid,9750000);
 const bc=p().BC;
 const a=act("buy",{ref:"D00",prepaid:true}).me;
 assert.equal(a.BC,bc);
 assert.equal(a.sim.prepaid,9750000-307500);
 assert.throws(()=>act("simTransfer",{to:B,qty:1}));
 assert.equal(p(B).bank,0);
});

test("16. Rare 1% BC offer security: mid-cycle stability, server-private rolls, single-player lock & statistical 1% rate", () => {
  let { act, p, advance } = fixture();
  p(A).BC = 50000000;
  p(B).BC = 50000000;
  act("buy", { ref: "S0" }, A);
  act("buy", { ref: "S0" }, B);

  // Server-private offerRolls must NEVER be returned on public client payload
  const vA = act("view", {}, A);
  assert.equal(vA.me.sim.offerRolls, undefined);

  // Force clean non-won state on both A and B to test unauthorized purchase prevention & mid-cycle lock
  p(A).sim.offerRolls.weeklyWon = false;
  p(A).sim.offerRolls.monthlyWon = false;
  p(B).sim.offerRolls.weeklyWon = false;
  p(B).sim.offerRolls.monthlyWon = false;
  assert.throws(() => act("buy", { ref: RARE_BC_OFFERS.Weekly.id }, A), /not unlocked/i);
  assert.throws(() => act("buy", { ref: RARE_BC_OFFERS.Monthly.id }, A), /not unlocked/i);

  // Mid-cycle stability: repeated views across hours inside the same cycle never reroll or unlock
  advance(180);
  const midView = act("view", {}, A);
  assert.equal(midView.simOffers.rare.length, 0);

  // Unlock Rare Weekly BC strictly for player A -> player B still cannot see or claim it
  p(A).sim.offerRolls.weeklyWon = true;
  p(A).sim.offerRolls.weeklyClaimed = false;
  const viewWinA = act("view", {}, A);
  const viewLoseB = act("view", {}, B);
  assert.equal(viewWinA.simOffers.rare.length, 1);
  assert.equal(viewWinA.simOffers.rare[0].id, "RW_BC");
  assert.equal(viewLoseB.simOffers.rare.length, 0);
  assert.throws(() => act("buy", { ref: "RW_BC" }, B), /not unlocked/i);

  // Player A claims Rare Weekly BC once (18,000 BC + 2.5% = 18,450 BC) -> locked afterwards for remainder of cycle
  const bcBefore = p(A).BC;
  const claimed = act("buy", { ref: "RW_BC" }, A);
  assert.equal(claimed.me.BC, bcBefore - Math.round(27000 * 100 * 1.025));
  assert.equal(claimed.me.sim.dataMb, 6000);
  assert.equal(claimed.me.sim.ms, 260 * m);
  assert.equal(claimed.simOffers.rare.length, 0);
  assert.throws(() => act("buy", { ref: "RW_BC" }, A), /not unlocked/i);

  // Statistical 1% frequency check across 10,000 cryptographic rolls (~100 hits expected)
  let hits = 0;
  const trials = 10000;
  for (let i = 0; i < trials; i++) {
    if (rollRareChance()) hits++;
  }
  assert.ok(hits > 40 && hits < 180, `Expected ~1% rare drops across ${trials} rolls, got ${hits}`);
});


test("All listed assets have local artwork and a server-priced purchase",async()=>{
  const {readFileSync}=await import("node:fs");
  const {getPurchaseTaxRate}=await import("../economy.config.js");
  const ids=new Set();
  for(const a of [...businesses,...houses,...vehicles]){
    assert.ok(!ids.has(a.id));
    ids.add(a.id);
    assert.equal(a.id,a.image);
    if(a.vector){
      const {illustrate}=await import("../illustrate.js");
      assert.match(illustrate(a),/^<svg/);
    }else assert.equal(readFileSync("public/art/"+a.image+".webp").toString("ascii",8,12),"WEBP");
    const {p,buy}=fixture();
    p()[a.c]=2e10;
    const cents=a.price*100;
    const paid=buy(a.id,{price:1,tax:0}).me;
    assert.equal(paid[a.c],2e10-cents-Math.round(cents*getPurchaseTaxRate(a).rate));
    assert.ok(paid.own[a.id]);
    assert.throws(()=>buy(a.id));
  }
  assert.equal(ids.size,394);
});

test("Repeated reads and daily settlement agree to the cent",()=>{
  const run=frequent=>{
    const {act,buy,p,advance}=fixture();
    p().BC=p().WC=1e9;
    for(const ref of ["B0","B3","B18","P0","P17"])buy(ref);
    for(let i=0;i<(frequent?144:1);i++){advance(frequent?10:1440);act()}
    const a=p();
    return [a.BC,a.tax.principal,...Object.values(a.own).map(o=>[o.uncollected,o.arrears,o.profit,o.condition,o.tenant])];
  };
  assert.deepEqual(run(false),run(true));
});

test("No active shift tax escape at midnight, expired FX caps reset",()=>{
  const {act,buy,advance}=fixture();
  act("exchange",{from:"BC",to:"WC",qty:4629});
  buy("B0");
  act("exchange",{from:"BC",to:"WC",qty:100});
  advance(1439);
  act("pause",{ref:"B0"});
  advance(1);
  const me=act().me;
  assert.ok(me.tax.principal.BC>0);
  assert.equal(me.used,0);
  assert.throws(()=>act("exchange",{from:"FAKE",to:"WC",qty:1}),/currency/i);
});

test("Cross-player UID and SIM collision, and wallet overflows rejected",()=>{
  const {act,p}=fixture();
  p().BC=p().WC=1e9;
  const target=p(B).publicId;
  assert.throws(()=>act("buy",{ref:"S1",simNumber:target}),/taken/);
  p().bank=Number.MAX_SAFE_INTEGER;
  assert.throws(()=>act("deposit",{qty:1}));
});

test("Repeated payment acknowledgement does not spend again or consume rate quota",()=>{
  const {act}=fixture();
  const id=randomUUID();
  for(let i=0;i<35;i++)assert.equal(act("deposit",{id,qty:100}).me.bank,10000);
  const out=act("withdraw",{qty:100});
  assert.equal(out.me.BC,1000000);
  assert.equal(out.me.bank,0);
});

test("Fleet sizes and BC-only package repricing",()=>{
  assert.deepEqual(["Cars","Motorcycles","Airplanes"].map(x=>vehicles.filter(v=>v.category.endsWith(x)).length),[74,64,52]);
  for(const [id,amount] of Object.entries({W00:22500,W01:37500,M00:75000,WR_BC:33000,MR_BC:102000,RW_BC:27000,RM_BC:112500,D00:3000,W02:500,M01:2000,M02:4000,WR_WC:650,MR_WC:3000}))assert.equal(assets.find(a=>a.id===id).price,amount,id);
});

test("Two unverified guests, all 394 listings each, exact charges, independent clocks, ledger and WC collection",()=>{
 const {act,p,advance,db}=fixture();
 for(const uid of [A,B]){
   const guest=(op,detail={})=>act(op,detail,uid,false);
   // Isolated test funds only, enough to purchase the entire catalog.
   p(uid).WC=p(uid).BC=p(uid).BE=1e10;
   for(const a of [...businesses,...houses,...vehicles]){
     if(Object.keys(p(uid).own).length%25===24)advance(11/60);
     const before=p(uid)[a.c], base=a.price*100;
     const out=guest("buy",{ref:a.id,price:1,c:"BAD"});
     const receipt=out.logs.find(r=>r.ref===a.id);
     assert.equal(receipt.baseCents,base);
     assert.equal(receipt.c,a.c);
     assert.equal(before-out.me[a.c],base+Math.round(base*receipt.taxRate));
     assert.ok(receipt.taxCents>0);
   }
   assert.equal(Object.keys(p(uid).own).length,394);
   if(uid===A)advance(30-165/60);
 }
 const eligible=[...businesses,...houses].filter(a=>a.c==="WC").length;
 const before=[p(A).BE,p(B).BE];
 advance(1407);
 assert.equal(act("view",{},A,false).me.BE,before[0]);
 advance(3);
 for(const [idx,uid] of [A,B].entries()){
   const guest=(op,detail={})=>act(op,detail,uid,false);
   if(idx){
     assert.equal(guest("view").me.BE,before[idx]);
     advance(30);
   }
   const m=guest("view").me;
   assert.equal(m.BE,before[idx]+100*eligible);
   assert.equal(guest("view").me.BE,m.BE);
   assert.equal(m.tax.principal.BE,202);
   for(const [op,list] of [["collectProfit",businesses],["collectRent",houses]]){
     let sum=0;
     for(const a of list){
       const o=m.own[a.id],rows=Object.values(db().users[uid].log).filter(r=>r.ref===a.id&&r.shifts);
       assert.ok(rows.length&&rows.every(r=>r.c==="WC"));
       assert.equal(o.uncollected-o.arrears,rows.reduce((sum,r)=>sum+Math.round((r.gross-r.expense)*100),0));
       sum+=o.uncollected;
     }
     const wc=p(uid).WC,bc=p(uid).BC;
     const paid=guest(op,{ref:"all"}).me;
     assert.equal(paid.WC-wc,sum);
     assert.equal(paid.BC,bc);
     assert.throws(()=>guest(op,{ref:"all"}));
   }
   const tax=p(uid).tax.principal;
   const paid=guest("payTax",{ref:"all"}).me;
   assert.equal(paid.BE,m.BE-tax.BE);
   assert.equal(paid.BC,m.BC-tax.BC);
 }
 advance(1440);
 for(const uid of [A,B]){
   const start=p(uid).BE;
   assert.equal(act("view",{},uid,false).me.BE,start+100*eligible);
 }
});

test("Old balances migrate once and original BC vehicle cannot release BE",()=>{
 const {act,p}=fixture();
 delete p().wcSettlement;
 p().own.B0={id:"B0",level:1,uncollected:401,profit:401};
 p().own.V36={id:"V36",condition:100};
 const first=act().me;
 assert.equal(first.own.B0.uncollected,100);
 assert.equal(first.BC,1000001);
 assert.equal(act().me.own.B0.uncollected,100);
 assert.throws(()=>act("prepareSale",{ref:"V36"}),/cannot be sold/);
 assert.throws(()=>act("sellVehicle",{ref:"V36"}));
 assert.equal(p().BE,0);
});

test("Crypto partial sales return basis and convert only after-fee profit to WC",()=>{
 const {act,p,advance}=fixture();
 const {id,quote}=act().q.find(a=>a.c==="BC");
 p().hold[id]={qty:2,basis:200};
 const cash=p().BC;
 for(let i=1;i<=2;i++){
  const offer=act("prepareSale",{ref:id,quote,qty:1}).me.saleOffer.id;
  advance(5/60);
  const m=act("trade",{ref:id,quote,side:"Sell",qty:1,offer}).me;
  assert.equal(m.BC,cash+i*100);
  assert.equal(m.WC*4+m.fxDust,i*(quote-Math.ceil(quote*0.08)-100));
  assert.equal(m.hold[id].basis,200-100*i);
 }
 p().BC=1e9;
 assert.throws(()=>act("trade",{ref:id,quote,side:"Buy",qty:5000}),/limit/);
});

test("394 purchases: native refund, 5s server approval, duplicate suppression, no BE liquidation",()=>{
 for(const a of [...businesses,...houses,...vehicles]){
  const {act,p,advance,buy}=fixture();
  p()[a.c]=1e10;
  const rate=getPurchaseTaxRate(a).rate;
  assert.ok(rate>=.08 && rate<=.12);
  buy(a.id);
  const ref=a.id;
  assert.throws(()=>act("sellAsset",{ref}));
  if(a.c==="BE"){
   assert.throws(()=>act("prepareSale",{ref}),/cannot be sold/);
   continue;
  }
  const paid=a.price*100;
  assert.equal(resale(a,p().own[ref]).net,Math.round(paid*.4));
  p().own[ref].condition=50;
  const offer=act("prepareSale",{ref}).me.saleOffer.id;
  const cmd={ref,offer,id:randomUUID(),price:1e12,c:"BE"};
  advance(4999/60000);
  assert.throws(()=>act("sellAsset",cmd),/five seconds/);
  advance(1/60000);
  const before=p()[a.c];
  for(let retry=0;retry<2;retry++){
    const m=act("sellAsset",cmd).me;
    assert.equal(m[a.c],before+Math.round(paid*.35));
    assert.equal(m.own[ref],undefined);
  }
  assert.throws(()=>act("sellAsset",{ref,offer}));
 }
});

test("Business and property wear reduce margins, service restores output, expired quotes fail",()=>{
 for(const ref of ["B0","P0"]){
  const a=assets.find(x=>x.id===ref);
  const run=condition=>{
   const {act,p,advance,buy}=fixture();
   p().WC=p().BC=1e8;
   buy(ref);
   p().own[ref].condition=condition;
   advance(1440);
   const o=act().me.own[ref];
   const cost=maintenance(a,o);
   const before=p()[a.c];
   const fixed=act("repair"+a.kind,{ref}).me;
   assert.equal(fixed[a.c],before-cost.base-cost.tax);
   assert.equal(fixed.own[ref].condition,100);
   assert.throws(()=>act("repair"+a.kind,{ref}));
   const offer=act("prepareSale",{ref}).me.saleOffer.id;
   advance(2);
   assert.throws(()=>act("sellAsset",{ref,offer}),/expired/);
   return o.profit;
  };
  assert.ok(run(100)>run(50));
 }
});

test("FX cap exactly 500k and daily reset, early stock sales fail and crypto losses stay in BC",()=>{
 const {act,p,advance}=fixture();
 p().BC=1e9;
 act("exchange",{from:"BC",c:"WC",qty:500000});
 assert.throws(()=>act("exchange",{from:"BC",c:"WC",qty:1}),/limit/);
 advance(1440);
 act("exchange",{from:"BC",c:"WC",qty:1});
 for(const c of ["BC","WC"]){
  const m=act().q.find(q=>q.c===c),ref=m.id,quote=m.quote;
  assert.equal(marketRate(m),c==="BC"?.08:.025);
  act("trade",{side:"Buy",ref,qty:1,quote});
  const offer=act("prepareSale",{ref,qty:1,quote}).me.saleOffer.id;
  const sale={side:"Sell",ref,qty:1,quote,offer};
  assert.throws(()=>act("trade",sale),/five seconds/);
  advance(5/60);
  const before=act().me,after=act("trade",sale).me;
  assert.equal(after[c]-before[c],quote-Math.ceil(quote*marketRate(m)));
  const other=c==="BC"?"WC":"BC";
  assert.equal(after[other],before[other]);
 }
});

test("Private support is delivered once, including reports, only to the configured public UID",()=>{
 const {p,act,advance}=fixture();
 p(C).publicId="629315151";
 const id=randomUUID();
 for(let i=0;i<2;i++)act("report",{id,to:B,text:"private report"},A,false);
 advance(1);
 act("support",{subject:"Bug",text:"private issue",to:B},A,false);
 for(const uid of [A,B]){
  const result=act("view",{},uid);
  assert.equal(result.me.supportInbox,undefined);
  assert.ok(!JSON.stringify(result).includes("private report"));
  assert.ok(!JSON.stringify(result).includes("private issue"));
 }
 const inbox=act("view",{},C).me.supportInbox;
 assert.equal(inbox.length,2);
 assert.equal(inbox[1].subject,"Player "+p(B).publicId);
 assert.equal(inbox[0].from,p(A).publicId);
 assert.equal(inbox[1].text,"private report");
});
test("Same business and rent receive 20%, 60%, 100% by verified time online",()=>{
 function run(seconds){
  const {act,p,advance,buy}=fixture();
  p().WC=p().BC=1e7;
  buy("B0");buy("P0");act("lease",{ref:"P0"});
  for(let i=0;i<seconds;i+=10){advance(1/6);act()}
  if(seconds<600)advance((600-seconds)/60);
  const me=act().me;
  return ["B0","P0"].map(id=>me.own[id].profit);
 }
 const online=run(600),offline=run(0),mixed=run(300);
 online.forEach((n,i)=>{
  assert.ok(n!==0);
  assert.equal(offline[i],Math.round(n*.2));
  assert.equal(mixed[i],Math.round(n*.6));
 });
});

test("Planner uses actual ledger, private notifications, daily claim and replay",()=>{
 const {act,buy,advance}=fixture();
 const m=buy("P0").me;
 const claim={day:m.daily.day,ref:"buy",id:randomUUID()};
 assert.equal(act("claimGoal",claim).me.badges.buy,1);
 assert.equal(act("claimGoal",claim).me.badges.buy,1);
 assert.throws(()=>act("claimGoal",{...claim,id:randomUUID()}));
 assert.throws(()=>act("claimGoal",{day:m.daily.day,ref:"trade"}));
 assert.ok(act().me.alerts.length);
 assert.ok(!act("view",{},B).me.alerts?.some(x=>x.text.includes('Acquire')));
 assert.ok(act("readAlerts").me.alerts.every(a=>a.read));
 const v=act("view",{month:"current"});
 assert.equal(v.report.totals["Net change"],-615600);
 assert.equal(v.report.totals["Asset spending"],615600);
 assert.equal(v.me.BC,m.BC);
 advance(1440);
 assert.throws(()=>act("claimGoal",{day:m.daily.day,ref:"buy"}));
 assert.deepEqual(act().me.daily.done,{});
});
test("Eligible interest at completed hours only, no double payout or fake time",()=>{
 const {act,advance}=fixture();
 advance(10);
 const bc=act("deposit",{qty:1000}).me.BC;
 advance(59);
 assert.equal(act("view",{t:Date.now()+10000000}).me.BC,bc);
 advance(1);
 assert.equal(act().me.BC,bc+10);
 assert.equal(act().me.BC,bc+10);
 advance(120);
 assert.equal(act().me.BC,bc+30);
});
test("Demand event, reputation history and milestone persistence",()=>{
 const {act,buy,p,advance}=fixture(Date.UTC(2026,1,1,11,50));
 act("exchange",{from:"BC",c:"WC",qty:4629});buy("B0");
 advance(10);
 const v=act().me;
 assert.equal(v.own.B0.analysis.event,true);
 assert.equal(v.own.B0.rep.shifts,1);
 assert.deepEqual(act().me.own.B0.rep,v.own.B0.rep);
 advance(180);
 assert.equal(act().me.own.B0.analysis.event,false);
 p().BC=1e8;
 assert.ok(act().me.achievements.worth1000000);
 p().BC=0;
 assert.ok(act().me.achievements.worth1000000);
});

test("Player exchange locks one asset, invalidates edits, prevents wash trades and duplicate payouts",()=>{
 const {act,buy,p,advance}=fixture();
 connect(act);connect(act,B);connect(act,C);
 const ref="V11";
 buy(ref);
 const list=(qty,listing)=>{
  const offer=act("prepareSale",{ref,ask:qty}).me.saleOffer.id;
  advance(5/60);
  return act("listAd",{ref,qty,listing,offer}).listings[0];
 };
 assert.throws(()=>list(599));
 const first=list(800);
 assert.throws(()=>act("sellAsset",{ref}));
 const ad=list(900,first.key);
 const args={to:A,ref,qty:900,listing:ad.key};
 assert.throws(()=>act("buyAd",args,A));
 assert.throws(()=>act("buyAd",args,C,false));
 assert.throws(()=>act("buyAd",{...args,listing:first.key},B));
 assert.throws(()=>act("buyAd",{...args,qty:100},B));
 const before=p().BC;
 const id=randomUUID();
 for(let i=0;i<2;i++)act("buyAd",{...args,id},B);
 assert.equal(p().BC,before+87750);
 assert.equal(p(B).BC,910000-51250-10000);
 assert.equal(p(B).own[ref].paidPrice,900);
 assert.ok(!p().own[ref]);
 assert.throws(()=>act("buyAd",args,C));
 assert.throws(()=>act("listAd",{ref,qty:900},B),/relisted/);
});
test("10 cards, exact debits, single active benefit, no repeat free claim",()=>{
 const {p,act,advance}=fixture();
 p().BC=1e9;
 p().WC=p().BE=1e8;
 connect(act);
 const start=p().BC;
 for(let i=0;i<10;i++)act("cardBuy",{ref:"card"+i});
 assert.equal(Object.keys(p().cards).length,10);
 assert.equal(p().BC,start-5850000);
 assert.throws(()=>act("cardBuy",{ref:"card0"}));
 assert.throws(()=>act("cardBuy",{ref:"card10"}));
 assert.equal(p().WC,1e8-2110000);assert.equal(p().BE,1e8-17500);
 act("deposit",{qty:200000});
 const before=p().BC;
 advance(60);
 assert.equal(act().me.BC,before+4000);
 act("connectData",{cost:500});
 act("cardEquip",{ref:"card0"});
 advance(60);
 assert.equal(act().me.BC,before+4000+2200);
});
test("Global event lock, daily server time, inactivity, unique claims and expiry",{skip:!process.env.TEST_EVENT_KEY},()=>{
 const {act,p,advance,now}=fixture();
 assert.throws(()=>act("launchCashback"));
 const key={eventKey:process.env.TEST_EVENT_KEY,start:now()+60000};
 assert.throws(()=>act("launchCashback",{...key,eventKey:"wrongkey"}));
 const start=act("launchCashback",key,C).promotion.start;
 assert.equal(start,key.start);assert.throws(()=>act("launchCashback",key,B),/already/);advance(1);
 assert.throws(()=>act("launchCashback",{},C));
 const view=()=>act("view",{foreground:true,interaction:true,tabId:"active"});
 view();advance(300);
 assert.equal(view().me.cashback.ms,0);
 assert.throws(()=>act("cashback",{start,day:0}));
 for(let day=0;day<3;day++){
  view();
  for(let i=0;i<1200;i++){advance(.25);campaign({promotion:{start}},p(),now(),{op:"view",tabId:"active",interaction:true,foreground:true},false)}
  const args={start,day,tabId:"active"};
  const c=["BC","WC","BE"][day],balance=p()[c];
  assert.equal(act("cashback",args).me[c],balance+[200000,45000,100][day]);
  assert.throws(()=>act("cashback",args));
  advance((start+(day+1)*86400000-now())/60000);
 }
 assert.throws(()=>act("cashback",{start,day:2}));assert.throws(()=>act("launchCashback",{...key,start:0}),/already/);
});
test("Three active listing limit, 150% ceiling, cancel frees slot",()=>{
 const {act,buy,p,advance}=fixture();
 p().BC=p().WC=1e9;
 connect(act);
 function list(ref,qty){
  const offer=act("prepareSale",{ref,ask:qty}).me.saleOffer.id;
  advance(5/60);
  return act("listAd",{ref,qty,offer}).listings;
 }
 for(const ref of ["V11","P0","B0","B1"])buy(ref);
 assert.throws(()=>list("V11",1801));
 const first=list("V11",1800)[0];
 list("P0",5700);list("B0",4200);
 assert.throws(()=>list("B1",6000),/Three/);
 act("cancelAd",{listing:first.key,ref:"V11"});
 assert.equal(list("B1",6000).length,3);
});
test("Crown card bonus respects eligibility and never multiplies losses",()=>{
 function run(card){
  const {act,buy,p,advance}=fixture();
  p().BC=p().WC=p().BE=1e8;
  connect(act);
  if(card)act("cardBuy",{ref:"card9"});
  act("deposit",{qty:8000});
  buy("B0");advance(1440);
  const u=act().me;
  return [u.own.B0.profit,u.tax.principal.BC];
 }
 const base=run(false),vip=run(true);
 assert.equal(vip[1],base[1]-Math.floor(base[1]*.08));
 assert.ok(vip[0]>base[0]&&vip[0]<base[0]*1.025);
});

test("Expansion: every purchase settles once at the displayed rate with stable ownership",()=>{
 const all=[...businesses,...houses,...vehicles];
 assert.equal(new Set(all.map(a=>a.name)).size,394);
 assert.equal(new Set(all.map(a=>a.id)).size,394);
 for(const group of [businesses,houses,vehicles]){
  assert.equal(new Set(group.map(a=>a.tierLabel)).size,3);
  for(const a of group.slice(group===vehicles?64:group===houses?17:18)){
   const {buy,p}=fixture(), id=randomUUID();
   const base=a.price*100,total=base+Math.round(getPurchaseTaxRate(a).rate*base);
   p()[a.c]=total+100;
   for(let i=0;i<2;i++){
    const out=buy(a.id,{id}).me;
    assert.equal(out[a.c],100,a.name);
    assert.equal(out.own[a.id].receipt,id);
   }
   if(a.driver||a.rent)assert.ok((a.gross||a.rent)>a.cost);
  }
 }
});

test("Calls spanning SIM expiry use earliest minutes without overcharging the next package",()=>{
 const {p,buy,act,advance,now}=fixture();
 for(const uid of [A,B]){
  buy("S0",{},uid);buy("D00",{},uid);
 }
 const ref=act("dial",{to:p(B).sim.id,sdp:"offer"}).calls[0].id;
 act("answer",{ref,sdp:"answer"},B);
 act("connected",{ref});act("connected",{ref},B);
 const start=now(),pack=p().sim.packages[0];
 p().sim.packages.push({...pack,uid:"next",ms:60000});
 pack.expiresAt=start+2000;
 advance(6/60);
 const end=act("end",{ref});
 assert.equal(end.calls[0].billedMs,6000);
 assert.equal(end.me.sim.ms,56000);
 assert.equal(p(B).sim.ms,1194000);
 assert.equal(p(B).sim.usage.filter(x=>x.category==="call").length,1);
});

test("Dropped voice session stops at last mutual heartbeat and never bills ringing",()=>{
 const {p,buy,act,advance}=fixture();
 for(const uid of [A,B]){buy("S0",{},uid);buy("D00",{},uid)}
 const ref=act("dial",{to:B,sdp:"offer"}).calls[0].id;
 advance(40/60);
 act("answer",{ref,sdp:"answer"},B);
 advance(8/60);
 act("connected",{ref});act("connected",{ref},B);
 advance(30/60);
 const call=act().calls[0];
 assert.equal(call.state,"Ended");assert.equal(call.billedMs,15000);
 assert.equal(p(A).sim.ms,p(B).sim.ms);assert.equal(p(A).sim.ms,1185000);
});

test("Prepaid cash fees, allowance priority, no repeat or rejected debit, UTC caps",()=>{
 const {act,p,advance,buy,now}=fixture();
 assert.throws(()=>act("connectData",{cost:500}));
 buy("S0");act("simLoad",{qty:100});
 assert.equal(p().sim.prepaid,9750);
 assert.throws(()=>act("connectData",{cost:0}));
 const before=act("connectData",{cost:500});
 assert.equal(before.me.sim.dataUntil,now()+m);
 assert.equal(act("connectData",{cost:500}).me.sim.prepaid,9250);
 p().earned=1e8;
 const send={qty:100,to:B,c:"BC",id:randomUUID()};
 const original=p(B).BC;
 for(let j=0;j<2;j++)act("transfer",send);
 assert.equal(p(B).BC,original+9750);
 assert.equal(p().sim.prepaid,7750);
 assert.equal(act().simPolicy.remainingCount,1);
 assert.throws(()=>act("transfer",{...send,id:randomUUID(),qty:6000}),/per-transfer/i);
 assert.equal(p().sim.prepaid,7750);
 buy("D00");
 const balance=p().sim.prepaid;
 p().WC=1e7;
 const out=act("transfer",{to:B,c:"WC",qty:10});
 assert.equal(out.simPolicy.remainingCount,1);
 assert.equal(out.simPolicy.remainingAmount,20000-100-40);
 assert.equal(p().sim.prepaid,balance);
 act("transfer",{to:B,c:"BC",qty:10});
 assert.throws(()=>act("transfer",{to:B,c:"BC",qty:10}),/count limit/);
 assert.equal(p().sim.prepaid,balance);
 advance(1440-now()/m%1440+.01);
 assert.equal(act().simPolicy.remainingCount,3);
 assert.throws(()=>act("transfer",{to:B,c:"BC",qty:10}),/mobile data/);
 assert.equal(act("connectData",{cost:0}).me.sim.dataMb,499);
 assert.equal(act("connectData",{cost:0}).me.sim.dataMb,499);
});

test("Calls use mutual prepaid capacity, charge elapsed time once and respect last cent",()=>{
 const {act,p,advance,buy}=fixture();
 for(const uid of [A,B]){buy("S0",{},uid);act("simLoad",{qty:100},uid)}
 const ref=act("dial",{to:B,sdp:"offer"}).calls[0].id;
 advance(12/60);act("answer",{ref,sdp:"answer"},B);
 act("connected",{ref});act("connected",{ref},B);
 for(let i=0;i<12;i++){
   advance(5/60);act("ping",{ref});act("ping",{ref},B);
 }
 assert.equal(p().sim.prepaid,8950);
 assert.equal(p(B).sim.prepaid,8950);
 p(B).sim.prepaid=1;
 advance(1/60);
 const ended=act();
 assert.equal(ended.calls[0].billedMs,60075);
 assert.equal(p(B).sim.prepaid,0);
 assert.equal(p().sim.prepaid,8949);
 assert.equal(ended.calls[0].state,"Ended");
});

test("Mixed calls, SMS rollover to prepaid and network upgrades preserve counters",()=>{
 const {act,p,advance,buy,now}=fixture();
 for(const uid of [A,B])connect(act,uid);
 buy("D00");
 p().sim.packages[0].ms=3000;p().sim.packages[0].sms=1;
 act("message",{text:"first",to:B});
 assert.equal(p().sim.prepaid,9250);
 advance(2/60);
 act("message",{text:"second",to:B});
 assert.equal(p().sim.prepaid,8750);
 const ref=act("dial",{to:B,sdp:"offer"}).calls[0].id;
 act("answer",{ref,sdp:"answer"},B);
 act("connected",{ref});act("connected",{ref},B);
 advance(9/60);act("end",{ref});
 assert.equal(p().sim.prepaid,8670);
 assert.equal(p(B).sim.prepaid,9130);
 const number=p().sim.id;
 p().WC=p().BE=1e8;
 for(const [type,duration] of [["S1",12],["S2",15]]){
   advance(16);buy(type);
   assert.equal(p().sim.id,number);
   const out=act("connectData",{cost:0});
   assert.equal(out.me.sim.dataUntil,now()+duration*m);
   assert.equal(out.me.sim.prepaid,8670);
 }
});

test("Package volume cap stops a transfer without charging the account or bypassing limits",()=>{
 const {act,p,buy}=fixture();
 p().BC=p().earned=1e8;
 connect(act);buy("D00");
 const send=qty=>act("transfer",{to:B,c:"BC",qty});
 send(10000);send(10000);
 const snapshot=structuredClone(p().sim),before=p(B).BC;
 assert.throws(()=>send(1),/volume limit/);
 assert.deepEqual(p().sim,snapshot);
 assert.equal(p(B).BC,before);
 assert.equal(act().simPolicy.remainingCount,1);
 assert.equal(act().simPolicy.remainingAmount,0);
});

test("Empty SIM cannot start a paid service or spend wallet cash automatically",()=>{
 const {act,p,buy}=fixture();
 for(const uid of [A,B])buy("S0",{},uid);
 const before=p().BC;
 assert.throws(()=>act("dial",{to:B,sdp:"offer"}),/minutes or prepaid/);
 assert.throws(()=>act("message",{to:B,text:"No funds"}),/prepaid/);
 assert.throws(()=>act("connectData",{cost:500}),/prepaid/);
 assert.throws(()=>act("cardBuy",{ref:"card1"}),/mobile data/);
 assert.equal(p().BC,before);
 assert.equal(p().sim.prepaid,0);
});

test("Prepaid internet is exactly 5 BC/minute on all SIM tiers with automatic foreground billing",()=>{
 for(const type of ["S0","S1","S2"]){
  const {act,p,now,advance,buy}=fixture();
  p().BE=p().WC=2e6;
  buy("S0");
  if(type!=="S0")buy(type);
  act("simLoad",{qty:100});
  for(const cost of [0,100,499,501,-500,1000])assert.throws(()=>act("connectData",{cost}));
  const start=now(),id=randomUUID();
  act("connectData",{cost:500,id});
  advance(.99);
  for(const cost of [500,2500])act("connectData",{cost});
  assert.equal(p().sim.prepaid,9250);
  assert.equal(p().sim.dataUntil,start+m);
  advance(.01);
  act("connectData",{cost:500,id});
  assert.equal(p().sim.prepaid,9250);
  assert.equal(p().sim.dataUntil,start+m);
  assert.throws(()=>act("connectData",{cost:2500}));
  assert.throws(()=>act("connectData",{autoData:true,foreground:false}));
  const x=act("connectData",{autoData:true,foreground:true});
  assert.equal(x.me.sim.prepaid,8750);
  assert.equal(x.me.sim.dataUntil,now()+m);
  advance(10);
  assert.equal(act().me.sim.prepaid,8750);
  p().sim.prepaid=499;
  assert.throws(()=>act("connectData",{cost:500}),/Insufficient/);
  assert.equal(p().sim.prepaid,499);
 }
});

test("Founder names are permanent across guest and Google accounts and shared across shards",()=>{
  const {act,db,p}=fixture();
  assert.equal(p().namePending,true);
  const first=act("name",{text:" Ali   Khan "},A,false);
  assert.equal(first.me.name,"Ali Khan");
  assert.equal(first.me.namePending,false);
  assert.throws(()=>act("name",{text:"Changed"},A,false),/permanent/);
  for(const text of ["ali KHAN","Ａli Khan","ALI  KHAN"])
    assert.throws(()=>act("name",{text},B),/taken/);
  for(const text of ["   ","12","123","<abc>","Al\u200bi","Founder 123456789"])
    assert.throws(()=>act("name",{text},B));
  db().directoryForNames={remote:{uid:"remoteUser",name:"Trader 7"}};
  assert.throws(()=>act("name",{text:"Trader 7"},B),/taken/);
  assert.equal(act("name",{text:"شہریار"},B).me.name,"شہریار");
  delete p(C).namePending;
  p(C).name="Existing Owner";
  assert.equal(act("view",{},C).me.namePending,false);
  assert.throws(()=>act("name",{text:"Replacement"},C),/permanent/);
  assert.equal(p(C).BC,1000000);
});

test("Visible reload clears short absences and preserves long absence verification",()=>{
  const {act,advance}=fixture();
  act("bgLeave");
  advance(1);
  act("view",{foreground:true});
  advance(2);
  assert.equal(act("view",{foreground:true}).me.security.challenge,null);
  act("bgLeave");
  advance(3);
  const challenge=act("view",{foreground:true}).me.security.challenge;
  assert.ok(challenge.id);
  assert.throws(()=>act("name",{text:"Blue Sky"}),/verification required/);
  advance(6);
  assert.notEqual(act("view",{foreground:true}).me.security.challenge.id,challenge.id);
});

test("Bundle expires mid-session and optional Balance Save blocks only prepaid internet",()=>{
 const {act,buy,p,now,advance}=fixture();
 buy("S0");
 act("simLoad",{qty:100});
 act("balanceSave",{enabled:true});
 const auto=()=>act("connectData",{autoData:true,foreground:true});
 assert.throws(auto,/Balance Save/);
 buy("D00");
 p().sim.packages[0].expiresAt=now()+30000;
 const first=auto().me.sim;
 assert.equal(first.dataUntil,now()+30000);
 assert.equal(first.dataMb,499);
 assert.equal(first.prepaid,9750);
 advance(0.5);
 assert.throws(auto,/Balance Save/);
 act("balanceSave",{enabled:false});
 assert.equal(auto().me.sim.prepaid,9250);
 assert.equal(auto().me.sim.prepaid,9250);
});

test("Same-minute sync saves bandwidth without accepting stale trading prices",()=>{
 const {act,now,advance}=fixture();
 const quoteTick=Math.floor(now()/60000),q=act().q;
 const row=act("view",{quoteTick});
 assert.equal(row.sameQuotes,true);
 assert.equal(row.q,undefined);
 const stock=q.find(a=>a.id==="AGR6");
 assert.throws(()=>act("trade",{quoteTick,ref:stock.id,quote:1,qty:1,side:"Buy"}),/Quote changed/);
 advance(1);
 assert.equal(act("view",{quoteTick}).q.length,q.length);
});
test("Legacy marketplace prices outside the permitted range cannot settle",()=>{
 const {act,buy,db,p,advance}=fixture();
 connect(act);connect(act,B);buy("V11");
 const offer=act("prepareSale",{ref:"V11",ask:900}).me.saleOffer.id;
 advance(5/60);
 const ad=act("listAd",{ref:"V11",qty:900,offer}).listings[0];
 db().listings[ad.key].qty=9999;
 const before=p(B).BC;
 assert.throws(()=>act("buyAd",{listing:ad.key,ref:"V11",qty:9999,to:A},B),/refresh/);
 assert.equal(p(B).BC,before);
 assert.ok(p().own.V11);
});
test("Background polling cannot extend full-rate business earnings",()=>{
 const {act,p,advance,buy}=fixture();
 p().WC=1e6;buy("B0");
 for(let i=0;i<10;i++){
   advance(0.1);act("view",{foreground:false});
   assert.equal(p().activeAt,0);
 }
});

test("Two founders, time-limited services and a fully funded auction with one winner",()=>{
 const {p,buy,act,advance,now}=fixture();
 for(const id of [A,B]){
   p(id).BE=1e7;p(id).BC=1e8;
   buy("B0",{},id);buy("P0",{},id);
 }
 const before=p().BC;
 act("hire",{ref:"B0"});
 assert.equal(before-p().BC,12915);
 assert.equal(p().own.B0.manager.end,now()+30*86400000);
 act("insure",{ref:"P0"});
 assert.throws(()=>act("insure",{ref:"P0"}));
 assert.throws(()=>act("hire",{ref:"P0"}));
 act("invitePartner",{to:B,companyName:"Neon Studio"});
 act("acceptPartner",{to:A,invite:p(B).invite.id},B);
 assert.equal(p().company.uid,B);
 assert.equal(p(B).company.uid,A);
 act("leaveCompany",{to:B});
 assert.ok(!p().company&&!p(B).company);
 const {ref,period,minimum,until}=act().auction;
 const bid={ref,period,qty:minimum};
 assert.throws(()=>act("bid",bid,A,false));
 act("bid",bid);
 assert.equal(p().BE,1e7-minimum*112);
 assert.throws(()=>buy(ref));
 assert.throws(()=>act("bid",bid,B));
 act("bid",{...bid,qty:minimum+1},B);
 assert.equal(p().BE,1e7);
 assert.ok(!p().bid);
 advance((until-now())/60000);
 act("view",{},B);act("view",{},B);
 assert.equal(p(B).own[ref].edition,period);
 assert.equal(p(B).BE,1e7-(minimum+1)*112);
 assert.ok(!p(B).bid);
});
test("A collection earns one daily BC claim even after retries",()=>{
 const {act,p,buy,advance}=fixture();
 buy("B0");advance(300);
 act("collectProfit",{ref:"B0"});
 const before=p().BC,claim={ref:"collect",day:p().daily.day,id:randomUUID()};
 act("claimGoal",claim);act("claimGoal",claim);
 assert.throws(()=>act("claimGoal",{...claim,id:randomUUID()}));
 assert.equal(p().BC,before+12500);
});
test("Catalog grades use their assigned wallet and older WC receipts retain their rights",()=>{
 for(const a of [...businesses,...vehicles,...houses])
   assert.equal(a.c,({Budget:"BC",Medium:"WC",Premium:"BE"})[a.tierLabel]);
 const {act,p,buy,advance,now}=fixture();
 buy("B0");delete p().gradeMigration;
 Object.assign(p().own.B0,{paidCurrency:"WC",paidPrice:1050,rewardAt:now()+86400000});
 advance(1440);act();
 assert.equal(p().BE,100);assert.equal(p().tax.principal.WC,630);
 assert.ok(p().own.B0.originalTerms);
});
test("City listings keep distinct issuer names and correctly assigned artwork",async()=>{
 const {markets}=await import("../catalog.js");
 const {illustrate}=await import("../illustrate.js");
 const names=[...businesses,...houses,...vehicles,...markets].map(a=>a.name.split(" · ")[0].trim().toLowerCase());
 assert.equal(names.length,new Set(names).size);
 const vector=[...businesses,...vehicles,...houses].filter(a=>a.vector);
 assert.equal(vector.length,295);
 assert.equal(new Set(vector.map(illustrate)).size,vector.length);
 for(const v of vehicles)assert.ok(v.wear>=1.9&&v.wear<=3.1);
 for(const a of houses)assert.ok(a.vacancy>0&&a.vacancy<.1);
});
