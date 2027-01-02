import {gradeTabs, reference} from "./shared.js";
import {discover,shortcuts} from "./shared.js";
import { houses } from "../catalog.js";
import { ECONOMY_CONFIG, getPurchaseTaxRate } from "../economy.config.js";
import {
  icon,
  esc,
  money,
  button,
  row,
  blank,
  tabs,
  box,
  art,
  owned,
  accruedRent,
  totalAccruedRent,
} from "./shared.js";

function renderSpotlight(a, p, now) {
  if (!a) return "";
  const o = p.own[a.id];
  const ready = o ? accruedRent(a, o, now) : 0;
  const cond = (o?.condition ?? 100);
  const pTax = getPurchaseTaxRate(a);
  const net10m = ((a.rent - a.cost)*cond/100).toFixed(2);

  return `<section class="glassPanel propSpotlight">
    <div class="propSpotMedia">${art(a)}</div>
    <div class="propSpotBody">
      <div>
        <div class="heroMetaLine">
          <span>${esc(a.category)}</span>
          <span aria-hidden="true">·</span>
          <span>${esc(a.tierLabel)} Tier</span>
          <span aria-hidden="true">·</span>
          <span>${esc(a.area)}</span>
        </div>
        <h2>${esc(a.name)}</h2>
        <p class="mutedProse">${esc(a.desc)} · ${esc(a.size)}</p>
      </div>
      <div class="propSpotSpecs">
        ${row("Net Rent / 10m Shift", `<span class="num pos">+${net10m} ${ECONOMY_CONFIG.rentCurrency}</span>`)}
        ${row(
          o ? "Occupancy Status" : "Purchase Price",
          o
            ? o.tenant
              ? `Leased to ${esc(o.tenant)}`
              : '<span class="warn">Vacant</span>'
            : `<span class="num">${a.price.toLocaleString()} ${a.c} (+${Math.round(pTax.rate * 100)}% Tax)</span>`,
        )}
        ${o ? row("Accrued Rent Ready", `<span data-rent="${a.id}" class="num pos">+${money(ready)} WC</span>`) : ""}
        ${
          o
            ? `<div class="condMeterWrap">
                <div class="panelHead"><small class="kicker">Structural Condition</small><strong class="num">${cond}%</strong></div>
                <div class="condBar"><div class="condFill" style="width:${cond}%"></div></div>
              </div>`
            : ""
        }
      </div>
      <div class="actionCluster">
        ${
          o
            ? (ready
                ? button(icon("Coins") + "Collect Rent", "collectRent:" + a.id, "btnPrimary")
                : o.tenant ? "<small>Next 10-minute shift pending</small>" : button(icon("User") + "Find Tenant", "lease:" + a.id, "btnPrimary")) +
              (cond < 100 ? button(icon("Wrench") + "Repair", "repairProperty:" + a.id, "btnGhost") : "") +
              ((o.paidCurrency||a.c)==="BE"?"":button("Sell property","reviewSale:"+a.id,"btnAccent"))+button("Property Dossier", "detail:" + a.id, "btnGhost")
            : button(icon("ArrowUpRight") + "Inspect & Acquire", "detail:" + a.id, "btnPrimary")
        }
      </div>
    </div>
  </section>`;
}

function renderPropertyCard(a, p, now, isSelected) {
  const o = p.own[a.id];
  const ready = o ? accruedRent(a, o, now) : 0;
  const cond = (o?.condition ?? 100);
  const pTax = getPurchaseTaxRate(a);
  const net10m = ((a.rent - a.cost)*cond/100).toFixed(2);

  return `<article data-price="${a.sortBC}" data-listing="${esc(a.name+" "+a.area+" "+a.category)}" class="glassPanel propCard ${isSelected ? "selected" : ""}">
    <div class="propCardMedia">${art(a)}<b>${o?"Owned":a.price.toLocaleString()+" "+a.c}</b></div>
    <div class="propCardBody">
      <div class="propCardHead">
        <div>
          <small class="kicker">${esc(a.category)} · ${esc(a.tierLabel)}</small>
          <h3>${esc(a.name)}</h3>
          <small>${esc(a.area)} · ${esc(a.size)}</small><small>+${net10m} WC / 10m${(o?.paidCurrency||a.c)==="WC"?" · +1 BE / day":""}</small>
        </div>
        ${o ? button("Focus", "selectProp:" + a.id, "btnText") : ""}
      </div>
      ${
        o
          ? `<div class="propCardFoot">
              ${row(
                o.tenant ? esc(o.tenant) : '<span class="warn">Vacant</span>',
                `<span class="num pos" ${ready ? `data-rent="${a.id}"` : ""}>${ready ? "+" + money(ready) + " WC" : "Cond " + cond + "%"}</span>`,
              )}
              <div class="actionCluster">
                ${ready ? button("Collect Rent", "collectRent:" + a.id, "btnPrimary") : o.tenant ? "" : button("Find Tenant", "lease:" + a.id, "btnPrimary")}
                ${(o.paidCurrency||a.c)==="BE"?"":button("Sell","reviewSale:"+a.id,"btnAccent")}
                ${cond < 100 ? button("Repair", "repairProperty:" + a.id, "btnGhost") : button("Inspect", "detail:" + a.id, "btnGhost")}
              </div>
            </div>`
          : `<div class="propCardFoot">
              ${row("Purchase tax", `<span class="num">${+(pTax.rate*100).toFixed(2)}%</span>`)}
              ${button(icon("ArrowUpRight") + "Inspect & Acquire", "detail:" + a.id, "btnGhost fullWidth")}
            </div>`
      }
    </div>
  </article>`;
}

export function renderProperties({ grade="", p, tab, filter, selectedProp, now, isMobile }) {
  const ownProp = owned(p, houses);
  const occupied = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const ready = totalAccruedRent(p, now);
  const baseList = tab === 1 ? ownProp : houses;
  const cats = [...new Set(baseList.map((a) => a.category))];
  const group=baseList.filter(a=>!filter||a.category===filter);
  const filtered=group.filter(a=>!grade||a.tierLabel===grade);
  const spotlight = filtered.find((a) => a.id === selectedProp) || filtered[0];

  const toolbar = `<small class="earnNote">Offline rent 20% · 24h cap · Full daily tax</small><div class="sectorToolbar glassPanel">
    ${tabs(["Property Market · " + houses.length, "My Properties · " + ownProp.length], tab)}
    ${gradeTabs(group,grade)}
    <div class="kpiStrip">
      <div><small>Occupied</small><strong class="num">${occupied} / ${ownProp.length}</strong></div>
      <div><small>Rent Ready</small><strong class="num pos" data-rent="all">+${money(ready)} WC</strong></div>
    </div>
    <div class="actionCluster">
      ${ready ? button(icon("Coins") + "Collect All Rent", "collectRent:all", "btnPrimary") : ""}
      ${
        cats.length
          ? `<select id="filter" aria-label="Property Category"><option value="">All ${cats.length} Categories</option>${cats.map((c) => `<option ${filter === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`
          : ""
      }
    </div>
  </div>${filtered.length?discover("Empire Estates","Search area or property",filtered.length)+shortcuts(filtered.map(a=>a.area)):""}`;

  if (isMobile) {
    return `<div class="mobSectionStack estates">
      ${toolbar}
      ${
        filtered.length
          ? (tab && spotlight ? renderSpotlight(spotlight, p, now) : "") +
            `<div class="mobPropList">${filtered.map((a) => renderPropertyCard(a, p, now, spotlight?.id === a.id)).join("")}</div>`
          : box(
              "No Properties Yet",
              blank("Acquire real estate to collect 10-minute WC rent settlements.") +
                button("Browse Property Market", "tab:0", "btnPrimary"),
            )
      }
    </div>`;
  }

  return `<div class="workspaceShell estates">
    ${toolbar}
    ${
      filtered.length
        ? (tab && spotlight ? renderSpotlight(spotlight, p, now) : "") +
          `<div class="propCatalogGrid">${filtered.map((a) => renderPropertyCard(a, p, now, spotlight?.id === a.id)).join("")}</div>`
        : box(
            "No Properties Yet",
            blank("Acquire a property to start earning 10-minute WC rents.") +
              button("Browse Property Market", "tab:0", "btnPrimary"),
          )
    }
  </div>`;
}

