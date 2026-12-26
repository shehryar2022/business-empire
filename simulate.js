import { execute } from "./engine.js";
import { businesses, upgrade } from "./catalog.js";
import { randomUUID } from "node:crypto";
for (let strategy of ["Grocery", "Coffee", "Rental", "Reinvest"]) {
  let results = [];
  for (let i = 0; i < 12; i++) {
    let db = {},
      t = 1700000000000,
      uid = "founder-" + i;
    let act = (op = "view", ref, level) =>
      execute(db, uid, { id: randomUUID(), op, ref, level }, t);
    act(
      "buy",
      strategy === "Rental" ? "P0" : strategy === "Coffee" ? "B1" : "B0",
    );
    for (let day = 1; day <= 30; day++) {
      t += 86400000;
      let v = act();
      if (strategy === "Reinvest") {
        for (let a of businesses) {
          let o = v.me.own[a.id];
          if (!o && v.me.BC >= (a.price + 1000) * 100) v = act("buy", a.id);
          if (o && !o.end && o.level < 10) {
            let u = upgrade(a, o.level);
            if (v.me[u.c] >= u.price * 100) v = act("upgrade", a.id, o.level);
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
