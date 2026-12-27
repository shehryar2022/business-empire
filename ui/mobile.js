import {
  sims,
  packs,
  ROTATING_PACK_TEMPLATES,
  CUSTOM_SIM_FEE_WC,
  FREE_EXEC_PACK,
} from "../catalog.js";
import { ECONOMY_CONFIG, getPurchaseTaxRate } from "../economy.config.js";
import {
  apps,
  ai,
  icon,
  esc,
  money,
  date,
  find,
  button,
  box,
  blank,
  row,
  input,
  form,
  history,
  myId,
  dirId,
  others,
  playerName,
  taxStatusSummary,
  formatDataMb,
  formatCountdown,
  getClientActivePackages,
  getClientTransferPolicy,
} from "./shared.js";

function renderEmpirePay({ d, p, payTab, hideBalance }) {
  const mask = (v) => (hideBalance ? "••••••" : v);
  const tax = p.tax || {
    principal: { BC: 0, WC: 0, BE: 0 },
    penalty: { BC: 0, WC: 0, BE: 0 },
    maintenance: 0,
    paid: 0,
  };
  const taxInfo = taxStatusSummary(tax, d.t);
  const dueBC = (tax.principal?.BC || 0) + (tax.penalty?.BC || 0);
  const dueWC = (tax.principal?.WC || 0) + (tax.penalty?.WC || 0);
  const dueBE = (tax.principal?.BE || 0) + (tax.penalty?.BE || 0);
  const dueMaint = tax.maintenance || 0;

  const subTabs = [
    ["overview", "Services"],
    ["send", "Transfers"],
    ["tax", `Taxes${taxInfo.debtEquiv > 0 ? " (!)" : ""}`],
  ];

  const actions = [
    ["Send money", "Send", "wallet:transfer"],
    ["Receive", "ArrowLeftRight", "receiveQR"],
    ["Deposit", "Landmark", "wallet:deposit"],
    ["Withdraw", "Wallet", "wallet:withdraw"],
    ["Exchange", "Coins", "wallet:exchange"],
    ["SIM to bank", "CardSim", "openSimTab:transfer"],
    ["My card", "CreditCard", "empireCard"],
    ["Pay tax", "Receipt", "payTab:tax"],
  ];
  const shortcuts = (start) =>
    actions
      .slice(start, start + 4)
      .map(([label, glyph, act]) =>
        button(`<i>${icon(glyph)}</i>${label}`, act, "cashAction"),
      )
      .join("");
  const overviewBody = `<small>Bank · 0.25% per completed hour on the minimum held balance. Interest pays to BC wallet.</small><div class="cashMenu">${shortcuts(4)}</div>`;
  const recent = d.logs.filter((entry) => !entry.shifts).slice(0, 6);
  const activity = `<section class="cashActivity"><div class="panelHead"><strong>Recent activity</strong>${button("See all", "nav:6", "cashLink")}</div>
    ${
      recent
        .map((l) => {
          const value = l.bankDelta ?? l.simDelta ?? l.delta;
          return button(
            `<i>${icon(value > 0 ? "TrendingUp" : value < 0 ? "ArrowUpRight" : "Receipt")}</i><span>${esc(l.label)}<small>${date(l.t)}</small></span><b class="${value > 0 ? "inflow" : ""}">${mask((value > 0 ? "+" : "") + money(value) + " " + (l.bankDelta ? "BC" : l.simDelta ? "WC" : l.c))}</b>`,
            "receipt:" + l.id,
            "cashRow",
          );
        })
        .join("") || blank("Your transactions will appear here.")
    }</section>`;

  const sendFxBody = `<div class="splitPair">
    ${box(
      "P2P Transfer (2.5% tax)",
      `<p class="mutedProse">Send BC or WC to any player by Directory, 9-digit UID, or SIM number. Earned cap left: <strong class="num">${money(p.earned)} BC eq</strong>.</p>` +
        button(icon("Send") + "Send Money", "wallet:transfer", "btnPrimary"),
    )}
    ${box(
      "FX Desk · 2% tax",
      `<p class="mutedProse">100 BC → 24.50 WC · One way only · Keep BC for taxes. Each WC business or WC property earns 1 BE per 24h. Daily FX cap left: <strong class="num">${Math.max(0, ECONOMY_CONFIG.dailyConversionCapBC - (p.used || 0)).toLocaleString()} BC</strong>.</p>` +
        button(
          icon("ArrowLeftRight") + "Convert Currency",
          "wallet:exchange",
          "btnAccent",
        ),
    )}
  </div>`;

  const dailyHistory = (tax.history || []).slice(0, 8);
  const taxBody = `<div class="glassSubCard">
    <div class="panelHead">
      <div>
        <small class="${tax.frozen ? "neg" : "kicker"}">Daily 24h Ownership Tax Authority</small>
        <h3>${tax.frozen ? "Account Frozen (7+ Days Unpaid)" : "Status: " + esc(taxInfo.label)}</h3>
      </div>
      ${taxInfo.debtEquiv > 0 ? button(icon("Coins") + "Pay All Taxes", "payTax:all", "btnPrimary") : '<span class="pos statusLabel">Clear</span>'}
    </div>
    <div class="splitPair">
      <div>
        ${row("BC Tax + Penalty", `<span class="num ${dueBC ? "neg" : ""}">${money(dueBC)} BC</span>`)}
        ${row("Property Maintenance", `<span class="num ${dueMaint ? "neg" : ""}">${money(dueMaint)} BC</span>`)}
        <div class="actionCluster" style="margin-top:8px;">
          ${dueBC ? button("Pay BC Tax", "payTax:BC", "btnPrimary") : ""}
          ${dueMaint ? button("Maintain Properties", "payTax:maintenance", "btnGhost") : ""}
        </div>
      </div>
      <div>
        ${row("WC Tax + Penalty", `<span class="num ${dueWC ? "neg" : ""}">${money(dueWC)} WC</span>`)}
        ${row("BE Tax + Penalty", `<span class="num ${dueBE ? "neg" : ""}">${money(dueBE)} BE</span>`)}
        ${row("Freeze Buffer", tax.frozen ? '<span class="neg">FROZEN</span>' : `${taxInfo.daysLeft} days remaining`)}
        <div class="actionCluster" style="margin-top:8px;">
          ${dueWC ? button("Pay WC Tax", "payTax:WC", "btnPrimary") : ""}
          ${dueBE ? button("Pay BE Tax", "payTax:BE", "btnAccent") : ""}
        </div>
      </div>
    </div>
    ${
      dailyHistory.length
        ? `<div class="divider"></div><small class="kicker">Recent 24h Assessments</small>` +
          dailyHistory
            .map((h) =>
              row(
                date(h.t) + ` (${h.days}d)`,
                `<span class="num">${money(h.BC)} BC · ${money(h.WC)} WC · ${money(h.BE)} BE</span>`,
              ),
            )
            .join("")
        : ""
    }
  </div>`;

  return `<div class="walletPage">
    <div class="cashCover">
      <div class="cashBrand"><i>EP</i><span>Empire<b>Pay</b><small>${esc(p.name)} · ${esc(myId(p))}</small></span>${button(icon("CreditCard") + " Game card", "empireCard", "cashCard")}</div>
      <div class="cashBalance">
        <div><small>Available balance ${p.tax.frozen ? "· Frozen" : ""}</small>
        <strong>${mask(money(p.BC))} <em>BC</em></strong></div>
        ${button(icon(hideBalance ? "EyeOff" : "Eye") + (hideBalance ? " Show" : " Hide"), "toggleMask", "cashCard")}
      </div>
      <div class="cashPockets">${[
        ["Bank", "BC", p.bank],
        ["White cash", "WC", p.WC],
        ["Bullion", "BE", p.BE],
      ]
        .map(
          ([label, c, val]) =>
            `<span><small>${label}</small><b>${mask(money(val))} ${c}</b></span>`,
        )
        .join("")}</div>
    </div>
    <div class="cashMenu featuredCash">${shortcuts(0)}</div>
    <div class="cashTabs">${subTabs.map(([k, lbl]) => button(lbl, "payTab:" + k, payTab === k ? "chosen" : "")).join("")}</div>
    <div class="cashBody">${payTab === "tax" ? taxBody : payTab === "send" ? sendFxBody : overviewBody}</div>
    ${activity}
  </div>`;
}

function freePackCard(sim, now) {
  if (sim?.type !== "S2") return "";
  const today = Math.floor(now / 86400000);
  const claimedToday = sim.freeDay === today;
  const activeFree = getClientActivePackages(sim, now).some(
    (pk) => pk.id === FREE_EXEC_PACK.id,
  );
  return `<div class="glassSubCard simPkgCard">
    <small class="tealText">Executive SIM Daily Complimentary Pack</small>
    <h3>${FREE_EXEC_PACK.dataMb} MB · ${FREE_EXEC_PACK.minutes}m Call · ${FREE_EXEC_PACK.sms} SMS</h3>
    <p class="mutedProse">${FREE_EXEC_PACK.hours}h window · ${FREE_EXEC_PACK.transfersPerDay}/day SIM → Bank (${FREE_EXEC_PACK.maxPerTransfer.toLocaleString()} WC max). ${claimedToday ? "Already claimed today (UTC)." : activeFree ? "Currently active." : "Ready to claim free."}</p>
    ${!claimedToday && !activeFree ? button(icon("Package") + "Claim Free Daily Pack", "claimFreePack", "btnAccent") : ""}
  </div>`;
}

function simCatalogList(arr, p) {
  return `<div class="simShelf">${arr
    .map((a) => {
      const pTax = getPurchaseTaxRate(a);
      const ownedTier = a.kind === "SIM" && p.sim?.type === a.id;
      return `<div class="glassSubCard simPkgCard">
        <div class="simChip">${icon("CardSim")}<b>${esc(a.name)}</b><small>EMPIRE · 5G</small></div>
        <h3>${esc(a.name)}</h3>
        <p class="mutedProse">${esc(a.desc || "")}</p>
        ${row("SIM price", `<span class="num">${a.price.toLocaleString()} ${a.c || "BC"} (+${Number((pTax.rate * 100).toFixed(2))}%)</span>`)}
        ${ownedTier ? `<span class="pos statusLabel">Active · ${esc(p.sim.id)}</span>` : button("Inspect & Acquire", "detail:" + a.id, "btnPrimary")}
      </div>`;
    })
    .join("")}</div>`;
}

function simPackageCard(a) {
  const taxRate = ECONOMY_CONFIG.simPackagePurchaseTaxRate;
  const baseCents = a.price * 100;
  const taxCents = Math.round(baseCents * taxRate);
  const totalCents = baseCents + taxCents;
  const cur = a.c || "BC";
  const cardCls = a.isRare
    ? "glassSubCard simPkgCard rare"
    : a.isRotating
      ? "glassSubCard simPkgCard rotating"
      : "glassSubCard simPkgCard";
  const tagLabel = a.isRare
    ? `Rare 1% Drop · ${a.period} BC`
    : a.isRotating
      ? `Cycle Rotating · ${a.period} (${cur})`
      : `${a.period} Tier · ${cur}`;
  return `<article class="${cardCls}">
    <div class="panelHead">
      <small class="${a.isRare ? "warn" : "tealText"}">${esc(tagLabel)}</small>
      <span class="num mutedProse">${esc(a.id)}</span>
    </div>
    <h3>${esc(a.name)}</h3>
    <p class="mutedProse">${esc(a.desc || "")}</p>
    <div class="bundleStats"><b>${formatDataMb(a.dataMb)}</b><span>${a.minutes} min · ${a.sms} SMS</span></div><details><summary>Rates and limits</summary>
    ${row("Base Price", `<span class="num">${a.price.toLocaleString()} ${cur}</span>`)}
    ${row("Purchase Tax (2.5%)", `<span class="num">${money(taxCents)} ${cur}</span>`)}
    ${row("Total Checkout", `<strong class="num goldText">${money(totalCents)} ${cur}</strong>`)}
    ${row("Validity", `${a.days} Day${a.days > 1 ? "s" : ""}`)}
    ${row("Data / Call / SMS", `${formatDataMb(a.dataMb)} · ${a.minutes}m · ${a.sms} SMS`)}
    ${row("Transfer Limits", `${a.transfersPerDay}/d · ${a.maxPerTransfer.toLocaleString()} max · ${a.dailyAmount.toLocaleString()}/d`)}
    </details>
    ${button(icon("Package") + `Buy · ${money(totalCents)} ${cur}`, "detail:" + a.id, a.isRare ? "btnAccent" : "btnPrimary")}
  </article>`;
}

function renderSimWorkspace({
  d,
  p,
  sim,
  now,
  simTab,
  packFilter,
  simHistFilter,
}) {
  const activePacks = getClientActivePackages(sim, now);
  const policy = getClientTransferPolicy(d, sim, now);
  const simOffers = d.simOffers || {
    schedule: {},
    dailyRotating: ROTATING_PACK_TEMPLATES.Daily[0],
    weeklyRotating: ROTATING_PACK_TEMPLATES.Weekly[0],
    monthlyRotating: ROTATING_PACK_TEMPLATES.Monthly[0],
    rare: [],
  };
  const totalDataCap = Math.max(
    1,
    activePacks.reduce((s, pk) => s + (pk.totalDataMb || pk.dataMb || 0), 0),
  );
  const totalMsCap = Math.max(
    1,
    activePacks.reduce((s, pk) => s + (pk.totalMs || pk.ms || 0), 0),
  );
  const totalSmsCap = Math.max(
    1,
    activePacks.reduce((s, pk) => s + (pk.totalSms || pk.sms || 0), 0),
  );
  const minsLeft = Math.floor((sim.ms || 0) / 60000);
  const secsLeft = Math.floor(((sim.ms || 0) % 60000) / 1000);

  const navTabs = `<div class="segTabs">
    ${[
      ["home", "SIM Home"],
      ["market", "Marketplace"],
      ["transfer", "SIM → Bank"],
      ["history", "SIM History"],
      ["hardware", "SIM Hardware"],
    ]
      .map(([k, lbl]) =>
        button(lbl, "simTab:" + k, `segTab ${simTab === k ? "active" : ""}`),
      )
      .join("")}
  </div>`;

  const lockedNotice = !policy.hasActivePackage
    ? `<div class="glassSubCard simLockBanner">
        <div>
          <strong class="warn">Active SIM Package Required</strong>
          <small class="mutedProse">Calls, SMS messaging, SIM-to-BC-Bank transfers, and data sessions stay locked until a package is activated.</small>
        </div>
        ${button(icon("Package") + "Browse Packages", "simTab:market", "btnPrimary")}
      </div>`
    : "";

  const homeView = `
    <section class="simGlassHero">
      <div class="panelHead">
        <div>
          <small class="tealText">${esc(find(sim.type).name)} · TELECOM TERMINAL</small>
          <h2 class="num">${esc(sim.id)} ${button(icon("Copy") + "Copy", "copyVal:" + sim.id, "btnText")}</h2>
        </div>
        <span class="${policy.hasActivePackage ? "pos" : "warn"} statusLabel">
          ${policy.hasActivePackage ? `${activePacks.length} Active Package${activePacks.length > 1 ? "s" : ""}` : "No Active Package"}
        </span>
      </div>
      <div class="simHeroGrid">
        <div class="glassSubCard">
          <small class="pos">SIM Monetary Balance (WC)</small>
          <strong class="num pos heroStat">${money(sim.balance || 0)} WC</strong>
          <small class="mutedProse">Transfers directly to Recipient BC Bank</small>
        </div>
        <div class="glassSubCard">
          <small>Package Validity Window</small>
          <strong class="num heroStat">${policy.hasActivePackage ? formatCountdown(sim.expiry - now) : "Inactive"}</strong>
          <small class="mutedProse">${policy.hasActivePackage ? "Max expiry " + date(sim.expiry) : "Activate any package"}</small>
        </div>
        <div class="glassSubCard">
          <small>Daily SIM → Bank Quota (${esc(policy.policy)})</small>
          <strong class="num heroStat">${policy.hasActivePackage ? `${policy.remainingCount}/${policy.transfersPerDay} left` : "Locked"}</strong>
          <small class="mutedProse">${policy.hasActivePackage ? `Max ${policy.maxPerTransfer.toLocaleString()} WC/tx · ${policy.remainingAmount.toLocaleString()} WC/d left` : "Package required"}</small>
        </div>
      </div>
      <div class="simMeterStack">
        <div class="glassSubCard">
          <div class="panelHead"><small>Internet Data</small><strong class="num tealText">${formatDataMb(sim.dataMb || 0)}</strong></div>
          <div class="simProgressTrack"><div class="simProgressFill" style="width:${Math.min(100, Math.round(((sim.dataMb || 0) / totalDataCap) * 100))}%"></div></div>
        </div>
        <div class="glassSubCard">
          <div class="panelHead"><small>Voice Minutes</small><strong class="num">${minsLeft}m ${secsLeft}s</strong></div>
          <div class="simProgressTrack"><div class="simProgressFill" style="width:${Math.min(100, Math.round(((sim.ms || 0) / totalMsCap) * 100))}%"></div></div>
        </div>
        <div class="glassSubCard">
          <div class="panelHead"><small>SMS Allowance</small><strong class="num goldText">${sim.sms || 0} SMS</strong></div>
          <div class="simProgressTrack"><div class="simProgressFill gold" style="width:${Math.min(100, Math.round(((sim.sms || 0) / totalSmsCap) * 100))}%"></div></div>
        </div>
      </div>
      <div class="actionCluster">
        ${button(icon("Package") + "Buy SIM Package", "simTab:market", "btnPrimary")}
        ${button(icon("Send") + "Transfer SIM → BC Bank", "simTab:transfer", "btnAccent")}
        ${button(icon("History") + "SIM History", "simTab:history", "btnGhost")}
        ${button(icon("MessageCircle") + "Messages", "app:4", "btnGhost")}
        ${button(icon("Phone") + "Calls", "app:5", "btnGhost")}
      </div>
    </section>
    ${lockedNotice}
    <div class="splitPair">
      <div class="glassSubCard">
        <div class="panelHead">
          <div>
            <small class="kicker">Independent Package Lifecycle</small>
            <h3>Active SIM Packages (${activePacks.length})</h3>
          </div>
          <small class="mutedProse">FIFO · Zero Rollover</small>
        </div>
        ${
          activePacks.length
            ? `<div class="simActivePkgList">${activePacks
                .map(
                  (pk) => `<div class="glassSubCard">
                    <div class="panelHead">
                      <small class="tealText">${esc(pk.period || "Package")} · ${esc(pk.id)}</small>
                      <span class="num pos">${formatCountdown(pk.expiresAt - now)} left</span>
                    </div>
                    <strong>${esc(pk.name)}</strong>
                    ${row("Data Remaining", `<span class="num">${formatDataMb(pk.dataMb)} / ${formatDataMb(pk.totalDataMb || pk.dataMb)}</span>`)}
                    ${row("Voice / SMS", `<span class="num">${Math.floor((pk.ms || 0) / 60000)}m · ${pk.sms || 0} SMS</span>`)}
                    ${row("Transfer Tier", `<span class="num">${pk.transfersPerDay || 0}/d · ${(pk.maxPerTransfer || 0).toLocaleString()} max</span>`)}
                    <small class="mutedProse">Expires ${date(pk.expiresAt)}</small>
                  </div>`,
                )
                .join("")}</div>`
            : blank(
                "No active SIM packages. New cycles never disrupt purchased active plans.",
              )
        }
      </div>
      <div class="glassSubCard">
        <small class="kicker">Package-Based Internet Terminal</small>
        <h3>${icon("Wifi")} Launch Data Session</h3>
        <p class="mutedProse">Run encrypted Empire telemetry or market feeds using your active SIM data pool (${formatDataMb(sim.dataMb || 0)} left).</p>
        ${
          policy.hasActivePackage &&
          (sim.dataMb || 0) >= ECONOMY_CONFIG.simTariffs.dataSessionMbMin
            ? form(
                "useData",
                `<select name="text">
                  <option value="Market Ticker Sync">Market Ticker Sync</option>
                  <option value="Empire Cloud Backup">Empire Cloud Backup</option>
                  <option value="Executive Video Feed">Executive Video Feed</option>
                </select>` +
                  input(
                    "qty",
                    `MB (${ECONOMY_CONFIG.simTariffs.dataSessionMbMin}–${ECONOMY_CONFIG.simTariffs.dataSessionMbMax})`,
                    "number",
                  ),
                "Use Package Data (MB)",
              )
            : `<p class="warn">Activate a SIM package with at least ${ECONOMY_CONFIG.simTariffs.dataSessionMbMin} MB data to run Internet sessions.</p>`
        }
        ${freePackCard(sim, now)}
      </div>
    </div>`;

  const sched = simOffers.schedule || {};
  const rareList = simOffers.rare || [];
  const rotatingList = [
    simOffers.dailyRotating,
    simOffers.weeklyRotating,
    simOffers.monthlyRotating,
  ].filter(Boolean);
  const filteredRotating = rotatingList.filter(
    (v) => packFilter === "ALL" || v.period === packFilter,
  );
  const filteredStd = packs.filter(
    (v) => packFilter === "ALL" || v.period === packFilter,
  );

  const marketView = `
    <div class="planHero"><div><small>MY ALLOWANCE</small><h2>${formatDataMb(sim.dataMb)}</h2><b>${minsLeft} min · ${sim.sms} SMS</b></div>${icon("Wifi")}</div>
    ${freePackCard(sim, now)}
    <details class="rollTimes"><summary>Next bundle refresh</summary>${["daily", "weekly", "monthly"].map((period) => row(period, formatCountdown((sched[period + "NextAt"] || now) - now))).join("")}</details>
    <div class="segTabs">
      ${[
        ["ALL", "All Offers"],
        ["Daily", "Daily (BC Only)"],
        ["Weekly", "Weekly (7d)"],
        ["Monthly", "Monthly (30d)"],
        ["Rare", `Rare BC (${rareList.length})`],
      ]
        .map(([k, lbl]) =>
          button(
            lbl,
            "packFilter:" + k,
            `segTab ${packFilter === k ? "active" : ""}`,
          ),
        )
        .join("")}
    </div>
    ${
      packFilter === "Rare"
        ? rareList.length
          ? `<div class="simMarketGrid">${rareList.map(simPackageCard).join("")}</div>`
          : `<div class="glassSubCard"><small class="warn">Rare 1% Drop Status</small><h3>No Rare BC Offer Unlocked This Cycle</h3><p class="mutedProse">Weekly and Monthly Rare BC offers independently trigger with a 1% chance per player at cycle start.</p></div>`
        : `${rareList.length ? `<div class="glassSubCard"><small class="warn">Rare 1% BC Offer Unlocked!</small><div class="simMarketGrid">${rareList.map(simPackageCard).join("")}</div></div>` : ""}
          ${filteredRotating.length ? `<div class="glassSubCard"><small class="tealText">Current Cycle Rotating Offers</small><div class="simMarketGrid">${filteredRotating.map(simPackageCard).join("")}</div></div>` : ""}
          <div class="simMarketGrid">${filteredStd.map(simPackageCard).join("")}</div>`
    }`;

  // CRITICAL SIM-TO-BC-BANK TRANSFER DESK: Any player in directory is eligible as recipient (no recipient SIM required)
  const recipients = others(d, p);
  const transferView = `
    ${lockedNotice}
    <div class="splitPair">
      <div class="glassSubCard">
        <small class="goldText">SIM Monetary Balance → Recipient BC Bank Account</small>
        <h3>Transfer to Player BC Bank</h3>
        <p class="mutedProse">Debits your <strong>SIM Monetary Balance</strong> (+2.5% fee displayed separately) and credits the <strong>recipient's BC Bank Account</strong> immediately. Shared earned limit remaining ${money(p.earned)} BC. Google sign-in required to send.</p>
        ${
          !policy.hasActivePackage
            ? `<p class="warn">Activate any SIM package before initiating transfers.</p>` +
              button(
                icon("Package") + "Choose SIM Package",
                "simTab:market",
                "btnPrimary",
              )
            : form(
                "simTransfer",
                (recipients.length
                  ? '<select name="to">' +
                    recipients
                      .map(
                        (u) =>
                          `<option value="${dirId(u)}">${esc(u.name)} · UID ${dirId(u)}${u.simId ? " · SIM " + u.simId : " · BC Bank Ready"}</option>`,
                      )
                      .join("") +
                    "</select>"
                  : "") +
                  '<input name="toManual" type="text" inputmode="numeric" pattern="\\d{9}" maxlength="9" placeholder="Or enter recipient 9-digit UID or SIM number" aria-label="Recipient 9-digit UID or SIM number">' +
                  input(
                    "qty",
                    `Transfer Amount (Max ${policy.maxPerTransfer.toLocaleString()})`,
                    "number",
                  ),
                "Verify Recipient & Preview Transfer",
              )
        }
      </div>
      <div class="glassSubCard">
        <small class="tealText">Active Transfer Policy · ${esc(policy.policy)}</small>
        ${row("Sender SIM Monetary Balance", `<strong class="num pos">${money(sim.balance || 0)} WC</strong>`)}
        ${row("Destination Account", '<strong class="tealText">Recipient BC Bank</strong>')}
        ${row("Transfers Today", `<span class="num">${policy.usedTodayCount} / ${policy.transfersPerDay}</span>`)}
        ${row("Remaining Count", `<span class="num">${policy.remainingCount} transfers</span>`)}
        ${row("Max Per Transfer", `<span class="num">${policy.maxPerTransfer.toLocaleString()}</span>`)}
        ${row("Remaining Daily Volume", `<span class="num">${policy.remainingAmount.toLocaleString()} / ${policy.dailyAmount.toLocaleString()}</span>`)}
        <div class="divider"></div>
        <small class="kicker">Load Prepaid SIM Balance (${ECONOMY_CONFIG.simLoadMinWC.toLocaleString()}–${ECONOMY_CONFIG.simLoadMaxWC.toLocaleString()} WC + 2.5% Tax)</small>
        ${form("simLoad", input("qty", "WC Amount (1000–100000)", "number"), "Load SIM WC")}
      </div>
    </div>`;

  const usageEntries = (sim.usage || []).filter((u) => {
    if (simHistFilter === "all") return true;
    const cat = u.category || "";
    if (cat === simHistFilter) return true;
    const lt = String(u.type || "").toLowerCase();
    if (simHistFilter === "pack_buy")
      return (
        lt.includes("purchased") ||
        lt.includes("activated") ||
        lt.includes("free pack")
      );
    if (simHistFilter === "pack_expire") return lt.includes("expired");
    if (simHistFilter === "money_sent") return lt.includes("sent");
    if (simHistFilter === "money_received") return lt.includes("received");
    if (simHistFilter === "call") return lt.includes("call");
    if (simHistFilter === "sms") return lt.includes("sms");
    if (simHistFilter === "data") return lt.includes("data");
    return false;
  });

  const historyView = `
    <div class="segTabs">
      ${[
        ["all", "All"],
        ["pack_buy", "Purchases"],
        ["pack_expire", "Expiries"],
        ["money_sent", "Bank Sent"],
        ["money_received", "Received"],
        ["call", "Calls"],
        ["sms", "SMS"],
        ["data", "Data"],
      ]
        .map(([k, lbl]) =>
          button(
            lbl,
            "simHistFilter:" + k,
            `segTab ${simHistFilter === k ? "active" : ""}`,
          ),
        )
        .join("")}
    </div>
    <div class="glassSubCard">
      <small class="tealText">SIM Telecom &amp; Transfer Ledger (${usageEntries.length})</small>
      ${
        usageEntries.length
          ? usageEntries
              .map((u) =>
                row(
                  `<strong>${esc(u.type)}</strong> · ${esc(u.detail)}`,
                  u.cost
                    ? `<span class="num">${money(u.cost)} ${esc(u.currency || "WC")}</span> · ${date(u.t)}`
                    : date(u.t),
                ),
              )
              .join("")
          : blank("No matching SIM activity recorded yet.")
      }
    </div>`;

  const upgradeSims = sims.filter(
    (s) => Number(s.id.slice(1)) > Number(sim.type.slice(1)),
  );
  const hardwareView = `
    <div class="splitPair">
      <div class="glassSubCard">
        <small class="tealText">Installed Hardware</small>
        <h3>${esc(find(sim.type).name)}</h3>
        ${row("9-Digit SIM Number", `<span class="num">${esc(sim.id)}</span>`)}
        ${
          sim.type !== "S0"
            ? `<div class="divider"></div><small class="kicker">Custom 9-Digit SIM Number (${CUSTOM_SIM_FEE_WC} WC + 2.5% Tax)</small>` +
              form(
                "customSim",
                `<input required name="simNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Enter 9-digit number (e.g. 399887766)" aria-label="Custom 9-digit SIM number">`,
                `Set Custom Number · ${CUSTOM_SIM_FEE_WC} WC`,
              )
            : `<p class="mutedProse">Basic SIM assigns a random 9-digit number. Upgrade to Premium or Executive SIM to choose a custom number.</p>`
        }
      </div>
      <div>${upgradeSims.length ? box("Upgrade SIM Tier", simCatalogList(upgradeSims, p)) : box("Maximum SIM Tier", '<p class="mutedProse">Executive SIM is the highest SIM hardware tier.</p>')}</div>
    </div>`;

  const viewMap = {
    home: homeView,
    market: marketView,
    transfer: transferView,
    history: historyView,
    hardware: hardwareView,
  };
  return simTab === "market"
    ? marketView
    : navTabs + (viewMap[simTab] || homeView);
}

export function renderMobileSection({
  d,
  p,
  now,
  app,
  payTab,
  packFilter,
  simTab,
  simHistFilter,
  chat,
  offset,
  settings,
  hideBalance,
}) {
  const sim = p.sim;
  const activeApp = app;
  const activePacks = getClientActivePackages(sim, now);
  const minsLeft = sim ? Math.floor((sim.ms || 0) / 60000) : 0;
  const secsLeft = sim ? Math.floor(((sim.ms || 0) % 60000) / 1000) : 0;
  const simActive = activePacks.length > 0;
  const taxInfo = taxStatusSummary(p.tax, now);

  const noSimBanner =
    activeApp === 1
      ? `<div class="simIntro">${icon("CardSim")}<h2>Pick your SIM</h2><p>Get a number for calls, chats and transfers.</p></div>` +
        simCatalogList(sims, p)
      : `<div class="simIntro">${icon("Package")}<h2>Bundle shop</h2><p>Activate a SIM to buy data, voice and SMS bundles.</p>${button("Choose a SIM", "app:1", "btnPrimary")}</div><div class="planPreview">${packs
          .slice(0, 3)
          .map(
            (a) =>
              `<div class="glassSubCard"><b>${esc(a.name)}</b><strong>${formatDataMb(a.dataMb)}</strong><small>${a.minutes} min · ${a.sms} SMS</small><small>${a.price.toLocaleString()} ${a.c} + tax</small></div>`,
          )
          .join("")}</div>`;

  const people = others(d, p).sort(
    (a, b) =>
      Number(!!p.contacts[b.uid]) - Number(!!p.contacts[a.uid]) ||
      a.name.localeCompare(b.name),
  );
  const avatar = (u) =>
    `<i class="personPic" style="--hue:${Number(dirId(u).slice(-3)) % 360 || 210}">${esc(
      u.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase(),
    )}</i>`;
  const search = `<input type="search" name="search" placeholder="Search name, UID or SIM" aria-label="Search players">`;
  const personData = (u) => esc([u.name, dirId(u), u.simId || ""].join(" "));
  const renderContacts =
    () => `<div class="addressBook"><div class="myContact">${avatar(p)}<div><strong>${esc(p.name)}</strong><small>My card · ${esc(myId(p))}</small></div>${button("Copy ID", "copyVal:" + myId(p), "softBtn")}</div>
    ${search}<h3>Players · ${people.length}</h3>
    ${
      people
        .map(
          (u) => `<section class="personLine" data-person="${personData(u)}">
    <div class="personTop">${avatar(u)}<span><strong>${esc(u.name)}</strong><small>${esc(dirId(u))}${u.simId ? " · SIM " + esc(u.simId) : ""}</small></span>
    ${p.contacts[u.uid] ? icon("CheckCircle2") : button(icon("Plus") + " Save", "contact:" + u.uid, "softBtn")}</div>
    <div class="personButtons">${p.blocked[u.uid] ? "" : button(icon("MessageCircle") + "Chat", "chat:" + u.uid) + button(icon("Phone") + "Call", "dial:" + u.uid)}
    ${button(p.blocked[u.uid] ? "Unblock" : "Block", "block:" + u.uid)}${button("Report", "report:" + u.uid)}</div></section>`,
        )
        .join("") || blank("No other players yet.")
    }</div>`;
  const renderMessages = () => {
    if (!chat) {
      const latest = new Map();
      for (const msg of d.messages || [])
        latest.set(msg.from === p.uid ? msg.to : msg.from, msg);
      return `<div class="inbox"><div class="panelHead"><h3>Chats</h3>${button(icon("Plus") + " New chat", "app:3", "softBtn")}</div>${search}
      ${
        [...people]
          .sort(
            (a, b) => (latest.get(b.uid)?.t || 0) - (latest.get(a.uid)?.t || 0),
          )
          .map((u) => {
            const last = latest.get(u.uid),
              unread = d.counts[u.uid] || 0;
            return `<button type="button" data-person="${personData(u)}" class="chatLine" data-act="chat:${u.uid}">${avatar(u)}
          <span><strong>${esc(u.name)}</strong><small>${last ? esc((last.from === p.uid ? "You · " : "") + last.text) : "Start a chat · " + esc(dirId(u))}</small></span>
          ${unread ? `<b>${unread} unread</b>` : icon("ChevronRight")}</button>`;
          })
          .join("") || blank("No conversations yet.")
      }</div>`;
    }
    const hasSms = sim && simActive && sim.sms > 0;
    return `<div class="smsRoom">
      <div class="chatBar">${button(icon("ChevronLeft") + " Chats", "app:4", "softBtn")}<strong>${playerName(d, chat)}</strong>${button(icon("Phone") + " Call", "dial:" + chat, "softBtn")}</div>
      <div id="thread" class="chatWall">
      ${d.more ? button("Earlier messages", "earlier", "softBtn") : ""}
      ${d.thread.map((m) => `<div class="bubble ${m.from === p.uid ? "mine" : ""}"><span>${esc(m.text)}</span><time>${new Date(m.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div>`).join("") || blank("Say hello to start the conversation.")}
      ${offset ? button("Later messages", "later", "softBtn") : ""}</div>
      ${hasSms ? form("message", input("text", "Private message"), icon("Send") + " Send") + `<small>${sim.sms} SMS left</small>` : button(sim ? "Get an SMS package" : "Activate a SIM", sim ? "app:2" : "app:1", "softBtn")}
    </div>`;
  };
  const renderCalls = () => `<div class="dialer">
    <section><small>${sim ? minsLeft + "m " + secsLeft + "s available" : "SIM required"}</small>
      <form class="dialForm" data-op="phoneDial">
        <input name="number" aria-label="UID or SIM number" placeholder="UID or SIM number" maxlength="9" pattern="[0-9]{9}" required inputmode="numeric">
        <div class="dialPad">${["1", "2 ABC", "3 DEF", "4 GHI", "5 JKL", "6 MNO", "7 PQRS", "8 TUV", "9 WXYZ", "Clear", "0", "⌫"].map((key, i) => button(key.split(" ")[0] + "<small>" + (key.split(" ")[1] || "") + "</small>", "digit:" + i)).join("")}</div>
        <button class="callNow" type="submit">${icon("Phone")} Call</button>
      </form>
      <div class="callLinks">${button("Contacts", "app:3", "softBtn")}${button(sim ? "Get minutes" : "Get SIM", sim ? "app:2" : "app:1", "softBtn")}</div>
    </section>
    <section><h3>Recents</h3>${
      d.calls
        .map((c) => {
          const peer = p.uid === c.from ? c.to : c.from;
          return button(
            `${icon("Phone")}<span>${playerName(d, peer)}<small>${date(c.t)}</small></span><b>${esc(c.state)} · ${Math.max(0, Math.floor(((c.end || d.t) - (c.start || c.end || d.t)) / 1000))}s</b>`,
            "dial:" + peer,
            "callLine",
          );
        })
        .join("") || blank("No calls yet.")
    }
    <small>Both players need call minutes. Only connected time uses your package.</small></section></div>`;
  const renderSettings = () => `<div class="osPrefs"><h3>Preferences</h3>
    ${[
      ["sound", "Sound", "Activity"],
      ["notifications", "Notifications", "Bell"],
      ["motion", "Motion", "Sparkles"],
      ["compact", "Compact layout", "Layers"],
    ]
      .map(([k, l, g]) => {
        const on = settings[k] !== false;
        return `<button type="button" class="switchLine" role="switch" aria-checked="${on}" data-act="pref:${k}">${icon(g)}${l}<i></i></button>`;
      })
      .join("")}
    <h3>Graphics quality</h3><div class="qualityModes">${["auto", "high", "balanced", "eco"].map((mode) => button(mode, "quality:" + mode, (settings.quality || "auto") === mode ? "selected" : "")).join("")}</div></div>`;

  const appViews = [
    () => renderEmpirePay({ d, p, payTab, hideBalance }),
    () =>
      sim
        ? renderSimWorkspace({
            d,
            p,
            sim,
            now,
            simTab,
            packFilter,
            simHistFilter,
          })
        : noSimBanner,
    () =>
      sim
        ? renderSimWorkspace({
            d,
            p,
            sim,
            now,
            simTab,
            packFilter,
            simHistFilter,
          })
        : noSimBanner,
    renderContacts,
    renderMessages,
    renderCalls,
    renderSettings,
  ];

  const launcher = `<div class="osHome"><div class="osWidget"><small>EMPIRE OS · ${esc(myId(p))}</small>
    <h2>${esc(p.name)}</h2><span>${icon("Wifi")} ${simActive ? formatDataMb(sim.dataMb) + " · " + minsLeft + " min · " + sim.sms + " SMS" : sim ? "Choose a package" : "SIM not installed"}</span></div>
    <div class="osTiles">${apps.map((label, i) => button(`<i class="appGlyph glyph${i}">${i === 0 ? "EP" : icon(ai[i])}${i === 4 && d.unread ? "<b>" + d.unread + "</b>" : i === 0 && taxInfo.debtEquiv ? "<b>!</b>" : ""}</i>${esc(label)}`, "app:" + i)).join("")}</div>
    <div class="osShortcuts">${button(icon("Phone") + " Call", "app:5")}${button(icon("MessageCircle") + " Chats", "app:4")}${button(icon("Wallet") + " Wallet", "app:0")}</div></div>`;
  if (activeApp < 0) return launcher;
  return `<section class="deviceApp phone${activeApp}">
    <div class="osHead">${button(icon("ChevronLeft") + " Apps", "app:-1")}<strong>${esc(apps[activeApp])}</strong>${activeApp === 0 ? button(icon("History") + " Log", "nav:6") : button(icon("Wallet") + " Pay", "app:0")}</div>
    <div class="appWindow">${appViews[activeApp]()}</div>
    <nav class="osDock" aria-label="Phone apps">${apps.map((label, i) => `<button type="button" data-act="app:${i}" title="${esc(label)}" aria-label="${esc(label)}" aria-current="${activeApp === i}">${icon(ai[i])}</button>`).join("")}</nav>
  </section>`;
}
