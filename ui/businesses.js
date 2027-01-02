import {gradeTabs, reference} from "./shared.js";
import {discover,shortcuts} from "./shared.js";
import { businesses, upgrade } from "../catalog.js";
import {
  ECONOMY_CONFIG,
  getPurchaseTaxRate,
  computeDailyAssetTax,
} from "../economy.config.js";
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
  ownedAllBusinesses,
  totalCollectableProfit,
} from "./shared.js";

function businessStageHtml(d, p, a) {
  if (!a) return blank("Select an industry from the roster.");
  const o = p.own[a.id];
  const u = o && o.level < 10 ? upgrade(a, o.level) : null;
  const pTax = getPurchaseTaxRate(a);
  const dailyTax = computeDailyAssetTax(a, o || { level: 1 });
  const revFactor =
    1 + ECONOMY_CONFIG.businessLevelRevenueBonus * ((o?.level || 1) - 1);
  const costFactor =
    1 + ECONOMY_CONFIG.businessLevelExpenseGrowth * ((o?.level || 1) - 1);
  const projGross = a.gross * revFactor;
  const projCost = a.cost * costFactor;
  const revPct = Math.round((projGross / Math.max(1, projGross + projCost)) * 100);
  const ready = o?.uncollected || 0;
  const minsLeft =
    o?.end && o.end > d.t ? Math.ceil((o.end - d.t) / 60000) : 0;

  return `<article class="glassPanel blueprintStage">
    <div class="blueprintHero">
      <div class="blueprintMedia">${art(a)}</div>
      <div class="blueprintSpecs">
        <div class="heroMetaLine">
          <span>${esc(a.category)}</span>
          <span aria-hidden="true">·</span>
          <span>${esc(a.tierLabel || "Normal")} Tier</span>
          <span aria-hidden="true">·</span>
          <span>${esc(a.id)}</span>
        </div>
        <h2>${esc(a.name)}</h2>
        <p class="mutedProse">Demand driver: ${esc(a.driver)}. Profits accrue every 10 minutes and settle in WC upon manual collection.</p>
        ${
          o
            ? row(
                "Operational State",
                o.paused
                  ? '<span class="warn">Paused</span>'
                  : o.end
                    ? `<span class="tealText">Upgrading (${minsLeft}m left)</span>`
                    : `<span class="pos">Operating · Level ${o.level} / 10</span>`,
              )
            : row(
                "Acquisition Cost",
                `${a.price.toLocaleString()} ${a.c} (+${Math.round(pTax.rate * 100)}% Tax)`,
              )
        }
        ${o?row("Condition",(o.condition??100)+"% · affects net earnings"):""}
        ${row("24h Ownership Tax", `${money(dailyTax[a.c])} ${a.c}`)}
      </div>
    </div>

    <div class="blueprintBand">
      <div class="panelHead">
        <small class="kicker">Base 10m Shift Revenue vs Operating Cost</small>
        <span class="num">+${projGross.toFixed(2)} WC / -${projCost.toFixed(2)} WC</span>
      </div>
      <div class="ratioTrack">
        <div class="ratioRev" style="width:${revPct}%"></div>
        <div class="ratioCost" style="width:${100 - revPct}%"></div>
      </div>
    </div>

    <div class="blueprintBand">
      <div class="panelHead">
        <small class="kicker">Industrial Expansion Track (${o ? o.level : 0} / 10)</small>
        <span>${o && o.level >= 10 ? "Max Capacity Reached" : u ? `Next: L${o.level + 1} (${u.minutes}m · ${u.price} ${u.c} + 2.5% Tax)` : "Acquire to begin scaling"}</span>
      </div>
      <div class="levelTrack">
        ${Array.from({ length: 10 }, (_, idx) => {
          const lv = idx + 1;
          const cls =
            o && lv <= o.level ? "done" : o && lv === o.level + 1 ? "next" : "";
          return `<div class="levelNode ${cls}"><span>L${lv}</span></div>`;
        }).join("")}
      </div>
    </div>

    ${
      o
        ? `<div class="actionCluster">
            ${ready > 0 ? button(icon("Coins") + `Collect Profit (+${money(ready)} WC)`, "collectProfit:" + a.id, "btnPrimary") : ""}
            ${button(o.paused ? "Resume Operations" : "Pause Operations", "pause:" + a.id, "btnGhost")}
            ${!o.end && o.level < 10 ? button(`Upgrade → L${o.level + 1}`, "upgrade:" + a.id, "btnAccent") : ""}
            ${(o.condition??100)<100?button("Maintain","repairBusiness:"+a.id,"btnGhost"):""}
            ${(o.paidCurrency||a.c)!=="BE"&&!a.legacy&&!o.end?button("Sell business","reviewSale:"+a.id,"btnAccent"):""}
            ${button("Full Dossier & Deed", "detail:" + a.id, "btnGhost")}
          </div>`
        : `<div class="actionCluster">
            ${button(icon("Store") + "Inspect & Acquire " + esc(a.name), "detail:" + a.id, "btnPrimary")}
          </div>`
    }
  </article>`;
}

export function renderBusinesses({ grade="", d, p, tab, selectedBiz, isMobile }) {
  const ownBiz = ownedAllBusinesses(p);
  const list = tab === 1 ? ownBiz : businesses.filter(a=>!grade||a.tierLabel===grade);
  const active = list.find((a) => a.id === selectedBiz) || list[0];
  const readyProfit = totalCollectableProfit(p);
  const operating = ownBiz.filter((a) => !p.own[a.id]?.paused).length;
  const lifetime = ownBiz.reduce((s, a) => s + (p.own[a.id]?.profit || 0), 0);

  if(!tab) return `<div class="${isMobile?"mobSectionStack":"workspaceShell"} ventures"><small class="earnNote">Offline profit 20% · 24h cap · Full daily tax</small>
 ${tabs(["Marketplace · "+list.length,"My stores · "+ownBiz.length],tab)}
 ${gradeTabs(businesses,grade)}
 ${discover("Venture Market","Search stores or sectors",list.length)}
 ${shortcuts(list.map(a=>a.category))}
 <div class="shopGrid">${list.map(a=>`<button class="shopItem" data-price="${a.sortBC}" data-listing="${esc(a.name+" "+a.category+" "+a.driver)}" data-act="detail:${a.id}">
 ${art(a)}<div><small>${esc(a.category)} · ${a.tierLabel}</small><strong>${esc(a.name)}</strong>
 <small>${a.peak==null?esc(a.driver):"Peak "+a.peak+"–"+((a.peak+6)%24)+"h PKT"}</small>
 <span>+${(a.gross-a.cost).toFixed(2)} WC base / 10m</span>
 ${(p.own[a.id]?.paidCurrency||a.c)==="WC"?"<small>+1 BE / day</small>":""}</div>
 <b>${p.own[a.id]?"Manage":a.price.toLocaleString()+" "+a.c} ↗</b></button>`).join("")}</div>
 </div>`;
  if (isMobile) {
    return `<div class="mobSectionStack ventures"><small class="earnNote">Offline profit 20% · 24h cap · Full daily tax</small>
      ${tabs(["Market · " + businesses.length, "Owned · " + ownBiz.length], tab)}
      ${
        readyProfit > 0
          ? button(
              icon("Coins") + `Collect All Profit (+${money(readyProfit)} WC)`,
              "collectProfit:all",
              "btnPrimary fullWidth",
            )
          : ""
      }
      ${
        list.length
          ? `<div class="mobChipScroller">
              ${list
                .map((a) =>
                  button(
                    `${a.id} · ${esc(a.name)}`,
                    "selectBiz:" + a.id,
                    `chipBtn ${active?.id === a.id ? "active" : ""}`,
                  ),
                )
                .join("")}
            </div>
            ${businessStageHtml(d, p, active)}`
          : box(
              "No Owned Businesses",
              blank("Explore the Business Market to acquire your first venture.") +
                button("Browse Business Market", "tab:0", "btnPrimary"),
            )
      }
    </div>`;
  }

  return `<div class="workspaceShell ventures"><small class="earnNote">Offline profit 20% · 24h cap · Full daily tax</small>
    <div class="sectorToolbar glassPanel">
      ${tabs(["Business Market · " + businesses.length, "My Businesses · " + ownBiz.length], tab)}
      <div class="kpiStrip">
        <div><small>Operating Units</small><strong class="num">${operating} / ${ownBiz.length}</strong></div>
        <div><small>Uncollected</small><strong class="num pos">${money(readyProfit)} WC</strong></div>
        <div><small>Lifetime Net</small><strong class="num">${money(lifetime)} WC</strong></div>
      </div>
      <div class="actionCluster">
        ${readyProfit > 0 ? button(icon("Coins") + "Collect All Profit", "collectProfit:all", "btnPrimary") : ""}
        ${button("Shift Report", "reportSheet", "btnGhost")}
      </div>
    </div>

    ${
      list.length
        ? `<div class="splitBlueprintGrid">
            <div class="rosterPane glassPanel">
              ${list
                .map((a, idx) => {
                  const o = p.own[a.id];
                  const ready = o?.uncollected || 0;
                  return button(
                    `<div class="rosterMeta"><strong>${String(idx + 1).padStart(2, "0")}. ${esc(a.name)}</strong><small>${o ? `Lv ${o.level} · ${o.paused ? "Paused" : "Active"}` : `${a.price.toLocaleString()} ${a.c} · ${esc(a.category)}`}</small></div>` +
                      `<span class="num ${ready > 0 ? "pos" : ""}">${ready > 0 ? "+" + money(ready) + " WC" : o ? "Owned" : "Inspect"}</span>`,
                    "selectBiz:" + a.id,
                    `rosterRow ${active?.id === a.id ? "selected" : ""}`,
                  );
                })
                .join("")}
            </div>
            ${businessStageHtml(d, p, active)}
          </div>`
        : box(
            "No Owned Businesses",
            blank("Switch to Business Market to acquire your first enterprise.") +
              button("Browse Business Market", "tab:0", "btnPrimary"),
          )
    }
  </div>`;
}

