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
    ["overview", "Vault & Actions"],
    ["send", "Transfers & FX"],
    ["tax", `Tax Authority${taxInfo.debtEquiv > 0 ? " (!)" : ""}`],
  ];

  const overviewBody = `
    <div class="payActionsGrid">
      ${[
        ["Send Money", "Send", "wallet:transfer"],
        ["Bank Deposit", "Landmark", "wallet:deposit"],
        ["Bank Withdraw", "Wallet", "wallet:withdraw"],
        ["FX Convert (5%)", "ArrowLeftRight", "wallet:exchange"],
        ["SIM → Bank", "CardSim", "openSimTab:transfer"],
        ["Empire Card", "CreditCard", "empireCard"],
        ["Receive ID", "QrCode", "receiveQR"],
        ["Pay Daily Tax", "Receipt", "payTab:tax"],
      ]
        .map(([label, ic, act]) => button(`${icon(ic)}<span>${label}</span>`, act, "payActionTile"))
        .join("")}
    </div>
    <div class="glassSubCard">
      <small class="kicker">Personal BC Bank Vault</small>
      ${row("Bank Vault BC", `<strong class="num goldText">${mask(money(p.bank) + " BC")}</strong>`)}
      ${row("Liquid Cash BC", `<strong class="num">${mask(money(p.BC) + " BC")}</strong>`)}
      <div class="actionCluster" style="margin-top:8px;">
        ${button("Deposit BC", "wallet:deposit", "btnPrimary")}
        ${button("Withdraw BC", "wallet:withdraw", "btnGhost")}
      </div>
    </div>`;

  const sendFxBody = `<div class="splitPair">
    ${box(
      "P2P Transfer (2%–5% Slab Tax)",
      `<p class="mutedProse">Send BC or WC to any player by Directory, 9-digit UID, or SIM number. Earned cap left: <strong class="num">${money(p.earned)} BC eq</strong>.</p>` +
        button(icon("Send") + "Send Money", "wallet:transfer", "btnPrimary"),
    )}
    ${box(
      "FX Desk (BC · WC · BE · 5% Tax)",
      `<p class="mutedProse">1 WC = 4 BC · 1 BE = 200 WC = 800 BC. Daily FX cap left: <strong class="num">${Math.max(0, ECONOMY_CONFIG.dailyConversionCapBC - (p.used || 0)).toLocaleString()} BC</strong>.</p>` +
        button(icon("ArrowLeftRight") + "Convert Currency", "wallet:exchange", "btnAccent"),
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

  return `<div class="payVaultHero">
      <div class="panelHead">
        <div>
          <small class="kicker">Empire Pay · Game wallet</small>
          <h3>${esc(p.name)} · UID ${esc(myId(p))}${p.tax?.frozen ? " · FROZEN" : ""}</h3>
        </div>
        ${button(icon(hideBalance ? "EyeOff" : "Eye") + (hideBalance ? "Show" : "Hide"), "toggleMask", "btnGhost")}
      </div>
      <div class="payCurrencyStrip">
        <div class="payCurrencyCell gold"><small>Black Cash (BC)</small><strong class="num">${mask(money(p.BC) + " BC")}</strong></div>
        <div class="payCurrencyCell"><small>White Cash (WC)</small><strong class="num">${mask(money(p.WC) + " WC")}</strong></div>
        <div class="payCurrencyCell"><small>Bullion (BE)</small><strong class="num">${mask(money(p.BE) + " BE")}</strong></div>
        <div class="payCurrencyCell teal"><small>BC Bank Vault</small><strong class="num">${mask(money(p.bank) + " BC")}</strong></div>
      </div>
    </div>
    <div class="segTabs">${subTabs.map(([k, lbl]) => button(lbl, "payTab:" + k, `segTab ${payTab === k ? "active" : ""}`)).join("")}</div>
    ${payTab === "tax" ? taxBody : payTab === "send" ? sendFxBody : overviewBody}
    ${box("Wallet & Tax Receipts", history(d.logs.slice(0, 12)))}`;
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
  return `<div class="splitPair">${arr
    .map((a) => {
      const pTax = getPurchaseTaxRate(a);
      const ownedTier = a.kind === "SIM" && p.sim?.type === a.id;
      return `<div class="glassSubCard simPkgCard">
        <small class="kicker">${esc(a.period || a.kind)} · ${esc(a.id)}</small>
        <h3>${esc(a.name)}</h3>
        <p class="mutedProse">${esc(a.desc || "")}</p>
        ${row("Base + 2.5% Tax", `<span class="num">${a.price.toLocaleString()} ${a.c || "BC"} (+${Math.round(pTax.rate * 100)}%)</span>`)}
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
    ${row("Base Price", `<span class="num">${a.price.toLocaleString()} ${cur}</span>`)}
    ${row("Purchase Tax (2.5%)", `<span class="num">${money(taxCents)} ${cur}</span>`)}
    ${row("Total Checkout", `<strong class="num goldText">${money(totalCents)} ${cur}</strong>`)}
    ${row("Validity", `${a.days} Day${a.days > 1 ? "s" : ""}`)}
    ${row("Data / Call / SMS", `${formatDataMb(a.dataMb)} · ${a.minutes}m · ${a.sms} SMS`)}
    ${row("Transfer Limits", `${a.transfersPerDay}/d · ${a.maxPerTransfer.toLocaleString()} max · ${a.dailyAmount.toLocaleString()}/d`)}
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
      .map(([k, lbl]) => button(lbl, "simTab:" + k, `segTab ${simTab === k ? "active" : ""}`))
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
            : blank("No active SIM packages. New cycles never disrupt purchased active plans.")
        }
      </div>
      <div class="glassSubCard">
        <small class="kicker">Package-Based Internet Terminal</small>
        <h3>${icon("Wifi")} Launch Data Session</h3>
        <p class="mutedProse">Run encrypted Empire telemetry or market feeds using your active SIM data pool (${formatDataMb(sim.dataMb || 0)} left).</p>
        ${
          policy.hasActivePackage && (sim.dataMb || 0) >= ECONOMY_CONFIG.simTariffs.dataSessionMbMin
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
    ${freePackCard(sim, now)}
    <div class="glassSubCard">
      <div class="panelHead">
        <div>
          <small class="tealText">Server Offer Rotation</small>
          <h3>SIM Package Marketplace</h3>
        </div>
        <small class="mutedProse">+2.5% purchase tax · Active packages remain independent</small>
      </div>
      <div class="simHeroGrid">
        <div class="glassSubCard">
          <small>Daily Rotation (BC Only)</small>
          <strong>${esc(simOffers.dailyRotating?.name || "Daily Flash")}</strong>
          <small class="mutedProse">Refreshes in ${formatCountdown((sched.dailyNextAt || now + 3600000) - now)}</small>
        </div>
        <div class="glassSubCard">
          <small>Weekly Rotation (${esc(simOffers.weeklyRotating?.c || "BC/WC")})</small>
          <strong>${esc(simOffers.weeklyRotating?.name || "Weekly Offer")}</strong>
          <small class="mutedProse">Alternates BC ↔ WC · ${formatCountdown((sched.weeklyNextAt || now + 3600000) - now)}</small>
        </div>
        <div class="glassSubCard">
          <small>Monthly Rotation (${esc(simOffers.monthlyRotating?.c || "BC/WC")})</small>
          <strong>${esc(simOffers.monthlyRotating?.name || "Monthly Offer")}</strong>
          <small class="mutedProse">Alternates BC ↔ WC · ${formatCountdown((sched.monthlyNextAt || now + 3600000) - now)}</small>
        </div>
      </div>
    </div>
    <div class="segTabs">
      ${[
        ["ALL", "All Offers"],
        ["Daily", "Daily (BC Only)"],
        ["Weekly", "Weekly (7d)"],
        ["Monthly", "Monthly (30d)"],
        ["Rare", `Rare BC (${rareList.length})`],
      ]
        .map(([k, lbl]) => button(lbl, "packFilter:" + k, `segTab ${packFilter === k ? "active" : ""}`))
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
              button(icon("Package") + "Choose SIM Package", "simTab:market", "btnPrimary")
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
    if (simHistFilter === "pack_buy") return lt.includes("purchased") || lt.includes("activated") || lt.includes("free pack");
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
        .map(([k, lbl]) => button(lbl, "simHistFilter:" + k, `segTab ${simHistFilter === k ? "active" : ""}`))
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
  return navTabs + (viewMap[simTab] || homeView);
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
    box(
      "SIM Tiers & Telecom Activation",
      row("1 · Basic SIM", "500 BC (+2.5% tax) · Random 9-digit number") +
        row("2 · Premium SIM", "5,000 WC (+2.5% tax) · Custom number option") +
        row("3 · Executive SIM", "10,000 WC (+2.5% tax) · Custom number + Daily Free Pack"),
    ) + simCatalogList(sims, p);

  const renderContacts = () =>
    input("search", "Search by name, 9-digit UID, or SIM number") +
    (others(d, p)
      .map(
        (u) =>
          `<div class="glassSubCard" data-person="${esc(u.name)} ${u.uid} ${dirId(u)} ${u.simId || ""}">
            <div class="panelHead">
              <div><strong>${esc(u.name)}</strong><small>UID ${esc(dirId(u))}${u.simId ? " · SIM " + esc(u.simId) : ""}</small></div>
              ${p.contacts[u.uid] ? '<span class="pos statusLabel">Saved</span>' : ""}
            </div>
            <div class="actionCluster">
              ${!p.contacts[u.uid] ? button("Save", "contact:" + u.uid, "btnGhost") : ""}
              ${button("Chat", "chat:" + u.uid, "btnPrimary")}
              ${button("Call", "dial:" + u.uid, "btnAccent")}
              ${button(p.blocked[u.uid] ? "Unblock" : "Block", "block:" + u.uid, "btnGhost")}
              ${button("Report", "report:" + u.uid, "btnGhost")}
            </div>
          </div>`,
      )
      .join("") || blank("No other players in directory yet."));

  const renderMessages = () => {
    if (!chat) {
      return (
        others(d, p)
          .map((u) =>
            button(
              `<span><strong>${esc(u.name)}</strong><small>UID ${esc(dirId(u))} · ${d.counts[u.uid] || 0} unread</small></span>${icon("ChevronRight")}`,
              "chat:" + u.uid,
              "ledgerEntry",
            ),
          )
          .join("") || blank("No conversations yet.")
      );
    }
    const hasSms = sim && activePacks.length > 0 && (sim.sms || 0) > 0;
    const simSmsNote = !sim
      ? "SIM required: Acquire a SIM in SIM Market to send SMS"
      : hasSms
        ? `Active Package SMS: ${sim.sms} remaining across ${activePacks.length} active package(s)`
        : "Active SIM package with SMS required before messaging";
    return (
      button(icon("ChevronLeft") + "All Chats", "app:4", "btnGhost") +
      box(
        playerName(d, chat),
        `<small class="${hasSms ? "pos" : "warn"}">${simSmsNote}</small>` +
          (!hasSms
            ? `<div style="margin:8px 0;">${button(icon("Package") + "Open SIM Marketplace", "openSimTab:market", "btnGhost")}</div>`
            : "") +
          (d.more ? button("Earlier messages", "earlier", "btnGhost") : "") +
          (offset ? button("Later messages", "later", "btnGhost") : "") +
          '<div id="thread" class="msgThread">' +
          (d.thread.length
            ? d.thread
                .map((m) =>
                  row(
                    m.from === chat ? playerName(d, chat) : "You",
                    esc(m.text),
                  ),
                )
                .join("")
            : blank("No messages yet. Say hello!")) +
          "</div>" +
          (hasSms ? form("message", input("text", "Private message"), "Send SMS") : ""),
      )
    );
  };

  const renderCalls = () =>
    box(
      "Voice Calls & Active Package Mandate",
      row("Billing Policy", "Connected calls consume active SIM package minutes only") +
        row("Active Requirement", "Both participants need an active unexpired SIM package with call minutes") +
        row("Zero-Charge Rule", "Missed, Rejected, Cancelled & Failed calls deduct 0 minutes") +
        `<div class="actionCluster" style="margin:10px 0;">${button("Call a Contact", "app:3", "btnPrimary")}${sim ? button("SIM Packages", "openSimTab:market", "btnGhost") : ""}</div>` +
        (d.calls.length
          ? d.calls
              .map((c) =>
                row(
                  playerName(d, p.uid === c.from ? c.to : c.from) + " · " + date(c.t),
                  `${c.state} · ${Math.floor(((c.end || d.t) - (c.start || c.end || d.t)) / 1000)}s`,
                ),
              )
              .join("")
          : blank("No call history yet.")),
    );

  const renderSettings = () => {
    const q = settings.quality || "auto";
    return box(
      "Device & Glass Touch Preferences",
      `<div class="splitPair">${["sound", "notifications", "motion", "compact"]
        .map((k) =>
          button(
            `${k[0].toUpperCase() + k.slice(1)}: ${settings[k] !== false ? "On" : "Off"}`,
            "pref:" + k,
            settings[k] !== false ? "btnPrimary" : "btnGhost",
          ),
        )
        .join("")}</div>
      <div class="divider"></div>
      <small class="kicker">Glass Touch Surface Quality</small>
      <div class="segTabs" style="margin-top:8px;">
        ${["auto", "high", "balanced", "eco"]
          .map((mode) =>
            button(
              mode[0].toUpperCase() + mode.slice(1),
              "quality:" + mode,
              `segTab ${q === mode ? "active" : ""}`,
            ),
          )
          .join("")}
      </div>`,
    );
  };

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

  const homeLauncher = `<div class="glassSubCard">
    <div class="panelHead">
      <div>
        <small class="kicker">EMPIRE OS · UID ${esc(myId(p))}</small>
        <h3>${esc(p.name)}</h3>
      </div>
      <span class="num mutedProse">${sim ? `${esc(find(sim.type).name)} · ${esc(sim.id)}` : "No SIM"}</span>
    </div>
    ${row(
      "SIM Network Status",
      simActive
        ? `${activePacks.length} Active · ${formatDataMb(sim.dataMb || 0)} · ${minsLeft}m ${secsLeft}s · ${sim.sms || 0} SMS`
        : sim
          ? `Package Required · SIM Balance ${money(sim.balance || 0)} WC`
          : "Activate in SIM Market",
    )}
    ${row("Tax Compliance", `<span class="${taxInfo.tone}">${esc(taxInfo.label)}</span>`)}
  </div>
  <div class="dockGrid">
    ${apps
      .map((s, i) =>
        button(
          `<span class="appBadge ${i === 1 || i === 2 ? "teal" : i === 0 ? "gold" : ""}">${icon(ai[i])}</span>` +
            `<span class="appLabel">${s}${i === 4 && d.unread ? ` <b>(${d.unread})</b>` : ""}${i === 0 && taxInfo.debtEquiv > 0 ? ` <b>(!)</b>` : ""}</span>`,
          "app:" + i,
          "appTile",
        ),
      )
      .join("")}
  </div>`;

  const screenHtml =
    activeApp >= 0 && appViews[activeApp]
      ? `<div class="panelHead appScreenHead">
          ${button(icon("ChevronLeft") + "Phone Home", "app:-1", "btnGhost")}
          <strong>${esc(apps[activeApp])}</strong>
          ${activeApp !== 0 ? button(icon("Wallet") + "Empire Pay", "app:0", "btnGhost") : '<span class="goldText">Vault Active</span>'}
        </div>
        ${appViews[activeApp]()}`
      : homeLauncher;

  return `<div class="phoneDeskLayout ${activeApp >= 0 ? "wideApp" : ""}">
    <section class="glassPanel phoneChassis">
      <div class="phoneStatusBezel">
        <span class="num mutedProse">EMPIRE OS · 5G</span>
        <span class="phoneNotch num">${sim ? esc(sim.id) : "OFFLINE SIM"}</span>
        ${button(icon(hideBalance ? "EyeOff" : "Eye"), "toggleMask", "btnText")}
      </div>
      <div class="phoneScreen">${screenHtml}</div>
      <div class="phoneDockStrip">
        ${apps
          .map((lbl, i) =>
            button(
              icon(ai[i]),
              "app:" + i,
              `dockIconBtn ${activeApp === i ? "active" : ""}`,
            ),
          )
          .join("")}
      </div>
    </section>
    ${
      activeApp < 0
        ? `<aside class="glassPanel phoneCompanion">
            <small class="kicker">Handset Directory</small>
            <h2>Integrated Mobile OS</h2>
            <p class="mutedProse">Multi-currency vaults (BC, WC, BE), FX, and 24h taxes operate exclusively inside <strong>Empire Pay</strong>. SIM Telecom manages rotating BC/WC packages, 1% rare drops, and SIM-to-BC-Bank transfers.</p>
            ${row("Installed Apps", "7 Core Applications")}
            ${row("Active SIM Packages", sim ? `${activePacks.length} active` : "No SIM installed")}
            ${row("Private Messages", `${d.unread} unread`)}
            ${row("Tax Desk", `<span class="${taxInfo.tone}">${esc(taxInfo.label)}</span>`)}
            <div class="actionCluster" style="margin-top:12px;">
              ${button(icon("Wallet") + "Open Empire Pay", "app:0", "btnPrimary")}
              ${button(icon("CardSim") + "SIM Home", "openSimTab:home", "btnGhost")}
              ${button(icon("Package") + "SIM Marketplace", "openSimTab:market", "btnAccent")}
            </div>
          </aside>`
        : ""
    }
  </div>`;
}

