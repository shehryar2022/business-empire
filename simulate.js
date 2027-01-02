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
    if(strategy!=="Rental")act("exchange",undefined,undefined,{from:"BC",to:"WC",qty:1500});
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
        if(v.me.daily.done.collect)v=act("claimGoal","collect",undefined,{day:v.me.daily.day});
        v = act("payTax", "all");
      } catch {}
      if (strategy === "Reinvest") {
        for (let a of businesses) {
          let o = v.me.own[a.id];
          if (!o && v.me[a.c] >= (a.price * 1.15 + (a.c==="BE"?1:100)) * 100) {
            v = act("buy", a.id);
          }
          if (o && !o.end && o.level < 10) {
            let u = upgrade(a, o.level);
            if (u.c === "WC" && v.me.WC < u.price * 105 && v.me.BC > u.price * 500) {
              try {
                v = act("exchange",undefined, undefined, { from: "BC", to: "WC", qty: u.price * 5 });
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
        results.push([day, v.worth, Object.keys(v.me.own).length, (v.me.WC+v.me.BC/4)/100, v.me.BE/100]);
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
      rows[5][2], rows[5][3],rows[5][4],
    );
  }
}

