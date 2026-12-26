import { execute } from "./engine.js";
import { businesses, upgrade } from "./catalog.js";
import { randomUUID } from "node:crypto";

for (let strategy of ["Grocery", "Coffee", "Rental", "Reinvest"]) {
  let results = [];
  for (let i = 0; i < 12; i++) {
    let db = {},
      t = 1700000000000,
      uid = "founder-" + i;
    let act = (op = "view", ref, level, extra = {}) =>
      execute(db, uid, { id: randomUUID(), op, ref, level, ...extra }, t);
    act(
      "buy",
      strategy === "Rental" ? "P0" : strategy === "Coffee" ? "B1" : "B0",
    );
    for (let day = 1; day <= 30; day++) {
      t += 86400000;
      let v = act();
      try {
        v = act(strategy === "Rental" ? "collectRent" : "collectProfit", "all");
      } catch {}
      try {
        v = act("payTax", "all");
      } catch {}
      if (strategy === "Reinvest") {
        for (let a of businesses) {
          let o = v.me.own[a.id];
          if (!o && v.me.BC >= (a.price * 1.15 + 1000) * 100) {
            v = act("buy", a.id);
          }
          if (o && !o.end && o.level < 10) {
            let u = upgrade(a, o.level);
            if (u.c === "WC" && v.me.WC < u.price * 105 && v.me.BC > u.price * 500) {
              try {
                v = act("exchange", "", undefined, { from: "BC", to: "WC", qty: u.price * 5 });
              } catch {}
            }
            if (u.c === "BE" && v.me.BE < u.price * 105 && v.me.BC > u.price * 90000) {
              try {
                v = act("exchange", "", undefined, { from: "BC", to: "BE", qty: u.price * 900 });
              } catch {}
            }
            if (v.me[u.c] >= u.price * 103) {
              try {
                v = act("upgrade", a.id, o.level);
              } catch {}
            }
          }
        }
      }
      if ([1, 7, 30].includes(day))
        results.push([day, v.worth, Object.keys(v.me.own).length]);
    }
  }
  for (let day of [1, 7, 30]) {
    let rows = results.filter((r) => r[0] === day).sort((a, b) => a[1] - b[1]);
    console.log(
      strategy,
      day,
      rows[0][1],
      rows[5][1],
      rows.at(-1)[1],
      rows[5][2],
    );
  }
}
