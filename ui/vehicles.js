import {gradeTabs, reference} from "./shared.js";
import {discover} from "./shared.js";
import { vehicles } from "../catalog.js";
import { getPurchaseTaxRate } from "../economy.config.js";
import { matchesFleet, icon, esc, button, row, blank, tabs, box, art, owned } from "./shared.js";

export function renderVehicles({ grade="", p, tab, filter, featured, isMobile }) {
  const list = tab ? owned(p, vehicles) : vehicles;
  const fleet=list.filter(a=>matchesFleet(a,filter));
  const chosen=fleet.filter(a=>!grade||a.tierLabel===grade);
  const a = chosen.find((v) => v.id === featured) || chosen[0];
  const filters = [...new Set(list.map((v) => v.category))];
  const ownVeh = a ? p.own[a.id] : null;
  const cond = ownVeh ? Math.round(ownVeh.condition ?? 100) : 100;
  const pTax = a ? getPurchaseTaxRate(a) : { rate: 0.1 };

  const toolbar = `<div class="sectorToolbar glassPanel">
    ${tabs(["Showroom · " + vehicles.length, "My Garage · " + owned(p, vehicles).length], tab)}
    ${gradeTabs(fleet,grade)}
    <div class="fleetModes">${[["","All"],["Cars","Cars"],["Motorcycles","Bikes"],["Airplanes","Planes"]].map(([key,label])=>button(label+" "+list.filter(v=>matchesFleet(v,key)).length,"fleet:"+key,"chipBtn "+(filter===key?"active":""))).join("")}</div>
  </div>`;

  if (!a) {
    return `<div class="workspaceShell motors">
      ${toolbar}
      ${box(
        "No vehicles here yet",
        blank("Acquire motorcycles, luxury cars, supercars, or private aircraft from the showroom.") +
          button("Open Vehicle Showroom", "tab:0", "btnPrimary"),
      )}
    </div>`;
  }

  return `<div class="${isMobile ? "mobSectionStack" : "workspaceShell"} motors">
    ${toolbar}
    ${discover("Empire Motors","Search make or model",chosen.length)}
    <section class="glassPanel showroomStage">
      <div class="showroomMedia">
        ${art(a)}
        ${chosen.length > 1 ? button("‹", "cycle:-1", "showroomArrow prev") + button("›", "cycle:1", "showroomArrow next") : ""}
      </div>
      <div class="showroomSpec">
        <div>
          <div class="heroMetaLine">
            <span>${esc(a.category)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(a.tierLabel)}</span>
            <span aria-hidden="true">·</span>
            <span class="num">${String(chosen.indexOf(a) + 1).padStart(2, "0")} / ${chosen.length}</span>
          </div>
          <h2>${esc(a.name)}</h2>
          <p class="mutedProse">${esc(a.desc)} · ${ownVeh ? `Condition ${cond}%` : esc(a.status)}</p>
        </div>
        <div>
          ${row("Daily wear",Number(a.wear.toFixed(2))+" pts")}
          ${row("Asking price", `<span class="num">${a.price.toLocaleString()} ${a.c}</span>`)}
          ${row("Purchase tax", `<span class="num">${+(pTax.rate * 100).toFixed(2)}%</span>`)}
          ${ownVeh ? row("Status", `<span class="pos">Registered · BE-${reference(ownVeh.receipt || a.id).slice(-9)}</span>`) : ""}
          ${ownVeh ? row("Condition Wear", `<span class="num">${cond}%</span>`) : ""}
        </div>
        <div class="actionCluster">
          ${
            ownVeh
              ? button("Registration & Valuation", "detail:" + a.id, "btnPrimary") +
                (cond < 100 ? button(icon("Wrench") + "Repair", "repairVehicle:" + a.id, "btnGhost") : "") +
                ((ownVeh?.paidCurrency||a.c)==="BE"?"<small>Permanent ownership</small>":button("Sell vehicle", "reviewSale:" + a.id, "btnAccent"))
              : button(`${a.price.toLocaleString()} ${a.c} · Inspect & Buy`, "detail:" + a.id, "btnPrimary")
          }
        </div>
      </div>
    </section>

    <div class="fleet">
      ${chosen
        .map(
          (v) =>
            `<button data-listing="${esc(v.name+" "+v.desc+" "+v.category)}" data-price="${v.sortBC}" type="button" class="vehicle ${v.id === a.id ? "selected" : ""}" data-act="showcase:${v.id}">${art(v)}<strong>${esc(v.name)}</strong><small>${esc(v.desc)} · ${+v.wear.toFixed(2)} wear/day</small><span class="num goldText">${p.own[v.id] ? "Owned · " + Math.round(p.own[v.id].condition ?? 100) + "%" : v.price.toLocaleString() + " "+v.c}</span></button>`,
        )
        .join("")}
    </div>
  </div>`;
}

