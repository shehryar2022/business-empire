import {service,prestige,auctionAt,bidTax} from "./empire.js";
import {policyFor,onData,rates,networks} from "./telecom.js";
import {activeCard,cards,marketFee,listingRange,campaign,dayMs,rewards,needMs} from "./campaigns.js";
import {financialReport,eventAt,notify,begin,complete,finishInsights,reputation,tasks} from "./insights.js";
import { random } from "./entropy.js";
import { createHash, randomInt, randomUUID } from "node:crypto";
import {
  ECONOMY_CONFIG,
  CURRENCIES,
  getPurchaseTaxRate,
  getTransferTaxRate,
  ownershipTerms, computeDailyAssetTax, resale, saleBreakdown, fxQuote, conditionFactor, maintenance, marketRate,
} from "./economy.config.js";
import {
  assets,
  markets,
  upgrade,
  legacyCatalog,
  CUSTOM_SIM_FEE_WC,
  FREE_EXEC_PACK,
  ROTATING_PACK_TEMPLATES,
  RARE_BC_OFFERS,
} from "./catalog.js";

const min = 60000,
  day = ECONOMY_CONFIG.dayHours * 60 * min,
  shift = ECONOMY_CONFIG.shiftMinutes * min;

function check(b, msg = "Invalid request") {
  if (!b) throw Error(msg);
}

export function nineDigit(seed, prefix = "") {
  const num = 100000000 + Math.floor(random(String(seed)) * 900000000);
  if (prefix) return prefix + String(num).slice(prefix.length);
  return String(num);
}

function simExists(db, num, excludeUid = "") {
  if (!num) return false;
  if (db.takenPublicIds?.includes(num) || Object.values(db.users||{}).some(u=>u.publicId===num)) return true;
  if (Array.isArray(db?.takenSims) && db.takenSims.includes(num)) return true;
  return Object.values(db?.users || {}).some(
    (u) => u && u.uid !== excludeUid && u.sim?.id === num,
  );
}

function publicIdExists(db, num, excludeUid = "") {
  if (!num) return false;
  if (db.takenSims?.includes(num) || Object.values(db.users||{}).some(u=>u.sim?.id===num)) return true;
  if (Array.isArray(db?.takenPublicIds) && db.takenPublicIds.includes(num))
    return true;
  return Object.values(db?.users || {}).some(
    (u) => u && u.uid !== excludeUid && u.publicId === num,
  );
}

function uniqueNineDigit(db, seed, prefix, existsFn, excludeUid = "") {
  let candidate = nineDigit(seed, prefix);
  let salt = 0;
  while (existsFn(db, candidate, excludeUid)) {
    candidate = nineDigit(seed + ":" + ++salt, prefix);
  }
  return candidate;
}

const catalogById = new Map(assets.map(a=>[a.id,a]));
const activeItem = id => catalogById.get(id);
const item = id => activeItem(id) || (Object.hasOwn(legacyCatalog,id) ? legacyCatalog[id] : undefined);

// Same minute, same world and same prices for every player.
let priceCache;
export function quotes(t) {
  const tick = Math.floor(t / min), seed=process.env.GAME_SECRET;
  if(priceCache?.tick===tick && priceCache.seed===seed) return structuredClone(priceCache.rows);
  const rows=markets.map((a) => {
    let buf = Array.from(
      { length: 50 },
      (_, i) => random(a.id + ":" + (tick + i - 49)) - 0.5,
    );
    let history = Array.from({ length: 30 }, (_, i) =>
      Math.round(
        a.price *
          100 *
          (1 +
            buf.slice(i + 1, i + 21).reduce((x, y) => x + y, 0) *
              (a.c === "WC" ? 0.01 : 0.04)),
      ),
    );
    return {
      ...a,
      history,
      quote: history.at(-1),
      event:
        Math.abs(buf.at(-1)) > 0.44
          ? buf.at(-1) > 0
            ? "Demand surge"
            : "Selling pressure"
          : "Normal trading",
    };
  });
  priceCache={tick,seed,rows};
  return structuredClone(rows);
}

function recordTax(p,c,fee){
  p.tax.paidByCur[c]=(p.tax.paidByCur[c]||0)+fee;
  p.stats.taxPaidTotal+=fee*ECONOMY_CONFIG.currencyInBC[c];
}

function journal(p, id, t, label, c, delta, ref = "", fee = 0, details = {}) {
  check(CURRENCIES.includes(c), "Invalid currency");
  let next = p[c] + delta;
  check(Number.isSafeInteger(next) && next >= 0, "Insufficient " + c);
  p[c] = next;
  if(fee && details.isTaxReceipt)recordTax(p,c,fee);
  p.log[id] = { id, t, label, c, delta, ref, fee, ...details };
}

function auditLog(p, t, type, detail = "") {
  p.audit ??= [];
  p.audit.unshift({ t, type, detail: String(detail).slice(0, 140) });
  if (p.audit.length > 80) p.audit.length = 80;
}

function pushSimUsage(sim, t, type, detail, costCents = 0, extra = {}) {
  sim.usage ??= [];
  sim.usage.unshift({ t, type, detail, cost: costCents, ...extra });
  if (sim.usage.length > 80) sim.usage.length = 80;
}

export function rollRareChance() {
  return randomInt(0, 100) < ECONOMY_CONFIG.simRareOfferChancePct;
}

export function getOfferSchedule(t = Date.now()) {
  const dayMs = day;
  const weekMs = ECONOMY_CONFIG.simCycleHours.Weekly * 60 * min;
  const monthMs = ECONOMY_CONFIG.simCycleHours.Monthly * 60 * min;
  const dayEpoch = Math.floor(t / dayMs);
  const weekEpoch = Math.floor(t / weekMs);
  const monthEpoch = Math.floor(t / monthMs);
  const dailyList = ROTATING_PACK_TEMPLATES.Daily;
  const weeklyList = ROTATING_PACK_TEMPLATES.Weekly;
  const monthlyList = ROTATING_PACK_TEMPLATES.Monthly;
  return {
    dayEpoch,
    weekEpoch,
    monthEpoch,
    dailyNextAt: (dayEpoch + 1) * dayMs,
    weeklyNextAt: (weekEpoch + 1) * weekMs,
    monthlyNextAt: (monthEpoch + 1) * monthMs,
    dailyRotating: dailyList[dayEpoch % dailyList.length],
    weeklyRotating: weeklyList[weekEpoch % weeklyList.length],
    monthlyRotating: monthlyList[monthEpoch % monthlyList.length],
  };
}

function ensureRareOfferRolls(sim, t) {
  if (!sim || !t) return;
  sim.offerRolls ??= {};
  const schedule = getOfferSchedule(t);
  if (sim.offerRolls.weeklyEpoch !== schedule.weekEpoch) {
    sim.offerRolls.weeklyEpoch = schedule.weekEpoch;
    sim.offerRolls.weeklyWon = rollRareChance();
    sim.offerRolls.weeklyClaimed = false;
  }
  if (sim.offerRolls.monthlyEpoch !== schedule.monthEpoch) {
    sim.offerRolls.monthlyEpoch = schedule.monthEpoch;
    sim.offerRolls.monthlyWon = rollRareChance();
    sim.offerRolls.monthlyClaimed = false;
  }
}

export function getActiveSimPackages(sim, t) {
  if (!sim || !Array.isArray(sim.packages)) return [];
  return sim.packages
    .filter((pk) => pk && pk.expiresAt > t)
    .sort((a, b) => a.expiresAt - b.expiresAt);
}

export function syncSimPackages(sim, t) {
  if (!sim) return;
  const now = t || 0;
  sim.packages ??= [];
  const dayEpoch = Math.floor(now / day);
  if (!sim.dailyTransfer || sim.dailyTransfer.dayEpoch !== dayEpoch) {
    sim.dailyTransfer = { dayEpoch, count: 0, amount: 0 };
  }
  // One-time migration for legacy single-package saves
  if (
    sim.packages.length === 0 &&
    (sim.expiry || 0) > 0 &&
    (sim.pack || sim.ms || sim.sms || sim.dataMb)
  ) {
    const tpl =
      item(sim.pack) || (sim.pack === "FREE_S2" ? FREE_EXEC_PACK : null);
    sim.packages.push({
      uid: `legacy:${sim.pack || "PACK"}:${sim.expiry}`,
      id: sim.pack || "LEGACY",
      name: tpl?.name || sim.pack || "Legacy SIM Package",
      period: tpl?.period || "Legacy",
      currency: tpl?.c || "BC",
      activatedAt: Math.max(0, sim.expiry - (tpl?.days || 1) * day),
      expiresAt: sim.expiry,
      ms: Math.max(0, sim.ms || 0),
      totalMs: Math.max(0, (tpl?.minutes || 0) * min, sim.ms || 0),
      sms: Math.max(0, sim.sms || 0),
      totalSms: Math.max(0, tpl?.sms || 0, sim.sms || 0),
      dataMb: Math.max(0, sim.dataMb || 0),
      totalDataMb: Math.max(0, tpl?.dataMb || 0, sim.dataMb || 0),
      transfersPerDay: tpl?.transfersPerDay || 0,
      maxPerTransfer: tpl?.maxPerTransfer || 0,
      dailyAmount: tpl?.dailyAmount || 0,
      expiredLogged: false,
    });
  }

  for (const pk of sim.packages) {
    if (pk.expiresAt <= now) {
      pk.ms = 0;
      pk.sms = 0;
      pk.dataMb = 0;
      if (!pk.expiredLogged) {
        pk.expiredLogged = true;
        pushSimUsage(
          sim,
          pk.expiresAt || now,
          "Package Expired",
          `${pk.name || pk.id} expired · unused allowances cleared`,
          0,
          { category: "pack_expire", packageId: pk.id, packageUid: pk.uid },
        );
      }
    }
  }

  const active = getActiveSimPackages(sim, now);
  const expired = sim.packages
    .filter((pk) => pk && pk.expiresAt <= now)
    .sort((a, b) => b.expiresAt - a.expiresAt)
    .slice(0, 15);
  sim.packages = [...active, ...expired];

  sim.ms = active.reduce((sum, pk) => sum + Math.max(0, pk.ms || 0), 0);
  sim.sms = active.reduce((sum, pk) => sum + Math.max(0, pk.sms || 0), 0);
  sim.dataMb = active.reduce((sum, pk) => sum + Math.max(0, pk.dataMb || 0), 0);
  sim.expiry = active.length
    ? Math.max(...active.map((pk) => pk.expiresAt))
    : 0;
  sim.pack = active.length ? active[0].id : "";
}

export function effectiveTransferPolicy(sim,t){
  syncSimPackages(sim,t);
  return policyFor(getActiveSimPackages(sim,t),sim,t);
}

function debitPrepaid(sim,cents){
  check(sim&&Number.isSafeInteger(cents)&&cents>=0&&(sim.prepaid||0)>=cents,"Insufficient prepaid balance. Recharge your SIM.");
  sim.prepaid=(sim.prepaid||0)-cents;
}

// Integer milliseconds and cumulative rounding make the price independent of polling frequency.
function voiceEnd(sim,start,limit,c,side,debit=false){
  let cursor=start;
  for(const pk of getActiveSimPackages(sim,start)){
    if(cursor>=limit)break;
    if(pk.activatedAt>cursor)continue;
    const take=Math.max(0,Math.min(pk.ms||0,Math.min(pk.expiresAt,limit)-cursor));
    if(debit&&take)pk.ms-=take;
    cursor+=take;
  }
  const previous=c[side+"Ms"]||0;
  const billed=c[side+"Cost"]||0;
  const available=Math.floor(((sim.prepaid||0)+billed)*min/rates.minute)-previous;
  const paid=Math.max(0,Math.min(limit-cursor,available));
  if(debit&&paid){
    const total=Math.ceil((previous+paid)*rates.minute/min);
    debitPrepaid(sim,total-billed);
    c[side+"Ms"]=previous+paid;
    c[side+"Cost"]=total;
  }
  return cursor+paid;
}

function consumeSms(sim,t){
  syncSimPackages(sim,t);
  const pk=getActiveSimPackages(sim,t).find(k=>k.sms>0);
  if(!pk){debitPrepaid(sim,rates.sms);return rates.sms}
  pk.sms--;
  syncSimPackages(sim,t);
  return 0;
}

function consumeDataMb(sim, mb, t) {
  syncSimPackages(sim, t);
  check(
    sim && getActiveSimPackages(sim, t).length > 0,
    "Active SIM package required for Internet data",
  );
  check(
    (sim.dataMb || 0) >= mb,
    "Insufficient active SIM package data remaining",
  );
  let left = mb;
  for (const pk of getActiveSimPackages(sim, t)) {
    if (left <= 0) break;
    const avail = Math.max(0, pk.dataMb || 0);
    if (avail <= 0) continue;
    const take = Math.min(avail, left);
    pk.dataMb -= take;
    left -= take;
  }
  syncSimPackages(sim, t);
}

function player(uid, t, db) {
  const candidate = /^\d{9}$/.test(uid)
    ? uid
    : uniqueNineDigit(db, "uid:" + uid, "", publicIdExists, uid);
  const publicId =
    /^\d{9}$/.test(uid) && !publicIdExists(db, uid, uid) ? uid : candidate;
  let p = {
    uid,
    publicId,
    name: "Founder " + publicId,
    namePending: true,
    BC: 0,
    WC: 0,
    BE: 0,
    bank: 0,
    earned: 0,
  };
  normalize(p, db, t);
  journal(p, "grant", t, "Founding capital", "BC", ECONOMY_CONFIG.startingCapitalBC * 100);
  return p;
}

function normalize(p, db, t = 0) {
  for (let k of [
    "own",
    "hold",
    "log",
    "seen",
    "contacts",
    "blocked",
    "read",
    "tickets",
    "achievements",
  ])
    p[k] ??= {};
  p.stats ??= {
    collectedProfit: 0,
    collectedRent: 0,
    trades: 0,
    transfers: 0,
    conversions: 0,
    taxPaidTotal: 0,
    callsMade: 0,
    smsSent: 0,
  };
  p.audit ??= [];
  p.security ??= {
    awaySince: 0,
    challenge: null,
    tabLock: null,
    rates: [],
    warnings: 0,
  };
  p.bank ??= 0;
  p.security.rates ??= [];

  // Preserve & migrate tax structure safely without wiping unpaid balances
  if (!p.tax || !p.tax.principal) {
    const oldBiz = p.tax?.business || 0;
    const oldProp = p.tax?.property || 0;
    const oldMaint = p.tax?.maintenance || 0;
    const legacyPaid = p.tax?.paid || 0;
    p.tax = {
      principal: {
        BC: oldBiz + oldProp,
        WC: 0,
        BE: 0,
      },
      penalty: { BC: 0, WC: 0, BE: 0 },
      maintenance: oldMaint,
      paid: legacyPaid,
      paidByCur: { BC: legacyPaid, WC: 0, BE: 0 },
      lastAssess: p.tax?.lastAssess || t || 0,
      dueSince: oldBiz + oldProp + oldMaint > 0 ? t || Date.now() : 0,
      lastPenaltyDay: 0,
      frozen: false,
      frozenAt: 0,
      history: [],
    };
  }
  p.tax.principal ??= { BC: 0, WC: 0, BE: 0 };
  p.tax.penalty ??= { BC: 0, WC: 0, BE: 0 };
  p.tax.paidByCur ??= { BC: p.tax.paid || 0, WC: 0, BE: 0 };
  p.tax.history ??= [];

  if (!/^\d{9}$/.test(String(p.publicId || ""))) {
    p.publicId =
      /^\d{9}$/.test(String(p.uid || "")) && !publicIdExists(db, p.uid, p.uid)
        ? p.uid
        : uniqueNineDigit(db, "uid:" + p.uid, "", publicIdExists, p.uid);
  }
  if (p.sim) {
    if (!/^\d{9}$/.test(String(p.sim.id || ""))) {
      p.sim.id = uniqueNineDigit(
        db,
        p.uid + ":sim:" + (p.sim.id || p.sim.type),
        "3",
        simExists,
        p.uid,
      );
    }
    p.sim.owner = p.publicId;
    p.sim.balance ??= 0;
    p.sim.sms ??= 0;
    p.sim.dataMb ??= 0;
    p.sim.usage ??= [];
    p.sim.packages ??= [];
    p.sim.offerRolls ??= {};
    syncSimPackages(p.sim, t);
  }
}

// Demand modifiers use the same shift boundary for every player.
function demand(id, at, r) {
  const slot = Math.floor(at / shift),
    hour = (new Date(at).getUTCHours() + 5) % 24;
  switch (id) {
    case "B18": case "B19": return hour>=6 && hour<12 ? 1.3 : .9;
    case "B20": case "B21": return r<.5 ? .87 : 1.13;
    case "B22": case "B23": return 0.92+r*.16;
    case "B24": return slot%7===0?1.6:.9;
    case "B25": return hour>=6 && hour<18 ? 1.35 : .65;
    case "B0":
      return r < 0.28 ? 0.9 : 1.04;
    case "B1":
      return hour >= 7 && hour < 11 ? 1.45 : 0.91;
    case "B2":
      return slot % 42 < 7 ? 1.6 : 0.88;
    case "B3":
      return [12, 13, 19, 20, 21].includes(hour) ? 1.55 : 0.855;
    case "B4":
      return [0, 6].includes(new Date(at).getUTCDay()) ? 1.25 : 0.9;
    case "B5":
      return r < 0.1 ? 0.35 : 1.07;
    case "B6":
      return Math.ceil(r * 5) / 3.55;
    case "B7":
      return slot % 12 === 0 ? 3.2 : 0.8;
    case "B8":
      return slot % 6 === 0 ? 3.5 : 0.5;
    case "B9":
      return 0.7 + 0.3 * (hour >= 10 && hour < 22 ? 1.5 : 0.5);
    default:
      // Safe fallback for any legacy business asset preserved in existing save data
      return r < 0.2 ? 0.9 : 1.05;
  }
}

// Convert pre-4.5 balances exactly once. Historical receipts keep their currency.
function migrateSettlement(p,t){
 if(p.wcSettlement)return;
 for(const k of ["collectedProfit","collectedRent"]) p.stats[k]=Math.round((p.stats[k]||0)/4);
 let residual=0;
 for(const o of Object.values(p.own)){
  const a=item(o.id);
  if(!a)continue;
  o.paidCurrency??="BC";
  o.paidPrice??=a.oldBC??a.price;
  if(!a.rent&&!a.driver) continue;
  residual+=(o.uncollected||0)%4;
  o.uncollected=Math.floor((o.uncollected||0)/4);
  o.arrears=Math.ceil((o.arrears||0)/4);
  o.profit=Math.round((o.profit||0)/4);
  if(a.c==="WC")o.rewardAt=t+day;
 }
 if(residual)journal(p,"wcCarry",t,"Legacy shift remainder","BC",residual);
 p.wcSettlement=true;
}

// Neither business profits nor property rent are auto-deposited into the wallet.
function settle(p, t) {
  // Only credit time bracketed by recent foreground requests. No client clock.
  const start=p.activeAt && t>=p.activeAt && t-p.activeAt<=15000 ? p.activeAt : t;
  // Existing receipts retain their currency, tax and resale rights after repricing.
  if(!p.gradeMigration){
    for(const o of Object.values(p.own))if(o.paidCurrency&&o.paidCurrency!=="BE")o.originalTerms=true;
    p.gradeMigration=true;
  }
  migrateSettlement(p,t);
  let rewards=0;
  for(const o of Object.values(p.own)){
    if(!o.rewardAt || t<o.rewardAt)continue;
    const a=item(o.id);
    if(!a||o.paidCurrency!=="WC"||(!a.driver&&!a.rent))continue;
    const periods=1+Math.floor((t-o.rewardAt)/day);
    o.rewardAt+=periods*day;
    rewards+=periods;
  }
  if(rewards)journal(p,"ownership"+t,t,"24h WC ownership · "+rewards+" asset days","BE",100*rewards);

  for (let [id, o] of Object.entries(p.own)) {
    let a = item(id);
    if (!a) continue;
    o.uncollected ??= 0;
    if (a.kind === "Vehicle") {
      o.condition ??= 100;
      const elapsedShifts = Math.floor((t - (o.last || t)) / shift);
      if (elapsedShifts >= 144) {
        const days = Math.floor(elapsedShifts / 144);
        const insured=o.policy?Math.max(0,Math.min(days,Math.floor((o.policy.end-o.last)/day))-Math.max(0,Math.ceil((o.policy.start-o.last)/day))):0;
        o.last += days * day;
        o.condition = Math.max(
          50,
          Math.round((o.condition - (days-insured*.6) * (a.wear??ECONOMY_CONFIG.vehicleWearPerDay)) * 10) / 10,
        );
      }
      continue;
    }
    if (!a.driver && !a.rent) continue;
    if (o.paused) {
      if (o.end && t >= o.end) {
        o.level++;
        delete o.end;
      }
      continue;
    }
    let count = Math.floor((t - (o.last || t)) / shift);
    if (count > ECONOMY_CONFIG.maxOfflineShifts) {
      o.onlineMs=0;
      o.last += (count - ECONOMY_CONFIG.maxOfflineShifts) * shift;
      count = ECONOMY_CONFIG.maxOfflineShifts;
    }
    const overlap=(a,b)=>Math.max(0,Math.min(t,b)-Math.max(a,start));
    if (count > 0 && !o.paused) {
      let offlineMs=0;
      let gross = 0,
        expense = 0,
        occupied = 0,
        changes = [];
      for (let i = 0; i < count; i++) {
        let at = (o.last += shift);
        if (o.end && at >= o.end) {
          o.level++;
          delete o.end;
        }
        let r = random(p.uid + id + at);
        const priorGross=gross, priorExpense=expense;
        if (a.driver) {
          const cycle=1+0.08*Math.sin(((at/shift+Number(id.slice(1)))*a.risk)/10);
          // Six peak hours and eighteen standard hours average 1.0 across each day.
          const localHour=(new Date(at).getUTCHours()+5)%24;
          const factor=a.peak==null?demand(id,at,(Math.floor(at/shift)%20+.5)/20):
            (localHour-a.peak+24)%24<6?1.12:.96;
          const event=eventAt(at);
          const sales=Math.round(100*a.gross*factor*cycle*(event.active?1+event.bonus:1)*
            (1+ECONOMY_CONFIG.businessLevelRevenueBonus*((o.level||1)-1)))/100;
          o.analysis={at,cycle,factor,event:event.active,sales};
          gross += sales;
          expense +=
            Math.round(
              100 *
                a.cost *
                (1 + ECONOMY_CONFIG.businessLevelExpenseGrowth * ((o.level || 1) - 1)),
            ) / 100;
        } else {
          if (o.tenant && r < (a.vacancy??ECONOMY_CONFIG.propertyTurnoverRate)) {
            changes.push("Vacated " + o.tenant);
            o.tenant = "";
          }
          if (!o.tenant && r > 1 - ECONOMY_CONFIG.propertyOccupancyRate) {
            o.tenant = ["Ali", "Hina", "Yasir", "Fatima", "Iman"][
              Math.floor(random(id + at) * 5)
            ];
            changes.push("Leased to " + o.tenant);
          }
          if (o.tenant) {
            occupied++;
            gross += a.rent;
          }
          expense += a.cost;
        }
        // Only positive margins shrink. Vacancies and loss shifts still cost the full amount.
        const marginCents=Math.max(0,Math.round((gross-priorGross-(expense-priorExpense))*100));
        const wearBps=Math.round(10000*(1-conditionFactor(o)));
        gross-=Math.round(marginCents*wearBps/10000)/100;
        const active=Math.min(shift,(o.onlineMs||0)+overlap(at-shift,at));
        o.onlineMs=0;
        offlineMs+=shift-active;
        // Scale net operating results, including negative shifts. Carry sub-cent units.
        const rawNet=Math.round((gross-priorGross-(expense-priorExpense))*100);
        let net=rawNet;
        if(a.driver&&net>0&&p.cardSince<=at-shift){
          const bonus=net*(activeCard(p)?.profit||0)+(o.cardDust||0);
          o.cardDust=bonus%1000;
          net+=Math.floor(bonus/1000);
        }
        if(a.driver&&net>0){
          const managed=o.manager?.start<=at-shift&&o.manager.end>=at;
          const boost=(managed?6:0)+(p.company?.start<=at-shift?1:0);
          const extra=net*boost+(o.staffDust||0);
          o.staffDust=extra%100;
          net+=Math.floor(extra/100);
        }
        const units=net*(shift+4*active)+(o.netDust||0);
        const paid=Math.round(units/(5*shift));
        o.netDust=units-paid*5*shift;
        gross+=(paid-rawNet)/100;
        if(a.driver)reputation(o,at,paid);
        const insured=o.policy?.start<=at-shift&&o.policy.end>=at;
        const wear=a.driver?ECONOMY_CONFIG.businessWearPerShift:ECONOMY_CONFIG.propertyWearPerShift*(insured?.4:1);
        o.condition=Math.max(50,Math.round(((o.condition??100)-wear)*100)/100);
      }
      gross = Math.round(gross * 100) / 100;
      expense = Math.round(expense * 100) / 100;
      // Settle against this asset’s reserves first. A shift loses the same amount
      // whether the player checked every five seconds or once after a full day.
      const delta = Math.round((gross - expense)*100);
      const balance = (o.uncollected || 0) - (o.arrears || 0) + delta;

      const previous = o.uncollected || 0;
      o.uncollected = Math.max(0,balance);
      o.arrears = Math.max(0,-balance);
      if(!previous && o.uncollected>0)notify(p,"ready"+id+o.last,t,a.name+(a.driver?" · Profit ready":" · Rent ready"),a.driver?1:2);
      o.profit = (o.profit || 0) + delta;
      const key = "shift" + id + o.last;
      p.log[key] = {id:key,t,automatic:true,label:(delta<0?"Operating loss":a.driver?"Shift Ready":"Rent Ready")+" · "+a.name,
        c:"WC",delta:0,collectableDelta:o.uncollected-previous,ref:id,fee:0,gross,expense,
        offlineMs,occupied,changes:changes.join(", "),shifts:count,arrears:o.arrears};
    }
    if(!o.paused) o.onlineMs=(o.onlineMs||0)+overlap(o.last,t);
    if (o.end && t >= o.end) {
      o.level++;
      delete o.end;
    }
  }
  // Ownership bills follow purchase anniversaries, not the player registration clock.
  const bills=new Map();
  for(const [id,o] of Object.entries(p.own)){
    const asset=item(id);
    if(!asset)continue;
    o.taxAt??=Math.max(o.t||0,p.tax.lastAssess||t)+day;
    if(t<o.taxAt)continue;
    const periods=1+Math.floor((t-o.taxAt)/day);
    o.taxAt+=periods*day;
    const daily=computeDailyAssetTax(asset,o);
    for(let i=Math.min(30,periods);i>=1;i--){
      const at=o.taxAt-i*day;
      const bill=bills.get(at)||{BC:0,WC:0,BE:0};
      const discount=p.cardSince<at?(activeCard(p)?.discount||0):0;
      for(const c of CURRENCIES)bill[c]+=daily[c]-Math.floor(daily[c]*discount);
      bills.set(at,bill);
    }
  }
  for(const at of [...bills.keys()].sort((a,b)=>a-b))assessTax(p,at,bills.get(at));
  assessTax(p,t);
  // Keep recent detailed shifts for charts. Roll older automatic entries into
  // daily asset statements without touching purchases or transaction receipts.
  const lastBucket=Math.floor(t/day);
  if(p.shiftBucket!==lastBucket){
    p.shiftBucket=lastBucket;
    for(const [key,row] of Object.entries(p.log)){
      if(!row.automatic || !key.startsWith("shift") || !row.shifts || row.delta!==0 || row.t>=t-2*day)continue;
      const bucket="daily-"+row.c+"-"+row.ref+"-"+Math.floor(row.t/day);
      const group=p.log[bucket]??={id:bucket,label:"Daily operations · "+(item(row.ref)?.name||row.ref),t:row.t,ref:row.ref,c:row.c,delta:0,fee:0};
      for(const field of ["gross","expense","occupied","shifts","collectableDelta"])
        group[field]=Math.round(((group[field]||0)+(row[field]||0))*100)/100;
      if(group.t<=row.t){group.t=row.t;group.arrears=row.arrears||0}
      delete p.log[key];
    }
  }
  refreshAchievements(p, t);
}

function taxTotalForCurrency(tax, c) {
  return (tax.principal[c] || 0) + (tax.penalty[c] || 0);
}

function totalTaxDebtBCEquiv(tax) {
  let total = tax.maintenance || 0;
  for (const c of CURRENCIES) {
    total += taxTotalForCurrency(tax, c) * (ECONOMY_CONFIG.currencyInBC[c] || 1);
  }
  return total;
}

// 24-hour daily ownership tax assessment + capped late penalty + 7-day freeze
function assessTax(p, t, added) {
  if(added){
    p.tax.lastAssess=t;
    for (const c of CURRENCIES) {
      p.tax.principal[c] = (p.tax.principal[c] || 0) + added[c];
    }
    if (added.BC + added.WC + added.BE > 0) {
      if (!p.tax.dueSince) p.tax.dueSince = t;
      p.tax.history.unshift({
        t,
        days: 1,
        BC: added.BC,
        WC: added.WC,
        BE: added.BE,
      });
      if (p.tax.history.length > 40) p.tax.history.length = 40;
    }
  }

  // Late penalties & 7-day freeze evaluation
  const debtEquiv = totalTaxDebtBCEquiv(p.tax);
  if (debtEquiv <= 0) {
    p.tax.dueSince = 0;
    p.tax.lastPenaltyDay = 0;
    p.tax.frozen = false;
    p.tax.frozenAt = 0;
    return;
  }
  if (!p.tax.dueSince) p.tax.dueSince = t;
  const daysSinceDue = Math.floor((t - p.tax.dueSince) / day);
  if (daysSinceDue >= ECONOMY_CONFIG.taxDueGraceDays) {
    const overdueDays = Math.min(
      30,
      daysSinceDue - (p.tax.lastPenaltyDay || 0),
    );
    if (overdueDays > 0) {
      for (const c of CURRENCIES) {
        const prin = p.tax.principal[c] || 0;
        if (prin <= 0) continue;
        const cap = Math.round(prin * ECONOMY_CONFIG.taxMaxPenaltyRatio);
        const add = Math.round(
          prin * ECONOMY_CONFIG.taxLatePenaltyDailyRate * overdueDays,
        );
        p.tax.penalty[c] = Math.min(cap, (p.tax.penalty[c] || 0) + add);
      }
      p.tax.lastPenaltyDay = daysSinceDue;
    }
  }
  if (daysSinceDue >= ECONOMY_CONFIG.taxFreezeAfterDays && !p.tax.frozen) {
    p.tax.frozen = true;
    p.tax.frozenAt = t;
    auditLog(p, t, "ACCOUNT_FROZEN", "Unpaid daily tax reached 7 days overdue");
  }
}

function refreshAchievements(p, t) {
  const ach = (p.achievements ??= {});
  const unlock = (key, title) => {
    if (!ach[key]) ach[key] = { key, title, t };
  };
  const ownList = Object.keys(p.own).map(item).filter(Boolean);
  if (ownList.some((a) => a.kind === "Business")) unlock("biz_1", "First Venture");
  if (ownList.filter((a) => a.kind === "Business").length >= 5) unlock("biz_5", "Commercial Magnate");
  if (ownList.filter((a) => a.kind === "Business").length >= 10) unlock("biz_10", "Ten Businesses");
  if (ownList.some((a) => a.kind === "Property")) unlock("prop_1", "Property Owner");
  if (ownList.some((a) => a.tier === "luxury" && a.kind === "Property")) unlock("prop_lux", "Luxury Estate");
  if (ownList.some((a) => a.kind === "Vehicle")) unlock("veh_1", "First Wheels");
  if (ownList.some((a) => a.category === "Airplanes")) unlock("veh_air", "Private Aviation");
  if (p.sim) unlock("sim_1", "Empire Connected");
  if ((p.stats?.taxPaidTotal || 0) > 0) unlock("tax_1", "Compliant Taxpayer");
  if (Object.values(p.hold || {}).some((h) => h.qty > 0)) unlock("mkt_1", "Market Investor");
}

function worth(p, q) {
  return Math.round(
    (p.BC +
      p.bank +
      p.WC * ECONOMY_CONFIG.currencyInBC.WC +
      p.BE * ECONOMY_CONFIG.currencyInBC.BE +
      Object.values(p.own).reduce(
        (n, o) => n + (item(o.id)?.sortBC ?? item(o.id)?.price ?? 0) * 100 - (o.arrears || 0)*4,
        0,
      ) +
      q.reduce(
        (n, a) =>
          n +
          (p.hold[a.id]?.qty || 0) *
            a.quote *
            (ECONOMY_CONFIG.currencyInBC[a.c] || 1),
        0,
      )) /
      100,
  );
}

function hasCallFunds(p, t) {
  if (!p.sim) return false;
  syncSimPackages(p.sim, t);
  return p.sim.ms>0 || p.sim.prepaid>0;
}

function finish(c, t, reason, db = null) {
  c.state = reason;
  c.end = t;
  if (db && c.start && (c.billedMs || 0) > 0 && !c.callLogged) {
    c.callLogged = true;
    const secs = Math.max(1, Math.round(c.billedMs / 1000));
    const pA = db.users?.[c.from];
    const pB = db.users?.[c.to];
    if (pA?.sim) {
      pushSimUsage(
        pA.sim,
        t,
        "Call Connected",
        `To ${pB?.sim?.id || pB?.publicId || c.to} · ${secs}s`,
        c.aCost||0,
        { category: "call",currency:"prepaid",durationSec:secs,peer:c.to },
      );
    }
    if (pB?.sim) {
      pushSimUsage(
        pB.sim,
        t,
        "Call Connected",
        `From ${pA?.sim?.id || pA?.publicId || c.from} · ${secs}s`,
        c.bCost||0,
        { category: "call",currency:"prepaid",durationSec:secs,peer:c.from },
      );
    }
  }
  delete c.offer;
  delete c.answer;
}

function meter(db, c, t) {
  if (c.end) return;
  if (!c.start) {
    if (t - (c.answeredAt||c.t) >= 45000) finish(c, t, c.answer ? "Failed" : "Missed", db);
    return;
  }
  const simA = db.users[c.from]?.sim;
  const simB = db.users[c.to]?.sim;
  if (!simA || !simB) {
    finish(c, c.last || t, "Ended", db);
    return;
  }
  if(t<c.last)return;
  const deadline=Math.min(t,c.pingA+15000,c.pingB+15000);
  const until=Math.min(voiceEnd(simA,c.last,deadline,c,"a"),voiceEnd(simB,c.last,deadline,c,"b"));
  const d=until-c.last;
  for(const sim of [simA,simB]){
    voiceEnd(sim,c.last,until,c,sim===simA?"a":"b",true);
    syncSimPackages(sim,t);
  }
  if (d > 0) {
    c.billedMs = (c.billedMs || 0) + d;
  }
  c.last += d;
  if (until < t || !(simA.ms||simA.prepaid) || !(simB.ms||simB.prepaid))
    finish(c, c.last, "Ended", db);
}

function clean(s, n = 400) {
  check(typeof s === "string" && s.trim() && s.length <= n);
  return s.trim();
}

function generateChallengeSvg(code) {
  // Renders vector glyphs inside subtle geometric framing so DOM doesn't expose raw plain text string directly
  const chars = code.split("");
  const glyphs = chars
    .map((ch, i) => {
      const x = 24 + i * 36 + (i % 2 ? 2 : -1);
      const y = 38 + ((i * 7) % 9) - 4;
      const rot = ((i * 11) % 15) - 7;
      return `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" fill="#ffe299" font-family="monospace" font-weight="800" font-size="26">${ch}</text>`;
    })
    .join("");
  return `<svg viewBox="0 0 250 64" width="250" height="64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Security Verification Code"><rect width="250" height="64" rx="12" fill="#071226" stroke="rgba(245,195,94,0.45)"/><path d="M12 20 Q 120 8 238 24 M16 48 Q 130 56 236 40" stroke="rgba(120,175,255,0.22)" stroke-width="1.5" fill="none"/>${glyphs}</svg>`;
}

function createChallenge(p, t) {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[randomInt(0, alphabet.length)];
  p.security.challenge = {
    id: randomUUID(),
    serverCode: code,
    svg: generateChallengeSvg(code),
    expiresAt: t + ECONOMY_CONFIG.backgroundChallengeTtlMs,
    attempts: 0,
    maxAttempts: ECONOMY_CONFIG.backgroundMaxAttempts,
  };
}

function enforceRateLimit(p, op, t) {
  if (["view", "bgLeave", "bgReturn", "bgVerify", "claimTab", "heartbeat", "securityFlag"].includes(op)) return;
  p.security.rates = (p.security.rates || []).filter(
    (ts) => t - ts < ECONOMY_CONFIG.rateLimitWindowMs,
  );
  if (p.security.rates.length >= ECONOMY_CONFIG.rateLimitMaxActions) {
    auditLog(p, t, "RATE_LIMIT", `Blocked burst on ${op}`);
    throw Error("Rate limit exceeded. Slow down and try again.");
  }
  p.security.rates.push(t);
}

const FROZEN_BLOCKED_OPS = new Set([
  "buy",
  "upgrade",
  "trade",
  "sellVehicle","prepareSale","sellAsset","repairBusiness",
  "repairVehicle",
  "repairProperty",
  "transfer",
  "simLoad",
  "cardBuy","listAd","buyAd","insure","hire","invitePartner","acceptPartner","bid",
  "useData",
  "customSim",
  "deposit",
  "pause",
  "lease",
]);

function displayName(value) {
  return String(value ?? "").normalize("NFKC").trim().replace(/ +/g, " ");
}
function nameKey(value) {
  return displayName(value).toUpperCase().toLowerCase();
}
function nameTaken(db, uid, value) {
  const key = nameKey(value);
  return [db.directoryForNames, db.users].some(players =>
    Object.values(players || {}).some(other => other.uid !== uid && nameKey(other.name) === key));
}

export const SUPPORT_ID="629315151";
export function execute(db, uid, x, t = Date.now(), verified = true) {
  check(/^[\w-]{8,100}$/.test(uid) && !Object.hasOwn(Object.prototype, uid));
  db.users ??= {};
  db.calls ??= {};
  db.messages ??= {};
  let p = (db.users[uid] ??= player(uid, t, db));
  // Keep existing custom names. Only generated or conflicting legacy names need setup.
  if (p.namePending == null)
    p.namePending = !p.name || p.name === "Founder " + String(p.publicId || "").slice(-4) || nameTaken(db,uid,p.name);
  // Normalization clears expired allowances. Bill in-flight calls before that happens.
  for(const current of Object.values(db.calls)){
    if(!current.end && (current.from===uid || current.to===uid || current.from===x.to || current.to===x.to))
      meter(db,current,t);
  }
  normalize(p, db, t);
  if (p.sim) ensureRareOfferRolls(p.sim, t);
  let q = quotes(t);
  if(p.tradeDay!==Math.floor(t/day)){p.tradeDay=Math.floor(t/day);p.tradeVolume=0;}

  if(p.day !== undefined && p.day !== Math.floor(t/day)){p.day=Math.floor(t/day);p.used=0;}
  let { op, id, ref, c, qty, to } = x;

  if (to !== undefined && op !== "exchange") {
    check(
      typeof to === "string" && /^[a-zA-Z0-9_-]{8,100}$/.test(to),
      "Invalid player",
    );
    if (!Object.hasOwn(db.users, to) && /^\d{9}$/.test(to)) {
      const hit = Object.values(db.users).find((u) => {
        normalize(u, db, t);
        return u.publicId === to || u.sim?.id === to;
      });
      if (hit) to = hit.uid;
    }
  }
  if (ref !== undefined)
    check(
      typeof ref === "string" && /^[a-zA-Z0-9_-]{1,150}$/.test(ref),
      "Invalid reference",
    );

  // One Active Game Tab Lock (Phase 13)
  let tabConflict = false;
  if (x.tabId && typeof x.tabId === "string" && x.tabId.length <= 64) {
    const lock = p.security.tabLock;
    const isFreshOther =
      lock &&
      lock.tabId !== x.tabId &&
      t - lock.heartbeatAt < ECONOMY_CONFIG.tabHeartbeatTtlMs;
    if (op === "claimTab" && x.force) {
      p.security.tabLock = { tabId: x.tabId, acquiredAt: t, heartbeatAt: t };
      auditLog(p, t, "TAB_TAKEOVER", "Active session moved to current tab");
    } else if (isFreshOther) {
      tabConflict = true;
      if (op !== "view" && op !== "logout") {
        throw Error(
          "Another active game tab holds the session. Return to your original tab or take over this session.",
        );
      }
    } else if (!lock || lock.tabId !== x.tabId || t-lock.heartbeatAt >= 10000 || op !== "view") {
      p.security.tabLock = {
        tabId: x.tabId,
        acquiredAt: lock?.tabId === x.tabId ? lock.acquiredAt : t,
        heartbeatAt: t,
      };
    }
  }

  // Background Inactivity Detection (Phase 12)
  if (op === "bgReturn" || op === "view") {
    if (
      p.security.awaySince &&
      t - p.security.awaySince >= ECONOMY_CONFIG.backgroundAwayThresholdMs &&
      !p.security.challenge
    ) {
      createChallenge(p, t);
    }
  }

  // A visible reload may arrive without a visibilitychange event.
  if (op === "view" && x.foreground === true && !tabConflict && !p.security.challenge)
    p.security.awaySince = 0;
  if (p.security.challenge && t > p.security.challenge.expiresAt && op === "view") createChallenge(p,t);
  const mine = (m) => m.from === uid || m.to === uid;
  let calls = Object.values(db.calls);

  // High bidders have already funded their bid including tax. Outbid players are refunded atomically.
  if(p.bid && p.bid.until<=t && !tabConflict){
    const b=p.bid, prize=item(b.ref);
    check(prize && !p.own[b.ref],"Auction settlement conflict");
    p.own[b.ref]={id:b.ref,t:b.until,last:b.until,level:1,receipt:b.receipt,taxAt:b.until+day,
      paidPrice:b.amount,paidCurrency:"BE",edition:b.period,uncollected:0,condition:100};
    if(p.log[b.receipt])Object.assign(p.log[b.receipt],{label:"Auction won · "+prize.name,fee:b.tax,taxCents:b.tax,isTaxReceipt:true,auctionWon:true});
    recordTax(p,"BE",b.tax);
    notify(p,"win"+b.period,t,"Auction won · "+prize.name,prize.rent?2:4);
    delete p.bid;
  }
  p.opening={BC:p.BC,WC:p.WC,BE:p.BE,bank:p.bank,assets:Object.keys(p.own).length,value:worth(p,q)};
  begin(p,t,journal);
  if(!tabConflict){
    settle(p,t);
    p.activeAt=(x.foreground===false||op==="bgLeave"||op==="logout"||p.security.challenge||(p.security.awaySince&&op!=="bgReturn"))?0:t;
  }

  db.listings??={};
  const eventState=campaign(db,p,t,x,tabConflict);
  let a = item(ref),
    o = a && p.own[ref],
    r = Object.hasOwn(db.users, to) ? db.users[to] : null;
  if (r) normalize(r, db, t);

  let peer = () => {
    check(r && r !== p, "Unknown recipient");
    check(!p.blocked[to] && !r.blocked[uid], "Contact blocked");
  };
  function amount() {
    check(
      Number.isSafeInteger(qty) && qty > 0 && qty <= 1e8,
      "Invalid quantity",
    );
    return qty;
  }

  let validatedRecipient = null;
  if (op === "lookupRecipient") {
    peer();
    validatedRecipient = {
      uid: r.uid,
      publicId: r.publicId,
      name: r.name,
      simId: r.sim?.id || "",
      destination: "BC Bank Account",
    };
  }

  if (!["view", "heartbeat", "lookupRecipient"].includes(op)) {
    check(typeof id === "string" && /^[a-f0-9-]{36}$/.test(id));
    if (!Object.hasOwn(p.seen,id)) {
      enforceRateLimit(p, op, t);
      // Only durable commands need a replay record. Presence checks do not grow the save.
      if (!["bgLeave","bgReturn","securityFlag","claimTab","read","ping","connected"].includes(op)) p.seen[id] = t;

      // Require completion of active background verification challenge before gameplay mutations
      if (
        p.security.challenge &&
        !["end", "bgVerify", "bgLeave", "bgReturn", "claimTab", "securityFlag"].includes(op)
      ) {
        if (t > p.security.challenge.expiresAt) {
          createChallenge(p, t);
        }
        throw Error(
          "Background verification required. Enter the verification code to resume.",
        );
      }

      // Freeze policy enforcement (Phase 8)
      if (p.tax.frozen && FROZEN_BLOCKED_OPS.has(op)) {
        throw Error(
          "Account frozen due to unpaid taxes (7+ days overdue). Pay outstanding taxes in EMPIRE PAY to reactivate.",
        );
      }

      if(["listAd","buyAd","cardBuy","cardEquip","contact"].includes(op))
        check(onData(p.sim,t),"Connect mobile data first");
      const post = (label, c, d, f = 0, extra = {}) =>
        journal(p, id, t, label, c, d, a ? ref : "", f, extra);

      if(o?.listing&&["hire","insure","sellVehicle","sellAsset","upgrade","repairVehicle","repairProperty","repairBusiness"].includes(op))throw Error("Cancel the listing first");
      function confirmSale(kind){
        const offer=p.saleOffer;
        check(offer && offer.kind===kind && offer.ref===ref && x.offer===offer.id,"Review the sale again");
        check(t>=offer.ready,"Wait five seconds before confirming");
        check(t<=offer.expires,"Sale expired. Review again");
        if(kind==="market"){
          check(offer.qty===x.qty && offer.quote===x.quote && offer.held===p.hold[ref]?.qty,"Position changed. Review again");
        }else{
          check(offer.receipt===o?.receipt && offer.net===resale(a,o)?.net &&
            offer.reserve===(o.uncollected||0) && offer.debt===(o.arrears||0),"Asset changed. Review again");
        }
        delete p.saleOffer;
      }
      switch (op) {
        case "insure":
        case "hire":{
          check(o&&a&&(op==="hire"?a.driver:(a.rent||a.kind==="Vehicle")),"Ineligible asset");
          const plan=service(a,o,op);
          check(!(o[plan.field]?.end>t),"Contract is already active");
          post(plan.title+" · "+a.name,plan.c,-plan.total,plan.tax,{baseCents:plan.base,taxCents:plan.tax,isTaxReceipt:true});
          o[plan.field]={start:t,end:t+plan.days*day};
          break;
        }
        case "invitePartner":{
          peer();
          check(verified&&!p.company&&!r.company&&r.loginType!=="guest","Two independent Google players required");
          check(!r.invite||r.invite.end<=t,"Player already has an invitation");
          check(!p.invitedAt||t-p.invitedAt>=60000,"Wait a minute before inviting again");
          check(Object.keys(p.own).some(k=>item(k)?.driver),"Own a business first");
          check(typeof x.companyName==="string"&&/^[\p{L}\p{N} _-]{3,24}$/u.test(x.companyName.trim()),"Choose a 3–24 character company name");
          p.invitedAt=t;
          r.invite={uid,name:p.name,brand:x.companyName.trim(),end:t+day,id};
          notify(r,id,t,p.name+" invited you to "+r.invite.brand,0);
          break;
        }
        case "declinePartner":delete p.invite;break;
        case "acceptPartner":{
          peer();
          const invite=p.invite;
          check(verified&&invite&&invite.uid===to&&invite.id===x.invite&&invite.end>t&&!p.company&&!r.company&&!r.tax.frozen,"Invitation unavailable");
          check(Object.keys(p.own).some(k=>item(k)?.driver)&&Object.keys(r.own).some(k=>item(k)?.driver),"Both founders must own a business");
          p.company={uid:to,name:r.name,brand:invite.brand,start:t};
          r.company={uid,name:p.name,brand:invite.brand,start:t};
          delete p.invite;delete r.invite;
          notify(r,id,t,p.name+" joined "+invite.brand,0);
          break;
        }
        case "leaveCompany":{
          check(r&&p.company?.uid===to&&r.company?.uid===uid,"No active company");
          settle(r,t);r.activeAt=0;
          delete p.company;delete r.company;
          notify(r,id,t,"Partnership closed · your assets are safe",0);
          break;
        }
        case "bid":{
          const lot=auctionAt(t,db.auction,uid);
          check(verified&&prestige(p).score>=10,"Google account and 10 reputation required");
          check(lot.period===x.period&&ref===lot.ref&&!o&&!lot.leading&&!p.bid,"Lot changed or already owned");
          check(amount()>=lot.minimum&&qty<=1000000,"Bid below current minimum or outside range");
          const tax=bidTax(qty),total=qty*100+tax;
          post("Auction reserve · "+a.name,"BE",-total,0,{baseCents:qty*100,auction:true});
          if(lot.amount){
            const rival=db.users[db.auction.uid],b=rival?.bid;
            check(b&&b.period===lot.period&&b.amount===lot.amount,"Refresh auction");
            journal(rival,"refund"+b.receipt,t,"Outbid · "+a.name,"BE",b.total,ref);
            delete rival.bid;
            notify(rival,id,t,"You were outbid · full reserve returned",0);
          }
          p.bid={period:lot.period,until:lot.until,ref,amount:qty,tax,total,receipt:id};
          db.auction={period:lot.period,uid,amount:qty};
          break;
        }
        case "launchCashback":{
          check(!db.promotion?.locked&&(!db.promotion||t>=db.promotion.start+3*dayMs),"This campaign is already scheduled or used.");
          check(typeof x.eventKey==="string" && x.eventKey.length===8 &&
            createHash("sha256").update(x.eventKey).digest("hex")==="ef28e97f7efddf62ef44e9693d702675ad5fc099cec6fdc289b44de5eabae4c0","Invalid event code");
          const start=x.start===0?t:x.start;
          check(Number.isSafeInteger(start)&&start>=t&&start<=8640000000000000-3*dayMs,"Select a valid future Pakistan time.");
          db.promotion={start,locked:true};
          campaign(db,p,t,x,false);
          break;
        }
        case "cashback":{
          const c=p.cashback;
          check(eventState&&x.start===c.start&&x.day===c.day&&!c.claimed&&c.ms>=needMs,"Reward unavailable");
          const [currency,value]=rewards[c.day];
          post("Cashback · Day "+(c.day+1),currency,value*100);
          c.claimed=true;
          break;
        }
        case "cardBuy":
        case "cardEquip":{
          const card=cards.find(v=>v.id===ref);
          check(card,"Unknown card");
          p.cards??={};
          if(op==="cardBuy"){
            check(!p.cards[ref],"Already owned");
            post(card.name+" card",card.c,-card.price*100);
            p.cards[ref]={t,receipt:id};
          }
          check(p.cards[ref],"Card not owned");
          p.activeCard=ref;
          p.cardSince=t;
          break;
        }
        case "cancelAd":{
          const ad=db.listings[x.listing];
          check(ad&&ad.owner===uid&&ad.ref===ref,"Listing unavailable");
          delete db.listings[x.listing];
          delete o.listing;
          notify(p,id,t,"Cancelled · "+a.name,5);
          break;
        }
        case "listAd":{
          check(verified,"Google sign-in required");
          check(a&&o&&activeItem(ref)&&resale(a,o)&&o.paidCurrency===a.c&&!o.end&&!o.arrears,"Asset unavailable for resale");
          check(!o.listing||o.listing===x.listing,"Already listed");
          check(!o.traded,"Secondary purchases cannot be relisted");
          check(o.listing||Object.values(db.listings).filter(l=>l.owner===uid).length<3,"Three active listings maximum");
          const [min,max]=listingRange(a,o);
          check(amount()>=min&&qty<=max,"Price out of range");
          check(p.saleOffer?.id===x.offer&&p.saleOffer.ask===qty,"Review the listing again");
          confirmSale("asset");
          if(o.listing)delete db.listings[o.listing];
          check(Object.keys(db.listings).length<500,"Marketplace full");
          const key=randomUUID();
          db.listings[key]={key,owner:uid,ref,qty,c:a.c,t,receipt:o.receipt,condition:o.condition,floor:Math.max(50,Math.floor(o.condition/10)*10),level:o.level};
          o.listing=key;
          post("Listed · "+a.name,a.c,0);
          break;
        }
        case "buyAd":{
          peer();
          const ad=db.listings[x.listing],held=r.own[ref];
          check(verified&&!r.tax.frozen&&ad&&ad.owner===to&&ad.key===x.listing&&ad.ref===ref&&ad.qty===qty&&ad.c===a?.c&&held?.listing===ad.key&&held.receipt===ad.receipt&&!o&&!held.end&&!held.traded,"Listing changed or unavailable");
          settle(r,t);
          r.activeAt=0;
          check(!r.tax.frozen&&!held.arrears&&resale(a,held)&&held.condition>=ad.floor,"Seller must refresh this listing");
          const [minimum,maximum]=listingRange(a,held);
          check(amount()>=minimum&&qty<=maximum&&held.paidCurrency===a.c,"Seller must refresh this listing");
          const price=qty*100,fee=marketFee(price);
          post("Marketplace purchase · "+a.name,a.c,-price,0,{baseCents:price,marketBuy:true,taxCents:0});
          const sid="deal"+ad.key;
          journal(r,sid,t,"Marketplace sale · "+a.name,a.c,price-fee,ref,fee,{marketSale:true,isTaxReceipt:true,taxCents:fee,baseCents:price,taxRate:.025});
          if(held.uncollected){
            journal(r,sid+"net",t,"Final operating balance · "+a.name,"WC",held.uncollected,ref);
            r.earned+=held.uncollected*ECONOMY_CONFIG.currencyInBC.WC;
            r.stats[a.driver?"collectedProfit":"collectedRent"]+=held.uncollected;
          }
          p.own[ref]={id:ref,t,last:t,taxAt:held.taxAt,level:held.level,condition:held.condition,receipt:id,paidCurrency:a.c,paidPrice:qty,traded:true,uncollected:0,...(a.c==="WC"&&(a.driver||a.rent)?{rewardAt:t+day}:{})};
          delete r.own[ref];delete db.listings[ad.key];
          notify(r,sid,t,"Sold · "+a.name,5);
          notify(p,id,t,"Purchased · "+a.name,5);
          break;
        }
        case "claimGoal":{
          check(Object.hasOwn(tasks,ref)&&p.daily.done[ref]&&!p.daily.claimed[ref]&&x.day===p.daily.day,"Goal unavailable");
          p.daily.claimed[ref]=t;
          if(ref==="collect")journal(p,id,t,"Daily collection bonus","BC",12500);
          p.badges??={};
          p.badges[ref]=(p.badges[ref]||0)+1;
          break;
        }
        case "readAlerts":
          for(const note of p.alerts||[])note.read=true;
          break;
        case "prepareSale":{
          const offer={id:randomUUID(),ref,ask:x.ask??null,ready:t+ECONOMY_CONFIG.saleDelayMs,expires:t+ECONOMY_CONFIG.saleExpiryMs};
          if(a){
            check(o&&!a.legacy&&["Business","Property","Vehicle"].includes(a.kind),"Asset unavailable");
            check(!o.end,"Complete the upgrade first");
            const value=resale(a,o);
            check(value,"BE assets cannot be sold");
            Object.assign(offer,{kind:"asset",receipt:o.receipt,net:value.net,reserve:o.uncollected||0,debt:o.arrears||0});
          }else{
            const m=q.find(s=>s.id===ref);
            check(m&&m.quote===x.quote,"Quote changed. Review again");
            check(amount()<=(p.hold[ref]?.qty||0),"Invalid sale");
            Object.assign(offer,{kind:"market",qty:x.qty,quote:m.quote,held:p.hold[ref].qty});
          }
          p.saleOffer=offer;
          break;
        }
        case "bgLeave": {
          if (!p.security.awaySince) p.security.awaySince = t;
          break;
        }
        case "bgReturn": {
          if (
            p.security.awaySince &&
            t - p.security.awaySince >= ECONOMY_CONFIG.backgroundAwayThresholdMs &&
            !p.security.challenge
          ) {
            createChallenge(p, t);
          } else {
            p.security.awaySince = 0;
          }
          break;
        }
        case "bgVerify": {
          const ch = p.security.challenge;
          check(ch, "No active verification challenge");
          if (t > ch.expiresAt) {
            createChallenge(p, t);
            throw Object.assign(Error("Verification code expired. A fresh code was generated."),{challengeChanged:true});
          }
          const guess = String(x.code || "").trim().toUpperCase();
          if (guess !== ch.serverCode) {
            ch.attempts = (ch.attempts || 0) + 1;
            auditLog(p, t, "BG_VERIFY_FAIL", `Attempt ${ch.attempts}/${ch.maxAttempts}`);
            if (ch.attempts >= ch.maxAttempts) {
              createChallenge(p, t);
              throw Object.assign(Error("Too many incorrect verification attempts. Code rotated."),{challengeChanged:true});
            }
            throw Object.assign(Error("Incorrect verification code. Check and try again."),{challengeChanged:true});
          }
          p.activeAt=t;
          p.security.challenge = null;
          p.security.awaySince = 0;
          auditLog(p, t, "BG_VERIFY_OK", "Session resumed");
          break;
        }
        case "claimTab": {
          check(x.tabId && typeof x.tabId === "string", "Invalid tab identifier");
          p.security.tabLock = { tabId: x.tabId, acquiredAt: t, heartbeatAt: t };
          break;
        }
        case "securityFlag": {
          p.security.warnings = (p.security.warnings || 0) + 1;
          auditLog(p, t, "CLIENT_SECURITY_WARNING", clean(x.text || "DevTools shortcut", 120));
          break;
        }
        case "buy": {
          const buyItem = activeItem(ref);
          check(buyItem && !p.own[ref] && p.bid?.ref!==ref, "Already owned or unavailable");
          a = buyItem;
          const cur = a.c || "BC";
          const taxInfo = getPurchaseTaxRate(a);
          const baseCents = a.price * 100;
          const taxCents = Math.round(baseCents * taxInfo.rate);
          const totalCents = baseCents + taxCents;

          if (a.kind === "SIM") {
            if (p.sim) {
              check(
                Number(ref.slice(1)) > Number(p.sim.type.slice(1)),
                "Already own this SIM or higher tier",
              );
            }
            const customNum =
              x.simNumber !== undefined ? String(x.simNumber).trim() : "";
            if (customNum) {
              check(
                ref !== "S0",
                "Basic SIM only assigns a random 9-digit number",
              );
              check(/^\d{9}$/.test(customNum), "Enter a valid 9-digit SIM number");
              check(
                p.sim?.id !== customNum && !simExists(db, customNum, uid),
                "SIM number already taken",
              );
              const feeCents = CUSTOM_SIM_FEE_WC * 100;
              const feeTaxCents = Math.round(feeCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
              const neededWc =
                (cur === "WC" ? totalCents : 0) + feeCents + feeTaxCents;
              check(p.WC >= neededWc, "Insufficient WC");
            }
            check(p[cur] >= totalCents, "Insufficient " + cur);
            post(a.name, cur, -totalCents, taxCents, {
              baseCents,
              taxRate: taxInfo.rate,
              taxCents,
              isTaxReceipt: true,
              taxType: "Normal Purchase Tax (2.5%)",
            });


            if (customNum) {
              const feeCents = CUSTOM_SIM_FEE_WC * 100;
              const feeTax = Math.round(feeCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
              journal(
                p,
                id + "n",
                t,
                "Custom SIM Number",
                "WC",
                -(feeCents + feeTax),
                ref,
                feeTax,
                {
                  simNumber: customNum,
                  baseCents: feeCents,
                  taxRate: ECONOMY_CONFIG.normalPurchaseTaxRate,
                  taxCents: feeTax,
                  isTaxReceipt: true,
                },
              );
            }
            const nextSimId =
              customNum ||
              p.sim?.id ||
              uniqueNineDigit(db, uid + ":sim:" + id, "3", simExists, uid);
            p.sim = {
              id: nextSimId,
              owner: p.publicId,
              type: ref,
              prepaid:p.sim?.prepaid||0,
              balanceSave:!!p.sim?.balanceSave,dataUntil:p.sim?.dataUntil||0,dataSource:p.sim?.dataSource||"prepaid",
              balance: p.sim?.balance || 0,
              ms: p.sim?.ms || 0,
              sms: p.sim?.sms || 0,
              dataMb: p.sim?.dataMb || 0,
              expiry: p.sim?.expiry || 0,
              packages: p.sim?.packages || [],
              dailyTransfer: p.sim?.dailyTransfer || {
                dayEpoch: Math.floor(t / day),
                count: 0,
                amount: 0,
              },
              offerRolls: p.sim?.offerRolls || {},
              usage: p.sim?.usage || [],
              ...(p.sim?.pack ? { pack: p.sim.pack } : {}),
              ...(p.sim?.freeDay !== undefined ? { freeDay: p.sim.freeDay } : {}),
            };
            ensureRareOfferRolls(p.sim, t);
            syncSimPackages(p.sim, t);
            pushSimUsage(p.sim, t, "SIM Activated", `${a.name} (${nextSimId})`, 0, {
              category: "sim_activate",
            });
          } else if (a.sim) {
            check(
              p.sim && (a.sim === "ALL" || p.sim.type === a.sim),
              "Install a SIM before purchasing a package",
            );
            const schedule = getOfferSchedule(t);
            ensureRareOfferRolls(p.sim, t);
            if (a.isRotating) {
              const activeRotIds = [
                schedule.dailyRotating.id,
                schedule.weeklyRotating.id,
                schedule.monthlyRotating.id,
              ];
              check(
                activeRotIds.includes(a.id),
                "Rotating offer is not active in the current cycle",
              );
            }
            if (a.isRare) {
              if (a.id === RARE_BC_OFFERS.Weekly.id) {
                check(
                  p.sim.offerRolls?.weeklyEpoch === schedule.weekEpoch &&
                    p.sim.offerRolls.weeklyWon &&
                    !p.sim.offerRolls.weeklyClaimed,
                  "Rare Weekly BC offer is not unlocked for your account",
                );
              } else if (a.id === RARE_BC_OFFERS.Monthly.id) {
                check(
                  p.sim.offerRolls?.monthlyEpoch === schedule.monthEpoch &&
                    p.sim.offerRolls.monthlyWon &&
                    !p.sim.offerRolls.monthlyClaimed,
                  "Rare Monthly BC offer is not unlocked for your account",
                );
              } else {
                throw Error("Unknown rare offer");
              }
            }
            syncSimPackages(p.sim, t);
            const activePackages = getActiveSimPackages(p.sim, t);
            check(
              activePackages.length < 12,
              "Maximum concurrent active SIM packages reached",
            );
            const simTaxRate = ECONOMY_CONFIG.simPackagePurchaseTaxRate;
            const packTaxCents = Math.round(baseCents * simTaxRate);
            const packTotalCents = baseCents + packTaxCents;
            if(x.prepaid===true){
              check(cur==="BC"&&(p.sim.prepaid||0)>=packTotalCents,"Insufficient prepaid balance");
              p.sim.prepaid-=packTotalCents;
              post(a.name+" · prepaid",cur,0,packTaxCents,{baseCents,prepaidDebit:packTotalCents,taxCents:packTaxCents,isTaxReceipt:true});
            }else post(a.name, cur, -packTotalCents, packTaxCents, {
              baseCents,
              taxRate: simTaxRate,
              taxCents: packTaxCents,
              isTaxReceipt: true,
              taxType: "SIM Package Tax (2.5%)",
            });


            if (a.id === RARE_BC_OFFERS.Weekly.id) {
              p.sim.offerRolls.weeklyClaimed = true;
            } else if (a.id === RARE_BC_OFFERS.Monthly.id) {
              p.sim.offerRolls.monthlyClaimed = true;
            }

            p.sim.packages.push({
              uid: id,
              id: a.id,
              name: a.name,
              period: a.period,
              currency: cur,
              baseCents,
              taxCents: packTaxCents,
              totalCents: packTotalCents,
              activatedAt: t,
              expiresAt: t + a.days * day,
              ms: (a.minutes || 0) * min,
              totalMs: (a.minutes || 0) * min,
              sms: a.sms || 0,
              totalSms: a.sms || 0,
              dataMb: a.dataMb || 0,
              totalDataMb: a.dataMb || 0,
              transfersPerDay: a.transfersPerDay || 0,
              maxPerTransfer: a.maxPerTransfer || 0,
              dailyAmount: a.dailyAmount || 0,
              isRotating: !!a.isRotating,
              isRare: !!a.isRare,
              expiredLogged: false,
            });
            syncSimPackages(p.sim, t);
            pushSimUsage(
              p.sim,
              t,
              "Package Purchased",
              `${a.name} (${a.days}d · ${a.dataMb} MB · ${a.minutes}m · ${a.sms} SMS)`,
              packTotalCents,
              {
                category: "pack_buy",
                currency: x.prepaid===true?"prepaid":cur,
                baseCents,
                taxCents: packTaxCents,
                packageId: a.id,
                packageUid: id,
              },
            );
          } else {
            post(a.name, cur, -totalCents, taxCents, {
              baseCents,
              taxRate: taxInfo.rate,
              taxCents,
              isTaxReceipt: true,
              taxType: `${a.kind} Asset Tax (${Math.round(taxInfo.rate * 100)}%)`,
            });

            p.own[ref] = {
              id: ref,
              t,
              last: t,
              level: 1,
              receipt: id,
              taxAt:t+day,paidCurrency:cur,paidPrice:a.price,
              ...(cur==="WC" && (a.driver||a.rent) ? {rewardAt:t+day}:{}),
              uncollected: 0,
              condition: 100,
            };
          }
          break;
        }
        case "simTransfer":throw Error("SIM transfers removed. Use Empire Pay.");
        case "simLoad":{
          check(p.sim,"Install a SIM first");
          const v=amount();
          check(v>=100&&v<=100000,"Load 100 to 100,000 BC");
          const tax=Math.round(v*2.5),credit=v*100-tax;
          post("Prepaid recharge","BC",-v*100,tax,{baseCents:v*100,taxCents:tax,taxRate:.025,isTaxReceipt:true,prepaidCredit:credit});
          check(Number.isSafeInteger((p.sim.prepaid||0)+credit),"Prepaid limit reached");
          p.sim.prepaid=(p.sim.prepaid||0)+credit;
          pushSimUsage(p.sim,t,"Prepaid recharge","+"+credit/100+" prepaid",v*100,{category:"sim_load",currency:"BC",txId:id});
          break;
        }
        case "balanceSave":{
          check(p.sim && typeof x.enabled==="boolean","Select a valid SIM setting");
          p.sim.balanceSave=x.enabled;
          break;
        }
        case "connectData":{
          check(p.sim,"Install a SIM first");
          if(onData(p.sim,t))break;
          const plan=networks[p.sim.type];
          const included=p.sim.dataMb>=1;
          check(included || !p.sim.balanceSave,"Balance Save is on. Use a data package.");
          const bundle=included && getActiveSimPackages(p.sim,t).find(pk=>pk.dataMb>0);
          const until=included?Math.min(bundle.expiresAt,t+plan.minutes*min):t+min;
          const minutes=(until-t)/min;
          const cost=included?0:rates.internetMinute*minutes;
          if(x.autoData===true){
            check(x.foreground===true && !p.security.awaySince,"Resume the game to use mobile data.");
          }else check(cost===x.cost,"Data price changed. Check your SIM.");
          if(cost)debitPrepaid(p.sim,cost);
          else consumeDataMb(p.sim,1,t);
          p.sim.dataSource=included?"package":"prepaid";
          p.sim.dataUntil=until;
          pushSimUsage(p.sim,t,"Mobile internet",plan.name+" · "+(minutes<1?Math.ceil(minutes*60)+" sec":Number(minutes.toFixed(2))+" min")+(included?" · 1 MB included":" · 5 BC/min"),cost,{currency:"prepaid",category:"data",mb:included?1:0,minutes});
          break;
        }
        case "useData": {
          check(p.sim, "Install a SIM first");
          const mb = amount();
          check(
            mb >= ECONOMY_CONFIG.simTariffs.dataSessionMbMin &&
              mb <= ECONOMY_CONFIG.simTariffs.dataSessionMbMax,
            `Data session must be between ${ECONOMY_CONFIG.simTariffs.dataSessionMbMin} and ${ECONOMY_CONFIG.simTariffs.dataSessionMbMax} MB`,
          );
          const service = x.text ? clean(x.text, 48) : "Empire Data Session";
          consumeDataMb(p.sim, mb, t);
          pushSimUsage(
            p.sim,
            t,
            "Data Usage",
            `${service} · ${mb.toLocaleString()} MB consumed`,
            0,
            { category: "data", mb, service },
          );
          break;
        }
        case "customSim": {
          check(p.sim, "Install a SIM first");
          check(
            p.sim.type !== "S0",
            "Basic SIM uses a random number only. Upgrade to Premium or Executive SIM for a custom number.",
          );
          const customNum = String(x.simNumber ?? x.ref ?? "").trim();
          check(/^\d{9}$/.test(customNum), "Enter a valid 9-digit SIM number");
          check(p.sim.id !== customNum, "You already own this SIM number");
          check(!simExists(db, customNum, uid), "SIM number already taken");
          const baseCents = CUSTOM_SIM_FEE_WC * 100;
          const taxCents = Math.round(baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
          journal(
            p,
            id,
            t,
            "Custom SIM Number",
            "WC",
            -(baseCents + taxCents),
            p.sim.type,
            taxCents,
            {
              simNumber: customNum,
              baseCents,
              taxRate: ECONOMY_CONFIG.normalPurchaseTaxRate,
              taxCents,
              isTaxReceipt: true,
            },
          );
          p.sim.id = customNum;
          pushSimUsage(p.sim, t, "Custom Number", customNum, baseCents + taxCents, {
            category: "sim_activate",
          });
          break;
        }
        case "claimFreePack": {
          check(
            p.sim?.type === "S2",
            "Executive SIM (3rd SIM) required for daily free package",
          );
          syncSimPackages(p.sim, t);
          const today = Math.floor(t / day);
          check(
            p.sim.freeDay !== today,
            "Daily free package already claimed today",
          );
          check(
            !getActiveSimPackages(p.sim, t).some((pk) => pk.id === FREE_EXEC_PACK.id),
            "Complimentary pack is already active",
          );
          p.sim.freeDay = today;
          p.sim.packages.push({
            uid: id,
            id: FREE_EXEC_PACK.id,
            name: FREE_EXEC_PACK.name,
            period: FREE_EXEC_PACK.period,
            currency: "BC",
            baseCents: 0,
            taxCents: 0,
            totalCents: 0,
            activatedAt: t,
            expiresAt: t + FREE_EXEC_PACK.hours * 60 * min,
            ms: FREE_EXEC_PACK.minutes * min,
            totalMs: FREE_EXEC_PACK.minutes * min,
            sms: FREE_EXEC_PACK.sms,
            totalSms: FREE_EXEC_PACK.sms,
            dataMb: FREE_EXEC_PACK.dataMb,
            totalDataMb: FREE_EXEC_PACK.dataMb,
            transfersPerDay: FREE_EXEC_PACK.transfersPerDay,
            maxPerTransfer: FREE_EXEC_PACK.maxPerTransfer,
            dailyAmount: FREE_EXEC_PACK.dailyAmount,
            isRotating: false,
            isRare: false,
            expiredLogged: false,
          });
          syncSimPackages(p.sim, t);
          journal(p, id, t, "Executive SIM · Daily Free Pack", "BC", 0, "S2");
          pushSimUsage(
            p.sim,
            t,
            "Package Purchased",
            `${FREE_EXEC_PACK.name} (${FREE_EXEC_PACK.dataMb} MB / ${FREE_EXEC_PACK.minutes}m / ${FREE_EXEC_PACK.sms} SMS)`,
            0,
            { category: "pack_buy", packageId: FREE_EXEC_PACK.id, packageUid: id },
          );
          break;
        }
        case "upgrade": {
          check(
            a?.driver && o && !o.end && o.level < 10 && o.level === x.level,
            "Upgrade unavailable",
          );
          let u = upgrade(a, o.level);
          const baseCents = u.price * 100;
          const taxCents = Math.round(baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
          post("Upgrade " + a.name + " → L" + (o.level + 1), u.c, -(baseCents + taxCents), taxCents, {
            baseCents,
            taxRate: ECONOMY_CONFIG.normalPurchaseTaxRate,
            taxCents,
            isTaxReceipt: true,
          });
          o.end = t + u.minutes * min;
          break;
        }
        case "pause":
          check(a?.driver && o);
          if (o.paused) o.last = t;
          o.onlineMs=0;
          o.paused = !o.paused;
          break;
        case "collectProfit": {
          const targets =
            ref && ref !== "all"
              ? (() => {
                  check(a?.driver && o, "Business not owned");
                  return [[ref, a, o]];
                })()
              : Object.entries(p.own)
                  .map(([k, own]) => [k, item(k), own])
                  .filter(([, meta]) => meta?.driver);
          check(targets.length > 0, "No owned businesses");
          let collected = 0;
          for (const [, , own] of targets) {
            const avail = own.uncollected || 0;
            if (avail > 0) {
              own.uncollected = 0;
              own.lastCollected = t;
              collected += avail;
            }
          }
          check(collected > 0, "No business profit ready to collect yet");
          journal(
            p,
            id,
            t,
            targets.length === 1
              ? "Profit Collected · " + targets[0][1].name
              : `Business Profit Collected (${targets.length})`,
            ECONOMY_CONFIG.businessProfitCurrency,
            collected,
            targets.length === 1 ? targets[0][0] : "",
          );
          p.earned += collected*ECONOMY_CONFIG.currencyInBC.WC;
          p.stats.collectedProfit += collected;
          break;
        }
        case "lease": {
          check(a?.rent && o, "Property not owned");
          check(!o.tenant, "Property already occupied");
          const names = ["Ali", "Hina", "Yasir", "Fatima", "Iman", "Zain", "Sana", "Bilal"];
          o.tenant = names[Math.floor(random(p.uid + ref + t) * names.length)];
          o.last = t;
          o.onlineMs=0;
          break;
        }
        case "collectRent": {
          const targets =
            ref && ref !== "all"
              ? (() => {
                  check(a?.rent && o, "Property not owned");
                  return [[ref, a, o]];
                })()
              : Object.entries(p.own)
                  .map(([k, own]) => [k, item(k), own])
                  .filter(([, meta]) => meta?.rent);
          check(targets.length > 0, "No owned properties");
          let collected = 0;
          for (const [, , own] of targets) {
            const avail = own.uncollected || 0;
            if (avail > 0) {
              own.uncollected = 0;
              own.lastCollected = t;
              collected += avail;
            }
          }
          check(
            collected >= 1,
            "No rent ready yet. Rent accrues every 10 minutes while occupied.",
          );
          const rentCur = ECONOMY_CONFIG.rentCurrency;
          journal(
            p,
            id,
            t,
            targets.length === 1
              ? "Rent Collected · " + targets[0][1].name
              : `Property Rent Collected (${targets.length})`,
            rentCur,
            collected,
            targets.length === 1 ? targets[0][0] : "",
          );
          p.earned += collected * (ECONOMY_CONFIG.currencyInBC[rentCur] || 1);
          p.stats.collectedRent += collected;
          break;
        }
        case "repairProperty":
        case "repairBusiness":
        case "repairVehicle": {
          check(o && op==="repair"+a.kind,"Asset not owned");
          check(conditionFactor(o)<1,"Already in mint condition");
          const {base,tax}=maintenance(a,o);
          post("Maintenance · "+a.name,ownershipTerms(a,o).c,-base-tax,tax,{baseCents:base,taxCents:tax,taxRate:ECONOMY_CONFIG.normalPurchaseTaxRate,isTaxReceipt:true});
          o.condition=100;
          break;
        }
        case "sellVehicle":
        case "sellAsset": {
          check(o && a && !o.end && !a.legacy,"Asset not available");
          const value=resale(a,o);
          check(value,"BE assets cannot be sold");
          confirmSale("asset");
          const {net,c:currency,gross,tax}=value;
          const settlement=(o.uncollected||0)-(o.arrears||0);
          check(p.WC+settlement+(currency==="WC"?net:0)>=0,"Cover outstanding WC losses first");
          post("Sale · "+a.name,currency,net,tax,{baseCents:gross,taxCents:tax,taxRate:ECONOMY_CONFIG.normalPurchaseTaxRate,isTaxReceipt:true});
          if(settlement){
            journal(p,id+"income",t,"Final operating balance · "+a.name,"WC",settlement,ref);
            if(settlement>0){
              p.earned+=settlement*4;
              p.stats[a.driver?"collectedProfit":"collectedRent"]+=settlement;
            }
          }
          delete p.own[ref];
          break;
        }
        case "payTax": {
          const target = ["all", "BC", "WC", "BE", "maintenance"].includes(ref)
            ? ref
            : "all";
          let paidAny = 0;
          if (target === "maintenance" || target === "all") {
            const mDue = p.tax.maintenance || 0;
            if (mDue > 0) {
              journal(p, id + "m", t, "Property Maintenance Settlement", "BC", -mDue, "maintenance", 0, {
                isTaxReceipt: true,
              });
              p.tax.maintenance = 0;
              p.tax.paid += mDue;
              p.tax.paidByCur.BC = (p.tax.paidByCur.BC || 0) + mDue;
              p.stats.taxPaidTotal += mDue;
              paidAny += mDue;

            }
          }
          const curs = target === "all" ? CURRENCIES : CURRENCIES.includes(target) ? [target] : [];
          for (const cur of curs) {
            const due = taxTotalForCurrency(p.tax, cur);
            if (due > 0) {
              journal(
                p,
                id + cur,
                t,
                `Empire Ownership Tax (${cur})`,
                cur,
                -due,
                cur,
                0,
                {
                  principal: p.tax.principal[cur] || 0,
                  penalty: p.tax.penalty[cur] || 0,
                  isTaxReceipt: true,
                },
              );
              p.tax.principal[cur] = 0;
              p.tax.penalty[cur] = 0;
              p.tax.paid += due * (ECONOMY_CONFIG.currencyInBC[cur] || 1);
              p.tax.paidByCur[cur] = (p.tax.paidByCur[cur] || 0) + due;
              p.stats.taxPaidTotal += due * (ECONOMY_CONFIG.currencyInBC[cur] || 1);
              paidAny += due;
            }
          }
          check(paidAny > 0, "No matching taxes or maintenance due right now");
          if (totalTaxDebtBCEquiv(p.tax) === 0) {
            p.tax.dueSince = 0;
            p.tax.lastPenaltyDay = 0;
            if (p.tax.frozen) {
              p.tax.frozen = false;
              p.tax.frozenAt = 0;
              auditLog(p, t, "ACCOUNT_UNFROZEN", "All outstanding taxes cleared");
            }
          }
          break;
        }
        case "exchange": {
          const fromCur = x.from ?? "BC";
          const toCur = c ?? x.to ?? "WC";
          check(CURRENCIES.includes(fromCur) && CURRENCIES.includes(toCur), "Invalid currency");
          check(fromCur!=="BE" && toCur!=="BE","BE is earned through WC ownership only");
          check(fromCur==="BC"&&toCur==="WC","Only BC to WC exchange is available");
          if(p.tax.frozen)check(taxTotalForCurrency(p.tax,toCur)>p[toCur] && fxQuote(qty,fromCur).credit<=taxTotalForCurrency(p.tax,toCur)-p[toCur]+400,"Account frozen. Convert only to cover unpaid taxes");
          check(fromCur !== toCur, "Select two different currencies to convert");
          let v = amount();
          const equivBC = v * ECONOMY_CONFIG.currencyInBC[fromCur];
          let today = Math.floor(t / day);
          if (p.day !== today) {
            p.day = today;
            p.used = 0;
          }
          check(
            p.used + equivBC <= ECONOMY_CONFIG.dailyConversionCapBC,
            "Daily conversion limit reached",
          );
          const {debit,tax,credit}=fxQuote(v,fromCur);
          post(`FX Out (${fromCur} → ${toCur})`,fromCur,-debit,tax,{
            conversionPair:`${fromCur}->${toCur}`,taxRate:ECONOMY_CONFIG.conversionTaxRate,
            taxCents:tax,baseCents:debit,isTaxReceipt:true,taxType:"5% deducted before conversion",credit,toCur
          });
          journal(p,id+"w",t,`FX Credit (${fromCur} → ${toCur})`,toCur,credit);
          p.stats.conversions += 1;
          p.used += equivBC;
          break;
        }
        case "deposit":
        case "withdraw": {
          let v = amount() * 100 * (op === "deposit" ? 1 : -1);
          check(Number.isSafeInteger(p.bank + v) && p.bank + v >= 0, "Insufficient deposit");
          post(op === "deposit" ? "Bank Deposit" : "Bank Withdrawal", "BC", -v);
          if(!p.bank && v>0)Object.assign(p.interest,{since:t,eligible:v});
          p.bank += v;
          break;
        }
        case "transfer": {
          peer();
          check(
            verified && ["WC", "BC"].includes(c),
            "Sign in with a Google account to transfer BC or WC",
          );
          let v = amount() * 100;
          const taxRate = getTransferTaxRate(c, qty);
          const taxCents = Math.round(v * taxRate);
          const netCents = v - taxCents;
          check(netCents >= 1, "Transfer amount too small after transfer tax");
          check(
            p.earned >= v * (c === "BC" ? 1 : ECONOMY_CONFIG.currencyInBC.WC),
            "Transfer limit is based on earned operating income",
          );
          check(onData(p.sim,t),"Connect mobile data first");
          const limit=effectiveTransferPolicy(p.sim,t);
          const units=qty*(c==="BC"?1:ECONOMY_CONFIG.currencyInBC.WC);
          check(limit.remainingCount>0,"Daily transfer count limit reached");
          check(units<=limit.maxPerTransfer,"Per-transfer limit exceeded");
          check(units<=limit.remainingAmount,"Daily transfer volume limit exceeded");
          const fee=limit.hasActivePackage?0:rates.transfer;
          if(x.simFee!==undefined)check(x.simFee===fee,"SIM fee changed. Review transfer.");
          debitPrepaid(p.sim,fee);
          p.sim.dailyTransfer.count++;
          p.sim.dailyTransfer.amount+=units;
          pushSimUsage(p.sim,t,"Empire Pay transfer",qty+" "+c+" · "+(limit.remainingCount-1)+" left today",fee,{currency:"prepaid",category:"transfer",txId:id});
          p.earned -= v * (c === "BC" ? 1 : ECONOMY_CONFIG.currencyInBC.WC);
          post("Transfer to " + r.publicId, c, -v, taxCents, {
            simFee:fee,
            baseCents: v,
            taxCents,
            taxRate,
            recipientNet: netCents,
            isTaxReceipt: true,
            taxType: `Cash transfer tax (2.5%)`,
          });
          journal(r, "in" + uid + id, t, "Transfer from " + p.publicId, c, netCents, "", 0, {
            grossSent: v,
            taxDeducted: taxCents,
          });

          p.stats.transfers += 1;
          break;
        }
        case "trade": {
          let m = q.find((s) => s.id === ref);
          check(
            m && m.quote === x.quote,
            "Quote changed. Review the new price.",
          );
          let n = amount(),
            v = n * m.quote,
            buy = x.side === "Buy",
            rate = marketRate(m),
            f = Math.ceil(v * rate),
            h = (p.hold[ref] ??= { qty: 0, basis: 0 });
          check(
            buy || (x.side === "Sell" && n <= h.qty),
            "Invalid sale",
          );
          if(buy){
            const volume=v*ECONOMY_CONFIG.currencyInBC[m.c];
            check(p.tradeVolume+volume<=ECONOMY_CONFIG.dailyMarketCapBC*100,"Daily market purchase limit reached");
            p.tradeVolume+=volume;
          }
          if(!buy)confirmSale("market");
          const sale=buy?null:saleBreakdown(h,n,v-f,m.c);
          if(sale&&m.c==="BC"){
            const carry=(p.fxDust||0)+sale.remainder;
            sale.profitWC+=Math.floor(carry/4);
            p.fxDust=carry%4;
            if(sale.profitWC)journal(p,id+"gain",t,"Crypto gain · "+ref,"WC",sale.profitWC,ref);
          }
          post(x.side + " " + n + " " + ref, m.c, buy ? -v-f : sale.principal, f, {
            realized:sale?v-f-(h.basis-sale.remaining):0,
            profitWC:sale?.profitWC||0,
            ref,
            quantity: n,
            unit: m.quote,
            baseCents: v,
            taxCents: f,
            taxRate: rate,
            isTaxReceipt: true,
          });
          h.basis = buy
            ? h.basis + v + f
            : sale.remaining;
          h.qty += buy ? n : -n;
          p.stats.trades += 1;
          break;
        }
        case "name": {
          check(p.namePending, "Your player name is permanent.");
          check(typeof x.text === "string", "Enter your player name.");
          const next = displayName(x.text);
          check(/^[\p{L}\p{Nd}][\p{L}\p{Nd}\p{M} _-]{2,23}$/u.test(next) &&
            /\p{L}/u.test(next) && !/\p{Default_Ignorable_Code_Point}/u.test(next),
            "Use 3–24 characters, including a letter. Spaces, _ and - are allowed.");
          check(!/^founder \d+$/i.test(next), "Choose a personal name instead of a generated ID.");
          check(!nameTaken(db, uid, next), "Name taken. Try another player name.");
          p.name = next;
          p.namePending = false;
          break;
        }
        case "contact":
          peer();
          p.contacts[to] = true;
          break;
        case "block":
          check(r && r !== p);
          p.blocked[to] = !p.blocked[to];
          for (let b of calls)
            if (!b.end && mine(b) && [b.from, b.to].includes(to))
              finish(b, t, "Ended", db);
          break;
        case "report":
        case "support":
          if (op === "report") check(r && r !== p);
          {
            const owners=Object.values(db.users).filter(u=>String(u.publicId)===SUPPORT_ID);
            check(owners.length===1,"Support unavailable. Please retry later.");
            const owner=owners[0];
            check(!p.lastTicket || t-p.lastTicket>=30000,"Wait 30 seconds before sending another ticket");
            const ticket={t,from:p.publicId,subject:op==="report"?"Player "+r.publicId:clean(x.subject,30),text:clean(x.text)};
            const inbox=owner.supportInbox??=[];
            check(inbox.length<1000,"Support inbox full");
            inbox.unshift(ticket);
            p.lastTicket=t;
            p.tickets[id]={t,subject:ticket.subject,text:"Delivered privately"};
          }
          break;
        case "read":
          peer();
          p.read[to] = t;
          break;
        case "message": {
          peer();
          check(!p.sent || t - p.sent >= 1200, "Please slow down");
          check(p.sim, "Install a SIM card before sending messages");
          const smsFee=consumeSms(p.sim,t);
          pushSimUsage(p.sim, t, "SMS Sent", `To ${r.publicId} (${r.name})`, smsFee, {
            category: "sms",currency:"prepaid",
            peer: r.uid,
          });
          p.sent = t;
          p.stats.smsSent += 1;
          db.messages[uid + id] = { t, from: uid, to, text: clean(x.text) };
          break;
        }
        case "dial": {
          peer();
          check(
            hasCallFunds(p, t) && hasCallFunds(r, t),
            "Both players need a SIM with minutes or prepaid credit",
          );
          check(
            !calls.some(
              (k) => !k.end && (mine(k) || [k.from, k.to].includes(to)),
            ),
            "Busy",
          );
          check(!p.dial || t - p.dial > 5000, "Please wait");
          p.dial = t;
          p.stats.callsMade += 1;
          db.calls[uid + id] = {
            id: uid + id,
            t,
            from: uid,
            to,
            state: "Ringing",
            offer: clean(x.sdp, 18000),
          };
          break;
        }
        case "answer":
        case "connected":
        case "ping":
        case "end": {
          let b = calls.find((k) => k.id === ref && mine(k) && !k.end);
          check(b, "Call unavailable");
          if (op === "end") {
            finish(
              b,
              t,
              b.start ? "Ended" : b.to === uid ? "Rejected" : "Cancelled",
              db,
            );
            break;
          }
          check(hasCallFunds(db.users[b.from],t)&&hasCallFunds(db.users[b.to],t),"Insufficient minutes or prepaid credit");
          if (op === "answer") {
            check(uid === b.to && !b.answer);
            b.answer = clean(x.sdp, 18000);
            b.answeredAt=t;
            b.state = "Connecting";
          } else {
            check(b.answer);
            let key = uid === b.from ? "pingA" : "pingB";
            check(op === "connected" || b[key]);
            b[key] = t;
            if (!b.start && b.pingA && b.pingB) {
              b.start = b.last = t;
              b.state = "Connected";
            }
          }
          break;
        }
        default:
          throw Error("Unknown command");
      }
      complete(p,t,op,a?.driver||a?.rent||a?.kind==="Vehicle");
      refreshAchievements(p, t);
    }
  }
  finishInsights(p,t,worth(p,q));

  const directory = Object.values(db.users)
    .map((v) => {
      normalize(v, db, t);
      return {
        uid: v.uid,
        publicId: v.publicId,
        simId: v.sim?.id || "",
        name: v.name,
        count: Object.keys(v.own || {}).length,
      };
    })
    .sort((a, b) => b.count - a.count);

  const schedule = getOfferSchedule(t);
  const simPolicy = p.sim ? effectiveTransferPolicy(p.sim, t) : null;
  const rareUnlocked = [];
  if (
    p.sim?.offerRolls?.weeklyEpoch === schedule.weekEpoch &&
    p.sim.offerRolls.weeklyWon &&
    !p.sim.offerRolls.weeklyClaimed
  ) {
    rareUnlocked.push(RARE_BC_OFFERS.Weekly);
  }
  if (
    p.sim?.offerRolls?.monthlyEpoch === schedule.monthEpoch &&
    p.sim.offerRolls.monthlyWon &&
    !p.sim.offerRolls.monthlyClaimed
  ) {
    rareUnlocked.push(RARE_BC_OFFERS.Monthly);
  }
  const simOffers = {
    schedule: {
      dayEpoch: schedule.dayEpoch,
      weekEpoch: schedule.weekEpoch,
      monthEpoch: schedule.monthEpoch,
      dailyNextAt: schedule.dailyNextAt,
      weeklyNextAt: schedule.weeklyNextAt,
      monthlyNextAt: schedule.monthlyNextAt,
    },
    dailyRotating: schedule.dailyRotating,
    weeklyRotating: schedule.weeklyRotating,
    monthlyRotating: schedule.monthlyRotating,
    rare: rareUnlocked,
  };

  // Strip server-private fields (seen, security.rates, challenge.serverCode, sim.offerRolls) before returning to client
  let { seen, log, supportInbox, ...meRaw } = p;
  let me = structuredClone(meRaw);
  if(String(p.publicId)===SUPPORT_ID)me.supportInbox=structuredClone(supportInbox||[]);
  if (me.security?.challenge) {
    const { serverCode, ...pubChallenge } = me.security.challenge;
    me.security.challenge = pubChallenge;
  }
  if (me.security) {
    me.security.tabConflict = tabConflict;
  }
  if (me.sim) {
    delete me.sim.offerRolls;
  }
  delete me.security?.rates;
  delete me.log;

  const page = Math.max(0, Math.min(1000000, Number(x.page) | 0));
  let logs = Object.values(p.log).sort((a, b) => b.t - a.t);
  let messages = Object.values(db.messages)
    .filter(mine)
    .sort((a, b) => a.t - b.t);
  let thread = messages.filter((m) => m.from === x.thread || m.to === x.thread);
  let offset = Math.max(0, Number(x.offset) | 0);
  let counts = {};
  for (let m of messages)
    if (m.to === uid && m.t > (p.read[m.from] || 0))
      counts[m.from] = (counts[m.from] || 0) + 1;
  let purchases = logs.filter((l) => item(l.ref) && !l.shifts && l.delta < 0);
  let taxReceipts = logs.filter((l) => l.isTaxReceipt);
  let byAsset = {};
  for (let l of logs)
    if (item(l.ref))
      (byAsset[l.ref] ??= []).length < 5 && byAsset[l.ref].push(l);

  return {
    listings:Object.values(db.listings).filter(l=>l.owner===uid||l.c===item(l.ref)?.c).map(({receipt,...rest})=>rest),
    auction:auctionAt(t,db.auction,uid),
    promotion:db.promotion||null,
    deals:logs.filter(l=>l.marketBuy||l.marketSale).slice(0,60),
    report:x.op==='view'&&typeof x.month==='string'?financialReport(p,x.month,item):undefined,
    counts,
    byAsset,
    purchases,
    taxReceipts: taxReceipts.slice(0, 40),
    thread: thread.slice(-offset - 50, offset ? -offset : undefined),
    more: thread.length > offset + 50,
    documents: Object.values(p.own)
      .map((o) => p.log[o.receipt])
      .filter(Boolean),
    me,
    simOffers,
    simPolicy,
    t,
    // Suppress unchanged history only on the wire. Orders always use server prices.
    ...(x.quoteTick===Math.floor(t/min)?{sameQuotes:true}:{q}),
    directory,
    worth: worth(p, q),
    logs: logs.slice(page * 40, page * 40 + 40),
    total: logs.length,
    trend: logs
      .filter((l) => l.shifts)
      .slice(0, 24)
      .reverse(),
    messages: messages.slice(-100),
    unread: messages.filter((m) => m.to === uid && m.t > (p.read[m.from] || 0))
      .length,
    ...(validatedRecipient ? { validatedRecipient } : {}),
    calls: Object.values(db.calls)
      .filter(mine)
      .sort((a, b) => b.t - a.t)
      .slice(0, 30),
  };
}

