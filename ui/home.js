import { businesses, houses, vehicles } from "../catalog.js";
import { ECONOMY_CONFIG } from "../economy.config.js";
import {
  icon,
  esc,
  money,
  button,
  row,
  blank,
  chart,
  history,
  myId,
  taxStatusSummary,
  totalAccruedRent,
  totalCollectableProfit,
  owned,
  ownedAllBusinesses,
} from "./shared.js";

function homeMetrics(d, p, now) {
  const ownBiz = ownedAllBusinesses(p);
  const ownProp = owned(p, houses);
  const ownVeh = owned(p, vehicles);
  const occupiedCount = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const readyProfit = totalCollectableProfit(p);
  const readyRent = totalAccruedRent(p, now);
  const totalAssets = ownBiz.length + ownProp.length + ownVeh.length;
  const active = ownBiz.filter((a) => !p.own[a.id].paused);
  const first = active
    .map((a) => p.own[a.id].last + 600000)
    .sort((a, b) => a - b)[0];
  const next = businesses.find((v) => !p.own[v.id]);
  const primaryAction = !ownBiz.length
    ? "detail:B0"
    : next
      ? "detail:" + next.id
      : "nav:1";
  const taxInfo = taxStatusSummary(p.tax, now);
  const bizPerShift = active.reduce(
    (sum, a) =>
      sum +
      Math.max(
        0,
        (a.gross - a.cost) *
          (1 +
            ECONOMY_CONFIG.businessLevelRevenueBonus *
              ((p.own[a.id].level || 1) - 1)),
      ),
    0,
  );
  const rentPerShift = ownProp
    .filter((a) => p.own[a.id]?.tenant)
    .reduce((sum, a) => sum + Math.max(0, a.rent - a.cost), 0);

  return {
    ownBiz,
    ownProp,
    ownVeh,
    occupiedCount,
    readyProfit,
    readyRent,
    totalAssets,
    active,
    first,
    next,
    primaryAction,
    taxInfo,
    bizPerShift,
    rentPerShift,
  };
}

export function renderHome({ d, p, now, isMobile }) {
  const m = homeMetrics(d, p, now);
  const velocity = Math.round(m.bizPerShift + m.rentPerShift);
  const countdownAttr = m.first
    ? `id="countdown" data-seconds="${Math.max(0, Math.ceil((m.first - d.t) / 1000))}"`
    : "";
  const countdownText = m.first ? "" : "Idle";

  if (isMobile) {
    return `<div class="mobHomeWrap">
      <section class="glassHero mobEmpireBanner">
        <div class="heroMetaLine">
          <span>Founder ${esc(myId(p))}</span>
          <span aria-hidden="true">·</span>
          <span>${m.totalAssets} Holdings</span>
          <span aria-hidden="true">·</span>
          <span class="${m.taxInfo.tone}">Tax ${esc(m.taxInfo.label)}</span>
        </div>
        <div class="heroValueRow">
          <div>
            <small class="mutedLabel">Empire Net Worth</small>
            <h1 class="num heroWorth">${d.worth.toLocaleString()} <small>BC</small></h1>
          </div>
          <div class="velocityBadge num pos">+${velocity.toLocaleString()} BC / 10m</div>
        </div>
        <div class="actionCluster">
          ${
            m.readyProfit > 0
              ? button(
                  icon("Coins") + `Collect +${money(m.readyProfit)} BC`,
                  "collectProfit:all",
                  "btnPrimary",
                )
              : button(
                  !m.ownBiz.length
                    ? "Buy First Business"
                    : m.next
                      ? "Acquire " + m.next.name
                      : "Manage Businesses",
                  m.primaryAction,
                  "btnPrimary",
                )
          }
          ${
            m.ownProp.length && m.occupiedCount
              ? button(icon("Building2") + "Collect Rent", "collectRent:all", "btnAccent")
              : ""
          }
        </div>
      </section>

      <div class="mobSnapRail">
        <div class="snapCell">
          <small>Business Ready</small>
          <strong class="num pos">${money(m.readyProfit)} BC</strong>
          <small>${m.active.length} operating</small>
        </div>
        <div class="snapCell">
          <small>Rent Ready</small>
          <strong class="num pos" data-rent="all">+${money(m.readyRent)} BC</strong>
          <small>${m.occupiedCount} leased</small>
        </div>
        <div class="snapCell">
          <small>Next Settlement</small>
          <strong class="num" ${countdownAttr}>${countdownText}</strong>
          <small>10m cycle</small>
        </div>
      </div>

      <section class="glassPanel">
        <div class="panelHead">
          <div>
            <small class="kicker">Shift Velocity</small>
            <h3>Output Trajectory</h3>
          </div>
          ${button("Shift Report", "reportSheet", "btnText")}
        </div>
        ${chart(d.trend.map((l) => l.gross - l.expense), "plotSvg", "#e2b857")}
      </section>

      <div class="mobQuickList">
        ${button(`<span>${icon("Wallet")} Empire Pay · Vault, FX &amp; Tax</span>${icon("ChevronRight")}`, "app:0", "quickNavItem")}
        ${button(`<span>${icon("ChartNoAxesCombined")} Markets · Stocks &amp; Crypto</span>${icon("ChevronRight")}`, "nav:3", "quickNavItem")}
        ${button(`<span>${icon("Car")} Vehicles · Showroom &amp; Garage</span>${icon("ChevronRight")}`, "nav:4", "quickNavItem")}
        ${button(`<span>${icon("Files")} My Records · Ledger &amp; Deeds</span>${icon("ChevronRight")}`, "nav:6", "quickNavItem")}
        ${button(`<span>${icon("User")} Profile &amp; Support</span>${icon("ChevronRight")}`, "nav:7", "quickNavItem")}
      </div>

      <section class="glassPanel">
        <div class="panelHead">
          <h3>Recent Activity</h3>
          ${button("All Records", "nav:6", "btnText")}
        </div>
        ${history(d.logs.slice(0, 4))}
      </section>
    </div>`;
  }

  const sectorShortcuts = [
    ["Businesses", `${m.ownBiz.length}/${businesses.length} Active`, "Briefcase", "nav:1"],
    ["Properties", m.ownProp.length ? `${m.occupiedCount}/${m.ownProp.length} Leased` : `${houses.length} Estates`, "Building2", "nav:2"],
    ["Markets", `${d.q?.length || 10} Live Tickers`, "ChartNoAxesCombined", "nav:3"],
    ["Vehicles", `${m.ownVeh.length}/${vehicles.length} Owned`, "Car", "nav:4"],
    ["Empire Pay", "Vault, FX & Tax", "Wallet", "app:0"],
    ["Mobile OS", p.sim ? `SIM ${esc(p.sim.id)}` : "Setup SIM", "Smartphone", "nav:5"],
    ["My Records", `${d.total || 0} Statements`, "Files", "nav:6"],
    ["Profile", "Identity & Audit", "ShieldCheck", "nav:7"],
  ];

  return `<div class="homeCommandLayout">
    <section class="homeCommandBanner glassHero">
      <div class="bannerIdentity">
        <div class="heroMetaLine">
          <span>Command Headquarters</span>
          <span aria-hidden="true">·</span>
          <span>UID ${esc(myId(p))}</span>
          <span aria-hidden="true">·</span>
          <span>${m.ownBiz.length} Biz · ${m.ownProp.length} Prop · ${m.ownVeh.length} Veh</span>
        </div>
        <h1>${esc(p.name)}</h1>
      </div>
      <div class="bannerValuation">
        <div>
          <small>Total Valuation (BC eq)</small>
          <strong class="num heroWorth">${d.worth.toLocaleString()} BC</strong>
        </div>
        <div>
          <small>10m Operating Velocity</small>
          <strong class="num pos">+${velocity.toLocaleString()} BC</strong>
        </div>
        <div>
          <small>Next Settlement</small>
          <strong class="num" ${countdownAttr}>${countdownText}</strong>
        </div>
      </div>
      <div class="bannerActions">
        ${
          m.readyProfit > 0
            ? button(icon("Coins") + `Collect Profit (+${money(m.readyProfit)} BC)`, "collectProfit:all", "btnPrimary")
            : button((!m.ownBiz.length ? "Buy First Business" : m.next ? "Acquire " + m.next.name : "Manage Ventures") + icon("ChevronRight"), m.primaryAction, "btnPrimary")
        }
        ${m.ownProp.length && m.occupiedCount ? button(icon("Building2") + "Collect Rent", "collectRent:all", "btnAccent") : ""}
        ${button(icon("TrendingUp") + "Shift Report", "reportSheet", "btnGhost")}
      </div>
    </section>

    <div class="homeMainSplit">
      <div class="homeAnalyticsCol">
        <section class="glassPanel">
          <div class="panelHead">
            <div>
              <small class="kicker">Production Curve</small>
              <h3>10-Minute Profit &amp; Rent Velocity</h3>
            </div>
            <div class="inlineMetrics">
              <span>Profit Ready: <strong class="num pos">${money(m.readyProfit)} BC</strong></span>
              <span aria-hidden="true">·</span>
              <span>Rent Ready: <strong class="num pos" data-rent="all">+${money(m.readyRent)} BC</strong></span>
            </div>
          </div>
          ${chart(d.trend.map((l) => l.gross - l.expense), "plotSvg tall", "#e2b857")}
        </section>

        <section class="glassPanel">
          <div class="panelHead">
            <div>
              <small class="kicker">Operations Deck</small>
              <h3>Active Ventures &amp; Estates</h3>
            </div>
            ${button("Open Businesses", "nav:1", "btnText")}
          </div>
          ${
            m.ownBiz.length || m.ownProp.length
              ? `<div class="opsMatrix">
                  ${m.ownBiz
                    .slice(0, 5)
                    .map((a) => {
                      const o = p.own[a.id];
                      const uncol = o.uncollected || 0;
                      return button(
                        `<div><strong>${esc(a.name)}</strong><small>Lv ${o.level} · ${o.paused ? "Paused" : "Operating"}</small></div><span class="num ${uncol > 0 ? "pos" : ""}">${uncol > 0 ? "+" + money(uncol) + " BC" : money(o.profit || 0) + " BC"}</span>`,
                        "detail:" + a.id,
                        "matrixRow",
                      );
                    })
                    .join("")}
                  ${m.ownProp
                    .slice(0, 3)
                    .map((a) => {
                      const o = p.own[a.id];
                      return button(
                        `<div><strong>${esc(a.name)}</strong><small>${o.tenant ? "Leased · " + esc(o.tenant) : "Vacant"} · Cond ${Math.round(o.condition ?? 100)}%</small></div><span class="num pos" ${o.tenant ? `data-rent="${a.id}"` : ""}>${o.tenant ? "+" + money(o.uncollected || 0) + " BC" : "Vacant"}</span>`,
                        "detail:" + a.id,
                        "matrixRow",
                      );
                    })
                    .join("")}
                </div>`
              : blank("Acquire Grocery Store (B0) or Gali Cottage (P0) to begin 10-minute BC settlements.")
          }
        </section>
      </div>

      <aside class="homeIntelCol">
        <section class="glassPanel">
          <div class="panelHead">
            <div>
              <small class="kicker">Compliance &amp; Treasury</small>
              <h3>24h Ownership Tax</h3>
            </div>
            <span class="${m.taxInfo.tone} statusLabel">${esc(m.taxInfo.label)}</span>
          </div>
          ${row("Tax Standing", `<span class="${m.taxInfo.tone}">${esc(m.taxInfo.label)}</span>`)}
          ${row("Freeze Buffer", p.tax?.frozen ? '<span class="neg">Account Frozen</span>' : `${m.taxInfo.daysLeft} days until freeze`)}
          ${row("SIM Network", p.sim ? `<span class="num">${esc(p.sim.id)}</span>` : "Not installed")}
          <div class="actionCluster" style="margin-top:10px;">
            ${button(icon("Receipt") + "Open Tax Desk in Empire Pay", "openPayTax", "btnGhost")}
            ${button(icon("Wallet") + "Open Empire Pay", "app:0", "btnAccent")}
          </div>
        </section>

        <section class="glassPanel">
          <div class="panelHead">
            <div>
              <small class="kicker">Ledger Stream</small>
              <h3>Recent Financial Events</h3>
            </div>
            ${button("Full Ledger", "nav:6", "btnText")}
          </div>
          ${history(d.logs.slice(0, 6))}
        </section>
      </aside>
    </div>

    <section class="sectorDockStrip">
      ${sectorShortcuts
        .map(([title, sub, ic, a]) =>
          button(
            `${icon(ic)}<span class="dockMeta"><strong>${title}</strong><small>${sub}</small></span>${icon("ChevronRight")}`,
            a,
            "sectorDockBtn",
          ),
        )
        .join("")}
    </section>
  </div>`;
}
