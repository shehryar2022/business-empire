import {
  businesses,
  houses,
  vehicles,
  sims,
  packs,
  ROTATING_PACK_TEMPLATES,
  RARE_BC_OFFERS,
  assets,
  legacyCatalog,
  upgrade,
  CUSTOM_SIM_FEE_WC,
  FREE_EXEC_PACK,
} from "./catalog.js";
import {
  ECONOMY_CONFIG,
  CURRENCIES,
  getPurchaseTaxRate,
  getTransferTaxRate,
  computeDailyAssetTax,
} from "./economy.config.js";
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
} from "lucide";
import * as voice from "./voice.js";

const icons = {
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
};

const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog"),
  APP_VERSION =
    typeof __APP_VERSION__ === "undefined" ? "4.0.0" : __APP_VERSION__,
  BUILD_ID = typeof __BUILD_ID__ === "undefined" ? "" : __BUILD_ID__,
  local =
    typeof __EMPIRE_ONLINE__ === "undefined"
      ? ["localhost", "127.0.0.1"].includes(location.hostname)
      : !__EMPIRE_ONLINE__;

// Exact 8 Main Sections
const nav = [
    "Home",
    "Businesses",
    "Properties",
    "Markets",
    "Vehicles",
    "Mobile",
    "My Records",
    "Profile & Support",
  ],
  ni = [
    "House",
    "Briefcase",
    "Building2",
    "ChartNoAxesCombined",
    "Car",
    "Smartphone",
    "Files",
    "User",
  ];

// Exact 7 Approved Mobile Apps (Tax & Wallet unified inside Empire Pay)
const apps = [
    "Empire Pay",
    "SIM Market",
    "SIM Packages",
    "Contacts",
    "Messages",
    "Calls",
    "Settings",
  ],
  ai = [
    "Wallet",
    "CardSim",
    "Package",
    "Contact",
    "MessageCircle",
    "Phone",
    "Settings",
  ];

const TAB_ID = (() => {
  try {
    sessionStorage.empireTabId ??= crypto.randomUUID
      ? crypto.randomUUID()
      : "tab-" + Math.random().toString(36).slice(2, 12);
    return sessionStorage.empireTabId;
  } catch {
    return "tab-" + Math.random().toString(36).slice(2, 12);
  }
})();

const mobileMedia = window.matchMedia("(max-width: 899px)");
let isMobileView = mobileMedia.matches;

const icon = (s) => `<i data-lucide="${s}"></i>`,
  paint = () => createIcons({ icons });

const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const money = (v) =>
    (Number(v || 0) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 }),
  date = (t) => new Date(t).toLocaleString(),
  find = (id) =>
    assets.find((a) => a.id === id) || (id ? legacyCatalog[id] : undefined);

const button = (label, act, cl = "") =>
  `<button type="button" class="${cl}" data-act="${act}">${label}</button>`;
const box = (title, body, extraClass = "") =>
  `<article class="panelBox ${extraClass}"><h3>${title}</h3>${body}</article>`;
const blank = (t) => `<p class="empty">${t}</p>`;
const row = (l, r) =>
  `<div class="row"><span>${l}</span><strong>${r}</strong></div>`;
const input = (name, placeholder, type = "text") =>
  `<input required name="${name}" type="${type}" placeholder="${placeholder}" aria-label="${placeholder}" ${type === "number" ? 'min="1" step="1"' : 'maxlength="400"'}>`;
const form = (op, fields, label) =>
  `<form data-op="${op}">${fields}<button type="submit" class="primaryBtn">${label}</button></form>`;

const logo = `<div class="brand"><div class="brandMark">${icon("Landmark")}</div><div>BUSINESS<br>EMPIRE<small>BY DOWNFALL</small></div></div>`;

let featured = "V6",
  selectedBiz = "B0",
  selectedProp = "P0",
  selectedMarket = "",
  offset = 0,
  d,
  p,
  syncAt = Date.now(),
  auth,
  user,
  section = 0,
  tab = 0,
  app = -1,
  payTab = "overview",
  packFilter = "ALL",
  simTab = "home",
  simHistFilter = "all",
  filter = "",
  page = 0,
  chat = "",
  busy = false,
  pending,
  timer,
  hold,
  hideBalance = false,
  touchStartX = 0,
  touchStartY = 0,
  updateState = null,
  dismissedErrorId = "",
  securityFlagSentAt = 0,
  errorLog = (() => {
    try {
      return JSON.parse(sessionStorage.empireErrors || "[]");
    } catch {
      return [];
    }
  })(),
  settings = (() => {
    try {
      return JSON.parse(localStorage.prefs || "{}");
    } catch {
      return {};
    }
  })();

mobileMedia.addEventListener("change", (ev) => {
  isMobileView = ev.matches;
  if (updateState) renderUpdateGate();
  else if (p) render();
  else if (!d) login();
});

// BroadcastChannel coordinates single-tab lock across same-origin tabs
let tabChannel = null;
try {
  tabChannel = new BroadcastChannel("empire_active_tab");
  tabChannel.onmessage = (ev) => {
    if (ev.data?.type === "TAKEOVER" && ev.data.tabId !== TAB_ID && p) {
      if (p.security) p.security.tabConflict = true;
      render();
    }
  };
} catch {}

function compareVersions(a, b) {
  const parse = (v) =>
    String(v || "0.0.0")
      .replace(/^v/i, "")
      .split("-")[0]
      .split(".")
      .map((n) => Number.parseInt(n, 10) || 0);
  const pa = parse(a),
    pb = parse(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function toast(s, isError = false) {
  const el = $("#toast");
  if (!el) return;
  el.classList.toggle("errorToast", isError);
  el.textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => {
    el.textContent = "";
    el.classList.remove("errorToast");
  }, isError ? 6000 : 4500);
}

function saveErrorLog() {
  try {
    sessionStorage.empireErrors = JSON.stringify(errorLog.slice(0, 25));
  } catch {}
}

function reportError(err, source = "App", context = "") {
  const message =
    (typeof err === "string" ? err : err?.message) || "Unexpected error";
  const code =
    err?.code ||
    (err?.name === "AbortError"
      ? "ERR_TIMEOUT"
      : err?.name === "TypeError"
        ? "ERR_NETWORK"
        : "ERR_CLIENT");
  const cleanSource = err?.source || source;
  const now = Date.now();
  const top = errorLog[0];
  if (
    top &&
    top.code === code &&
    top.message === message &&
    now - top.time < 2000
  ) {
    toast(`[${code}] ${message}`, true);
    return top;
  }
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(now),
    time: now,
    source: cleanSource,
    code,
    message,
    detail: context || err?.detail || "",
  };
  errorLog.unshift(entry);
  if (errorLog.length > 25) errorLog.length = 25;
  dismissedErrorId = "";
  saveErrorLog();
  toast(`[${code}] ${message}`, true);
  const authNote = $("#authNote");
  if (authNote) {
    authNote.textContent = `[${code}] ${message}`;
    authNote.className = "errorNote";
  }
  if (d && !updateState && !modal.open && !$("form :focus")) {
    render();
  }
  return entry;
}

window.addEventListener("error", (ev) => {
  if (ev.target && ev.target !== window && ev.target.tagName === "IMG") return;
  reportError(
    ev.error || ev.message || "Unhandled runtime error",
    "Runtime",
    ev.filename ? `${ev.filename.split("/").pop()}:${ev.lineno || 0}` : "",
  );
});

window.addEventListener("unhandledrejection", (ev) => {
  reportError(ev.reason || "Unhandled promise rejection", "Async");
});

function renderUpdateGate() {
  if (!updateState) return;
  if (modal.open) modal.close();
  root.innerHTML = `<section class="gateCenter"><div class="gatePanel">
    ${logo}
    <small class="cyanText">Mandatory Update Required</small>
    <h2>Client Upgrade Needed</h2>
    <p>${esc(updateState.reason || "A newer required version is available. Update now to continue.")}</p>
    <div class="verCompare">
      <div><span>Installed</span><strong class="num">v${esc(APP_VERSION)}</strong></div>
      ${icon("ChevronRight")}
      <div><span>Required</span><strong class="num pos">v${esc(updateState.latest || APP_VERSION)}</strong></div>
    </div>
    ${updateState.notes ? `<div><small>Release Notes</small><p>${esc(updateState.notes)}</p></div>` : ""}
    ${button(icon("RefreshCw") + "Update Now", "applyUpdate", "primaryBtn")}
  </div></section>`;
  paint();
}

function triggerMandatoryUpdate(info = {}) {
  updateState = {
    latest: info.latest || info.version || APP_VERSION,
    min: info.min || info.minVersion || APP_VERSION,
    buildId: info.buildId || "",
    notes: info.notes || "",
    reason:
      info.reason ||
      "A mandatory update is required to protect your account and game state.",
  };
  voice.stop();
  renderUpdateGate();
}

async function checkVersionUpdate(manual = false) {
  try {
    const res = await fetch("/version.json?t=" + Date.now(), {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok)
      throw Object.assign(Error("Version manifest unavailable"), {
        code: "ERR_UPDATE_CHECK",
      });
    const data = await res.json();
    const minNeeded =
      data.minVersion && compareVersions(APP_VERSION, data.minVersion) < 0;
    const newerVersion =
      data.version && compareVersions(APP_VERSION, data.version) < 0;
    const newerBuild =
      Boolean(BUILD_ID && data.buildId) && data.buildId !== BUILD_ID;
    if (minNeeded || newerVersion || newerBuild) {
      triggerMandatoryUpdate({
        latest: data.version,
        min: data.minVersion,
        buildId: data.buildId,
        notes: data.notes,
        reason: minNeeded
          ? `Version v${APP_VERSION} is below required v${data.minVersion}.`
          : `New update v${data.version} is live and required.`,
      });
      return true;
    }
    if (manual) toast("Up to date · v" + APP_VERSION);
    return false;
  } catch (e) {
    if (manual) reportError(e, "Update", "Could not reach /version.json");
    return false;
  }
}

function dialog(title, s) {
  modal.innerHTML = button("×", "close", "close") + `<h2>${title}</h2>` + s;
  if (!modal.open) modal.showModal();
  paint();
}

function login(reason = "", isError = false) {
  if (updateState) return renderUpdateGate();
  const signed = !!user && !local;
  root.innerHTML = `<section class="authViewport">
    <div class="authHeroPane">
      ${logo}
      <div class="authHeroCopy">
        <div class="authKicker">Strategic Business Simulation · v${esc(APP_VERSION)}</div>
        <h1>Build Your <span>Commercial</span> Empire</h1>
        <p class="authLead">Acquire industrial companies, curate real estate holdings, trade live markets, assemble an exotic showroom, and manage mobile telecom operations inside Empire Pay.</p>
        <div class="authPillars">
          <div><strong>10 Industries</strong><p>Scale operations from Grocery to Shopping Malls through 10 upgrade levels.</p></div>
          <div><strong>6 Asset Classes</strong><p>Real estate rentals, stock & crypto terminals, vehicles, and aircraft.</p></div>
          <div><strong>Empire Pay OS</strong><p>Multi-currency vault, FX desk, tax compliance, and live voice/SMS.</p></div>
        </div>
      </div>
      <p>Independent Desktop Command and Mobile Touch interfaces · Server-verified economy</p>
    </div>
    <div class="authActionPane">
      <div class="authBox">
        <small class="cyanText">Access Terminal</small>
        <h2>${signed ? "Session Ready" : "Enter Game World"}</h2>
        <div class="authButtons">
          ${
            signed
              ? button(icon("ArrowUpRight") + "Resume Empire", "resume", "primaryBtn") +
                button("Switch Account", "logout", "ghostBtn")
              : button(icon("Store") + "Continue as Guest", "guest", "primaryBtn") +
                button(icon("ShieldCheck") + "Sign in with Google", "google", "ghostBtn")
          }
        </div>
        <p id="authNote" role="status" class="${isError ? "errorNote" : ""}">${esc(
          reason ||
            (signed
              ? "Authenticated · Reconnect to your saved empire."
              : "Start instantly as a Guest or sign in with Google. Guests can link Google later without losing any progress."),
        )}</p>
      </div>
    </div>
  </section>`;
  paint();
}

async function api(x) {
  let res;
  try {
    res = await fetch("/api/game", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-App-Version": APP_VERSION,
        "X-Tab-Id": TAB_ID,
        ...(BUILD_ID ? { "X-Build-Id": BUILD_ID } : {}),
        ...(local
          ? localStorage.localSession
            ? { "X-Session-Id": localStorage.localSession }
            : {}
          : { Authorization: "Bearer " + (await auth.token()) }),
      },
      body: JSON.stringify({
        ...x,
        tabId: TAB_ID,
        clientVersion: APP_VERSION,
        buildId: BUILD_ID,
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw Object.assign(Error("Server request timed out after 25s."), {
        code: "ERR_TIMEOUT",
        source: "network",
      });
    }
    throw Object.assign(
      Error("Network connection failed. Check connection and retry."),
      { code: "ERR_NETWORK", source: "network" },
    );
  }
  if (local) {
    const sid = res.headers.get("X-Session-Id");
    if (sid !== null) {
      if (sid) localStorage.localSession = sid;
      else delete localStorage.localSession;
    }
  }
  let data = await res.json().catch(() => null);
  if (res.status === 426 || data?.updateRequired) {
    triggerMandatoryUpdate({
      ...(data?.meta || {}),
      reason: data?.error || "Mandatory app update required.",
    });
    throw Object.assign(
      Error(data?.error || "Mandatory app update required."),
      {
        code: "ERR_UPDATE_REQUIRED",
        source: "update",
        definite: true,
      },
    );
  }
  if (data?.meta) {
    const m = data.meta;
    if (
      (m.minVersion && compareVersions(APP_VERSION, m.minVersion) < 0) ||
      (BUILD_ID && m.buildId && m.buildId !== BUILD_ID)
    ) {
      triggerMandatoryUpdate({
        ...m,
        reason: "A newer version of Business Empire is required.",
      });
    }
  }
  if (!data)
    throw Object.assign(
      Error("World connection failed. Invalid server response."),
      { code: "ERR_BAD_RESPONSE", source: "network" },
    );
  if (!res.ok && !data.error)
    throw Object.assign(Error("World unavailable (HTTP " + res.status + ")."), {
      code: "ERR_HTTP_" + res.status,
      source: "server",
    });
  if (!local && !data.me && !data.error)
    throw Object.assign(Error("Online world unavailable. Try again shortly."), {
      code: "ERR_WORLD_UNAVAILABLE",
      source: "server",
    });
  if (data.error) {
    let e = Error(data.error);
    e.code = data.code || "ERR_REQUEST_FAILED";
    e.source = data.source || "engine";
    e.definite = res.status === 400 || res.status === 409;
    throw e;
  }
  return data;
}

async function sync(x = { op: "view" }, quiet = false) {
  if (updateState) {
    renderUpdateGate();
    return;
  }
  if (busy) {
    if (!quiet) toast("Please wait for sync");
    return;
  }
  busy = true;
  try {
    let nonMut = [
      "view",
      "login",
      "googleLogin",
      "logout",
      "heartbeat",
    ].includes(x.op);
    let mut = !nonMut;
    if (mut && quiet) x.id ??= crypto.randomUUID();
    if (mut && !quiet) {
      if (
        localStorage.retry &&
        JSON.parse(localStorage.retry).uid === p?.uid &&
        !x.id
      )
        throw Object.assign(
          Error("Resolve pending request in Profile & Support"),
          {
            code: "ERR_PENDING_RETRY",
            source: "client",
            definite: false,
          },
        );
      x.id ??= crypto.randomUUID();
      if (p?.uid) localStorage.retry = JSON.stringify({ uid: p.uid, x });
    }
    let result = await api({ ...x, page, thread: chat, offset });
    if (mut && !quiet) delete localStorage.retry;
    if (result.login || x.op === "logout") {
      if (local) delete localStorage.localSession;
      d = p = null;
      login();
      return;
    }
    let prev = d;
    d = result;
    p = d.me;
    syncAt = Date.now();

    if (
      !quiet ||
      !prev ||
      Boolean(prev.me?.security?.tabConflict) !== Boolean(p.security?.tabConflict) ||
      Boolean(prev.me?.security?.challenge) !== Boolean(p.security?.challenge) ||
      (prev.directory.length !== d.directory.length &&
        !modal.open &&
        !$("form :focus")) ||
      (section === 5 &&
        [1, 2, 3, 4, 5].includes(app) &&
        !$("form :focus") &&
        !modal.open) ||
      (!modal.open &&
        !$("main :focus") &&
        (section === 3 || prev.total !== d.total))
    ) {
      render();
    }
    voice.observe(d, signal, notify);
    if (
      chat &&
      d.counts[chat] &&
      quiet &&
      !offset &&
      !document.hidden &&
      !modal.open &&
      !$("form :focus")
    )
      setTimeout(() => sync({ op: "read", to: chat }, true), 0);
    if (prev && d.unread > prev.unread) notify("New private message");
    return true;
  } catch (e) {
    if (
      !quiet &&
      e.definite &&
      x.id &&
      JSON.parse(localStorage.retry || "null")?.x.id === x.id
    )
      delete localStorage.retry;
    if (updateState) return;
    if (e.code === "ERR_DUPLICATE_TAB" && p) {
      if (p.security) p.security.tabConflict = true;
      render();
    }
    if (!d) login(`[${e.code || "ERR"}] ${e.message}`, true);
    if (!quiet) reportError(e, e.source || "Sync", `op: ${x.op}`);
  } finally {
    busy = false;
  }
}

async function signal(x) {
  while (busy) await new Promise((r) => setTimeout(r, 80));
  if (!(await sync(x, true))) throw Error("Call signaling failed");
}

function notify(msg) {
  if (settings.notifications !== false) toast(msg);
  if (settings.sound !== false) {
    try {
      let ctx = new AudioContext(),
        osc = ctx.createOscillator(),
        g = ctx.createGain();
      g.gain.value = 0.04;
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.13);
      osc.onended = () => ctx.close();
    } catch {}
  }
}

function liveNow() {
  return d ? d.t + Math.max(0, Date.now() - syncAt) : Date.now();
}

function totalTaxDebtBCEquiv(tax) {
  if (!tax) return 0;
  let total = tax.maintenance || 0;
  for (const c of CURRENCIES) {
    const due = (tax.principal?.[c] || 0) + (tax.penalty?.[c] || 0);
    total += due * (ECONOMY_CONFIG.currencyInBC[c] || 1);
  }
  return total;
}

function taxStatusSummary(tax) {
  if (!tax) return { label: "Clear", tone: "pos", debtEquiv: 0, daysLeft: 7 };
  const debtEquiv = totalTaxDebtBCEquiv(tax);
  if (tax.frozen)
    return { label: "Frozen (7d+)", tone: "neg", debtEquiv, daysLeft: 0 };
  if (debtEquiv <= 0)
    return { label: "Clear", tone: "pos", debtEquiv: 0, daysLeft: 7 };
  const daysElapsed = tax.dueSince
    ? Math.floor((liveNow() - tax.dueSince) / 86400000)
    : 0;
  const daysLeft = Math.max(0, ECONOMY_CONFIG.taxFreezeAfterDays - daysElapsed);
  return {
    label: daysElapsed >= 1 ? `Overdue (${daysLeft}d)` : "Due",
    tone: "neg",
    debtEquiv,
    daysLeft,
  };
}

function accruedRent(a, o, now = liveNow()) {
  if (!a?.rent || !o?.tenant) return 0;
  const netPerShift = Math.max(0, Math.round((a.rent - a.cost) * 100));
  const elapsed = Math.max(0, now - (o.last || now));
  return (
    Math.floor((Math.min(elapsed, 600000) * netPerShift) / 600000) +
    (o.uncollected || 0)
  );
}

function totalAccruedRent(now = liveNow()) {
  if (!p) return 0;
  return owned(houses).reduce(
    (sum, a) => sum + accruedRent(a, p.own[a.id], now),
    0,
  );
}

function totalCollectableProfit() {
  if (!p) return 0;
  return ownedAllBusinesses().reduce(
    (sum, a) => sum + (p.own[a.id]?.uncollected || 0),
    0,
  );
}

const owned = (arr) => arr.filter((a) => p?.own?.[a.id]);
const ownedAllBusinesses = () => {
  const known = owned(businesses);
  const legacy = Object.keys(p?.own || {})
    .filter((id) => legacyCatalog[id])
    .map((id) => legacyCatalog[id]);
  return [...known, ...legacy];
};

function studioArtwork(a) {
  const id = a?.id || "asset";
  const badge = a?.category || a?.kind || "Asset";
  const isSim = a?.kind === "SIM" || a?.kind === "Package";
  let shape = "";
  if (a?.kind === "Vehicle") {
    shape = `<ellipse cx="200" cy="212" rx="140" ry="11" fill="rgba(34,211,238,0.16)"/><path d="M58 178 L76 148 L128 118 L252 118 L314 148 L342 158 L342 182 L58 182 Z" fill="url(#metal)" stroke="rgba(34,211,238,0.45)" stroke-width="2"/><circle cx="118" cy="184" r="21" fill="#080a0f" stroke="#22d3ee" stroke-width="4"/><circle cx="286" cy="184" r="21" fill="#080a0f" stroke="#22d3ee" stroke-width="4"/>`;
  } else if (a?.kind === "Property") {
    shape = `<rect x="44" y="208" width="312" height="5" fill="rgba(34,211,238,0.22)"/><rect x="82" y="72" width="114" height="136" rx="4" fill="url(#metal)" stroke="rgba(255,255,255,0.22)"/><rect x="206" y="102" width="110" height="106" rx="4" fill="#131823" stroke="#8b5cf6"/>`;
  } else if (isSim) {
    shape = `<rect x="134" y="54" width="132" height="152" rx="14" fill="url(#metal)" stroke="#22d3ee" stroke-width="2.5"/><rect x="160" y="104" width="80" height="56" rx="6" fill="rgba(34,211,238,0.22)" stroke="#22d3ee"/>`;
  } else {
    shape = `<rect x="46" y="208" width="308" height="5" fill="rgba(34,211,238,0.2)"/><rect x="78" y="82" width="244" height="126" rx="6" fill="url(#metal)" stroke="rgba(34,211,238,0.35)" stroke-width="2"/>`;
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

function art(a) {
  const fallback = studioArtwork(a);
  return a?.image
    ? `<div class="mediaBox"><img loading="lazy" src="/art/${a.image}.webp" alt="${esc(a.name)}" referrerpolicy="no-referrer" onerror="this.remove();this.parentElement.querySelector('.studioArt').style.display='block'">${fallback.replace('class="studioArt"', 'style="display:none" class="studioArt"')}</div>`
    : fallback;
}

function chart(values, svgClass = "plot", stroke = "#22d3ee") {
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
  return `<svg class="${svgClass}" viewBox="0 0 460 115" preserveAspectRatio="none">
    <defs>
      <linearGradient id="chartGrad-${stroke.slice(1)}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${stroke}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${stroke}" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    <path stroke="rgba(255,255,255,0.06)" d="M0 14H460 M0 59H460 M0 104H460"/>
    <polygon points="${areaPts}" fill="url(#chartGrad-${stroke.slice(1)})"/>
    <polyline points="${linePts}" fill="none" stroke="${stroke}" stroke-width="2.5"/>
    ${pts.length === 1 ? `<circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="4" fill="${stroke}"/>` : `<circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3.5" fill="${stroke}"/>`}
  </svg>`;
}

// =====================================================================
// GLOBAL RENDER SHELL (Independent Desktop Command & Mobile Native)
// =====================================================================
function render() {
  if (updateState) return renderUpdateGate();
  if (!p) return;

  if (p.security?.tabConflict) {
    if (modal.open) modal.close();
    root.innerHTML = `<section class="gateCenter"><div class="gatePanel">
      ${logo}
      <small class="neg">Session Integrity Lock</small>
      <h2>Active Tab Detected</h2>
      <p>Your account is currently active in another browser tab. Single-tab locking prevents duplicate deductions and conflicting state writes.</p>
      <div class="homeActionRow">
        ${button(icon("Lock") + "Take Over This Tab", "claimTabForce", "primaryBtn")}
        ${button("Refresh Status", "resume", "ghostBtn")}
      </div>
      <small>Taking over disconnects the older tab immediately.</small>
    </div></section>`;
    paint();
    return;
  }

  const activeErr =
    errorLog.length && errorLog[0].id !== dismissedErrorId ? errorLog[0] : null;
  const taxStatus = taxStatusSummary(p.tax);
  const readyProfit = totalCollectableProfit();
  const totalAssets = Object.keys(p.own || {}).length;
  const isGuestAccount = local
    ? d.account?.isGuest !== false
    : auth?.isAnonymous?.();

  const freezeAlert = p.tax?.frozen
    ? `<div class="alertStrip freezeStrip" role="alert">
        <div class="alertBody">${icon("Lock")}<div><strong>Account Frozen · Taxes 7+ Days Overdue</strong><small>Acquisitions, market trades, FX, transfers, and SIM balance loads are paused until settled.</small></div></div>
        <div>${button(icon("Receipt") + "Settle Taxes in EMPIRE PAY", "openPayTax", "primaryBtn")}</div>
      </div>`
    : "";

  const errAlert = activeErr
    ? `<div class="alertStrip errorStrip" role="alert">
        <div class="alertBody">${icon("AlertTriangle")}<div><span class="errCode">${esc(activeErr.code)}</span><strong>${esc(activeErr.message)}</strong><small>${esc(activeErr.source)} · ${date(activeErr.time)}</small></div></div>
        <div class="homeActionRow">${button("Details", "errors", "ghostBtn")}${button("Dismiss", "dismissError", "linkBtn")}</div>
      </div>`
    : "";

  const retryAlert = localStorage.retry
    ? `<div class="alertStrip"><span>Unresolved pending action saved locally</span>${button("Review in Profile", "nav:7", "ghostBtn")}</div>`
    : "";

  const banners = freezeAlert + errAlert + retryAlert;

  if (isMobileView) {
    const mobileHeaderTitle =
      section === 5 && app >= 0 ? apps[app] : nav[section];
    const mobileBody = [
      homeMobile,
      businessesMobile,
      propertiesMobile,
      marketMobile,
      vehiclesMobile,
      mobileSection,
      recordsMobile,
      profileMobile,
    ][section]();

    root.innerHTML = `<div class="mobileShell">
      <header class="mobTopBar">
        <div class="mobTitleGroup">
          ${section === 5 && app >= 0 ? button(icon("ChevronLeft"), "app:-1", "iconBtn") : ""}
          <strong>${esc(mobileHeaderTitle)}</strong>
        </div>
        <div class="mobTopActions">
          ${button(icon("Wallet"), "app:0", "iconBtn")}
          ${button(icon("Mail") + (d.unread ? `<em>${d.unread}</em>` : ""), "app:4", "iconBtn")}
          ${button(icon("Power"), "logout", "iconBtn")}
        </div>
      </header>
      <main class="mobStage">
        ${banners}
        ${mobileBody}
      </main>
      <nav class="mobBottomBar" aria-label="Mobile Navigation">
        ${[
          [0, "Home"],
          [1, "Ventures"],
          [2, "Estates"],
          [5, "Mobile"],
        ]
          .map(([idx, lbl]) =>
            button(
              icon(ni[idx]) + `<span>${lbl}</span>`,
              "nav:" + idx,
              `mobTabBtn ${section === idx ? "active" : ""} ${idx === 5 && (d.unread || taxStatus.debtEquiv > 0) ? "hasDot" : ""}`,
            ),
          )
          .join("")}
        ${button(icon("Menu") + "<span>More</span>", "more", `mobTabBtn ${[3, 4, 6, 7].includes(section) ? "active" : ""}`)}
      </nav>
    </div>`;
  } else {
    const desktopBody = [
      homeDesktop,
      businessesDesktop,
      propertiesDesktop,
      marketDesktop,
      vehiclesDesktop,
      mobileSection,
      recordsDesktop,
      profileDesktop,
    ][section]();

    root.innerHTML = `<div class="desktopShell">
      <header class="cmdTopBar">
        <div class="cmdTopTitle">
          <span class="cmdTopWordmark">BUSINESS <span>EMPIRE</span></span>
          <span class="cmdTopSectionLabel">${esc(nav[section])} · ${esc(p.name)} · UID ${esc(myId())} · ${isGuestAccount ? "Guest" : "Verified"}</span>
        </div>
        <div class="cmdTopRight">
          <span class="cmdTopSectionLabel num">${totalAssets} Assets · ${money(readyProfit)} BC Ready</span>
          ${button("Tax: " + esc(taxStatus.label), "openPayTax", `cmdTaxBtn ${taxStatus.tone}`)}
          ${button(icon("Wallet") + "Empire Pay", "app:0", "primaryBtn")}
          ${button(icon("Mail") + (d.unread ? `<em>${d.unread}</em>` : ""), "app:4", "iconBtn")}
          ${button(icon("Bell"), "alerts", "iconBtn")}
          ${errorLog.length ? button(icon("AlertTriangle") + `<em>${errorLog.length}</em>`, "errors", "iconBtn hasErrors") : ""}
          ${button(icon("Power"), "logout", "iconBtn")}
        </div>
      </header>
      <aside class="cmdRail" aria-label="Primary Game Sectors">
        ${nav
          .map((label, i) =>
            button(
              icon(ni[i]) + `<span>${esc(label.split(" ")[0])}</span>`,
              "nav:" + i,
              `railItem ${section === i ? "active" : ""} ${i === 5 && (d.unread || taxStatus.debtEquiv > 0) ? "hasDot" : ""}`,
            ),
          )
          .join("")}
      </aside>
      <main class="desktopWorkspace">
        ${banners}
        ${desktopBody}
      </main>
    </div>`;
  }

  paint();
  updateClock();
  if ($("#thread")) $("#thread").scrollTop = $("#thread").scrollHeight;

  if (p.security?.challenge) {
    showBgChallengeModal();
  }
}

function showBgChallengeModal() {
  const ch = p?.security?.challenge;
  if (!ch) return;
  const secsLeft = Math.max(0, Math.ceil((ch.expiresAt - liveNow()) / 1000));
  const attemptsLeft = Math.max(0, (ch.maxAttempts || 5) - (ch.attempts || 0));
  dialog(
    "Session Verification Required",
    `<div class="bgVerifyBox">
      <p>You were inactive for over 2 minutes. Enter the 6-character code below to resume gameplay actions.</p>
      <div class="challengeSvgWrap">${ch.svg}</div>
      ${row("Code expires in", `<span id="bgCountdown" class="num" data-exp="${ch.expiresAt}">${secsLeft}s</span>`)}
      ${row("Attempts remaining", `<span class="num">${attemptsLeft}</span>`)}
      ${form(
        "bgVerify",
        `<input required name="code" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Enter 6-character code" aria-label="Verification code">`,
        "Verify & Resume",
      )}
    </div>`,
  );
}

function updateClock() {
  const el = $("#countdown");
  if (el) {
    const seconds = Number(el.dataset.seconds);
    el.textContent = seconds
      ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
      : "Settling…";
    el.dataset.seconds = Math.max(0, seconds - 1);
  }
  const bg = $("#bgCountdown");
  if (bg && bg.dataset.exp) {
    const rem = Math.max(
      0,
      Math.ceil((Number(bg.dataset.exp) - liveNow()) / 1000),
    );
    bg.textContent = rem + "s";
  }
  if (p) {
    const now = liveNow();
    document.querySelectorAll("[data-rent]").forEach((node) => {
      const ref = node.dataset.rent;
      const cents =
        ref === "all"
          ? totalAccruedRent(now)
          : accruedRent(find(ref), p.own[ref], now);
      node.textContent = "+" + money(cents) + " BC";
    });
  }
}
setInterval(updateClock, 1000);

function homeMetrics() {
  const ownBiz = ownedAllBusinesses();
  const ownProp = owned(houses);
  const ownVeh = owned(vehicles);
  const occupiedCount = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const readyProfit = totalCollectableProfit();
  const readyRent = totalAccruedRent();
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
  const taxInfo = taxStatusSummary(p.tax);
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

// =====================================================================
// SECTION 0: HOME (Desktop Editorial Strategy Dossier / Mobile Portrait)
// =====================================================================
function homeDesktop() {
  const m = homeMetrics();
  const sectorShortcuts = [
    ["Businesses", `${m.ownBiz.length}/${businesses.length} Active`, "Briefcase", "nav:1"],
    ["Properties", m.ownProp.length ? `${m.occupiedCount}/${m.ownProp.length} Leased` : `${houses.length} Estates`, "Building2", "nav:2"],
    ["Markets", `${d.q?.length || 10} Instruments`, "ChartNoAxesCombined", "nav:3"],
    ["Vehicles", `${m.ownVeh.length}/${vehicles.length} Owned`, "Car", "nav:4"],
    ["Empire Pay", "Balances, FX & Tax", "Wallet", "app:0"],
    ["Mobile OS", p.sim ? `SIM ${esc(p.sim.id)}` : "Setup SIM", "Smartphone", "nav:5"],
    ["My Records", `${d.total || 0} Statements`, "Files", "nav:6"],
    ["Profile & Support", "Identity & Audit", "ShieldCheck", "nav:7"],
  ];

  const recentLogs = d.logs.slice(0, 5);

  return `<div class="homeDesktopGrid">
    <section class="homeEditorialPanel">
      <div class="homeIdentityStrip">
        <div>
          <small class="cyanText">Executive Overview · UID ${esc(myId())}</small>
          <h1>${esc(p.name)}</h1>
        </div>
        <div class="homeActionRow">
          ${button((!m.ownBiz.length ? "Buy First Business" : m.next ? "Acquire " + m.next.name : "Manage Ventures") + icon("ChevronRight"), m.primaryAction, "primaryBtn")}
          ${button(icon("TrendingUp") + "Shift Report", "reportSheet", "ghostBtn")}
        </div>
      </div>

      <div class="homePulseCanvas">
        <div class="panelTopRow">
          <div>
            <small>10-Minute Operating Velocity</small>
            <h3>Net Profit & Rent Trajectory</h3>
          </div>
          <strong class="num pos">+${Math.round(m.bizPerShift + m.rentPerShift).toLocaleString()} BC / 10m</strong>
        </div>
        ${chart(d.trend.map((l) => l.gross - l.expense), "plot", "#22d3ee")}
        <div class="pulseMetricsRow">
          <div>
            <small>Business Profit Ready</small>
            <strong class="num pos">${money(m.readyProfit)} BC</strong>
          </div>
          <div>
            <small>Property Rent Ready</small>
            <strong class="num pos" data-rent="all">+${money(m.readyRent)} BC</strong>
          </div>
          <div>
            <small>Next Shift Settlement</small>
            <strong class="num" ${m.first ? `id="countdown" data-seconds="${Math.max(0, Math.ceil((m.first - d.t) / 1000))}"` : ""}>${m.first ? "" : "Idle"}</strong>
          </div>
        </div>
      </div>

      <div class="homeActionRow">
        ${m.readyProfit > 0 ? button(icon("Coins") + `Collect Business Profit (+${money(m.readyProfit)} BC)`, "collectProfit:all", "primaryBtn") : ""}
        ${m.ownProp.length && m.occupiedCount ? button(icon("Coins") + "Collect All Rent", "collectRent:all", "violetBtn") : ""}
        ${button(icon("Wallet") + "Open EMPIRE PAY", "app:0", "ghostBtn")}
      </div>
    </section>

    <aside class="homeFeedPanel">
      <h3>Live Operations & Compliance</h3>
      ${row("Asset Portfolio", `${m.ownBiz.length} Biz · ${m.ownProp.length} Prop · ${m.ownVeh.length} Veh`)}
      ${row("Valuation (BC eq)", d.worth.toLocaleString() + " BC")}
      ${row("Daily Ownership Tax", `<span class="${m.taxInfo.tone}">${esc(m.taxInfo.label)}</span>`)}
      ${row("Tax Desk Notice", button("Inspect Tax in EMPIRE PAY", "openPayTax", "linkBtn"))}

      <div class="feedDivider"></div>
      <h3>Active Ventures (${m.ownBiz.length})</h3>
      ${
        m.ownBiz.length
          ? m.ownBiz
              .slice(0, 4)
              .map((a) => {
                const o = p.own[a.id];
                const uncol = o.uncollected || 0;
                return `<button type="button" class="miniRow" data-act="detail:${a.id}"><div><strong>${esc(a.name)}</strong><small>Level ${o.level} · ${o.paused ? "Paused" : "Operating"}</small></div><span class="num ${uncol > 0 ? "pos" : ""}">${uncol > 0 ? "+" + money(uncol) + " BC" : money(o.profit || 0) + " BC"}</span></button>`;
              })
              .join("")
          : blank("Acquire Grocery Store (B0) to start earning 10-minute BC profits.")
      }

      <div class="feedDivider"></div>
      <h3>Recent Financial Events</h3>
      ${recentLogs.length ? history(recentLogs) : blank("No events recorded yet.")}
    </aside>
  </div>

  <section class="homeSectorsStrip">
    <small>Command Sectors · Press 1–8 to jump directly</small>
    <div class="sectorStripGrid">
      ${sectorShortcuts
        .map(([title, sub, ic, a]) =>
          button(
            `<span class="sectorTileLeft">${icon(ic)}<span><strong>${title}</strong><small>${sub}</small></span></span>${icon("ChevronRight")}`,
            a,
            "sectorTileBtn",
          ),
        )
        .join("")}
    </div>
  </section>`;
}

function homeMobile() {
  const m = homeMetrics();
  return `<section class="mobHomeBanner">
    <small class="cyanText">UID ${esc(myId())} · ${m.totalAssets} Assets</small>
    <h2>${esc(p.name)}</h2>
    <p>Projected output +${Math.round(m.bizPerShift + m.rentPerShift).toLocaleString()} BC per 10m</p>
    <div class="homeActionRow" style="margin-top:12px;">
      ${m.readyProfit > 0 ? button(icon("Coins") + `Collect +${money(m.readyProfit)} BC`, "collectProfit:all", "primaryBtn") : button((!m.ownBiz.length ? "Buy First Business" : m.next ? "Acquire " + m.next.name : "Businesses"), m.primaryAction, "primaryBtn")}
      ${m.ownProp.length && m.occupiedCount ? button("Collect Rent", "collectRent:all", "violetBtn") : ""}
    </div>
  </section>

  <div class="mobSnapStrip">
    <div class="mobSnapCard">
      <small>Profit Ready</small>
      <strong class="num pos">${money(m.readyProfit)} BC</strong>
      <small>${m.active.length} active businesses</small>
    </div>
    <div class="mobSnapCard">
      <small>Rent Ready</small>
      <strong class="num pos" data-rent="all">+${money(m.readyRent)} BC</strong>
      <small>${m.occupiedCount} leased properties</small>
    </div>
    <div class="mobSnapCard">
      <small>Next Settlement</small>
      <strong class="num" ${m.first ? `id="countdown" data-seconds="${Math.max(0, Math.ceil((m.first - d.t) / 1000))}"` : ""}>${m.first ? "" : "Idle"}</strong>
      <small>Tax: ${esc(m.taxInfo.label)}</small>
    </div>
  </div>

  <div class="mobActionList">
    ${button(`<span>${icon("Wallet")} Empire Pay · Wallet & Tax</span>`, "app:0")}
    ${button(`<span>${icon("ChartNoAxesCombined")} Markets · Stocks & Crypto</span>`, "nav:3")}
    ${button(`<span>${icon("Car")} Vehicles · Exotic Showroom</span>`, "nav:4")}
    ${button(`<span>${icon("Files")} My Records · Statements & Deeds</span>`, "nav:6")}
    ${button(`<span>${icon("User")} Profile & Support</span>`, "nav:7")}
  </div>

  <div class="panelBox">
    <div class="panelTopRow"><h3>Recent Activity</h3>${button("Report", "reportSheet", "linkBtn")}</div>
    ${history(d.logs.slice(0, 4))}
  </div>`;
}

function reportSheet() {
  return `<div class="split">${box(
    "Operating Performance",
    `<small>Net BC per 10-minute shift statement</small>` +
      chart(d.trend.map((l) => l.gross - l.expense)) +
      d.trend
        .slice(-3)
        .reverse()
        .map((l) =>
          row(
            find(l.ref)?.name || l.ref,
            Math.round((l.gross - l.expense) * 100) / 100 + " BC",
          ),
        )
        .join(""),
  )}
 ${box(
   "Quick Navigation",
   button(icon("ChartNoAxesCombined") + "Trade Markets", "nav:3") +
     button(icon("Wallet") + "Open EMPIRE PAY", "app:0") +
     button(icon("Files") + "View Records", "nav:6"),
 )}</div>
 ${box("Recent Ledger Entries", history(d.logs.slice(0, 4)))}`;
}

const tabs = (labels) =>
  '<div class="tabs">' +
  labels
    .map((l, i) => button(l, "tab:" + i, i === tab ? "active" : ""))
    .join("") +
  "</div>";

// =====================================================================
// SECTION 1: BUSINESSES — Industrial Management Blueprint
// =====================================================================
function businessStageHtml(a) {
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

  return `<article class="indBlueprintStage">
    <div class="indStageHero">
      <div class="indArtFrame">${art(a)}</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <small class="cyanText">${esc(a.category)} · ${esc(a.tierLabel || "Normal")} · ${esc(a.id)}</small>
        <h2>${esc(a.name)}</h2>
        <p>Demand driver: ${esc(a.driver)} · Output paid strictly in BC on manual collection.</p>
        ${
          o
            ? row(
                "Operational State",
                o.paused
                  ? '<span class="warn">Paused</span>'
                  : o.end
                    ? `<span class="violetText">Upgrading (${minsLeft}m left)</span>`
                    : '<span class="pos">Operating · Level ' + o.level + "</span>",
              )
            : row(
                "Acquisition Cost",
                `${a.price.toLocaleString()} BC (+${Math.round(pTax.rate * 100)}% Tax)`,
              )
        }
        ${row("Projected 24h Ownership Tax", `${money(dailyTax.BC)} BC${dailyTax.WC ? " + " + money(dailyTax.WC) + " WC" : ""}${dailyTax.BE ? " + " + money(dailyTax.BE) + " BE" : ""}`)}
      </div>
    </div>

    <div>
      <div class="panelTopRow">
        <small>10m Shift Revenue vs Operating Cost</small>
        <span class="num">+${projGross.toFixed(2)} BC / -${projCost.toFixed(2)} BC</span>
      </div>
      <div class="ratioBarTrack">
        <div class="ratioRev" style="width:${revPct}%"></div>
        <div class="ratioCost" style="width:${100 - revPct}%"></div>
      </div>
    </div>

    <div>
      <div class="panelTopRow">
        <small>Industrial Expansion Level (${o ? o.level : 0} / 10)</small>
        <span>${o && o.level >= 10 ? "Max Capacity" : u ? `Next: L${o.level + 1} (${u.minutes}m · ${u.price} ${u.c} + 2.5% Tax)` : "Acquire to begin scaling"}</span>
      </div>
      <div class="levelTrack">
        ${Array.from({ length: 10 }, (_, idx) => {
          const lv = idx + 1;
          const cls =
            o && lv <= o.level ? "done" : o && lv === o.level + 1 ? "next" : "";
          return `<div class="levelNode ${cls}"></div>`;
        }).join("")}
      </div>
    </div>

    ${
      o
        ? `<div class="homeActionRow">
            ${ready > 0 ? button(icon("Coins") + `Collect Profit (+${money(ready)} BC)`, "collectProfit:" + a.id, "primaryBtn") : ""}
            ${button(o.paused ? "Resume Operations" : "Pause Operations", "pause:" + a.id, "ghostBtn")}
            ${!o.end && o.level < 10 ? button(`Upgrade → L${o.level + 1}`, "upgrade:" + a.id, "violetBtn") : ""}
            ${button("Full Dossier & Deed", "detail:" + a.id, "ghostBtn")}
          </div>`
        : `<div class="homeActionRow">
            ${button(icon("Store") + "Review & Acquire " + esc(a.name), "detail:" + a.id, "primaryBtn")}
          </div>`
    }
  </article>`;
}

function businessesDesktop() {
  const ownBiz = ownedAllBusinesses();
  const list = tab === 1 ? ownBiz : businesses;
  if (!list.find((a) => a.id === selectedBiz) && list.length) {
    selectedBiz = list[0].id;
  }
  const active = list.find((a) => a.id === selectedBiz) || list[0];
  const readyProfit = totalCollectableProfit();
  const operating = ownBiz.filter((a) => !p.own[a.id]?.paused).length;
  const lifetime = ownBiz.reduce((s, a) => s + (p.own[a.id]?.profit || 0), 0);

  return `<div class="bizIndustrialShell">
    <div class="indHeaderStrip">
      <div>
        ${tabs(["Business Market · " + businesses.length, "My Businesses · " + ownBiz.length])}
      </div>
      <div class="indTelemetryRow">
        <div><small>Operating Units</small><strong class="num">${operating} / ${ownBiz.length}</strong></div>
        <div><small>Uncollected BC</small><strong class="num pos">${money(readyProfit)} BC</strong></div>
        <div><small>Lifetime Net</small><strong class="num">${money(lifetime)} BC</strong></div>
      </div>
      <div class="homeActionRow">
        ${readyProfit > 0 ? button(icon("Coins") + "Collect All Profit", "collectProfit:all", "primaryBtn") : ""}
        ${button("Shift Report", "reportSheet", "ghostBtn")}
      </div>
    </div>

    ${
      list.length
        ? `<div class="indWorkspace">
            <div class="indRoster">
              ${list
                .map((a, idx) => {
                  const o = p.own[a.id];
                  const ready = o?.uncollected || 0;
                  return button(
                    `<div style="min-width:0;"><strong>${String(idx + 1).padStart(2, "0")}. ${esc(a.name)}</strong><small>${o ? `Lv ${o.level} · ${o.paused ? "Paused" : "Active"}` : `${a.price.toLocaleString()} BC · ${esc(a.category)}`}</small></div>` +
                      `<span class="num ${ready > 0 ? "pos" : ""}">${ready > 0 ? "+" + money(ready) + " BC" : o ? "Owned" : "Inspect"}</span>`,
                    "selectBiz:" + a.id,
                    `indRosterItem ${active?.id === a.id ? "selected" : ""}`,
                  );
                })
                .join("")}
            </div>
            ${businessStageHtml(active)}
          </div>`
        : box("No Owned Businesses", blank("Switch to Business Market to acquire your first enterprise.") + button("Browse Business Market", "tab:0", "primaryBtn"))
    }
  </div>`;
}

function businessesMobile() {
  const ownBiz = ownedAllBusinesses();
  const list = tab === 1 ? ownBiz : businesses;
  if (!list.find((a) => a.id === selectedBiz) && list.length) {
    selectedBiz = list[0].id;
  }
  const active = list.find((a) => a.id === selectedBiz) || list[0];
  const readyProfit = totalCollectableProfit();

  return `${tabs(["Market · " + businesses.length, "Owned · " + ownBiz.length])}
  ${
    readyProfit > 0
      ? button(icon("Coins") + `Collect All Profit (+${money(readyProfit)} BC)`, "collectProfit:all", "primaryBtn")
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
                `mobChipBtn ${active?.id === a.id ? "active" : ""}`,
              ),
            )
            .join("")}
        </div>
        ${businessStageHtml(active)}`
      : box("No Owned Businesses", button("Explore Business Market", "tab:0", "primaryBtn"))
  }`;
}

// =====================================================================
// SECTION 2: PROPERTIES — Luxury Editorial Real Estate Showcase
// =====================================================================
function renderPropertyBlock(a, featuredMode = false) {
  const o = p.own[a.id];
  const ready = o ? accruedRent(a, o) : 0;
  const cond = Math.round(o?.condition ?? 100);
  const pTax = getPurchaseTaxRate(a);
  const net10m = (a.rent - a.cost).toFixed(2);

  if (featuredMode) {
    return `<section class="propSpotlight">
      <div class="propSpotlightMedia">${art(a)}</div>
      <div class="propSpotlightBody">
        <div>
          <small class="violetText">${esc(a.category)} · ${esc(a.tierLabel)} Tier · ${esc(a.area)}</small>
          <h2 style="font-size:1.9rem;margin:4px 0 8px;">${esc(a.name)}</h2>
          <p>${esc(a.desc)} · ${esc(a.size)}</p>
        </div>
        <div>
          ${row("Net Rent / 10m Shift", `+${net10m} ${ECONOMY_CONFIG.rentCurrency}`)}
          ${row(o ? "Occupancy Status" : "Purchase Price", o ? (o.tenant ? `Leased to ${esc(o.tenant)}` : "Vacant") : `${a.price.toLocaleString()} BC (+${Math.round(pTax.rate * 100)}% Tax)`)}
          ${o ? row("Accrued Rent Ready", `<span data-rent="${a.id}" class="num pos">+${money(ready)} BC</span>`) : ""}
          ${o ? `<div style="margin-top:8px;"><small>Structural Condition (${cond}%)</small><div class="condBar"><div class="condFill" style="width:${cond}%"></div></div></div>` : ""}
        </div>
        <div class="homeActionRow">
          ${
            o
              ? (o.tenant
                  ? button(icon("Coins") + "Collect Rent", "collectRent:" + a.id, "primaryBtn")
                  : button(icon("User") + "Find Tenant", "lease:" + a.id, "primaryBtn")) +
                (cond < 100 ? button(icon("Wrench") + "Repair", "repairProperty:" + a.id, "ghostBtn") : "") +
                button("Property Dossier", "detail:" + a.id, "ghostBtn")
              : button(icon("ArrowUpRight") + "Inspect & Acquire", "detail:" + a.id, "primaryBtn")
          }
        </div>
      </div>
    </section>`;
  }

  return `<article class="propFeatureRow">
    <div class="propFeatureThumb">${art(a)}</div>
    <div class="propFeatureMeta">
      <div>
        <small>${esc(a.category)} · ${esc(a.tierLabel)}</small>
        <h3 style="margin:2px 0;">${esc(a.name)}</h3>
        <p>${esc(a.area)} · +${net10m} BC/10m</p>
      </div>
      ${
        o
          ? `<div>
              <div class="row"><span>${o.tenant ? esc(o.tenant) : "Vacant"} · Cond ${cond}%</span><strong class="num pos" ${o.tenant ? `data-rent="${a.id}"` : ""}>${o.tenant ? "+" + money(ready) + " BC" : "—"}</strong></div>
              <div class="homeActionRow" style="margin-top:8px;">
                ${o.tenant ? button("Collect Rent", "collectRent:" + a.id, "primaryBtn") : button("Find Tenant", "lease:" + a.id, "primaryBtn")}
                ${cond < 100 ? button("Repair", "repairProperty:" + a.id, "ghostBtn") : button("Inspect", "detail:" + a.id, "ghostBtn")}
              </div>
            </div>`
          : `<div class="homeActionRow">
              ${button(`${a.price.toLocaleString()} BC (+${Math.round(pTax.rate * 100)}%)`, "detail:" + a.id, "ghostBtn")}
            </div>`
      }
    </div>
  </article>`;
}

function propertiesViewImpl() {
  const ownProp = owned(houses);
  const occupied = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const ready = totalAccruedRent();
  const baseList = tab === 1 ? ownProp : houses;
  const cats = [...new Set(baseList.map((a) => a.category))];
  const filtered = baseList.filter((a) => !filter || a.category === filter);
  if (!filtered.find((a) => a.id === selectedProp) && filtered.length) {
    selectedProp = filtered[0].id;
  }
  const spotlight = filtered.find((a) => a.id === selectedProp) || filtered[0];

  const headerControls = `<div class="indHeaderStrip">
    <div>${tabs(["Property Market · " + houses.length, "My Properties · " + ownProp.length])}</div>
    <div class="indTelemetryRow">
      <div><small>Occupied</small><strong class="num">${occupied} / ${ownProp.length}</strong></div>
      <div><small>Rent Ready</small><strong class="num pos" data-rent="all">+${money(ready)} BC</strong></div>
    </div>
    <div class="homeActionRow">
      ${occupied ? button(icon("Coins") + "Collect All Rent", "collectRent:all", "primaryBtn") : ""}
      ${cats.length ? `<select id="filter" aria-label="Property Category"><option value="">All 6 Categories</option>${cats.map((c) => `<option ${filter === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>` : ""}
    </div>
  </div>`;

  return `<div class="propEditorialWrap">
    ${headerControls}
    ${
      filtered.length
        ? (spotlight ? renderPropertyBlock(spotlight, true) : "") +
          `<div class="propEditorialGrid">${filtered.map((a) => renderPropertyBlock(a, false)).join("")}</div>`
        : box("No Properties Yet", blank("Acquire a property to collect 10-minute BC rents.") + button("Browse Property Market", "tab:0", "primaryBtn"))
    }
  </div>`;
}

const propertiesDesktop = propertiesViewImpl;
const propertiesMobile = propertiesViewImpl;

// =====================================================================
// SECTION 3: MARKETS — Professional 3-Pane Trading Terminal
// =====================================================================
function marketViewImpl() {
  if (tab === 2) {
    const held = d.q.filter((a) => (p.hold[a.id]?.qty || 0) > 0);
    return `<div class="terminalShell">
      ${tabs(["Stocks · WC", "Crypto · BC", "Portfolio"])}
      <div class="panelBox">
        <h3>Owned Market Holdings</h3>
        ${
          held.length
            ? `<table class="portfolioTable">
                <thead><tr><th>Symbol</th><th>Shares</th><th>Avg Basis</th><th>Quote</th><th>Net P&amp;L</th><th>Action</th></tr></thead>
                <tbody>
                  ${held
                    .map((a) => {
                      const h = p.hold[a.id];
                      const pnl = a.quote * h.qty - h.basis;
                      return `<tr>
                        <td><strong>${esc(a.id)}</strong><small>${esc(a.name)}</small></td>
                        <td class="num">${h.qty}</td>
                        <td class="num">${money(h.qty ? h.basis / h.qty : 0)} ${a.c}</td>
                        <td class="num">${money(a.quote)} ${a.c}</td>
                        <td class="num ${pnl >= 0 ? "pos" : "neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)} ${a.c}</td>
                        <td>${button("Buy", "Buy:" + a.id, "ghostBtn")} ${button("Sell", "Sell:" + a.id, "violetBtn")}</td>
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table>`
            : blank("No market positions open yet.")
        }
      </div>
    </div>`;
  }

  const targetCur = tab === 1 ? "BC" : "WC";
  const instruments = d.q.filter((a) => a.c === targetCur);
  if (!instruments.find((a) => a.id === selectedMarket) && instruments.length) {
    selectedMarket = instruments[0].id;
  }
  const active = instruments.find((a) => a.id === selectedMarket) || instruments[0];
  const h = active ? p.hold[active.id] || { qty: 0, basis: 0 } : { qty: 0, basis: 0 };
  const pnl = active ? active.quote * h.qty - h.basis : 0;

  return `<div class="terminalShell">
    <div class="panelTopRow">
      ${tabs(["Stocks · WC", "Crypto · BC", "Portfolio"])}
      <small>Shared minute quotes · +2.5% Buy Tax · -1.25% Sell Fee</small>
    </div>

    <div class="terminalGrid">
      <div class="termPane">
        <small>Market Watchlist (${targetCur})</small>
        ${instruments
          .map((m) =>
            button(
              `<div><strong>${esc(m.id)}</strong><small>${esc(m.event)}</small></div><span class="num">${money(m.quote)} ${m.c}</span>`,
              "selectMarket:" + m.id,
              `watchItem ${active?.id === m.id ? "selected" : ""}`,
            ),
          )
          .join("")}
      </div>

      ${
        active
          ? `<div class="termPane">
              <div class="panelTopRow">
                <div>
                  <small class="cyanText">${esc(active.id)} · ${esc(active.event)}</small>
                  <h2 style="font-size:1.7rem;">${esc(active.name)}</h2>
                </div>
                <div style="text-align:right;">
                  <strong class="num cyanText" style="font-size:1.45rem;">${money(active.quote)} ${active.c}</strong>
                  <small>30-minute window</small>
                </div>
              </div>
              ${chart(active.history, "termChartSvg", "#22d3ee")}
              <div class="pulseMetricsRow">
                <div><small>30m Low</small><strong class="num">${money(Math.min(...active.history))} ${active.c}</strong></div>
                <div><small>30m High</small><strong class="num">${money(Math.max(...active.history))} ${active.c}</strong></div>
                <div><small>Position Value</small><strong class="num">${money(active.quote * h.qty)} ${active.c}</strong></div>
              </div>
            </div>

            <div class="termPane">
              <small>Order Execution Desk</small>
              <h3>${esc(active.id)} Order</h3>
              ${row("Held Shares", `<span class="num">${h.qty}</span>`)}
              ${row("Average Basis", `<span class="num">${money(h.qty ? h.basis / h.qty : 0)} ${active.c}</span>`)}
              ${row("Unrealized P&L", `<span class="num ${pnl >= 0 ? "pos" : "neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)} ${active.c}</span>`)}
              ${row("Buy Purchase Tax", "2.5%")}
              ${row("Sell Brokerage Fee", "1.25%")}
              <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px;">
                ${button(icon("TrendingUp") + `Buy ${active.id} (+2.5% Tax)`, "Buy:" + active.id, "primaryBtn")}
                ${h.qty ? button(`Sell ${active.id} (-1.25% Fee)`, "Sell:" + active.id, "violetBtn") : ""}
              </div>
            </div>`
          : ""
      }
    </div>
  </div>`;
}

const marketDesktop = marketViewImpl;
const marketMobile = marketViewImpl;

// =====================================================================
// SECTION 4: VEHICLES — Dark Cinematic Automotive Showroom
// =====================================================================
function vehiclesViewImpl() {
  const list = tab ? owned(vehicles) : vehicles;
  const chosen = list.filter((a) => !filter || a.category === filter);
  const a = chosen.find((a) => a.id === featured) || chosen[0];
  if (a) featured = a.id;
  const filters = [...new Set(list.map((a) => a.category))];
  const ownVeh = a ? p.own[a.id] : null;
  const cond = ownVeh ? Math.round(ownVeh.condition ?? 100) : 100;
  const pTax = a ? getPurchaseTaxRate(a) : { rate: 0.1 };

  const header = `<div class="panelTopRow" style="flex-wrap:wrap;">
    ${tabs(["Vehicle Showroom · " + vehicles.length, "My Garage · " + owned(vehicles).length])}
    <select id="filter" aria-label="Vehicle category">
      <option value="">All 6 Vehicle Categories</option>
      ${filters.map((c) => `<option ${filter === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
    </select>
  </div>`;

  if (!a) {
    return `<div class="showroomWrap">
      ${header}
      ${box("Your Garage Is Empty", blank("Acquire motorcycles, luxury cars, or aircraft from the showroom.") + button("Open Vehicle Showroom", "tab:0", "primaryBtn"))}
    </div>`;
  }

  return `<div class="showroomWrap">
    ${header}
    <section class="showroomStage">
      <div class="showroomMedia">
        ${art(a)}
        ${chosen.length > 1 ? button("‹", "cycle:-1", "showroomArrow prev") + button("›", "cycle:1", "showroomArrow next") : ""}
      </div>
      <div class="showroomSpec">
        <div>
          <small class="cyanText">${esc(a.category)} · ${esc(a.tierLabel)} · ${String(chosen.indexOf(a) + 1).padStart(2, "0")} / ${chosen.length}</small>
          <h2>${esc(a.name)}</h2>
          <p style="margin-top:6px;">${esc(a.desc)} · ${ownVeh ? `Condition ${cond}%` : esc(a.status)}</p>
        </div>
        <div>
          ${row("List Valuation", `${a.price.toLocaleString()} BC`)}
          ${row("Asset Purchase Tax", `${Math.round(pTax.rate * 100)}%`)}
          ${ownVeh ? row("Status", "Registered · BE-" + (ownVeh.receipt || a.id).slice(-8)) : ""}
          ${ownVeh ? row("Condition Wear", `${cond}%`) : ""}
        </div>
        <div class="homeActionRow">
          ${
            ownVeh
              ? button("Registration & Valuation", "detail:" + a.id, "primaryBtn") +
                (cond < 100 ? button(icon("Wrench") + "Repair", "repairVehicle:" + a.id, "ghostBtn") : "") +
                button("Dealership Trade-In", "confirmSellVehicle:" + a.id, "violetBtn")
              : button(`${a.price.toLocaleString()} BC · Inspect & Buy`, "detail:" + a.id, "primaryBtn")
          }
        </div>
      </div>
    </section>

    <div class="fleet">
      ${chosen
        .map(
          (v) =>
            `<button type="button" class="vehicle ${v.id === a.id ? "selected" : ""}" data-act="showcase:${v.id}">${art(v)}<strong>${esc(v.name)}</strong><small>${esc(v.category)}</small><span class="num cyanText">${p.own[v.id] ? "Owned · " + Math.round(p.own[v.id].condition ?? 100) + "%" : v.price.toLocaleString() + " BC"}</span></button>`,
        )
        .join("")}
    </div>
  </div>`;
}

const vehiclesDesktop = vehiclesViewImpl;
const vehiclesMobile = vehiclesViewImpl;

// =====================================================================
// SECTION 5: MOBILE OS & 7 APPROVED APPS (EMPIRE PAY LIVES HERE ONLY)
// =====================================================================
const myId = () => p?.publicId || p?.uid || "";
const dirId = (u) => u?.publicId || u?.uid || "";
const others = () => d.directory.filter((u) => u.uid !== p.uid);
const playerName = (id) => {
  const hit = d.directory.find(
    (u) => u.uid === id || u.publicId === id || u.simId === id,
  );
  return esc(hit?.name || id);
};

// SINGLE AUTHORITATIVE CURRENCY DISPLAY: EMPIRE PAY
function pay() {
  const mask = (v) => (hideBalance ? "••••••" : v);
  const tax = p.tax || {
    principal: { BC: 0, WC: 0, BE: 0 },
    penalty: { BC: 0, WC: 0, BE: 0 },
    maintenance: 0,
    paid: 0,
  };
  const taxInfo = taxStatusSummary(tax);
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
        ["SIM Top-Up", "CardSim", "app:1"],
        ["Empire Card", "CreditCard", "empireCard"],
        ["Receive QR", "QrCode", "receiveQR"],
        ["Pay Daily Tax", "Receipt", "payTab:tax"],
      ]
        .map(([label, ic, act]) => button(`${icon(ic)}<span>${label}</span>`, act, "payActionTile"))
        .join("")}
    </div>
    <div class="panelBox">
      <small class="cyanText">Personal Bank Vault (BC)</small>
      ${row("Vault Deposited BC", mask(money(p.bank) + " BC"))}
      ${row("Liquid Cash BC", mask(money(p.BC) + " BC"))}
      <div class="homeActionRow">
        ${button("Deposit BC", "wallet:deposit", "primaryBtn")}
        ${button("Withdraw BC", "wallet:withdraw", "ghostBtn")}
      </div>
    </div>`;

  const sendFxBody = `<div class="split">
    ${box(
      "P2P Transfer (2%–5% Slab Tax)",
      `<p>Transfer BC or WC via Directory, 9-digit UID, or SIM number. Earned cap remaining: ${money(p.earned)} BC eq.</p>` +
        button(icon("Send") + "Send Money", "wallet:transfer", "primaryBtn"),
    )}
    ${box(
      "FX Desk (BC · WC · BE · 5% Tax)",
      `<p>1 WC = 4 BC · 1 BE = 200 WC = 800 BC. Daily cap left: <strong class="num">${Math.max(0, ECONOMY_CONFIG.dailyConversionCapBC - (p.used || 0)).toLocaleString()} BC</strong>.</p>` +
        button(icon("ArrowLeftRight") + "Convert Currency", "wallet:exchange", "violetBtn"),
    )}
  </div>`;

  const dailyHistory = (tax.history || []).slice(0, 8);
  const taxBody = `<div class="panelBox">
    <div class="panelTopRow">
      <div>
        <small class="${tax.frozen ? "neg" : "cyanText"}">Daily 24h Ownership Tax Authority</small>
        <h3>${tax.frozen ? "Account Frozen (7+ Days Unpaid)" : "Compliance Status: " + esc(taxInfo.label)}</h3>
      </div>
      ${taxInfo.debtEquiv > 0 ? button(icon("Coins") + "Pay All Taxes", "payTax:all", "primaryBtn") : `<span class="pos">Clear</span>`}
    </div>
    <div class="taxGrid">
      <div>
        ${row("BC Tax + Penalty", `<span class="num ${dueBC ? "neg" : ""}">${money(dueBC)} BC</span>`)}
        ${row("Property Maintenance", `<span class="num ${dueMaint ? "neg" : ""}">${money(dueMaint)} BC</span>`)}
        ${dueBC ? button("Pay BC Tax", "payTax:BC", "primaryBtn") : ""}
        ${dueMaint ? button("Maintain Properties", "payTax:maintenance", "ghostBtn") : ""}
      </div>
      <div>
        ${row("WC Tax + Penalty", `<span class="num ${dueWC ? "neg" : ""}">${money(dueWC)} WC</span>`)}
        ${row("BE Tax + Penalty", `<span class="num ${dueBE ? "neg" : ""}">${money(dueBE)} BE</span>`)}
        ${row("Freeze Protection", tax.frozen ? '<span class="neg">FROZEN</span>' : `${taxInfo.daysLeft} days remaining`)}
        ${dueWC ? button("Pay WC Tax", "payTax:WC", "primaryBtn") : ""}
        ${dueBE ? button("Pay BE Tax", "payTax:BE", "violetBtn") : ""}
      </div>
    </div>
    ${
      dailyHistory.length
        ? `<div class="feedDivider"></div><small>Recent 24h Assessments</small>` +
          dailyHistory
            .map((h) =>
              row(
                date(h.t) + ` (${h.days}d)`,
                `${money(h.BC)} BC · ${money(h.WC)} WC · ${money(h.BE)} BE`,
              ),
            )
            .join("")
        : ""
    }
  </div>`;

  return `<div class="payVaultHeader">
      <div class="panelTopRow" style="margin-bottom:0;">
        <div>
          <small class="cyanText">EMPIRE PAY · AUTHORITATIVE VAULT</small>
          <strong>${esc(p.name)} · UID ${esc(myId())}${p.tax?.frozen ? " · FROZEN" : ""}</strong>
        </div>
        ${button(icon(hideBalance ? "EyeOff" : "Eye") + (hideBalance ? "Show" : "Hide"), "toggleMask", "ghostBtn")}
      </div>
      <div class="payCurrencyStrip">
        <div class="payCurrencyCell primary"><small>Black Cash (BC)</small><strong class="num">${mask(money(p.BC) + " BC")}</strong></div>
        <div class="payCurrencyCell"><small>White Cash (WC)</small><strong class="num">${mask(money(p.WC) + " WC")}</strong></div>
        <div class="payCurrencyCell"><small>Bullion (BE)</small><strong class="num">${mask(money(p.BE) + " BE")}</strong></div>
        <div class="payCurrencyCell"><small>Bank Vault (BC)</small><strong class="num">${mask(money(p.bank) + " BC")}</strong></div>
      </div>
    </div>
    <div class="tabs">${subTabs.map(([k, lbl]) => button(lbl, "payTab:" + k, payTab === k ? "active" : "")).join("")}</div>
    ${payTab === "tax" ? taxBody : payTab === "send" ? sendFxBody : overviewBody}
    ${box("Wallet & Tax Receipts", ledger())}`;
}

function wallet(op) {
  let transfer = op === "transfer";
  if (transfer && !others().length)
    return dialog("P2P Transfer", blank("No other players online in directory yet."));
  const title =
    op === "deposit"
      ? "Bank Deposit (BC)"
      : op === "withdraw"
        ? "Bank Withdraw (BC)"
        : op === "exchange"
          ? "Currency Conversion (5% Tax)"
          : "P2P Transfer (2%–5% Slab Tax)";

  dialog(
    title,
    row("Wallet BC / WC / BE", `${money(p.BC)} BC · ${money(p.WC)} WC · ${money(p.BE)} BE`) +
      row("Bank Vault BC", money(p.bank) + " BC") +
      form(
        op,
        (transfer
          ? '<select name="to">' +
            others()
              .map(
                (u) =>
                  `<option value="${dirId(u)}">${esc(u.name)} · UID ${dirId(u)}${u.simId ? " · SIM " + u.simId : ""}</option>`,
              )
              .join("") +
            '</select><input name="toManual" type="text" inputmode="numeric" pattern="\\d{9}" maxlength="9" placeholder="Or enter 9-digit UID / SIM number (optional)" aria-label="9-digit UID or SIM number"><select name="c"><option value="BC">Black Cash (BC)</option><option value="WC">White Cash (WC)</option></select><p>Slab tax: 2% (<=10k BC eq), 3% (<=50k), 4% (<=250k), 5% (>250k). Earned limit: ' +
            money(p.earned) +
            " BC eq.</p>"
          : op === "exchange"
            ? `<div class="fxRow">
                <label>From<select name="from"><option value="BC">BC</option><option value="WC">WC</option><option value="BE">BE</option></select></label>
                <label>To<select name="c"><option value="WC">WC</option><option value="BC">BC</option><option value="BE">BE</option></select></label>
              </div>
              <p>Rates: 1 WC = 4 BC · 1 BE = 200 WC = 800 BC. 5% conversion tax applies. Daily cap: ${ECONOMY_CONFIG.dailyConversionCapBC.toLocaleString()} BC eq.</p>`
            : op === "deposit"
              ? "<p>Move Black Cash (BC) into your Personal Bank Vault.</p>"
              : "<p>Withdraw Black Cash (BC) from your Personal Bank Vault.</p>") +
          input("qty", op === "exchange" ? "Amount in From currency" : "Amount", "number"),
        "Preview Transaction",
      ),
  );
}

function contacts() {
  return (
    input("search", "Search by name, 9-digit UID, or SIM number") +
    others()
      .map(
        (u) =>
          `<div class="panelBox" data-person="${esc(u.name)} ${u.uid} ${dirId(u)} ${u.simId || ""}"><h3>${esc(u.name)}</h3><p>UID ${esc(dirId(u))}${u.simId ? " · SIM " + esc(u.simId) : ""}</p><div class="homeActionRow">${p.contacts[u.uid] ? '<span class="pos">Saved</span>' : button("Save", "contact:" + u.uid, "ghostBtn")}${button("Chat", "chat:" + u.uid, "primaryBtn")}${button("Call", "dial:" + u.uid, "violetBtn")}${button(p.blocked[u.uid] ? "Unblock" : "Block", "block:" + u.uid, "ghostBtn")}${button("Report", "report:" + u.uid, "ghostBtn")}</div></div>`,
      )
      .join("") +
    (others().length ? "" : blank("No other players in directory yet."))
  );
}

function formatDataMb(mb) {
  const n = Math.max(0, Number(mb || 0));
  if (n >= 1000) {
    const gb = n / 1000;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${n} MB`;
}

function formatCountdown(ms) {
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

function getClientActivePackages(sim, now = liveNow()) {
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

function getClientTransferPolicy(sim, now = liveNow()) {
  const active = getClientActivePackages(sim, now);
  const serverPolicy = d?.simPolicy;
  const dayEpoch = Math.floor(now / 86400000);
  const sameDay = sim?.dailyTransfer?.dayEpoch === dayEpoch;
  const usedCount = sameDay ? sim.dailyTransfer.count || 0 : 0;
  const usedAmount = sameDay ? sim.dailyTransfer.amount || 0 : 0;
  const transfersPerDay = active.reduce((m, pk) => Math.max(m, pk.transfersPerDay || 0), 0);
  const maxPerTransfer = active.reduce((m, pk) => Math.max(m, pk.maxPerTransfer || 0), 0);
  const dailyAmount = active.reduce((m, pk) => Math.max(m, pk.dailyAmount || 0), 0);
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

function messages() {
  if (!chat)
    return (
      others()
        .map((u) =>
          button(
            `<span><strong>${esc(u.name)}</strong><p>UID ${esc(dirId(u))} · ${d.counts[u.uid] || 0} unread</p></span>` +
              icon("ChevronRight"),
            "chat:" + u.uid,
            "entry",
          ),
        )
        .join("") || blank("No conversations yet.")
    );
  const now = liveNow();
  const activePacks = getClientActivePackages(p.sim, now);
  const hasSms = p.sim && activePacks.length > 0 && (p.sim.sms || 0) > 0;
  const simSmsNote = !p.sim
    ? "SIM required: Acquire a SIM in SIM Market to send SMS"
    : hasSms
      ? `Active Package SMS: ${p.sim.sms} remaining across ${activePacks.length} active package(s)`
      : "Active SIM package with SMS required before messaging";
  return (
    button(icon("ChevronLeft") + "All Chats", "app:4", "ghostBtn") +
    box(
      playerName(chat),
      `<small class="${hasSms ? "pos" : "warn"}">${simSmsNote}</small>` +
        (!hasSms ? button(icon("Package") + "Open SIM Marketplace", "openSimTab:market", "ghostBtn") : "") +
        (d.more ? button("Earlier messages", "earlier", "ghostBtn") : "") +
        (offset ? button("Later messages", "later", "ghostBtn") : "") +
        '<div id="thread">' +
        (d.thread.length
          ? d.thread
              .map((m) =>
                row(m.from === chat ? playerName(chat) : "You", esc(m.text)),
              )
              .join("")
          : blank("No messages yet. Say hello!")) +
        "</div>" +
        (hasSms ? form("message", input("text", "Private message"), "Send SMS") : ""),
    )
  );
}

function freePackCard(sim) {
  if (sim?.type !== "S2") return "";
  const now = liveNow();
  const today = Math.floor(now / 86400000);
  const claimedToday = sim.freeDay === today;
  const activeFree = getClientActivePackages(sim, now).some((pk) => pk.id === FREE_EXEC_PACK.id);
  return `<div class="simPkgCard">
    <small class="violetText">Executive SIM Daily Complimentary Pack</small>
    <h3>${FREE_EXEC_PACK.dataMb} MB · ${FREE_EXEC_PACK.minutes}m Call · ${FREE_EXEC_PACK.sms} SMS</h3>
    <p>${FREE_EXEC_PACK.hours}h window · ${FREE_EXEC_PACK.transfersPerDay}/day transfer (${FREE_EXEC_PACK.maxPerTransfer.toLocaleString()} WC max). ${claimedToday ? "Already claimed today (UTC)." : activeFree ? "Currently active." : "Ready to claim for free."}</p>
    ${!claimedToday && !activeFree ? button(icon("Package") + "Claim Free Daily Pack", "claimFreePack", "violetBtn") : ""}
  </div>`;
}

function simCatalogList(arr) {
  return `<div class="split">${arr
    .map((a) => {
      const pTax = getPurchaseTaxRate(a);
      const ownedTier = a.kind === "SIM" && p.sim?.type === a.id;
      return `<div class="simPkgCard">
        <small class="cyanText">${esc(a.period || a.kind)} · ${esc(a.id)}</small>
        <h3>${esc(a.name)}</h3>
        <p>${esc(a.desc || "")}</p>
        ${row("Base + 2.5% Tax", `${a.price.toLocaleString()} ${a.c || "BC"} (+${Math.round(pTax.rate * 100)}%)`)}
        ${ownedTier ? `<span class="pos">Active · ${esc(p.sim.id)}</span>` : button("Inspect & Acquire", "detail:" + a.id, "primaryBtn")}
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
  const cardCls = a.isRare ? "simPkgCard rare" : a.isRotating ? "simPkgCard rotating" : "simPkgCard";
  const tagLabel = a.isRare
    ? `Rare 1% Drop · ${a.period} BC`
    : a.isRotating
      ? `Cycle Rotating · ${a.period} (${cur})`
      : `${a.period} Tier · ${cur}`;
  return `<article class="${cardCls}">
    <div class="panelTopRow" style="margin-bottom:0;">
      <small class="${a.isRare ? "warn" : "cyanText"}">${esc(tagLabel)}</small>
      <span class="num" style="font-size:0.78rem;color:var(--muted);">${esc(a.id)}</span>
    </div>
    <h3>${esc(a.name)}</h3>
    <p style="font-size:0.84rem;">${esc(a.desc || "")}</p>
    ${row("Base Price", `<span class="num">${a.price.toLocaleString()} ${cur}</span>`)}
    ${row("Purchase Tax (2.5%)", `<span class="num">${money(taxCents)} ${cur}</span>`)}
    ${row("Total Checkout", `<strong class="num cyanText">${money(totalCents)} ${cur}</strong>`)}
    ${row("Validity", `${a.days} Day${a.days > 1 ? "s" : ""}`)}
    ${row("Data / Call / SMS", `${formatDataMb(a.dataMb)} · ${a.minutes}m · ${a.sms} SMS`)}
    ${row("Transfer Limits", `${a.transfersPerDay}/d · ${a.maxPerTransfer.toLocaleString()} max · ${a.dailyAmount.toLocaleString()}/d`)}
    ${button(icon("Package") + `Buy · ${money(totalCents)} ${cur}`, "detail:" + a.id, a.isRare ? "violetBtn" : "primaryBtn")}
  </article>`;
}

function preferences() {
  return box(
    "Device Preferences",
    `<div class="split">${["sound", "notifications", "motion", "compact"]
      .map((k) =>
        button(
          `${k[0].toUpperCase() + k.slice(1)}: ${settings[k] !== false ? "On" : "Off"}`,
          "pref:" + k,
          settings[k] !== false ? "primaryBtn" : "ghostBtn",
        ),
      )
      .join("")}</div>`,
  );
}

function simWorkspace(sim) {
  const now = liveNow();
  const activePacks = getClientActivePackages(sim, now);
  const policy = getClientTransferPolicy(sim, now);
  const simOffers = d.simOffers || {
    schedule: {},
    dailyRotating: ROTATING_PACK_TEMPLATES.Daily[0],
    weeklyRotating: ROTATING_PACK_TEMPLATES.Weekly[0],
    monthlyRotating: ROTATING_PACK_TEMPLATES.Monthly[0],
    rare: [],
  };
  const totalDataCap = Math.max(1, activePacks.reduce((s, pk) => s + (pk.totalDataMb || pk.dataMb || 0), 0));
  const totalMsCap = Math.max(1, activePacks.reduce((s, pk) => s + (pk.totalMs || pk.ms || 0), 0));
  const totalSmsCap = Math.max(1, activePacks.reduce((s, pk) => s + (pk.totalSms || pk.sms || 0), 0));
  const minsLeft = Math.floor((sim.ms || 0) / 60000);
  const secsLeft = Math.floor(((sim.ms || 0) % 60000) / 1000);

  const navTabs = `<div class="tabs">
    ${[
      ["home", "SIM Home"],
      ["market", "Marketplace"],
      ["transfer", "SIM Transfer"],
      ["history", "SIM History"],
      ["hardware", "SIM Hardware"],
    ]
      .map(([k, lbl]) => button(lbl, "simTab:" + k, simTab === k ? "active" : ""))
      .join("")}
  </div>`;

  const lockedNotice = !policy.hasActivePackage
    ? `<div class="simNoticeBanner">
        <div>
          <strong class="warn">Active SIM Package Required</strong>
          <small>Calls, SMS messaging, SIM monetary transfers, and Internet data sessions are locked until you activate a SIM package.</small>
        </div>
        ${button(icon("Package") + "Browse Packages", "simTab:market", "primaryBtn")}
      </div>`
    : "";

  const homeView = `
    <section class="simGlassHero">
      <div class="panelTopRow" style="margin-bottom:0;">
        <div>
          <small class="cyanText">${esc(find(sim.type).name)} · ACTIVE TELECOM TERMINAL</small>
          <h2 class="num" style="margin-top:4px;">${esc(sim.id)} ${button(icon("Copy") + "Copy", "copyVal:" + sim.id, "linkBtn")}</h2>
        </div>
        <span class="${policy.hasActivePackage ? "pos" : "warn"}" style="font-weight:700;">
          ${policy.hasActivePackage ? `${activePacks.length} Active Package${activePacks.length > 1 ? "s" : ""}` : "No Active Package"}
        </span>
      </div>
      <div class="simHeroGrid">
        <div class="simStatGlass accent">
          <small class="pos">SIM Monetary Balance (WC Only)</small>
          <strong class="num pos">${money(sim.balance || 0)} WC</strong>
          <small>Separate from MB/GB, Minutes & SMS</small>
        </div>
        <div class="simStatGlass">
          <small>Package Validity Window</small>
          <strong class="num">${policy.hasActivePackage ? formatCountdown(sim.expiry - now) : "Inactive"}</strong>
          <small>${policy.hasActivePackage ? "Max expiry " + date(sim.expiry) : "Activate any package"}</small>
        </div>
        <div class="simStatGlass">
          <small>Daily SIM Transfer Quota (${esc(policy.policy)})</small>
          <strong class="num">${policy.hasActivePackage ? `${policy.remainingCount}/${policy.transfersPerDay} left` : "Locked"}</strong>
          <small>${policy.hasActivePackage ? `Max ${policy.maxPerTransfer.toLocaleString()} WC/tx · ${policy.remainingAmount.toLocaleString()} WC/d left` : "Package required"}</small>
        </div>
      </div>
      <div class="simMeterStack">
        <div class="simMeterCard">
          <div class="panelTopRow" style="margin-bottom:0;">
            <small>Internet Data</small>
            <strong class="num cyanText">${formatDataMb(sim.dataMb || 0)}</strong>
          </div>
          <div class="simProgressTrack"><div class="simProgressFill" style="width:${Math.min(100, Math.round(((sim.dataMb || 0) / totalDataCap) * 100))}%"></div></div>
        </div>
        <div class="simMeterCard">
          <div class="panelTopRow" style="margin-bottom:0;">
            <small>Voice Minutes</small>
            <strong class="num">${minsLeft}m ${secsLeft}s</strong>
          </div>
          <div class="simProgressTrack"><div class="simProgressFill" style="width:${Math.min(100, Math.round(((sim.ms || 0) / totalMsCap) * 100))}%"></div></div>
        </div>
        <div class="simMeterCard">
          <div class="panelTopRow" style="margin-bottom:0;">
            <small>SMS Allowance</small>
            <strong class="num violetText">${sim.sms || 0} SMS</strong>
          </div>
          <div class="simProgressTrack"><div class="simProgressFill violet" style="width:${Math.min(100, Math.round(((sim.sms || 0) / totalSmsCap) * 100))}%"></div></div>
        </div>
      </div>
      <div class="homeActionRow">
        ${button(icon("Package") + "Buy SIM Package", "simTab:market", "primaryBtn")}
        ${button(icon("Send") + "SIM Money Transfer", "simTab:transfer", "violetBtn")}
        ${button(icon("History") + "SIM History", "simTab:history", "ghostBtn")}
        ${button(icon("MessageCircle") + "Messages", "app:4", "ghostBtn")}
        ${button(icon("Phone") + "Calls", "app:5", "ghostBtn")}
      </div>
    </section>
    ${lockedNotice}
    <div class="simDesktopCols">
      <div class="panelBox">
        <div class="panelTopRow" style="margin-bottom:0;">
          <div>
            <small class="cyanText">Independent Package Lifecycle</small>
            <h3>Active SIM Packages (${activePacks.length})</h3>
          </div>
          <small>FIFO Consumption · Zero Rollover</small>
        </div>
        ${
          activePacks.length
            ? `<div class="simActivePkgList">${activePacks
                .map(
                  (pk) => `<div class="simPkgCard">
                    <div class="panelTopRow" style="margin-bottom:0;">
                      <small class="cyanText">${esc(pk.period || "Package")} · ${esc(pk.id)}</small>
                      <span class="num pos">${formatCountdown(pk.expiresAt - now)} left</span>
                    </div>
                    <strong>${esc(pk.name)}</strong>
                    ${row("Data Remaining", `<span class="num">${formatDataMb(pk.dataMb)} / ${formatDataMb(pk.totalDataMb || pk.dataMb)}</span>`)}
                    ${row("Voice / SMS", `<span class="num">${Math.floor((pk.ms || 0) / 60000)}m · ${pk.sms || 0} SMS</span>`)}
                    ${row("Transfer Tier", `<span class="num">${pk.transfersPerDay || 0}/d · ${(pk.maxPerTransfer || 0).toLocaleString()} max</span>`)}
                    <small>Expires ${date(pk.expiresAt)}</small>
                  </div>`,
                )
                .join("")}</div>`
            : blank("No active SIM packages. New cycle offers never disrupt active plans once bought.")
        }
      </div>
      <div class="panelBox">
        <small class="cyanText">Package-Based Internet Terminal</small>
        <h3>${icon("Wifi")} Launch Data Session</h3>
        <p>Run encrypted Empire telemetry, cloud sync, or market feeds from your active SIM data pool (${formatDataMb(sim.dataMb || 0)} left).</p>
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
        ${freePackCard(sim)}
      </div>
    </div>`;

  const sched = simOffers.schedule || {};
  const rareList = simOffers.rare || [];
  const allStd = packs;
  const rotatingList = [
    simOffers.dailyRotating,
    simOffers.weeklyRotating,
    simOffers.monthlyRotating,
  ].filter(Boolean);
  const filteredRotating = rotatingList.filter(
    (v) => packFilter === "ALL" || v.period === packFilter,
  );
  const filteredStd = allStd.filter(
    (v) => packFilter === "ALL" || v.period === packFilter,
  );

  const marketView = `
    ${freePackCard(sim)}
    <div class="panelBox">
      <div class="panelTopRow" style="margin-bottom:0;">
        <div>
          <small class="cyanText">Authoritative Server Offer Rotation</small>
          <h3>SIM Package Marketplace</h3>
        </div>
        <small>+2.5% mandatory purchase tax applies · Active packages stay unaffected by new cycles</small>
      </div>
      <div class="simHeroGrid">
        <div class="simStatGlass">
          <small>Daily Rotation (BC Only)</small>
          <strong>${esc(simOffers.dailyRotating?.name || "Daily Flash")}</strong>
          <small>Refreshes in ${formatCountdown((sched.dailyNextAt || now + 3600000) - now)}</small>
        </div>
        <div class="simStatGlass">
          <small>Weekly Rotation (${esc(simOffers.weeklyRotating?.c || "BC/WC")})</small>
          <strong>${esc(simOffers.weeklyRotating?.name || "Weekly Offer")}</strong>
          <small>Alternates BC ↔ WC · ${formatCountdown((sched.weeklyNextAt || now + 3600000) - now)}</small>
        </div>
        <div class="simStatGlass">
          <small>Monthly Rotation (${esc(simOffers.monthlyRotating?.c || "BC/WC")})</small>
          <strong>${esc(simOffers.monthlyRotating?.name || "Monthly Offer")}</strong>
          <small>Alternates BC ↔ WC · ${formatCountdown((sched.monthlyNextAt || now + 3600000) - now)}</small>
        </div>
      </div>
    </div>
    <div class="tabs">
      ${[
        ["ALL", "All Offers"],
        ["Daily", "Daily (BC Only)"],
        ["Weekly", "Weekly (7d)"],
        ["Monthly", "Monthly (30d)"],
        ["Rare", `Rare BC (${rareList.length})`],
      ]
        .map(([k, lbl]) => button(lbl, "packFilter:" + k, packFilter === k ? "active" : ""))
        .join("")}
    </div>
    ${
      packFilter === "Rare"
        ? rareList.length
          ? `<div class="simMarketGrid">${rareList.map(simPackageCard).join("")}</div>`
          : `<div class="panelBox"><small class="warn">Rare 1% Drop Status</small><h3>No Rare BC Offer Unlocked This Cycle</h3><p>Weekly and Monthly Rare BC offers independently trigger with a 1% chance per player at the start of each cycle. Check back after the next Weekly or Monthly refresh.</p></div>`
        : `${
            rareList.length
              ? `<div class="panelBox"><small class="warn">Rare 1% BC Offer Unlocked For Your Account!</small><div class="simMarketGrid">${rareList.map(simPackageCard).join("")}</div></div>`
              : ""
          }
          ${
            filteredRotating.length
              ? `<div class="panelBox"><small class="cyanText">Current Cycle Rotating Offers</small><div class="simMarketGrid">${filteredRotating.map(simPackageCard).join("")}</div></div>`
              : ""
          }
          <div class="simMarketGrid">${filteredStd.map(simPackageCard).join("")}</div>`
    }`;

  const simRecipients = others().filter((u) => u.simId);
  const transferView = `
    ${lockedNotice}
    <div class="simDesktopCols">
      <div class="panelBox">
        <small class="violetText">SIM-to-SIM Monetary Transfer Desk</small>
        <h3>Send SIM Balance (WC)</h3>
        <p>Transfers move <strong>SIM Monetary Balance (WC)</strong> only (+2.5% fee). Package Data (MB/GB), Call Minutes, and SMS remain strictly non-transferable.</p>
        ${
          !policy.hasActivePackage
            ? `<p class="warn">Activate any SIM package before initiating transfers.</p>` +
              button(icon("Package") + "Choose SIM Package", "simTab:market", "primaryBtn")
            : form(
                "simTransfer",
                (simRecipients.length
                  ? '<select name="to">' +
                    simRecipients
                      .map((u) => `<option value="${u.simId}">${esc(u.name)} · SIM ${u.simId}</option>`)
                      .join("") +
                    "</select>"
                  : "") +
                  '<input name="toManual" type="text" inputmode="numeric" pattern="\\d{9}" maxlength="9" placeholder="Or enter recipient 9-digit SIM number" aria-label="Recipient 9-digit SIM number">' +
                  input(
                    "qty",
                    `WC Amount (Max ${policy.maxPerTransfer.toLocaleString()} WC)`,
                    "number",
                  ),
                "Preview SIM Transfer",
              )
        }
      </div>
      <div class="panelBox">
        <small class="cyanText">Active Transfer Policy · ${esc(policy.policy)}</small>
        ${row("SIM Monetary Balance", `<strong class="num pos">${money(sim.balance || 0)} WC</strong>`)}
        ${row("Transfers Today", `<span class="num">${policy.usedTodayCount} / ${policy.transfersPerDay}</span>`)}
        ${row("Remaining Count", `<span class="num">${policy.remainingCount} transfers</span>`)}
        ${row("Max Per Transfer", `<span class="num">${policy.maxPerTransfer.toLocaleString()} WC</span>`)}
        ${row("Remaining Daily Volume", `<span class="num">${policy.remainingAmount.toLocaleString()} / ${policy.dailyAmount.toLocaleString()} WC</span>`)}
        <div class="feedDivider"></div>
        <small class="cyanText">Load Prepaid Monetary Balance (${ECONOMY_CONFIG.simLoadMinWC.toLocaleString()}–${ECONOMY_CONFIG.simLoadMaxWC.toLocaleString()} WC + 2.5% Tax)</small>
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
    if (simHistFilter === "money_sent") return lt.includes("sent") && lt.includes("balance");
    if (simHistFilter === "money_received") return lt.includes("received");
    if (simHistFilter === "call") return lt.includes("call");
    if (simHistFilter === "sms") return lt.includes("sms");
    if (simHistFilter === "data") return lt.includes("data");
    return false;
  });

  const historyView = `
    <div class="tabs">
      ${[
        ["all", "All"],
        ["pack_buy", "Purchases"],
        ["pack_expire", "Expiries"],
        ["money_sent", "Money Sent"],
        ["money_received", "Received"],
        ["call", "Calls"],
        ["sms", "SMS"],
        ["data", "Data Usage"],
      ]
        .map(([k, lbl]) => button(lbl, "simHistFilter:" + k, simHistFilter === k ? "active" : ""))
        .join("")}
    </div>
    <div class="panelBox">
      <small class="cyanText">SIM Telecom Ledger (${usageEntries.length})</small>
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
    <div class="simDesktopCols">
      <div class="panelBox">
        <small class="cyanText">Installed Hardware</small>
        <h3>${esc(find(sim.type).name)}</h3>
        ${row("9-Digit SIM Number", `<span class="num">${esc(sim.id)}</span>`)}
        ${
          sim.type !== "S0"
            ? `<div class="feedDivider"></div><small>Custom 9-Digit SIM Number (${CUSTOM_SIM_FEE_WC} WC + 2.5% Tax)</small>` +
              form(
                "customSim",
                `<input required name="simNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Enter 9-digit number (e.g. 399887766)" aria-label="Custom 9-digit SIM number">`,
                `Set Custom Number · ${CUSTOM_SIM_FEE_WC} WC`,
              )
            : `<p>Basic SIM assigns a random 9-digit number. Upgrade to Premium or Executive SIM to customize your SIM number.</p>`
        }
      </div>
      <div>${upgradeSims.length ? box("Upgrade SIM Tier", simCatalogList(upgradeSims)) : box("Maximum SIM Tier", "<p>Executive SIM is the highest SIM hardware tier.</p>")}</div>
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

function mobileSection() {
  const sim = p.sim;
  const activeApp = app;
  const now = liveNow();
  const activePacks = getClientActivePackages(sim, now);
  const minsLeft = sim ? Math.floor((sim.ms || 0) / 60000) : 0;
  const secsLeft = sim ? Math.floor(((sim.ms || 0) % 60000) / 1000) : 0;
  const simActive = activePacks.length > 0;
  const taxInfo = taxStatusSummary(p.tax);

  const noSimBanner =
    box(
      "SIM Tiers & Telecom Activation",
      row("1 · Basic SIM", "500 BC (+2.5% tax) · Random 9-digit number") +
        row("2 · Premium SIM", "5,000 WC (+2.5% tax) · Custom number option") +
        row("3 · Executive SIM", "10,000 WC (+2.5% tax) · Custom number + Daily Free Pack"),
    ) + simCatalogList(sims);

  const appViews = [
    pay, // 0: EMPIRE PAY
    () => (sim ? simWorkspace(sim) : noSimBanner), // 1: SIM Market / Telecom Home
    () => (sim ? simWorkspace(sim) : noSimBanner), // 2: SIM Packages
    contacts,
    messages,
    () =>
      box(
        "Voice Calls & Active Package Mandate",
        row("Billing Policy", "Connected calls consume active SIM package minutes only") +
          row("Active Requirement", "Both participants need an active unexpired SIM package with call minutes") +
          row("Zero-Charge Rule", "Missed, Rejected, Cancelled & Failed calls deduct 0 minutes") +
          `<div class="homeActionRow">${button("Call a Contact", "app:3", "primaryBtn")}${sim ? button("SIM Packages", "openSimTab:market", "ghostBtn") : ""}</div>` +
          (d.calls.length
            ? d.calls
                .map((c) =>
                  row(
                    playerName(p.uid === c.from ? c.to : c.from) + " · " + date(c.t),
                    c.state +
                      " · " +
                      Math.floor(
                        ((c.end || d.t) - (c.start || c.end || d.t)) / 1000,
                      ) +
                      "s",
                  ),
                )
                .join("")
            : blank("No call history yet.")),
      ),
    preferences,
  ];

  const homeLauncher = `<div class="panelBox">
    <div class="panelTopRow" style="margin-bottom:0;">
      <div>
        <small class="cyanText">EMPIRE OS · UID ${esc(myId())}</small>
        <h3>${esc(p.name)}</h3>
      </div>
      <span class="num">${sim ? `${esc(find(sim.type).name)} · ${esc(sim.id)}` : "No SIM"}</span>
    </div>
    ${row(
      "SIM Network Status",
      simActive
        ? `${activePacks.length} Active · ${formatDataMb(sim.dataMb || 0)} · ${minsLeft}m ${secsLeft}s · ${sim.sms || 0} SMS`
        : sim
          ? `Package Required · SIM Vault ${money(sim.balance || 0)} WC`
          : "Activate in SIM Market",
    )}
    ${row("Tax Compliance", `<span class="${taxInfo.tone}">${esc(taxInfo.label)}</span>`)}
  </div>
  <div class="dockGrid">
    ${apps
      .map((s, i) =>
        button(
          `<span class="appBadge ${i === 2 || i === 5 ? "violet" : ""}">${icon(ai[i])}</span>` +
            `<span>${s}${i === 4 && d.unread ? ` <b>(${d.unread})</b>` : ""}${i === 0 && taxInfo.debtEquiv > 0 ? ` <b>(!)</b>` : ""}</span>`,
          "app:" + i,
          "appTile",
        ),
      )
      .join("")}
  </div>`;

  const screenHtml =
    activeApp >= 0 && appViews[activeApp]
      ? `<div class="panelTopRow">
          ${button(icon("ChevronLeft") + "Phone Home", "app:-1", "ghostBtn")}
          <strong>${esc(apps[activeApp])}</strong>
          ${activeApp !== 0 ? button(icon("Wallet") + "Empire Pay", "app:0", "ghostBtn") : `<span class="cyanText">Vault Active</span>`}
        </div>
        ${appViews[activeApp]()}`
      : homeLauncher;

  return `<div class="phoneDeskLayout ${activeApp >= 0 ? "wideApp" : ""}">
    <section class="phoneChassis">
      <div class="phoneStatusBezel">
        <span class="num" style="font-size:0.75rem;color:var(--muted);">EMPIRE OS · 5G</span>
        <span class="phoneNotch">${sim ? esc(sim.id) : "OFFLINE SIM"}</span>
        ${button(icon(hideBalance ? "EyeOff" : "Eye"), "toggleMask", "linkBtn")}
      </div>
      <div class="phoneScreen">${screenHtml}</div>
      <div class="phoneDockStrip">
        ${apps
          .map((lbl, i) =>
            button(
              icon(ai[i]),
              "app:" + i,
              activeApp === i ? "active" : "",
            ),
          )
          .join("")}
      </div>
    </section>
    ${
      activeApp < 0
        ? `<aside class="phoneCompanion">
            <small class="cyanText">Handset Directory</small>
            <h2>Integrated Mobile OS</h2>
            <p>All currency balances (BC, WC, BE), P2P transfers, currency FX, and 24h tax settlements operate exclusively inside <strong>EMPIRE PAY</strong>. SIM Telecom manages rotating BC/WC packages, 1% rare drops, and SIM transfers.</p>
            ${row("Installed Apps", "7 Core Applications")}
            ${row("Active SIM Packages", sim ? `${activePacks.length} active` : "No SIM installed")}
            ${row("Private Messages", `${d.unread} unread`)}
            ${row("Tax Desk", `<span class="${taxInfo.tone}">${esc(taxInfo.label)}</span>`)}
            <div class="homeActionRow">
              ${button(icon("Wallet") + "Open EMPIRE PAY", "app:0", "primaryBtn")}
              ${button(icon("CardSim") + "SIM Home", "openSimTab:home", "ghostBtn")}
              ${button(icon("Package") + "SIM Marketplace", "openSimTab:market", "violetBtn")}
            </div>
          </aside>`
        : ""
    }
  </div>`;
}

// =====================================================================
// SECTION 6: MY RECORDS — Player Data Archive
// =====================================================================
function recordsImpl() {
  const ach = Object.values(p.achievements || {});
  const stats = p.stats || {};
  const labels = [
    "All Transactions",
    "Deeds & Registrations",
    "Tax & Purchase Receipts",
    "Achievements & Stats",
  ];
  const views = [
    () => ledger(),
    () => history(d.documents || []),
    () => history(d.taxReceipts?.length ? d.taxReceipts : d.purchases || []),
    () =>
      `<div class="split">
        <div class="panelBox">
          <small class="cyanText">Cumulative Telemetry</small>
          ${row("Business Profit Collected", money(stats.collectedProfit || 0) + " BC")}
          ${row("Property Rent Collected", money(stats.collectedRent || 0) + " BC")}
          ${row("Total Taxes Paid (BC eq)", money(stats.taxPaidTotal || 0) + " BC")}
          ${row("Market Trades Executed", String(stats.trades || 0))}
          ${row("P2P Transfers Completed", String(stats.transfers || 0))}
          ${row("Currency Conversions", String(stats.conversions || 0))}
          ${row("Calls / SMS Sent", `${stats.callsMade || 0} / ${stats.smsSent || 0}`)}
        </div>
        <div class="panelBox">
          <small class="violetText">Unlocked Milestones (${ach.length})</small>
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

  if (isMobileView) {
    return `${tabs(labels)}${box(labels[tab], views[tab]())}`;
  }
  return `<div class="recordsShell">
    <nav class="recordsSpine" aria-label="Archive Categories">
      ${labels.map((l, i) => button(l, "tab:" + i, tab === i ? "active" : "")).join("")}
    </nav>
    <div class="panelBox">
      <small class="cyanText">Player Archive</small>
      <h2 style="margin-bottom:8px;">${labels[tab]}</h2>
      ${views[tab]()}
    </div>
  </div>`;
}

const recordsDesktop = recordsImpl;
const recordsMobile = recordsImpl;

// =====================================================================
// SECTION 7: PROFILE & SUPPORT — Identity & Integrity Dossier
// =====================================================================
function profileImpl() {
  let retry = null;
  try {
    retry = JSON.parse(localStorage.retry || "null");
  } catch {}
  const isGuestAccount = local
    ? d.account?.isGuest !== false
    : auth?.isAnonymous?.();
  const auditItems = (p.audit || []).slice(0, 10);

  return `<div class="dossierGrid">
    <div class="panelBox">
      <small class="cyanText">Founder Passport</small>
      <h2>${esc(p.name)}</h2>
      ${row(
        "Session Authentication",
        isGuestAccount
          ? '<span class="warn">Guest Session (Link Google Recommended)</span>'
          : `<span class="pos">${esc(d.account?.email || user?.email || "Google Connected")}</span>`,
      )}
      ${isGuestAccount ? button(icon("ShieldCheck") + "Link Google Account (Keep Progress)", "linkGoogle", "primaryBtn") : ""}
      ${row("9-Digit UID", `<span class="num">${esc(myId())}</span> ` + button("Copy", "copyVal:" + myId(), "linkBtn"))}
      ${row("SIM Number", p.sim ? `<span class="num">${esc(p.sim.id)}</span> ` + button("Copy", "copyVal:" + p.sim.id, "linkBtn") : "No SIM installed")}
      ${row("Total Valuation", d.worth.toLocaleString() + " BC equivalent")}
      ${row("Owned Assets", String(Object.keys(p.own).length))}
      ${row("Tab Integrity Lock", `Tab ${TAB_ID.slice(0, 8)} · Verified`)}
      ${row("Client Security Warnings", String(p.security?.warnings || 0))}
      ${form("name", input("text", "New display name"), "Update Display Name")}
      <div class="homeActionRow">
        ${button(icon("RefreshCw") + "Check Updates (v" + esc(APP_VERSION) + ")", "checkUpdate", "ghostBtn")}
        ${button(icon("AlertTriangle") + "Diagnostics (" + errorLog.length + ")", "errors", "ghostBtn")}
        ${button("Sign out", "logout", "ghostBtn")}
      </div>
      ${retry?.uid === p.uid ? button("Retry Pending " + retry.x.op, "retry", "primaryBtn") : ""}
    </div>

    <div class="panelBox">
      <small class="violetText">Integrity & Support Desk</small>
      <h2>Help & Security Audit</h2>
      <p>Wallet balances and tax authority live inside EMPIRE PAY. All economic operations validate strictly server-side.</p>
      ${form(
        "support",
        '<select name="subject"><option>Bug report</option><option>Account assistance</option><option>Tax & Economy question</option></select>' +
          input("text", "Describe the issue"),
        "Submit Support Ticket",
      )}
      <div class="feedDivider"></div>
      <h3>Recent Security Events</h3>
      ${
        auditItems.length
          ? auditItems
              .map((ev) => row(esc(ev.type), `${esc(ev.detail)} · ${date(ev.t)}`))
              .join("")
          : blank("No security events recorded.")
      }
      <div class="feedDivider"></div>
      <h3>Support Ticket History</h3>
      ${
        Object.values(p.tickets || {})
          .map((v) => row(esc(v.subject), esc(v.text)))
          .join("") || blank("No tickets submitted.")
      }
    </div>
  </div>`;
}

const profileDesktop = profileImpl;
const profileMobile = profileImpl;

// =====================================================================
// ASSET DETAILS, CHECKOUT, LEDGER & RECEIPTS
// =====================================================================
function detail(id) {
  let a = find(id);
  if (!a) return toast("Asset not found");
  let o = p.own[id],
    u = o && a.driver && upgrade(a, o.level);
  const readyRent = a?.rent && o ? accruedRent(a, o) : 0;
  const readyProfit = a?.driver && o ? o.uncollected || 0 : 0;
  const upgradeMinsLeft =
    o?.end && o.end > d.t ? Math.ceil((o.end - d.t) / 60000) : 0;
  const cur = a.c || "BC";
  const isSim = a.kind === "SIM";
  const ownedSimTier = isSim && p.sim ? Number(p.sim.type.slice(1)) : -1;
  const thisSimTier = isSim ? Number(id.slice(1)) : -1;
  const pTax = getPurchaseTaxRate(a);
  const taxPriceCents = Math.round(a.price * 100 * pTax.rate);
  const dailyTax = computeDailyAssetTax(a, o || { level: 1 });
  const dailyStr = CURRENCIES.filter((c) => dailyTax[c] > 0)
    .map((c) => `${money(dailyTax[c])} ${c}`)
    .join(" + ");

  dialog(
    a.name,
    art(a) +
      row(a.category || a.kind, `${id}${a.tierLabel ? " · " + a.tierLabel : ""}`) +
      row("Base price", a.price.toLocaleString() + " " + cur) +
      row(`Purchase tax (${Math.round(pTax.rate * 100)}%)`, money(taxPriceCents) + " " + cur) +
      row("Total checkout price", money(a.price * 100 + taxPriceCents) + " " + cur) +
      (dailyStr ? row("24h Daily Ownership Tax", dailyStr) : "") +
      (a.driver
        ? row("Demand driver", a.driver) +
          row(
            "Base sales / costs per 10 min",
            a.gross.toFixed(2) + " / " + a.cost.toFixed(2) + " BC",
          ) +
          row("Profit Settlement", "Manual Collect (BC only)") +
          "<p>Variable demand applies. Profits accumulate every 10 minutes until manually collected in BC.</p>"
        : a.rent
          ? row(a.area, a.size) +
            row(
              "Rent / upkeep per 10 min",
              a.rent.toFixed(2) +
                " / " +
                a.cost.toFixed(2) +
                " " +
                ECONOMY_CONFIG.rentCurrency,
            ) +
            "<p>Occupied properties accrue BC rent per 10-minute shift. Collect anytime manually.</p>"
          : "") +
      (a.desc ? "<p>" + a.desc + (a.status ? " · " + a.status : "") + "</p>" : "") +
      (a.minutes || a.sms || a.dataMb
        ? row("Package Allowances", `${formatDataMb(a.dataMb || 0)} Data · ${a.minutes || 0}m Call · ${a.sms || 0} SMS (${a.days}d)`) +
          row("Transfer Limits", `${a.transfersPerDay || 0}/day · ${(a.maxPerTransfer || 0).toLocaleString()} WC max/tx · ${(a.dailyAmount || 0).toLocaleString()} WC daily`) +
          "<p>Benefits grant strictly from base package cost; mandatory +2.5% purchase tax applies.</p>"
        : "") +
      (isSim && p.sim?.type === id
        ? row("Installed SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) +
          row("SIM Monetary Balance", `<span class="num">${money(p.sim.balance || 0)} WC</span>`) +
          button("Open SIM Home", "openSimTab:home", "primaryBtn")
        : isSim && ownedSimTier > thisSimTier
          ? row("Current SIM", esc(find(p.sim.type).name)) +
            "<p>You already own a higher SIM tier.</p>"
          : o
            ? row("Owned since", date(o.t)) +
              (o.receipt ? button("Ownership Document", "receipt:" + o.receipt, "ghostBtn") : "") +
              (a.driver || a.rent
                ? row("Lifetime net", money(o.profit || 0) + " BC") +
                  row("Arrears", money(o.arrears || 0) + " BC") +
                  (a.rent ? row("Condition", Math.round(o.condition ?? 100) + "%") : "")
                : "") +
              (a.driver
                ? row("Level", `${o.level} / 10`) +
                  row("Profit Ready", `<span class="num pos">${money(readyProfit)} BC</span>`) +
                  (readyProfit > 0 ? button(icon("Coins") + "Collect Profit", "collectProfit:" + id, "primaryBtn") : "") +
                  button(o.paused ? "Resume Operations" : "Pause Operations", "pause:" + id, "ghostBtn") +
                  (o.end
                    ? row(
                        "Upgrading",
                        (upgradeMinsLeft ? upgradeMinsLeft + " min left · " : "") +
                          date(o.end),
                      )
                    : o.level < 10
                      ? button(
                          `Upgrade → L${o.level + 1} (${u.minutes}m · ${u.price} ${u.c} + 2.5% tax)`,
                          "upgrade:" + id,
                          "primaryBtn",
                        )
                      : "<p>Max business level reached (10/10).</p>")
                : a.rent
                  ? row("Tenant", o.tenant || "Vacant") +
                    ((o.condition ?? 100) < 100
                      ? button(icon("Wrench") + `Repair Property (${Math.round(o.condition)}%)`, "repairProperty:" + id, "ghostBtn")
                      : "") +
                    (o.tenant
                      ? row(
                          "Accrued Rent Ready",
                          `<span data-rent="${id}" class="num pos">+${money(readyRent)} BC</span>`,
                        ) + button(icon("Coins") + "Collect Rent", "collectRent:" + id, "primaryBtn")
                      : button(icon("User") + "Find Tenant", "lease:" + id, "primaryBtn"))
                  : row("Registration", "BE-" + (o.receipt || id).slice(-8)) +
                    row("Condition", Math.round(o.condition ?? 100) + "%") +
                    ((o.condition ?? 100) < 100
                      ? button(icon("Wrench") + "Service & Repair", "repairVehicle:" + id, "ghostBtn")
                      : "") +
                    button("Sell / Trade-In to Dealership", "confirmSellVehicle:" + id, "violetBtn")) +
              history(d.byAsset[id] || [])
            : a.legacy
              ? "<p>Legacy item — preserved read-only.</p>"
              : button("Review & Sign Agreement", "buy:" + id, "primaryBtn")),
  );
}

function checkout(op, ref) {
  let a = find(ref),
    level = p.own[ref]?.level,
    u = op === "upgrade" ? upgrade(a, level) : { price: a.price, c: a.c || "BC" };
  const taxRate =
    op === "upgrade"
      ? ECONOMY_CONFIG.normalPurchaseTaxRate
      : getPurchaseTaxRate(a).rate;
  const baseCents = u.price * 100;
  const taxCents = Math.round(baseCents * taxRate);
  const totalCents = baseCents + taxCents;
  pending = { op, ref, level };
  const simCustomInput =
    op === "buy" && a.kind === "SIM"
      ? ref === "S0"
        ? row("SIM Number", "Random 9-digit number (auto-assigned)")
        : `<div class="panelBox"><small>9-Digit SIM Number (Optional)</small><input id="checkoutSimNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Leave blank for random 9-digit number"><p>Custom number adds +${CUSTOM_SIM_FEE_WC} WC + 2.5% tax.</p></div>`
      : "";
  dialog(
    a.kind === "Property" ? "Property Purchase Agreement" : "Purchase Agreement",
    row(a.name, ref) +
      row("Holder", esc(p.name) + " · " + esc(myId())) +
      row("Base Price", money(baseCents) + " " + u.c) +
      row(
        `Purchase Tax (${(taxRate * 100).toFixed(1).replace(".0", "")}%)`,
        money(taxCents) + " " + u.c,
      ) +
      row("Total Payable", `<strong class="num">${money(totalCents)} ${u.c}</strong>`) +
      simCustomInput +
      "<p>Hold button for 1 second to authorize payment. Failed checks produce zero partial charges.</p>" +
      button(icon("Fingerprint") + "Hold to Sign", "hold", "primaryBtn"),
  );
}

function history(logs) {
  return (
    logs
      .map((l) => {
        const displayDelta =
          l.delta !== 0
            ? `${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}`
            : l.collectableDelta
              ? `Ready +${money(l.collectableDelta)} ${l.c}`
              : l.taxCents
                ? `Tax ${money(l.taxCents)} ${l.c}`
                : "0 " + l.c;
        return button(
          `<span>${esc(l.label)}<p>${date(l.t)}</p></span><strong class="num ${l.delta > 0 || l.collectableDelta ? "pos" : l.delta < 0 ? "neg" : ""}">${displayDelta}</strong>`,
          "receipt:" + l.id,
          "entry",
        );
      })
      .join("") || blank("No entries yet.")
  );
}

function receipt(id) {
  let l =
    d.logs?.find((v) => v.id === id) ||
    d.documents?.find((v) => v.id === id) ||
    d.purchases?.find((v) => v.id === id) ||
    d.taxReceipts?.find((v) => v.id === id) ||
    Object.values(d.byAsset || {})
      .flat()
      .find((v) => v.id === id);
  if (!l) return toast("Open the receipt from My Records");
  let a = find(l.ref);
  dialog(
    a && p.own[l.ref]?.receipt === id
      ? a.kind === "Vehicle"
        ? "Vehicle Registration & Tax Receipt"
        : a.kind + " Deed & Tax Receipt"
      : l.isTaxReceipt
        ? "Official Tax Receipt"
        : "Transaction Receipt",
    row("Settled", date(l.t)) +
      row("Receipt ID", l.id) +
      row("Holder", myId()) +
      row("Item", esc(l.label)) +
      row("Reference", l.ref || l.id) +
      (l.baseCents !== undefined
        ? row("Base Amount", money(l.baseCents) + " " + l.c)
        : "") +
      (l.taxRate !== undefined
        ? row(
            "Tax Rate",
            (l.taxRate * 100).toFixed(2).replace(/\.00$/, "") + "%",
          )
        : "") +
      row("Tax / Fee", money(l.taxCents ?? l.fee ?? 0) + " " + l.c) +
      row(
        "Wallet Net Change",
        `${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}`,
      ) +
      (l.taxType ? row("Tax Classification", esc(l.taxType)) : "") +
      (a?.kind === "Vehicle" ? row("Plate", "BE-" + id.slice(-8)) : "") +
      (l.shifts
        ? row("Gross / Costs", l.gross + " / " + l.expense) +
          row("Occupied Shifts", l.occupied) +
          (l.collectableDelta
            ? row(
                "Added to Collectable Pool",
                "+" + money(l.collectableDelta) + " " + l.c,
              )
            : "") +
          (l.changes ? `<p>${esc(l.changes)}</p>` : "")
        : "") +
      (l.quantity ? row("Unit Price", money(l.unit) + " " + l.c) : ""),
  );
}

function ledger() {
  return (
    history(d.logs) +
    (page ? button("Newer", "newer", "ghostBtn") : "") +
    ((page + 1) * 40 < d.total ? button("Older", "older", "ghostBtn") : "")
  );
}

// =====================================================================
// NAVIGATION, ACTIONS & EVENT LISTENERS
// =====================================================================
function applyPrefs() {
  document.body.className =
    (settings.motion === false ? "still " : "") +
    (settings.compact !== false ? "compact" : "");
  try {
    localStorage.prefs = JSON.stringify(settings);
  } catch {}
}

function go(i) {
  section = i;
  tab = 0;
  if (i === 5) app = -1;
  filter = chat = "";
  page = offset = 0;
  if (modal.open) modal.close();
  window.scrollTo(0, 0);
}

async function act(action) {
  let [op, id] = action.split(":"),
    i = Number(id);
  if (op === "close") {
    pending = null;
    return modal.close();
  }
  if (op === "toggleMask") {
    hideBalance = !hideBalance;
    return render();
  }
  if (op === "selectBiz") {
    selectedBiz = id;
    return render();
  }
  if (op === "selectProp") {
    selectedProp = id;
    return render();
  }
  if (op === "selectMarket") {
    selectedMarket = id;
    return render();
  }
  if (op === "claimTabForce") {
    if (await sync({ op: "claimTab", force: true })) {
      try {
        tabChannel?.postMessage({ type: "TAKEOVER", tabId: TAB_ID });
      } catch {}
      toast("Session active on this tab");
    }
    return;
  }
  if (op === "openPayTax") {
    go(5);
    app = 0;
    payTab = "tax";
    return render();
  }
  if (op === "payTab") {
    payTab = id;
    return render();
  }
  if (op === "packFilter") {
    packFilter = id;
    return render();
  }
  if (op === "simTab") {
    simTab = id;
    return render();
  }
  if (op === "simHistFilter") {
    simHistFilter = id;
    return render();
  }
  if (op === "openSimTab") {
    go(5);
    app = 1;
    simTab = id || "home";
    return render();
  }
  if (op === "copyVal") {
    try {
      await navigator.clipboard.writeText(id);
      toast("Copied: " + id);
    } catch {
      toast("Copy: " + id);
    }
    return;
  }
  if (op === "empireCard")
    return dialog(
      "Empire Pay Debit Card",
      `<div class="card">EMPIRE PAY · DOWNFALL<br><br>5241 &nbsp; •••• &nbsp; •••• &nbsp; ${esc(myId().slice(-4))}<p>${esc(p.name)} · Virtual NFC Card</p></div>` +
        row("Account ID", myId()) +
        row("Available BC", money(p.BC) + " BC") +
        row("Available WC", money(p.WC) + " WC") +
        row("Available BE", money(p.BE) + " BE") +
        row(
          "Daily FX Cap",
          `${ECONOMY_CONFIG.dailyConversionCapBC.toLocaleString()} BC eq`,
        ),
    );
  if (op === "receiveQR")
    return dialog(
      "Receive Money · EMPIRE PAY",
      `<div class="qrBox"><svg viewBox="0 0 21 21" width="132" height="132"><rect width="21" height="21" fill="#fff"/><path fill="#0b1526" d="M1 1h7v7H1zm1 1v5h5V2zm1 1h3v3H3zm10-2h7v7h-7zm1 1v5h5V2zm1 1h3v3h-3zM1 13h7v7H1zm1 1v5h5v-5zm1 1h3v3H3zm7-12h2v2h-2zm0 4h2v2h-2zm3 4h2v2h-2zm-3 2h2v3h-2zm4 2h3v2h-3zm2 3h3v2h-3zm-5 1h2v3h-2zm4-5h2v2h-2z"/></svg></div>` +
        row("Account Holder", esc(p.name)) +
        row("Player ID (9-Digit)", `<span class="num">${esc(myId())}</span>`) +
        (p.sim
          ? row("SIM Number", `<span class="num">${esc(p.sim.id)}</span>`)
          : "") +
        "<p>Share your 9-digit Account ID or SIM number to receive transfers (works even while frozen).</p>",
    );
  if (op === "reportSheet") return dialog("Empire Shift Report", reportSheet());
  if (op === "showcase") {
    featured = id;
    render();
    document.querySelector(".showroomStage")?.scrollIntoView({ block: "nearest" });
    return;
  }
  if (op === "cycle") {
    const list = (tab ? owned(vehicles) : vehicles).filter(
      (a) => !filter || a.category === filter,
    );
    if (!list.length) return;
    const index = Math.max(
      0,
      list.findIndex((a) => a.id === featured),
    );
    featured = list[(index + Number(id) + list.length) % list.length].id;
    render();
    return;
  }
  if (op === "resume") return sync();
  if (op === "linkGoogle") {
    if (local) {
      return dialog(
        "Link Google Account (Keep Progress)",
        "<p>Link your Guest empire to a Google account so all cash, SIM, businesses, properties, and vehicles stay attached to this profile.</p>" +
          form(
            "googleLogin",
            input("email", "Google email", "email") +
              input("name", "Display name"),
            "Link Google Account",
          ),
      );
    }
    try {
      await auth.google();
      toast("Google account linked in-place!");
      sync();
    } catch (err) {
      if (err.code === "auth/credential-already-in-use") {
        dialog(
          "Google Account Already Used",
          "<p>That Google account already has a saved empire. Switch to that existing Google empire instead?</p>" +
            button("Switch to Existing Google Empire", "switchGoogleAccount", "primaryBtn") +
            button("Keep Current Guest Empire", "close", "ghostBtn"),
        );
      } else {
        reportError(err, "Auth");
      }
    }
    return;
  }
  if (op === "switchGoogleAccount") {
    modal.close();
    try {
      await auth.switchToGoogle();
      sync();
    } catch (err) {
      reportError(err, "Auth");
    }
    return;
  }
  if (op === "confirmGoogleSwitch") {
    if (!pending || pending.op !== "googleLogin") return modal.close();
    const cmd = pending;
    pending = null;
    modal.close();
    await sync(cmd);
    return;
  }
  if (op === "guest" || op === "google") {
    if (local) {
      if (op === "google")
        return dialog(
          "Sign in with Google",
          "<p>Sign in with your Google email to create or restore your empire.</p>" +
            form(
              "googleLogin",
              input("email", "Google email", "email") +
                input("name", "Display name"),
              "Continue with Google",
            ),
        );
      return sync({ op: "login" });
    }
    if (user) return sync();
    if (!auth) return location.reload();
    const note = $("#authNote");
    if (note) note.textContent = "Opening your empire…";
    document
      .querySelectorAll(".authButtons button")
      .forEach((b) => (b.disabled = true));
    try {
      await (op === "guest" ? auth.guest() : auth.google());
    } catch (error) {
      const msg =
        error.code === "auth/popup-closed-by-user"
          ? "Google window closed. Try again."
          : error.code === "auth/network-request-failed"
            ? "Check your connection and try again."
            : error.message;
      reportError({ ...error, message: msg }, "Auth");
      login(`[${error.code || "ERR_AUTH"}] ${msg}`, true);
    }
    return;
  }
  if (op === "logout") {
    if (localStorage.retry) return toast("Resolve the pending request first");
    return dialog(
      "Sign out",
      "<p>Sign out of this session? Your empire saves remain preserved.</p>" +
        button("Sign out", "confirmLogout", "primaryBtn") +
        button("Cancel", "close", "ghostBtn"),
    );
  }
  if (op === "confirmLogout") {
    modal.close();
    voice.stop();
    go(0);
    return local ? sync({ op: "logout" }) : auth.logout();
  }
  if (op === "more")
    return dialog(
      "Game Sectors",
      `<div style="display:flex;flex-direction:column;gap:8px;">` +
        [3, 4, 6, 7]
          .map((j) =>
            button(icon(ni[j]) + nav[j], "nav:" + j, "ghostBtn"),
          )
          .join("") +
        `</div>`,
    );
  if (op === "alerts")
    return dialog(
      "Inbox & Activity",
      button(d.unread + " unread messages", "app:4", "primaryBtn") +
        history(d.logs.slice(0, 4)),
    );
  if (op === "nav") go(i);
  if (op === "bizTab") {
    go(1);
    tab = i;
  }
  if (op === "propTab") {
    go(2);
    tab = i;
  }
  if (op === "marketTab") {
    go(3);
    tab = i;
  }
  if (op === "recordsTab") {
    go(6);
    tab = i;
  }
  if (op === "app") {
    go(5);
    app = i;
    if (i === 1) simTab = "home";
    if (i === 2) simTab = "market";
  }
  if (op === "tab") {
    tab = i;
    filter = "";
    page = 0;
  }
  if (op === "older" || op === "newer") {
    page += op === "older" ? 1 : -1;
    return sync();
  }
  if (op === "pref") {
    settings[id] = settings[id] === false;
    applyPrefs();
    if (user)
      auth
        .savePrefs(user.uid, settings)
        .catch(() => toast("Preferences saved locally"));
  }
  if (op === "detail") return detail(id);
  if (op === "receipt") return receipt(id);
  if (op === "wallet") return wallet(id);
  if (op === "buy" || op === "upgrade") return checkout(op, id);
  if (op === "hold") return;
  if (op === "commit") {
    if (!pending) return;
    while (busy) await new Promise((r) => setTimeout(r, 60));
    if (!pending || !modal.open) return;
    let cmd = pending;
    pending = null;
    modal.innerHTML = "<p>Validating transaction…</p>";
    page = 0;
    if (await sync(cmd)) {
      notify("Transaction settled");
      receipt(cmd.id);
    } else if (modal.open) {
      modal.close();
    }
    return;
  }
  if (op === "retry") {
    let retry = JSON.parse(localStorage.retry);
    if (retry?.uid === p.uid) return sync(retry.x);
    return;
  }
  if (op === "pause") {
    if (modal.open) modal.close();
    return sync({ op, ref: id });
  }
  if (op === "lease") {
    const wasOpen = modal.open;
    if (await sync({ op: "lease", ref: id })) {
      toast("Tenant moved in! Rent accrues every 10 minutes.");
      if (wasOpen) detail(id);
    }
    return;
  }
  if (op === "collectProfit") {
    const wasOpen = modal.open;
    const before = p.BC;
    if (await sync({ op: "collectProfit", ref: id || "all" })) {
      const gained = Math.max(0, p.BC - before);
      toast(`Collected +${money(gained)} BC business profit!`);
      if (wasOpen && id && id !== "all") detail(id);
    }
    return;
  }
  if (op === "repairProperty" || op === "repairVehicle") {
    const a = find(id);
    const o = p.own[id];
    const wear = Math.max(0, 100 - (o?.condition ?? 100));
    const ratio =
      op === "repairProperty"
        ? ECONOMY_CONFIG.propertyRepairCostRatio * (wear / 50)
        : ECONOMY_CONFIG.vehicleRepairCostRatio * (wear / 10);
    const baseCents = Math.max(100, Math.round((a?.price || 0) * 100 * ratio));
    const taxCents = Math.round(
      baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate,
    );
    pending = { op, ref: id };
    return dialog(
      op === "repairProperty" ? "Confirm Property Repair" : "Confirm Garage Service",
      row("Asset", esc(a?.name || id)) +
        row("Condition", `${Math.round(o?.condition ?? 100)}% → 100%`) +
        row("Service Base Cost", money(baseCents) + " BC") +
        row("Purchase Tax (2.5%)", money(taxCents) + " BC") +
        row("Total Payable", `<strong class="num">${money(baseCents + taxCents)} BC</strong>`) +
        button("Confirm Repair", "commit", "primaryBtn"),
    );
  }
  if (op === "confirmSellVehicle") {
    const a = find(id);
    const o = p.own[id];
    if (!a || !o) return;
    const condFactor = Math.max(0.5, (o.condition ?? 100) / 100);
    const grossCents = Math.round(
      a.price * 100 * ECONOMY_CONFIG.vehicleResaleRatio * condFactor,
    );
    const taxCents = Math.round(
      grossCents * ECONOMY_CONFIG.normalPurchaseTaxRate,
    );
    const netCents = grossCents - taxCents;
    pending = { op: "sellVehicle", ref: id };
    return dialog(
      "Dealership Trade-In · " + esc(a.name),
      row("Vehicle Condition", Math.round(o.condition ?? 100) + "%") +
        row("Dealership Gross Valuation", money(grossCents) + " BC") +
        row("Transaction Tax (2.5%)", "-" + money(taxCents) + " BC") +
        row("Net Payout to Wallet", `<strong class="num pos">+${money(netCents)} BC</strong>`) +
        button("Confirm Trade-In", "commit", "primaryBtn"),
    );
  }
  if (op === "claimFreePack") {
    if (await sync({ op: "claimFreePack" })) {
      toast(
        `Claimed ${FREE_EXEC_PACK.dataMb} MB + ${FREE_EXEC_PACK.minutes}m Call + ${FREE_EXEC_PACK.sms} SMS (${FREE_EXEC_PACK.hours}h)!`,
      );
    }
    return;
  }
  if (op === "payTax") {
    const beforeBC = p.BC;
    const beforeWC = p.WC;
    const beforeBE = p.BE;
    if (await sync({ op: "payTax", ref: id || "all" })) {
      const parts = [
        beforeBC - p.BC > 0 ? money(beforeBC - p.BC) + " BC" : "",
        beforeWC - p.WC > 0 ? money(beforeWC - p.WC) + " WC" : "",
        beforeBE - p.BE > 0 ? money(beforeBE - p.BE) + " BE" : "",
      ].filter(Boolean);
      toast(
        p.tax?.frozen === false && parts.length
          ? `Settled ${parts.join(", ")} in EMPIRE PAY!`
          : "Tax settlement processed!",
      );
    }
    return;
  }
  if (op === "collectRent") {
    const ownProp = owned(houses);
    if (!ownProp.length) {
      go(2);
      toast("Buy a property first to earn rent");
      return render();
    }
    if ((!id || id === "all") && !ownProp.some((a) => p.own[a.id]?.tenant)) {
      go(2);
      tab = 1;
      toast("Tap Find Tenant on a vacant property first");
      return render();
    }
    const wasOpen = modal.open;
    const before = p.BC;
    if (await sync({ op: "collectRent", ref: id || "all" })) {
      const gained = Math.max(0, p.BC - before);
      toast(`Collected +${money(gained)} ${ECONOMY_CONFIG.rentCurrency} rent!`);
      if (wasOpen && id && id !== "all") detail(id);
    }
    return;
  }
  if (["Buy", "Sell"].includes(op)) {
    let a = d.q.find((a) => a.id === id);
    const feeLabel = op === "Buy" ? "+ 2.5% Purchase Tax" : "- 1.25% Sell Fee";
    return dialog(
      op + " " + id,
      form(
        "trade",
        `<input type="hidden" name="ref" value="${id}"><input type="hidden" name="quote" value="${a.quote}"><input type="hidden" name="side" value="${op}">${money(a.quote)} ${a.c} each (${feeLabel})` +
          input("qty", "Quantity", "number"),
        "Review Order",
      ),
    );
  }
  if (op === "contact" || op === "block") return sync({ op, to: id });
  if (op === "report")
    return dialog(
      "Report player",
      form(
        "report",
        '<input type="hidden" name="to" value="' + id + '">' + input("text", "Reason"),
        "Submit Report",
      ),
    );
  if (op === "earlier" || op === "later") {
    offset += op === "earlier" ? 50 : -50;
    return sync();
  }
  if (op === "chat") {
    go(5);
    app = 4;
    chat = id;
    return sync({ op: "read", to: id });
  }
  if (op === "applyUpdate") {
    delete localStorage.retry;
    const url =
      location.pathname +
      "?upd=" +
      encodeURIComponent(updateState?.buildId || updateState?.latest || Date.now());
    return location.replace(url);
  }
  if (op === "checkUpdate") return checkVersionUpdate(true);
  if (op === "dismissError") {
    dismissedErrorId = errorLog[0]?.id || "";
    return render();
  }
  if (op === "clearErrors") {
    errorLog.length = 0;
    dismissedErrorId = "";
    saveErrorLog();
    modal.close();
    toast("Diagnostics log cleared");
    return render();
  }
  if (op === "copyErrors") {
    const report = errorLog
      .map(
        (e) =>
          `[${new Date(e.time).toISOString()}] [${e.source}] ${e.code}: ${e.message}${e.detail ? " (" + e.detail + ")" : ""}`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(report || "No recorded errors");
      toast("Diagnostics copied");
    } catch {
      reportError("Clipboard unavailable", "Client");
    }
    return;
  }
  if (op === "errors") {
    return dialog(
      "Diagnostics & Error Log",
      `<p>Recent client, network, auth, and server diagnostics.</p>` +
        (errorLog.length
          ? `<div class="homeActionRow">${button(icon("Copy") + "Copy Report", "copyErrors", "ghostBtn")}${button(icon("Trash2") + "Clear Log", "clearErrors", "ghostBtn")}</div>` +
            errorLog
              .map(
                (e) =>
                  `<div class="panelBox" style="margin-top:8px;"><div><span class="errCode">${esc(e.code)}</span><small>${esc(e.source)} · ${date(e.time)}</small></div><strong>${esc(e.message)}</strong>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}</div>`,
              )
              .join("")
          : blank("No errors recorded in this session.")),
    );
  }
  if (op === "dial") {
    toast("Requesting microphone and connecting…");
    return voice.dial(id, signal).catch((err) => {
      reportError(err, "Voice", "Dial failed");
      throw err;
    });
  }
  if (op === "voice") return voice.control(id);
  render();
}

document.onclick = (e) => {
  let a = e.target.closest("[data-act]");
  if (a) act(a.dataset.act).catch((err) => reportError(err, "Action", a.dataset.act));
};

document.oninput = (e) => {
  if (e.target.name === "search")
    document
      .querySelectorAll("[data-person]")
      .forEach(
        (n) =>
          (n.hidden = !n.dataset.person
            .toLowerCase()
            .includes(e.target.value.toLowerCase())),
      );
};

document.onchange = (e) => {
  if (e.target.id === "filter") {
    filter = e.target.value;
    render();
  }
};

document.onsubmit = async (e) => {
  e.preventDefault();
  let f = e.target,
    x = { op: f.dataset.op, ...Object.fromEntries(new FormData(f)) };
  if (x.toManual?.trim()) x.to = x.toManual.trim();
  delete x.toManual;

  if (x.op === "googleLogin") {
    try {
      await sync(x);
      modal.close();
      f.reset();
    } catch (err) {
      if (err.code === "ERR_GOOGLE_CONFLICT") {
        dialog(
          "Google Account Conflict",
          "<p>This Google email already belongs to another empire. Switch accounts instead, or cancel to keep your Guest progress.</p>" +
            button("Switch to Existing Google Empire", "confirmGoogleSwitch", "primaryBtn") +
            button("Cancel", "close", "ghostBtn"),
        );
        pending = { ...x, forceSwitch: true };
      }
    }
    return;
  }

  if (x.op === "bgVerify") {
    if (await sync({ op: "bgVerify", code: x.code })) {
      modal.close();
      toast("Verification accepted. Session resumed.");
    }
    return;
  }

  if (x.op === "useData") {
    x.qty = Number(x.qty);
    if (await sync(x)) {
      toast(`Data session active: -${x.qty} MB (${x.text || "Empire Data"})`);
      f.reset();
    }
    return;
  }

  if (x.qty) {
    x.qty = Number(x.qty);
    if (x.quote) x.quote = Number(x.quote);
    pending = x;

    if (x.op === "exchange") {
      const fromCur = x.from || "BC";
      const toCur = x.c || "WC";
      if (fromCur === toCur) {
        return reportError("Choose two different currencies to convert", "Validation");
      }
      const baseTo = Math.floor(
        (x.qty * 100 * ECONOMY_CONFIG.currencyInBC[fromCur]) /
          ECONOMY_CONFIG.currencyInBC[toCur],
      );
      const taxTo = Math.round(baseTo * ECONOMY_CONFIG.conversionTaxRate);
      const netTo = Math.max(0, baseTo - taxTo);
      return dialog(
        "Confirm Currency Conversion",
        row("Converting", `${x.qty.toLocaleString()} ${fromCur} → ${toCur}`) +
          row("Gross Target Amount", `${money(baseTo)} ${toCur}`) +
          row("Conversion Tax (5%)", `-${money(taxTo)} ${toCur}`) +
          row("Net Credited", `<strong class="num pos">+${money(netTo)} ${toCur}</strong>`) +
          button("Confirm Conversion", "commit", "primaryBtn"),
      );
    }

    if (x.op === "transfer") {
      const cur = x.c || "BC";
      const rate = getTransferTaxRate(cur, x.qty);
      const grossCents = x.qty * 100;
      const taxCents = Math.round(grossCents * rate);
      const netCents = grossCents - taxCents;
      return dialog(
        "Confirm P2P Transfer",
        row("Recipient", `${playerName(x.to)} (${esc(x.to)})`) +
          row("Amount Deducted", `${money(grossCents)} ${cur}`) +
          row(`Transfer Tax (${Math.round(rate * 100)}%)`, `${money(taxCents)} ${cur}`) +
          row("Recipient Receives", `<strong class="num pos">${money(netCents)} ${cur}</strong>`) +
          button("Send Transfer", "commit", "primaryBtn"),
      );
    }

    if (x.op === "simLoad") {
      const baseCents = x.qty * 100;
      const taxCents = Math.round(
        baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate,
      );
      return dialog(
        "Confirm SIM Prepaid Load",
        row("SIM Number", p.sim?.id || "—") +
          row("Prepaid Load", `${money(baseCents)} WC`) +
          row("Purchase Tax (2.5%)", `${money(taxCents)} WC`) +
          row("Total Payable", `<strong class="num">${money(baseCents + taxCents)} WC</strong>`) +
          button("Confirm SIM Load", "commit", "primaryBtn"),
      );
    }

    if (x.op === "simTransfer") {
      const baseCents = x.qty * 100;
      const feeCents = Math.round(
        baseCents * ECONOMY_CONFIG.simTransferTaxRate,
      );
      return dialog(
        "Confirm SIM Balance Transfer",
        row("Recipient SIM", esc(x.to)) +
          row("Transfer Amount", `${money(baseCents)} WC`) +
          row("SIM Transfer Fee (2.5%)", `${money(feeCents)} WC`) +
          row("Total Deducted from SIM", `<strong class="num">${money(baseCents + feeCents)} WC</strong>`) +
          button("Confirm SIM Transfer", "commit", "primaryBtn"),
      );
    }

    const nextBank =
      x.op === "deposit"
        ? money(p.bank + x.qty * 100) + " BC"
        : x.op === "withdraw"
          ? money(Math.max(0, p.bank - x.qty * 100)) + " BC"
          : "";
    const tradeMeta = x.quote ? d.q.find((m) => m.id === x.ref) : null;
    const tradeRate =
      x.side === "Buy"
        ? ECONOMY_CONFIG.normalPurchaseTaxRate
        : ECONOMY_CONFIG.marketSellFeeRate;
    const feeCents = x.quote ? Math.ceil(x.qty * x.quote * tradeRate) : 0;
    const totalCents = x.quote
      ? x.qty * x.quote + (x.side === "Buy" ? feeCents : -feeCents)
      : 0;

    return dialog(
      "Confirm " + x.op,
      row(x.side || x.c || "BC", x.qty.toLocaleString() + " " + (x.ref || "")) +
        (nextBank ? row("New Bank Vault Balance", nextBank) : "") +
        (x.quote && tradeMeta
          ? row(
              x.side === "Buy" ? "Purchase Tax (2.5%)" : "Brokerage Fee (1.25%)",
              money(feeCents) + " " + tradeMeta.c,
            ) +
            row(
              x.side === "Buy" ? "Total Cost" : "Net Proceeds",
              money(Math.max(0, totalCents)) + " " + tradeMeta.c,
            )
          : "") +
        button("Confirm", "commit", "primaryBtn"),
    );
  }

  if (x.op === "customSim") {
    if (!p.sim || p.sim.type === "S0") {
      reportError(
        "Basic SIM uses a random number only. Upgrade to Premium or Executive SIM first.",
        "Validation",
      );
      return;
    }
    const simNumber = String(x.simNumber || "").trim();
    if (!/^\d{9}$/.test(simNumber)) {
      reportError("Enter an exact 9-digit SIM number", "Validation");
      return;
    }
    const baseCents = CUSTOM_SIM_FEE_WC * 100;
    const taxCents = Math.round(
      baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate,
    );
    pending = { op: "customSim", simNumber };
    return dialog(
      "Confirm Custom SIM Number",
      row("Current Number", `<span class="num">${esc(p.sim?.id || "—")}</span>`) +
        row("New 9-Digit Number", `<span class="num">${esc(simNumber)}</span>`) +
        row("Fee + Tax (2.5%)", `${money(baseCents)} + ${money(taxCents)} WC`) +
        button("Confirm Custom Number", "commit", "primaryBtn"),
    );
  }

  if (x.op === "message") {
    x.to = chat;
    offset = 0;
  }
  if (await sync(x)) {
    modal.close();
    f.reset();
  }
};

function startHold(e) {
  let b = e.target.closest('[data-act="hold"]');
  if (!b || hold) return;
  const customInput = $("#checkoutSimNumber");
  if (customInput && pending) {
    const val = customInput.value.trim();
    if (val && !/^\d{9}$/.test(val)) {
      reportError("Custom SIM number must be exactly 9 digits", "Validation");
      return;
    }
    if (val) pending.simNumber = val;
    else delete pending.simNumber;
  }
  b.classList.add("holding");
  hold = setTimeout(() => {
    if (modal.open && b.isConnected) {
      const a = pending?.ref ? find(pending.ref) : null;
      const taxRate =
        pending?.op === "upgrade"
          ? ECONOMY_CONFIG.normalPurchaseTaxRate
          : getPurchaseTaxRate(a).rate;
      const u =
        pending?.op === "upgrade" && a
          ? upgrade(a, pending.level)
          : { price: a?.price || 0, c: a?.c || "BC" };
      const totalCents = u.price * 100 + Math.round(u.price * 100 * taxRate);
      dialog(
        "Tap Terminal to Settle",
        '<div class="card">EMPIRE PAY<br><br>•••• &nbsp; ' +
          esc(myId().slice(-4)) +
          `<p>${esc(a?.name || "Asset")} · ${money(totalCents)} ${u.c}</p></div>` +
          (pending?.simNumber
            ? row("Custom 9-Digit SIM", esc(pending.simNumber)) +
              row("Custom Number Fee", "+" + CUSTOM_SIM_FEE_WC + " WC + 2.5% tax")
            : "") +
          button(icon("Nfc") + "Tap Terminal & Pay", "commit", "primaryBtn"),
      );
    }
  }, 950);
}

function release() {
  clearTimeout(hold);
  hold = null;
  $(".holding")?.classList.remove("holding");
}

document.onpointerdown = startHold;
document.onpointerup =
  document.onpointercancel =
  window.onblur =
  modal.onclose =
    release;

// Mobile touch swipe navigation in Showroom stage
document.addEventListener(
  "touchstart",
  (e) => {
    if (!e.target.closest(".showroomMedia") || !e.touches.length) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  },
  { passive: true },
);

document.addEventListener(
  "touchend",
  (e) => {
    if (!touchStartX || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = touchStartY = 0;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3 && section === 4) {
      act(dx < 0 ? "cycle:1" : "cycle:-1").catch(() => {});
    }
  },
  { passive: true },
);

// Desktop keyboard navigation (1–8 sections, Arrow keys in Showroom & Markets, Space hold)
document.onkeydown = (e) => {
  if (e.code === "Space" && !e.repeat) startHold(e);
  const tag = e.target?.tagName;
  const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(tag);
  if (p && !typing && !modal.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (/^[1-8]$/.test(e.key)) {
      go(Number(e.key) - 1);
      render();
      return;
    }
    if (section === 4 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      act(e.key === "ArrowRight" ? "cycle:1" : "cycle:-1").catch(() => {});
      return;
    }
  }
  const k = String(e.key || "").toUpperCase();
  const isDevShortcut =
    e.key === "F12" ||
    ((e.ctrlKey || e.metaKey) && e.shiftKey && ["I", "J", "C"].includes(k)) ||
    ((e.ctrlKey || e.metaKey) && k === "U");
  if (isDevShortcut) {
    e.preventDefault();
    toast(
      "Security Notice: Developer inspection shortcuts are disabled during gameplay.",
      true,
    );
    const now = Date.now();
    if (p && now - securityFlagSentAt > 15000) {
      securityFlagSentAt = now;
      sync({ op: "securityFlag", text: "Blocked DevTools shortcut" }, true);
    }
  }
};
document.onkeyup = release;

document.addEventListener("contextmenu", (e) => {
  if (["INPUT", "TEXTAREA"].includes(e.target?.tagName)) return;
  e.preventDefault();
  const now = Date.now();
  if (p && now - securityFlagSentAt > 15000) {
    securityFlagSentAt = now;
    sync({ op: "securityFlag", text: "Context menu blocked" }, true);
  }
});

document.addEventListener("visibilitychange", () => {
  if (!p) return;
  if (document.hidden) {
    sync({ op: "bgLeave" }, true);
  } else {
    sync({ op: "bgReturn" }, true);
  }
});

window.onoffline = () => toast("Offline · transactions paused");

applyPrefs();
checkVersionUpdate(false);
window.addEventListener("focus", () => checkVersionUpdate(false));

if (local) sync();
else
  import("./auth.js")
    .then((m) => {
      auth = m;
      m.observe((u) => {
        user = u;
        if (u) {
          if (updateState) return renderUpdateGate();
          root.innerHTML = `<section class="gateCenter"><div class="gatePanel">
            ${logo}
            <h2>Initializing Empire Workspace</h2>
            <p>Verifying session credentials and financial ledger…</p>
            <div class="loaderTrack"><div class="loaderBar"></div></div>
          </div></section>`;
          m.readPrefs(u.uid)
            .then((values) => {
              if (values && u.uid === user?.uid) {
                settings = values;
                applyPrefs();
              }
            })
            .catch((err) => reportError(err, "Preferences"));
          sync();
        } else {
          d = p = null;
          login();
        }
      });
    })
    .catch((err) => {
      reportError(err, "Auth", "Auth module failed to load");
      login("Authentication unavailable. Tap to retry.", true);
    });

async function poll() {
  if (!updateState && navigator.onLine && !document.hidden) {
    await checkVersionUpdate(false);
  }
  if (
    !updateState &&
    p &&
    navigator.onLine &&
    (!document.hidden || d?.calls?.some((c) => !c.end))
  ) {
    await sync({ op: "view" }, true);
  }
  setTimeout(
    poll,
    d?.calls?.some((c) => !c.end) ? 1500 : section === 5 ? 2500 : 8000,
  );
}
poll();
