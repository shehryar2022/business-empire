import { icon, esc, money, date, button, row, blank, tabs, box, history } from "./shared.js";

export function renderRecords({ d, p, tab, page, isMobile }) {
  const ach = Object.values(p.achievements || {});
  const stats = p.stats || {};
  const labels = [
    "All Transactions",
    "Deeds & Registrations",
    "Tax & Purchase Receipts",
    "Achievements & Stats",
  ];
  const ledgerView = () =>
    history(d.logs) +
    `<div class="actionCluster" style="margin-top:10px;">
      ${page ? button("Newer", "newer", "btnGhost") : ""}
      ${(page + 1) * 40 < d.total ? button("Older", "older", "btnGhost") : ""}
    </div>`;

  const views = [
    ledgerView,
    () => history(d.documents || []),
    () => history(d.taxReceipts?.length ? d.taxReceipts : d.purchases || []),
    () => `<div class="recordsStatsSplit">
      <div class="glassSubCard">
        <small class="kicker">Career totals</small>
        ${row("Business Profit Collected", `<span class="num pos">${money(stats.collectedProfit || 0)} WC</span>`)}
        ${row("Property Rent Collected", `<span class="num pos">${money(stats.collectedRent || 0)} WC</span>`)}
        ${row("Total Taxes Paid (BC eq)", `<span class="num">${money(stats.taxPaidTotal || 0)} BC</span>`)}
        ${row("Market Trades Executed", `<span class="num">${stats.trades || 0}</span>`)}
        ${row("P2P Transfers Completed", `<span class="num">${stats.transfers || 0}</span>`)}
        ${row("Currency Conversions", `<span class="num">${stats.conversions || 0}</span>`)}
        ${row("Calls / SMS Sent", `<span class="num">${stats.callsMade || 0} / ${stats.smsSent || 0}</span>`)}
      </div>
      <div class="glassSubCard">
        <small class="kicker">Unlocked Milestones (${ach.length})</small>
        <div class="achGrid">
          ${
            ach.length
              ? ach
                  .map(
                    (x) =>
                      `<div class="achTile">${icon("Award")}<div><strong>${esc(x.title)}</strong><small>${date(x.t)}</small></div></div>`,
                  )
                  .join("")
              : blank("Complete milestones to unlock records.")
          }
        </div>
      </div>
    </div>`,
  ];

  if (isMobile) {
    return `<div class="mobSectionStack">
      ${tabs(labels, tab)}
      ${box(labels[tab], views[tab]())}
    </div>`;
  }

  return `<div class="recordsShell">
    <nav class="glassPanel recordsSpine" aria-label="Archive Categories">
      <small class="kicker">Player Archive</small>
      ${labels.map((l, i) => button(l, "tab:" + i, `spineBtn ${tab === i ? "active" : ""}`)).join("")}
    </nav>
    <section class="glassPanel recordsStage">
      <div class="panelHead founderBanner archiveBanner"><span class="founderCrest">${icon("History")}</span>
        <div>
          <small class="kicker">Empire vault</small>
          <h2>${labels[tab]}</h2>
        </div>
        <span class="num mutedProse">${d.total || 0} total logs</span>
      </div>
      ${views[tab]()}
    </section>
  </div>`;
}

