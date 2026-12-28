import {
  businesses,
  houses,
  vehicles,
  assets,
  legacyCatalog,
} from "../catalog.js";
import { ECONOMY_CONFIG, CURRENCIES } from "../economy.config.js";
import {
  createIcons,
  House,
  Briefcase,
  Building2,
  ChartNoAxesCombined,
  Car,
  Smartphone,
  Files,
  User,
  Wallet,
  CardSim,
  Package,
  Contact,
  MessageCircle,
  Phone,
  Settings,
  Bell,
  Menu,
  ArrowUpRight,
  Store,
  KeyRound,
  Fingerprint,
  Nfc,
  Landmark,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Send,
  Plus,
  Eye,
  EyeOff,
  QrCode,
  CreditCard,
  Coins,
  Receipt,
  Power,
  Mail,
  AlertTriangle,
  RefreshCw,
  Copy,
  Trash2,
  Wrench,
  Lock,
  Unlock,
  CheckCircle2,
  Award,
  BarChart3,
  Wifi,
  Clock,
  Sparkles,
  History,
  Gauge,
  Compass,
  Layers,
  Activity,
} from "lucide";

export const icons = {
  House,
  Briefcase,
  Building2,
  ChartNoAxesCombined,
  Car,
  Smartphone,
  Files,
  User,
  Wallet,
  CardSim,
  Package,
  Contact,
  MessageCircle,
  Phone,
  Settings,
  Bell,
  Menu,
  ArrowUpRight,
  Store,
  KeyRound,
  Fingerprint,
  Nfc,
  Landmark,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Send,
  Plus,
  Eye,
  EyeOff,
  QrCode,
  CreditCard,
  Coins,
  Receipt,
  Power,
  Mail,
  AlertTriangle,
  RefreshCw,
  Copy,
  Trash2,
  Wrench,
  Lock,
  Unlock,
  CheckCircle2,
  Award,
  BarChart3,
  Wifi,
  Clock,
  Sparkles,
  History,
  Gauge,
  Compass,
  Layers,
  Activity,
};

export const nav = [
  "Home",
  "Businesses",
  "Properties",
  "Markets",
  "Vehicles",
  "Mobile",
  "My Records",
  "Profile & Support",
];

export const ni = [
  "House",
  "Briefcase",
  "Building2",
  "ChartNoAxesCombined",
  "Car",
  "Smartphone",
  "Files",
  "User",
];

export const apps = [
  "Empire Pay",
  "SIM Market",
  "SIM Packages",
  "Contacts",
  "Messages",
  "Calls",
  "Settings",
  "Marketplace",
  "Credit Cards",
];

export const ai = [
  "Wallet",
  "CardSim",
  "Package",
  "Contact",
  "MessageCircle",
  "Phone",
  "Settings",
  "Store",
  "CreditCard",
];

export const icon = (s) => `<i data-lucide="${s}" aria-hidden="true"></i>`;
export const paint = (root = document) => createIcons({ icons, root });

export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const money = (v) =>
  (Number(v || 0) / 100).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });

export const date = (t) => new Date(t).toLocaleString();

export const find = (id) =>
  assets.find((a) => a.id === id) || (id ? legacyCatalog[id] : undefined);

export const button = (label, act, cl = "") =>
  `<button type="button" class="${cl}" data-act="${act}">${label}</button>`;

export const box = (title, body, extraClass = "") =>
  `<article class="glassPanel ${extraClass}"><h3 class="panelTitle">${title}</h3>${body}</article>`;

export const blank = (t) => `<p class="emptyState">${esc(t)}</p>`;

export const row = (l, r) =>
  `<div class="kvRow"><span class="kvKey">${l}</span><strong class="kvVal">${r}</strong></div>`;

export const input = (name, placeholder, type = "text") =>
  `<input required name="${name}" type="${type}" placeholder="${placeholder}" aria-label="${placeholder}" ${type === "number" ? 'min="1" step="1"' : 'maxlength="400"'}>`;

export const form = (op, fields, label) =>
  `<form data-op="${op}" class="gameForm">${fields}<button type="submit" class="btnPrimary">${label}</button></form>`;

export const tabs = (labels, currentTab = 0) =>
  `<div class="segTabs" role="tablist">${labels
    .map((l, i) =>
      button(l, "tab:" + i, `segTab ${i === currentTab ? "active" : ""}`),
    )
    .join("")}</div>`;

export function myId(p) {
  return p?.publicId || p?.uid || "";
}

export function dirId(u) {
  return u?.publicId || u?.uid || "";
}

export function others(d, p) {
  return (d?.directory || []).filter((u) => u.uid !== p?.uid);
}

export function playerName(d, id) {
  const hit = (d?.directory || []).find(
    (u) => u.uid === id || u.publicId === id || u.simId === id,
  );
  return esc(hit?.name || id);
}

export function liveNow(d, syncAt) {
  return d ? d.t + Math.max(0, Date.now() - syncAt) : Date.now();
}

export function totalTaxDebtBCEquiv(tax) {
  if (!tax) return 0;
  let total = tax.maintenance || 0;
  for (const c of CURRENCIES) {
    const due = (tax.principal?.[c] || 0) + (tax.penalty?.[c] || 0);
    total += due * (ECONOMY_CONFIG.currencyInBC[c] || 1);
  }
  return total;
}

export function taxStatusSummary(tax, now = Date.now()) {
  if (!tax) return { label: "Clear", tone: "pos", debtEquiv: 0, daysLeft: 7 };
  const debtEquiv = totalTaxDebtBCEquiv(tax);
  if (tax.frozen)
    return { label: "Frozen (7d+)", tone: "neg", debtEquiv, daysLeft: 0 };
  if (debtEquiv <= 0)
    return { label: "Clear", tone: "pos", debtEquiv: 0, daysLeft: 7 };
  const daysElapsed = tax.dueSince
    ? Math.floor((now - tax.dueSince) / 86400000)
    : 0;
  const daysLeft = Math.max(0, ECONOMY_CONFIG.taxFreezeAfterDays - daysElapsed);
  return {
    label: daysElapsed >= 1 ? `Overdue (${daysLeft}d)` : "Due",
    tone: "neg",
    debtEquiv,
    daysLeft,
  };
}

export function accruedRent(a,o){
  // Never show a projected partial shift as money available to withdraw.
  return a?.rent ? Math.max(0,o?.uncollected||0) : 0;
}

export function owned(p, arr) {
  return arr.filter((a) => p?.own?.[a.id]);
}

export function ownedAllBusinesses(p) {
  const known = owned(p, businesses);
  const legacy = Object.keys(p?.own || {})
    .filter((id) => legacyCatalog[id])
    .map((id) => legacyCatalog[id]);
  return [...known, ...legacy];
}

export function totalAccruedRent(p, now) {
  if (!p) return 0;
  return owned(p, houses).reduce(
    (sum, a) => sum + accruedRent(a, p.own[a.id], now),
    0,
  );
}

export function totalCollectableProfit(p) {
  if (!p) return 0;
  return ownedAllBusinesses(p).reduce(
    (sum, a) => sum + (p.own[a.id]?.uncollected || 0),
    0,
  );
}

export function formatDataMb(mb) {
  const n = Math.max(0, Number(mb || 0));
  if (n >= 1000) {
    const gb = n / 1000;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${n} MB`;
}

export function formatCountdown(ms) {
  const rem = Math.max(0, Number(ms || 0));
  if (rem <= 0) return "Expired";
  const totalSec = Math.floor(rem / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}d ${hrs}h`;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function getClientActivePackages(sim, now) {
  if (!sim) return [];
  if (Array.isArray(sim.packages) && sim.packages.length) {
    return sim.packages
      .filter((pk) => pk && pk.expiresAt > now)
      .sort((a, b) => a.expiresAt - b.expiresAt);
  }
  if ((sim.expiry || 0) > now) {
    return [
      {
        uid: "legacy",
        id: sim.pack || "PACK",
        name: find(sim.pack)?.name || sim.pack || "Active SIM Pack",
        period: find(sim.pack)?.period || "Active",
        expiresAt: sim.expiry,
        ms: sim.ms || 0,
        totalMs: sim.ms || 0,
        sms: sim.sms || 0,
        totalSms: sim.sms || 0,
        dataMb: sim.dataMb || 0,
        totalDataMb: sim.dataMb || 0,
        transfersPerDay: find(sim.pack)?.transfersPerDay || 0,
        maxPerTransfer: find(sim.pack)?.maxPerTransfer || 0,
        dailyAmount: find(sim.pack)?.dailyAmount || 0,
      },
    ];
  }
  return [];
}

export function getClientTransferPolicy(d, sim, now) {
  const active = getClientActivePackages(sim, now);
  const serverPolicy = d?.simPolicy;
  const dayEpoch = Math.floor(now / 86400000);
  const sameDay = sim?.dailyTransfer?.dayEpoch === dayEpoch;
  const usedCount = sameDay ? sim.dailyTransfer.count || 0 : 0;
  const usedAmount = sameDay ? sim.dailyTransfer.amount || 0 : 0;
  const transfersPerDay = active.reduce(
    (m, pk) => Math.max(m, pk.transfersPerDay || 0),
    0,
  );
  const maxPerTransfer = active.reduce(
    (m, pk) => Math.max(m, pk.maxPerTransfer || 0),
    0,
  );
  const dailyAmount = active.reduce(
    (m, pk) => Math.max(m, pk.dailyAmount || 0),
    0,
  );
  if (serverPolicy && sameDay && serverPolicy.activeCount === active.length) {
    return serverPolicy;
  }
  return {
    policy: ECONOMY_CONFIG.simMultiPackageTransferPolicy,
    hasActivePackage: active.length > 0,
    activeCount: active.length,
    transfersPerDay,
    maxPerTransfer,
    dailyAmount,
    usedTodayCount: usedCount,
    usedTodayAmount: usedAmount,
    remainingCount: Math.max(0, transfersPerDay - usedCount),
    remainingAmount: Math.max(0, dailyAmount - usedAmount),
  };
}

export function studioArtwork(a) {
  const id = a?.id || "asset";
  const badge = a?.category || a?.kind || "Asset";
  const isSim = a?.kind === "SIM" || a?.kind === "Package";
  let shape = "";
  if (a?.kind === "Vehicle") {
    shape = `<ellipse cx="200" cy="212" rx="140" ry="11" fill="rgba(226,184,87,0.16)"/><path d="M58 178 L76 148 L128 118 L252 118 L314 148 L342 158 L342 182 L58 182 Z" fill="url(#metal)" stroke="rgba(226,184,87,0.5)" stroke-width="2"/><circle cx="118" cy="184" r="21" fill="#080a0f" stroke="#e2b857" stroke-width="4"/><circle cx="286" cy="184" r="21" fill="#080a0f" stroke="#e2b857" stroke-width="4"/>`;
  } else if (a?.kind === "Property") {
    shape = `<rect x="44" y="208" width="312" height="5" fill="rgba(226,184,87,0.22)"/><rect x="82" y="72" width="114" height="136" rx="4" fill="url(#metal)" stroke="rgba(255,255,255,0.22)"/><rect x="206" y="102" width="110" height="106" rx="4" fill="#131823" stroke="#38bdf8"/>`;
  } else if (isSim) {
    shape = `<rect x="134" y="54" width="132" height="152" rx="14" fill="url(#metal)" stroke="#38bdf8" stroke-width="2.5"/><rect x="160" y="104" width="80" height="56" rx="6" fill="rgba(56,189,248,0.22)" stroke="#38bdf8"/>`;
  } else {
    shape = `<rect x="46" y="208" width="308" height="5" fill="rgba(226,184,87,0.2)"/><rect x="78" y="82" width="244" height="126" rx="6" fill="url(#metal)" stroke="rgba(226,184,87,0.4)" stroke-width="2"/>`;
  }
  return `<div class="studioArt">
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e2738"/>
          <stop offset="100%" stop-color="#0d111a"/>
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill="#090c13"/>
      <path d="M0 190 H400 M0 120 H400 M100 0 V250 M200 0 V250 M300 0 V250" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
      ${shape}
    </svg>
    <span class="studioLabel">${esc(badge)} · ${esc(id)}</span>
  </div>`;
}

export function art(a, eager = false) {
  const fallback = studioArtwork(a);
  return a?.image
    ? `<div class="mediaBox"><img ${eager ? 'loading="eager"' : 'loading="lazy"'} decoding="async" src="/art/${a.image}.webp" alt="${esc(a.name)}" referrerpolicy="no-referrer" onerror="this.parentElement.querySelector('.studioArt').style.display='block';this.remove()">${fallback.replace('class="studioArt"', 'style="display:none" class="studioArt"')}</div>`
    : fallback;
}

export function chart(values, svgClass = "plotSvg", stroke = "#e2b857") {
  if (!values.length)
    return blank("First statement arrives after 10 minutes of operations.");
  let lo = Math.min(...values, 0),
    hi = Math.max(...values, 1);
  if (values.length > 1 && Math.min(...values) > 0)
    lo = Math.min(...values) * 0.98;
  const pts = values.map((n, i) => [
    (i * 460) / Math.max(1, values.length - 1),
    104 - (90 * (n - lo)) / Math.max(1e-6, hi - lo),
  ]);
  const linePts = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const areaPts = `0,112 ${linePts} 460,112`;
  const gid = "cg-" + stroke.replace("#", "");
  return `<svg class="${svgClass}" viewBox="0 0 460 115" preserveAspectRatio="none">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${stroke}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${stroke}" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    <path stroke="rgba(255,255,255,0.06)" d="M0 14H460 M0 59H460 M0 104H460"/>
    <polygon points="${areaPts}" fill="url(#${gid})"/>
    <polyline points="${linePts}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3.75" fill="${stroke}"/>
  </svg>`;
}

export function history(logs) {
  return (
    logs
      .map((l) => {
        let displayDelta = "0 " + l.c;
        let tone = "";
        if (l.simToBank) {
          if (l.bankDelta > 0) {
            displayDelta = `+${money(l.bankDelta)} BC Bank`;
            tone = "pos";
          } else if (l.simDelta < 0) {
            displayDelta = `${money(l.simDelta)} SIM`;
            tone = "neg";
          }
        } else if (l.delta !== 0) {
          displayDelta = `${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}`;
          tone = l.delta > 0 ? "pos" : "neg";
        } else if (l.collectableDelta) {
          displayDelta = `Ready +${money(l.collectableDelta)} ${l.c}`;
          tone = "pos";
        } else if (l.taxCents) {
          displayDelta = `Tax ${money(l.taxCents)} ${l.c}`;
        }
        return button(
          `<span class="ledgerLabel"><strong>${esc(l.label)}</strong><small>${date(l.t)}</small></span><strong class="num ${tone}">${displayDelta}</strong>`,
          "receipt:" + l.id,
          "ledgerEntry",
        );
      })
      .join("") || blank("No entries yet.")
  );
}


export const matchesFleet = (a,f) => !f || a.category === f || (f==="Cars" && a.category.endsWith("Cars"));

export function discover(title, hint, count){
 return `<div class="discover"><div class="shopTitle"><i></i>${title}<small>${count} listings</small></div>
 <div class="findRow"><input type="search" placeholder="${hint}" aria-label="${hint}" id="findListing" maxlength="60">
 <select id="priceOrder" aria-label="Order listings"><option value="">Featured</option><option value="1">Lowest price</option><option value="-1">Highest price</option></select></div>
 <small id="emptyList" hidden>No matches. Try a different search.</small></div>`
}

export function gradeTabs(items, grade) {
 return '<div class="grades">'+["","Budget","Medium","Premium"].map(k=>button((k||"All")+" <b>"+items.filter(a=>!k||a.tierLabel===k).length+"</b>","grade:"+k,"grade "+(grade===k?"chosen":""))).join("")+'</div>';
}
// Display alias only. Lookups, authorization and retries use the complete original identifier.
export function reference(id){
 let h=14695981039346656037n;
 for(const c of String(id))h=BigInt.asUintN(64,(h^BigInt(c.codePointAt(0)))*1099511628211n);
 return String(1000000000000000n+h%9000000000000000n);
}
