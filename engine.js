import { random } from "./entropy.js";
import {
  assets,
  markets,
  upgrade,
  taxRate,
  CUSTOM_SIM_FEE_WC,
  FREE_EXEC_PACK,
} from "./catalog.js";
const min = 60000,
  day = 1440 * min,
  shift = 10 * min;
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
  if (Array.isArray(db?.takenSims) && db.takenSims.includes(num)) return true;
  return Object.values(db?.users || {}).some(
    (u) => u && u.uid !== excludeUid && u.sim?.id === num,
  );
}
function publicIdExists(db, num, excludeUid = "") {
  if (!num) return false;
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
const item = (id) => assets.find((a) => a.id === id);
export function quotes(t) {
  const tick = Math.floor(t / min);
  return markets.map((a) => {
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
              (a.c === "WC" ? 0.012 : 0.055)),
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
}
function journal(p, id, t, label, c, delta, ref = "", fee = 0, details = {}) {
  check(["BC", "WC", "BE"].includes(c));
  let next = p[c] + delta;
  check(Number.isSafeInteger(next) && next >= 0, "Insufficient " + c);
  p[c] = next;
  p.log[id] = { id, t, label, c, delta, ref, fee, ...details };
}
function player(uid, t, db) {
  const candidate = /^\d{9}$/.test(uid)
    ? uid
    : uniqueNineDigit(db, "uid:" + uid, "", publicIdExists, uid);
  const publicId =
    /^\d{9}$/.test(uid) && !publicIdExists(db, uid, uid)
      ? uid
      : candidate;
  let p = {
    uid,
    publicId,
    name: "Founder " + publicId.slice(-4),
    BC: 0,
    WC: 0,
    BE: 0,
    bank: 0,
    earned: 0,
  };
  normalize(p, db);
  journal(p, "grant", t, "Founding capital", "BC", 1000000);
  return p;
}
function normalize(p, db) {
  for (let k of [
    "own",
    "hold",
    "log",
    "seen",
    "contacts",
    "blocked",
    "read",
    "tickets",
  ])
    p[k] ??= {};
  p.tax ??= { business: 0, property: 0, maintenance: 0, paid: 0, lastAssess: 0 };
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
  }
}
// Demand modifiers use the same shift boundary for every player.
function demand(id, at, r) {
  const slot = Math.floor(at / shift),
    hour = (new Date(at).getUTCHours() + 5) % 24;
  switch (id) {
    case "B0":
      return r < 0.28 ? 0.9 : 1.04; // small baskets vs family shops
    case "B1":
      return hour >= 7 && hour < 11 ? 1.45 : 0.91;
    case "B2":
      return slot % 42 < 7 ? 1.6 : 0.88; // collection launch
    case "B3":
      return [12, 13, 19, 20, 21].includes(hour) ? 1.55 : 0.855;
    case "B4":
      return [0, 6].includes(new Date(at).getUTCDay()) ? 1.25 : 0.9;
    case "B5":
      return r < 0.1 ? 0.35 : 1.07; // contract defaults
    case "B6":
      return Math.ceil(r * 5) / 3.55; // loaded routes
    case "B7":
      return slot % 12 === 0 ? 3.2 : 0.8; // licence renewals
    case "B8":
      return slot % 6 === 0 ? 3.5 : 0.5; // tournament session
    case "B9":
      return 0.7 + 0.3 * (hour >= 10 && hour < 22 ? 1.5 : 0.5);
    case "B10":
      return r < 0.15 ? 0.92 : 1.06; // pharmacy steady demand
    case "B11":
      return [0, 5, 6].includes(new Date(at).getUTCDay()) ? 1.35 : 0.88;
    case "B12":
      return [4, 5, 6].includes(new Date(at).getUTCDay()) ? 1.42 : 0.85;
    case "B13":
      return slot % 18 < 5 ? 1.45 : 0.9; // export batches
    case "B14":
      return hour >= 9 && hour <= 17 ? 1.38 : 0.86; // solar generation window
    case "B15":
      return r < 0.08 ? 0.55 : 1.09; // digital settlement surges
    case "B16":
      return slot % 10 === 0 ? 2.4 : 0.84; // charter departures
    case "B17":
      return slot % 24 === 0 ? 3.8 : 0.76; // orbital launch windows
    default:
      throw Error("Unknown business");
  }
}
function settle(p, t) {
  for (let [id, o] of Object.entries(p.own)) {
    let a = item(id);
    if (!a.driver && !a.rent) continue;
    if (o.paused) {
      if (o.end && t >= o.end) {
        o.level++;
        delete o.end;
      }
      continue;
    }
    let count = Math.floor((t - o.last) / shift);
    if (count > 144) {
      o.last += (count - 144) * shift;
      count = 144;
    }
    if (count > 0 && !o.paused) {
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
        if (a.driver) {
          let cycle =
            1 +
            0.15 * Math.sin(((at / shift + Number(id.slice(1))) * a.risk) / 10);
          let sales =
            r < 0.015 * a.risk
              ? 0
              : Math.round(
                  100 *
                    a.gross *
                    demand(id, at, r) *
                    cycle *
                    (0.55 + r * 0.86) *
                    (1 + 0.18 * (o.level - 1)),
                ) / 100;
          gross += sales;
          expense += Math.round(100 * a.cost * (1 + 0.1 * (o.level - 1))) / 100;
        } else {
          if (o.tenant && r < 0.065) {
            changes.push("Vacated " + o.tenant);
            o.tenant = "";
          }
          if (!o.tenant && r > 0.72) {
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
      }
      gross = Math.round(gross * 100) / 100;
      expense = Math.round(expense * 100) / 100;
      let net = Math.round((gross - expense) * 100) - (o.arrears || 0);
      o.arrears = Math.max(0, -net - p.BC);
      let wc = Math.max(0, Math.floor((net * (a.share || 0)) / 100)),
        bc = Math.max(-p.BC, net - wc);
      let key = "income" + id + o.last;
      journal(
        p,
        key,
        t,
        a.driver ? "Operations" : "Rental statement",
        "BC",
        bc,
        id,
        0,
        {
          gross,
          expense,
          occupied,
          changes: changes.join(", "),
          shifts: count,
          arrears: o.arrears,
        },
      );
      if (wc)
        journal(
          p,
          key + "w",
          t,
          a.driver ? "Business profit WC" : "Rent profit WC",
          "WC",
          wc,
          id,
        );
      o.profit = (o.profit || 0) + Math.round((gross - expense) * 100);
      p.earned += Math.max(0, bc);
      if (a.driver) {
        let stars = Math.min(
          28,
          Math.floor(Math.max(0, o.profit) / (a.price * 25)),
        );
        if (stars > (o.stars || 0)) {
          journal(
            p,
            key + "e",
            t,
            "Milestone",
            "BE",
            100 * (stars - (o.stars || 0)),
            id,
          );
          o.stars = stars;
        }
      }
    }
    if (o.end && t >= o.end) {
      o.level++;
      delete o.end;
    }
  }
  assessTax(p, t);
}
function assessTax(p, t) {
  p.tax ??= { business: 0, property: 0, maintenance: 0, paid: 0, lastAssess: 0 };
  if (!p.tax.lastAssess) {
    p.tax.lastAssess = t;
    return;
  }
  const shifts = Math.min(144, Math.floor((t - p.tax.lastAssess) / shift));
  if (shifts <= 0) return;
  p.tax.lastAssess = t;
  for (const [id, o] of Object.entries(p.own)) {
    const a = item(id);
    if (!a) continue;
    const rate = taxRate(a);
    if (a.driver && !o.paused) {
      p.tax.business = (p.tax.business || 0) + shifts * rate.business;
    } else if (a.rent) {
      p.tax.property = (p.tax.property || 0) + shifts * rate.property;
      p.tax.maintenance = (p.tax.maintenance || 0) + shifts * rate.maintenance;
      o.condition = Math.max(
        50,
        Math.round(((o.condition ?? 100) - Math.min(35, shifts * 0.25)) * 10) /
          10,
      );
    }
  }
}
function worth(p, q) {
  return Math.round(
    (p.BC +
      p.bank +
      p.WC * 4 +
      Object.values(p.own).reduce(
        (n, o) => n + item(o.id).price * 100 - (o.arrears || 0),
        0,
      ) +
      q.reduce(
        (n, a) =>
          n + (p.hold[a.id]?.qty || 0) * a.quote * (a.c === "WC" ? 4 : 1),
        0,
      )) /
      100,
  );
}
function active(p, t) {
  return p.sim && p.sim.expiry > t && p.sim.ms > 0;
}
function finish(c, t, reason) {
  c.state = reason;
  c.end = t;
  delete c.offer;
  delete c.answer;
}
function meter(db, c, t) {
  if (c.end) return;
  if (!c.start) {
    if (t - c.t >= 45000) finish(c, c.answer ? "Failed" : "Missed");
    return;
  }
  let [a, b] = [db.users[c.from].sim, db.users[c.to].sim];
  let until = Math.min(
    t,
    c.last + a.ms,
    c.last + b.ms,
    a.expiry,
    b.expiry,
    c.pingA + 15000,
    c.pingB + 15000,
  );
  let d = Math.max(0, until - c.last);
  a.ms -= d;
  b.ms -= d;
  c.last += d;
  if (until < t || !a.ms || !b.ms) finish(c, c.last, "Ended");
}
function clean(s, n = 400) {
  check(typeof s === "string" && s.trim() && s.length <= n);
  return s.trim();
}
export function execute(db, uid, x, t = Date.now(), verified = true) {
  check(/^[\w-]{8,100}$/.test(uid) && !Object.hasOwn(Object.prototype, uid));
  db.users ??= {};
  db.calls ??= {};
  db.messages ??= {};
  let p = (db.users[uid] ??= player(uid, t, db));
  normalize(p, db);
  let q = quotes(t);
  let { op, id, ref, c, qty, to } = x;
  if (to !== undefined) {
    check(
      typeof to === "string" && /^[a-zA-Z0-9_-]{8,100}$/.test(to),
      "Invalid player",
    );
    if (!Object.hasOwn(db.users, to) && /^\d{9}$/.test(to)) {
      const hit = Object.values(db.users).find((u) => {
        normalize(u, db);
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
  const mine = (m) => m.from === uid || m.to === uid;
  let calls = Object.values(db.calls);
  for (let call of calls)
    if (mine(call) || call.from === to || call.to === to) meter(db, call, t);
  settle(p, t);
  let a = item(ref),
    o = a && p.own[ref],
    r = Object.hasOwn(db.users, to) ? db.users[to] : null;
  if (r) normalize(r);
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
  if (op !== "view") {
    check(typeof id === "string" && /^[a-f0-9-]{36}$/.test(id));
    if (!p.seen[id]) {
      p.seen[id] = t;
      const post = (label, c, d, f = 0, extra = {}) =>
        journal(p, id, t, label, c, d, a ? ref : "", f, extra);
      switch (op) {
        case "buy": {
          check(a && !o, "Already owned or unavailable");
          const cur = a.c || "BC";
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
              const totalWc =
                (cur === "WC" ? a.price * 100 : 0) + CUSTOM_SIM_FEE_WC * 100;
              check(p.WC >= totalWc, "Insufficient WC");
            }
            check(p[cur] >= a.price * 100, "Insufficient " + cur);
            post(a.name, cur, -a.price * 100);
            if (customNum) {
              journal(
                p,
                id + "n",
                t,
                "Custom SIM Number",
                "WC",
                -CUSTOM_SIM_FEE_WC * 100,
                ref,
                0,
                { simNumber: customNum },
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
              ms: p.sim?.ms || 0,
              expiry: p.sim?.expiry || 0,
              ...(p.sim?.pack ? { pack: p.sim.pack } : {}),
              ...(p.sim?.freeDay !== undefined ? { freeDay: p.sim.freeDay } : {}),
            };
          } else if (a.sim) {
            check(
              p.sim?.type === a.sim && (p.sim.expiry <= t || !p.sim.ms),
              "Choose a matching SIM with no active package",
            );
            post(a.name, cur, -a.price * 100);
            Object.assign(p.sim, {
              pack: ref,
              expiry: t + a.days * day,
              ms: a.minutes * min,
            });
          } else {
            post(a.name, cur, -a.price * 100);
            p.own[ref] = { id: ref, t, last: t, level: 1, receipt: id };
          }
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
          journal(
            p,
            id,
            t,
            "Custom SIM Number",
            "WC",
            -CUSTOM_SIM_FEE_WC * 100,
            p.sim.type,
            0,
            { simNumber: customNum },
          );
          p.sim.id = customNum;
          break;
        }
        case "claimFreePack": {
          check(
            p.sim?.type === "S2",
            "Executive SIM (3rd SIM) required for daily free package",
          );
          const today = Math.floor(t / day);
          check(
            p.sim.freeDay !== today,
            "Daily free package already claimed today",
          );
          check(
            p.sim.expiry <= t || !p.sim.ms,
            "Current SIM package is still active",
          );
          p.sim.freeDay = today;
          p.sim.pack = "FREE_S2";
          p.sim.ms = FREE_EXEC_PACK.minutes * min;
          p.sim.expiry = t + FREE_EXEC_PACK.hours * 60 * min;
          journal(p, id, t, "Executive SIM · Daily Free Pack", "BC", 0, "S2");
          break;
        }
        case "upgrade": {
          check(
            a?.driver && o && !o.end && o.level < 10 && o.level === x.level,
            "Upgrade unavailable",
          );
          let u = upgrade(a, o.level);
          post("Upgrade to " + (o.level + 1), u.c, -u.price * 100);
          o.end = t + u.minutes * min;
          break;
        }
        case "pause":
          check(a?.driver && o);
          if (o.paused) o.last = t;
          o.paused = !o.paused;
          break;
        case "lease": {
          check(a?.rent && o, "Property not owned");
          check(!o.tenant, "Property already occupied");
          const names = [
            "Ali",
            "Hina",
            "Yasir",
            "Fatima",
            "Iman",
            "Zain",
            "Sana",
            "Bilal",
          ];
          o.tenant = names[Math.floor(random(p.uid + ref + t) * names.length)];
          o.last = t;
          break;
        }
        case "collectRent": {
          const targets =
            ref && ref !== "all"
              ? (() => {
                  check(a?.rent && o, "Property not owned");
                  check(o.tenant, "Property is vacant. Find a tenant first.");
                  return [[ref, a, o]];
                })()
              : Object.entries(p.own)
                  .map(([k, own]) => [k, item(k), own])
                  .filter(([, meta, own]) => meta?.rent && own?.tenant);
          check(targets.length > 0, "No occupied properties to collect rent from");
          let totalCollected = 0;
          let totalWc = 0;
          for (const [propId, meta, own] of targets) {
            if (!own.tenant) continue;
            const netPerShift = Math.max(
              0,
              Math.round((meta.rent - meta.cost) * 100),
            );
            const elapsed = Math.max(0, t - (own.last || t));
            const accrued = Math.floor((elapsed * netPerShift) / shift);
            if (accrued >= 1) {
              own.last = t;
              own.profit = (own.profit || 0) + accrued;
              totalCollected += accrued;
              totalWc += Math.floor((accrued * (meta.share || 10)) / 100);
            }
          }
          check(
            totalCollected >= 1,
            "Rent is still accruing. Wait a few seconds and collect again.",
          );
          journal(
            p,
            id,
            t,
            targets.length === 1
              ? "Rent · " + targets[0][1].name
              : `Rent collected (${targets.length} properties)`,
            "BC",
            totalCollected,
            targets.length === 1 ? targets[0][0] : "",
          );
          if (totalWc >= 1) {
            journal(
              p,
              id + "w",
              t,
              targets.length === 1
                ? "Rent profit WC · " + targets[0][1].name
                : `Rent profit WC (${targets.length} properties)`,
              "WC",
              totalWc,
              targets.length === 1 ? targets[0][0] : "",
            );
          }
          p.earned += totalCollected;
          break;
        }
        case "payTax": {
          const kind = ["business", "property", "maintenance", "all"].includes(
            ref,
          )
            ? ref
            : "all";
          p.tax ??= {
            business: 0,
            property: 0,
            maintenance: 0,
            paid: 0,
            lastAssess: t,
          };
          const due =
            kind === "all"
              ? (p.tax.business || 0) +
                (p.tax.property || 0) +
                (p.tax.maintenance || 0)
              : p.tax[kind] || 0;
          check(
            due >= 1,
            "No " +
              (kind === "all" ? "taxes or maintenance" : kind) +
              " due right now",
          );
          const labels = {
            business: "Business Tax",
            property: "Property Tax",
            maintenance: "House Maintenance",
            all: "Empire Tax & Maintenance",
          };
          journal(p, id, t, labels[kind], "BC", -due, kind);
          if (kind === "all") {
            p.tax.business = 0;
            p.tax.property = 0;
            p.tax.maintenance = 0;
          } else {
            p.tax[kind] = 0;
          }
          p.tax.paid = (p.tax.paid || 0) + due;
          if (kind === "maintenance" || kind === "all") {
            for (const [assetId, own] of Object.entries(p.own)) {
              if (item(assetId)?.rent) own.condition = 100;
            }
          }
          break;
        }
        case "exchange": {
          let v = amount();
          check(v % 100 === 0, "Use multiples of 100");
          let today = Math.floor(t / day);
          if (p.day !== today) {
            p.day = today;
            p.used = 0;
          }
          check(p.used + v <= 500000, "Daily limit reached");
          post("Exchange", "BC", -v * 100);
          journal(
            p,
            id + "w",
            t,
            "Exchange credit",
            "WC",
            v * 24.5,
            "",
            v * 0.5,
          );
          p.used += v;
          break;
        }
        case "deposit":
        case "withdraw": {
          let v = amount() * 100 * (op === "deposit" ? 1 : -1);
          check(p.bank + v >= 0, "Insufficient deposit");
          post(op, "BC", -v);
          p.bank += v;
          break;
        }
        case "transfer": {
          peer();
          check(
            verified && ["WC", "BC"].includes(c),
            "Sign in with a Google account to send BC or WC",
          );
          let v = amount() * 100;
          check(
            p.earned >= v * (c === "BC" ? 1 : 4),
            "Transfer limit is based on earned operating income",
          );
          p.earned -= v * (c === "BC" ? 1 : 4);
          post("To " + to, c, -v);
          journal(r, "in" + uid + id, t, "From " + uid, c, v);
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
            f = Math.ceil(v * 0.0125),
            h = (p.hold[ref] ??= { qty: 0, basis: 0 });
          check(
            x.side === "Buy" || (x.side === "Sell" && n <= h.qty),
            "Invalid sale",
          );
          let buy = x.side === "Buy";
          post(x.side + " " + n + " " + ref, m.c, (buy ? -v : v) - f, f, {
            ref,
            quantity: n,
            unit: m.quote,
          });
          h.basis = buy
            ? h.basis + v + f
            : Math.round((h.basis * (h.qty - n)) / h.qty);
          h.qty += buy ? n : -n;
          break;
        }
        case "name":
          p.name = clean(x.text, 24);
          break;
        case "contact":
          peer();
          p.contacts[to] = true;
          break;
        case "block":
          check(r && r !== p);
          p.blocked[to] = !p.blocked[to];
          for (let b of calls)
            if (!b.end && mine(b) && [b.from, b.to].includes(to))
              finish(b, t, "Ended");
          break;
        case "report":
        case "support":
          if (op === "report") check(r && r !== p);
          p.tickets[id] = {
            text: clean(x.text),
            t,
            subject: op === "report" ? "Player " + to : clean(x.subject, 30),
          };
          break;
        case "read":
          peer();
          p.read[to] = t;
          break;
        case "message":
          peer();
          check(!p.sent || t - p.sent >= 1200, "Please slow down");
          p.sent = t;
          db.messages[uid + id] = { t, from: uid, to, text: clean(x.text) };
          break;
        case "dial": {
          peer();
          check(
            active(p, t) && active(r, t),
            "Both players need active minutes",
          );
          check(
            !calls.some(
              (k) => !k.end && (mine(k) || [k.from, k.to].includes(to)),
            ),
            "Busy",
          );
          check(!p.dial || t - p.dial > 5000, "Please wait");
          p.dial = t;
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
            );
            break;
          }
          check(active(p, t), "Package expired");
          if (op === "answer") {
            check(uid === b.to && !b.answer);
            b.answer = clean(x.sdp, 18000);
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
    }
  }
  const directory = Object.values(db.users)
    .map((v) => {
      normalize(v);
      return {
        uid: v.uid,
        publicId: v.publicId,
        simId: v.sim?.id || "",
        name: v.name,
        count: Object.keys(v.own || {}).length,
      };
    })
    .sort((a, b) => b.count - a.count);
  let { seen, ...me } = p;
  const page = Math.max(0, Math.min(1000000, Number(x.page) | 0));
  let logs = Object.values(p.log).sort((a, b) => b.t - a.t);
  delete me.log;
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
  let byAsset = {};
  for (let l of logs)
    if (item(l.ref))
      (byAsset[l.ref] ??= []).length < 5 && byAsset[l.ref].push(l);
  return {
    counts,
    byAsset,
    purchases,
    thread: thread.slice(-offset - 50, offset ? -offset : undefined),
    more: thread.length > offset + 50,
    documents: Object.values(p.own).map((o) => p.log[o.receipt]),
    me,
    t,
    q,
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
    calls: Object.values(db.calls)
      .filter(mine)
      .sort((a, b) => b.t - a.t)
      .slice(0, 30),
  };
}
