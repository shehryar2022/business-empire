import {
  businesses,
  houses,
  vehicles,
  sims,
  packs,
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
  Camera,
  CheckCircle2,
  Award,
  BarChart3,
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
  Camera,
  CheckCircle2,
  Award,
  BarChart3,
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
  find = (id) => assets.find((a) => a.id === id) || (id ? legacyCatalog[id] : undefined);

const button = (label, act, cl = "") =>
  `<button type="button" class="${cl}" data-act="${act}">${label}</button>`;
const box = (title, body, extraClass = "") =>
  `<article class="${extraClass}"><h3>${title}</h3>${body}</article>`;
const blank = (t) => `<p class="empty">${t}</p>`;
const row = (l, r) =>
  `<div class="row"><span>${l}</span><strong>${r}</strong></div>`;
const input = (name, placeholder, type = "text") =>
  `<input required name="${name}" type="${type}" placeholder="${placeholder}" aria-label="${placeholder}" ${type === "number" ? 'min="1" step="1"' : 'maxlength="400"'}>`;
const form = (op, fields, label) =>
  `<form data-op="${op}">${fields}<button type="submit" class="gold">${label}</button></form>`;

const logo = `<div class="brand"><div class="brandMark">${icon("Landmark")}</div><div>BUSINESS<br>EMPIRE<small>BY DOWNFALL</small></div></div>`;

let featured = "V6",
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
  filter = "",
  page = 0,
  chat = "",
  busy = false,
  pending,
  timer,
  hold,
  hideBalance = false,
  cameraPreset = "iso",
  sceneHandle = null,
  sceneMountKey = "",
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

// BroadcastChannel helps coordinate active tab lock immediately across same-origin tabs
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
  teardown3DScene();
  if (modal.open) modal.close();
  root.innerHTML = `<section class="start updateGate"><div class="splash updateCard">
    <div class="crest">${logo}</div>
    <small>MANDATORY UPDATE REQUIRED</small>
    <h2>Update Required</h2>
    <p class="updateReason">${esc(updateState.reason || "A newer required version is available. Update now to continue.")}</p>
    <div class="verCompare">
      <div><span>Installed</span><strong class="num">v${esc(APP_VERSION)}</strong></div>
      ${icon("ChevronRight")}
      <div><span>Latest</span><strong class="num pos">v${esc(updateState.latest || APP_VERSION)}</strong></div>
    </div>
    ${updateState.notes ? `<div class="updateNotes"><small>RELEASE NOTES</small><p>${esc(updateState.notes)}</p></div>` : ""}
    ${button(icon("RefreshCw") + "Update Now", "applyUpdate", "gold")}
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
  teardown3DScene();
  const signed = !!user && !local;
  root.innerHTML = `<section class="start"><div class="splash"><div class="crest">${logo}</div>
 <small>3D TYCOON SIMULATION · v${esc(APP_VERSION)}</small><h1>Business<br><i>Empire</i></h1>
 <div class="signature">BY DOWNFALL</div>
 <div class="choices">${signed ? button("Resume Empire", "resume", "gold") + button("Switch Account", "logout") : button(icon("Store") + "Continue as Guest", "guest", "gold") + button("Sign in with Google", "google")}</div>
 <p id="authNote" role="status" class="${isError ? "errorNote" : ""}">${esc(reason || (signed ? "Signed in · Reconnect to your world" : "Start as a Guest or sign in with Google. Guests can link Google later without losing progress."))}</p></div></section>`;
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
        [3, 4, 5].includes(app) &&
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
  if (tax.frozen) return { label: "Frozen (Unpaid 7d+)", tone: "neg", debtEquiv, daysLeft: 0 };
  if (debtEquiv <= 0) return { label: "Clear", tone: "pos", debtEquiv: 0, daysLeft: 7 };
  const daysElapsed = tax.dueSince ? Math.floor((liveNow() - tax.dueSince) / 86400000) : 0;
  const daysLeft = Math.max(0, ECONOMY_CONFIG.taxFreezeAfterDays - daysElapsed);
  return {
    label: daysElapsed >= 1 ? `Overdue (${daysLeft}d left)` : "Due",
    tone: "neg",
    debtEquiv,
    daysLeft,
  };
}

function accruedRent(a, o, now = liveNow()) {
  if (!a?.rent || !o?.tenant) return 0;
  const netPerShift = Math.max(0, Math.round((a.rent - a.cost) * 100));
  const elapsed = Math.max(0, now - (o.last || now));
  return Math.floor((Math.min(elapsed, 600000) * netPerShift) / 600000) + (o.uncollected || 0);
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
  return owned(businesses).reduce(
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

function teardown3DScene() {
  if (sceneHandle) {
    try {
      sceneHandle.dispose();
    } catch {}
    sceneHandle = null;
  }
  sceneMountKey = "";
}

function currentSceneKey() {
  if (!p) return "";
  const ownSig = Object.entries(p.own || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v.level || 1}:${v.paused ? 1 : 0}:${v.tenant ? 1 : 0}:${(v.uncollected || 0) > 0 ? 1 : 0}`)
    .join("|");
  return `${settings.quality || "auto"}:${settings.motion !== false ? 1 : 0}:${ownSig}`;
}

function mountHome3DScene() {
  const host = $("#hq3dViewport");
  if (!host || section !== 0 || !p || p.security?.tabConflict) {
    teardown3DScene();
    return;
  }
  const key = currentSceneKey();
  sceneMountKey = key;
  import("./scene3d.js")
    .then((mod) => {
      const target = $("#hq3dViewport");
      if (!target || section !== 0 || sceneMountKey !== key) return;
      sceneHandle = mod.mountCityScene(
        target,
        {
          businesses,
          properties: houses,
          own: p.own || {},
          quality: settings.quality || "auto",
          animate: settings.motion !== false,
        },
        (assetId) => {
          detail(assetId);
        },
      );
      if (cameraPreset !== "iso") {
        sceneHandle?.setCameraPreset?.(cameraPreset);
      }
    })
    .catch(() => {
      const target = $("#hq3dViewport");
      if (target) {
        target.innerHTML = `<div class="hqFallbackVisual"><img src="/art/city.webp" alt="Empire District" referrerpolicy="no-referrer"></div>`;
      }
    });
}

function render() {
  if (updateState) return renderUpdateGate();
  if (!p) return;

  // Always dispose WebGL canvas cleanly before overwriting root DOM
  teardown3DScene();

  // Security Gate 1: One Active Game Tab Lock
  if (p.security?.tabConflict) {
    if (modal.open) modal.close();
    root.innerHTML = `<section class="start securityGate"><div class="splash securityCard">
      <div class="crest">${logo}</div>
      <small>SESSION INTEGRITY LOCK</small>
      <h2>Active Tab Detected</h2>
      <p class="updateReason">Your account is currently active in another browser tab or window. Concurrent multi-tab gameplay is disabled to protect your transactions and asset state.</p>
      <div class="choices">
        ${button(icon("Lock") + "Take Over This Tab", "claimTabForce", "gold")}
        ${button("Refresh Status", "resume", "ghostBtn")}
      </div>
      <p class="securityNote">Taking over disconnects the older tab immediately.</p>
    </div></section>`;
    paint();
    return;
  }

  let n = (i, cls = "") =>
    button(
      icon(ni[i]) + "<span>" + nav[i] + "</span>",
      "nav:" + i,
      (section === i ? "active " : "") + cls,
    );

  const activeErr =
    errorLog.length && errorLog[0].id !== dismissedErrorId ? errorLog[0] : null;
  const taxStatus = taxStatusSummary(p.tax);
  const readyProfit = totalCollectableProfit();
  const readyRent = totalAccruedRent();
  const totalAssets = Object.keys(p.own || {}).length;
  const isGuestAccount = local ? d.account?.isGuest !== false : auth?.isAnonymous?.();

  root.dataset.scene = section === 0 ? "dashboard" : "menu";
  root.innerHTML = `<div class="gameShell">
  <header class="gameHud">
    <button type="button" class="hudPlayer" data-act="nav:7" title="Founder Profile & Support">
      <div class="hudCrest">
        <span class="hudAvatar">${esc(p.name.slice(0, 2).toUpperCase())}</span>
      </div>
      <div class="hudPlayerMeta">
        <div class="hudPlayerRow">
          <strong>${esc(p.name)}</strong>
          <span class="hudSubText num">UID ${esc(myId())} · ${isGuestAccount ? "Guest" : "Google Verified"}</span>
        </div>
      </div>
    </button>
    <div class="hudOpsCluster">
      <span class="opsMetric"><span>Assets</span><strong class="num">${totalAssets}</strong></span>
      <span class="opsMetric"><span>Ready Profit</span><strong class="num pos">${money(readyProfit)} BC</strong></span>
      <button type="button" class="opsMetric opsAction ${taxStatus.tone}" data-act="openPayTax" title="Open Empire Pay Tax Desk">
        <span>Tax Status</span>
        <strong>${esc(taxStatus.label)}</strong>
      </button>
    </div>
    <div class="hudControls">
      ${button(icon("Wallet") + "<span>Empire Pay</span>", "app:0", "gold hudPayBtn")}
      ${button(icon("Mail") + (d.unread ? `<em>${d.unread}</em>` : ""), "app:4", "iconBtn")}
      ${button(icon("Bell"), "alerts", "iconBtn")}
      ${errorLog.length ? button(icon("AlertTriangle") + `<em>${errorLog.length}</em>`, "errors", "iconBtn errBtn hasErrors") : ""}
      ${button(icon("Power"), "logout", "iconBtn")}
    </div>
  </header>
  <main class="gameStage">
    ${
      p.tax?.frozen
        ? `<div class="freezeBanner" role="alert">
            <div class="errBannerBody">${icon("Lock")}<div><strong>Account Frozen · Unpaid Taxes Overdue (7+ Days)</strong><small>Asset purchases, upgrades, trading, transfers, and SIM balance actions are paused until taxes are cleared.</small></div></div>
            <div class="errBannerActions">${button(icon("Receipt") + "Settle Taxes in EMPIRE PAY", "openPayTax", "gold")}</div>
          </div>`
        : ""
    }
    ${activeErr ? `<div class="errorBanner" role="alert"><div class="errBannerBody">${icon("AlertTriangle")}<div><span class="errCode">${esc(activeErr.code)}</span><strong>${esc(activeErr.message)}</strong><small>${esc(activeErr.source)} · ${date(activeErr.time)}</small></div></div><div class="errBannerActions">${button("Details", "errors", "ghostBtn")}${button("Dismiss", "dismissError", "linkBtn")}</div></div>` : ""}
    ${localStorage.retry ? `<div class="retryStrip">${button("Unresolved request · Review in Profile", "nav:7", "ghostBtn")}</div>` : ""}
    ${[home, businessesView, propertiesView, market, garage, mobile, records, profileAndSupport][section]()}
  </main>
  <nav class="gameDock" aria-label="Game Navigation">
    <div class="dockDesktop">${nav.map((_, i) => n(i, i === 5 && (d.unread || taxStatus.debtEquiv > 0) ? "hasDot" : "")).join("")}</div>
    <div class="dockMobile">${[0, 1, 2, 5].map((i) => n(i)).join("")}${button(icon("Menu") + "<span>More</span>", "more")}</div>
  </nav>
</div>`;

  paint();
  updateClock();
  if ($("#thread")) $("#thread").scrollTop = $("#thread").scrollHeight;
  if (section === 0) mountHome3DScene();

  // Security Gate 2: Background Inactivity Verification Challenge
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
      <p>You were away for over 2 minutes. Enter the 6-character security code below to resume transactions.</p>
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
    const rem = Math.max(0, Math.ceil((Number(bg.dataset.exp) - liveNow()) / 1000));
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

function chart(values) {
  if (!values.length)
    return blank("First statement arrives after 10 minutes of operations.");
  let lo = Math.min(...values, 0),
    hi = Math.max(...values, 1);
  if (values.length > 1 && Math.min(...values) > 0)
    lo = Math.min(...values) * 0.98;
  let points = values
    .map((n, i) => [
      (i * 460) / Math.max(1, values.length - 1),
      106 - (96 * (n - lo)) / (hi - lo),
    ])
    .join(" ");
  return `<svg class="plot" viewBox="0 0 460 115" preserveAspectRatio="none"><path stroke="#263750" d="M0 10H460 M0 58H460 M0 106H460"/><polyline points="${points}" fill="none" stroke="#deb76c" stroke-width="3"/>${values.length === 1 ? '<circle cx="4" cy="12" r="4" fill="gold"/>' : ""}</svg>`;
}

function home() {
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
          (1 + ECONOMY_CONFIG.businessLevelRevenueBonus * ((p.own[a.id].level || 1) - 1)),
      ),
    0,
  );
  const rentPerShift = ownProp
    .filter((a) => p.own[a.id]?.tenant)
    .reduce((sum, a) => sum + Math.max(0, a.rent - a.cost), 0);

  const quickZones = [
    ["Businesses", `${ownBiz.length}/${businesses.length} Owned`, "Briefcase", "nav:1", "toneGold"],
    ["Properties", ownProp.length ? `${occupiedCount}/${ownProp.length} Leased` : `${houses.length} Listings`, "Building2", "nav:2", "toneMint"],
    ["Markets", `${d.q?.length || 10} Live Quotes`, "ChartNoAxesCombined", "nav:3", "toneSky"],
    ["Vehicles", `${ownVeh.length}/${vehicles.length} Garage`, "Car", "nav:4", "toneIndigo"],
    ["EMPIRE PAY", "Balances, FX & Tax", "Wallet", "app:0", "toneAmber"],
    ["Mobile", p.sim ? `SIM ${esc(p.sim.id)}` : "Activate SIM", "Smartphone", "nav:5", "toneEmerald"],
    ["My Records", `${d.total || 0} Ledger Entries`, "Files", "nav:6", "toneSlate"],
    ["Profile & Support", "Account & Security", "ShieldCheck", "nav:7", "toneCoral"],
  ];

  const bizList = ownBiz
    .slice(0, 4)
    .map((a) => {
      const o = p.own[a.id];
      const uncol = o.uncollected || 0;
      return `<button type="button" class="miniRow" data-act="detail:${a.id}"><div><strong>${esc(a.name)}</strong><small>Lv ${o.level} · ${o.paused ? "Paused" : o.end ? "Upgrading" : "Operating"}</small></div><span class="num ${uncol > 0 ? "pos" : ""}">${uncol > 0 ? "+" + money(uncol) + " BC Ready" : "Shift " + money(o.profit || 0)}</span></button>`;
    })
    .join("");

  return `<div class="tycoonArena">
    <section class="hqStage3DCard">
      <div class="hqStageHeader">
        <div>
          <span class="worldKicker">INTERACTIVE 3D EMPIRE DISTRICT</span>
          <h2>${esc(p.name)}’s Headquarters</h2>
        </div>
        <div class="camPresetBar" role="group" aria-label="Camera Presets">
          ${["iso", "aerial", "street"]
            .map((preset) =>
              button(
                preset[0].toUpperCase() + preset.slice(1),
                "cam:" + preset,
                cameraPreset === preset ? "camBtn active" : "camBtn",
              ),
            )
            .join("")}
        </div>
      </div>
      <div class="hqViewportFrame">
        <div id="hq3dViewport" class="hq3dViewport" aria-label="Interactive 3D Business District"></div>
        <div class="hqFloatingStats">
          <div class="hqStatChip">
            <span>Projected 10m Output</span>
            <strong class="num pos">+${Math.round(bizPerShift + rentPerShift).toLocaleString()} BC</strong>
          </div>
          <div class="hqStatChip">
            <span>Next Shift</span>
            <strong class="num" ${first ? `id="countdown" data-seconds="${Math.max(0, Math.ceil((first - d.t) / 1000))}"` : ""}>${first ? "" : "Idle"}</strong>
          </div>
          <div class="hqStatChip">
            <span>Tax Compliance</span>
            <strong class="${taxInfo.tone}">${esc(taxInfo.label)}</strong>
          </div>
        </div>
        <span class="hqSceneHint">Drag to orbit · Scroll to zoom · Click any building plot to inspect</span>
      </div>
      <div class="heroActions">
        ${button((!ownBiz.length ? "Buy First Business" : next ? "Acquire " + next.name : "Manage Businesses") + icon("ChevronRight"), primaryAction, "gold")}
        ${readyProfit > 0 ? button(icon("Coins") + `Collect Profit (+${money(readyProfit)} BC)`, "collectProfit:all", "gold") : ""}
        ${ownProp.length && occupiedCount ? button(icon("Coins") + `Collect Rent (+${money(readyRent)} BC)`, "collectRent:all", "ghostBtn") : ""}
        ${button(icon("TrendingUp") + "Shift Report", "reportSheet", "ghostBtn")}
      </div>
    </section>

    <div class="tycoonOpsCol">
      <article class="vaultPulseCard">
        <div class="panelHead"><h3>${icon("Coins")} Shift Collections</h3>${button("Manage", "bizTab:1", "linkBtn")}</div>
        <div class="vaultReadout">
          <div><span>Business Profit Ready</span><strong class="num pos">${money(readyProfit)} BC</strong></div>
          <div><span>Property Rent Ready</span><strong class="num pos" data-rent="all">+${money(readyRent)} BC</strong></div>
        </div>
        <div class="collectSplitBtns">
          ${readyProfit > 0 ? button(icon("Briefcase") + "Collect All Profit", "collectProfit:all", "gold") : button(icon("Briefcase") + "Businesses", "nav:1", "ghostBtn")}
          ${ownProp.length && occupiedCount ? button(icon("Building2") + "Collect All Rent", "collectRent:all", "gold") : button(icon("Building2") + "Properties", "nav:2", "ghostBtn")}
        </div>
      </article>

      <article class="glassPanel">
        <div class="panelHead"><h3>${icon("Briefcase")} Business Operations</h3>${button("View All", "bizTab:1", "linkBtn")}</div>
        ${ownBiz.length ? `<div class="miniList">${bizList}</div>` : blank("No businesses acquired yet. Launch B0 to start 10-minute shifts.")}
      </article>

      <article class="glassPanel">
        <div class="panelHead"><h3>${icon("Receipt")} Daily Tax & EMPIRE PAY</h3>${button("Open Wallet", "app:0", "linkBtn")}</div>
        <div class="taxMiniSummary">
          ${row("Daily Assessment Status", `<span class="${taxInfo.tone}">${esc(taxInfo.label)}</span>`)}
          ${row("Freeze Protection", p.tax?.frozen ? '<span class="neg">Account Frozen</span>' : `<span>${taxInfo.daysLeft} days grace left</span>`)}
          <p>All BC, WC, and BE currency balances, conversions, transfers, and tax settlements live inside <strong>EMPIRE PAY</strong>.</p>
          ${button(icon("Wallet") + "Open EMPIRE PAY", "app:0", "ghostBtn")}
        </div>
      </article>
    </div>
  </div>
  <section class="tycoonModeSection">
    <div class="panelHead"><h3>${icon("Landmark")} Empire Sectors</h3><span class="zoneSub">${totalAssets} Owned Assets · Valuation ${d.worth.toLocaleString()} BC eq</span></div>
    <div class="tycoonModeGrid">
      ${quickZones
        .map(([title, sub, ic, act, tone]) =>
          button(
            `<span class="modeIcon ${tone}">${icon(ic)}</span><span class="modeMeta"><strong>${title}</strong><small>${sub}</small></span>${icon("ChevronRight")}`,
            act,
            "tycoonModeTile",
          ),
        )
        .join("")}
    </div>
  </section>`;
}

function reportSheet() {
  return `<div class="split">${box(
    "Operating performance",
    `<small>NET PER STATEMENT · BC BEFORE MANUAL COLLECTION</small>` +
      chart(d.trend.map((l) => l.gross - l.expense)) +
      d.trend
        .slice(-3)
        .reverse()
        .map((l) =>
          row(find(l.ref)?.name || l.ref, Math.round((l.gross - l.expense) * 100) / 100 + " BC"),
        )
        .join(""),
  )}
 ${box("Quick access", button(icon("Landmark") + " Trade Markets", "nav:3") + button(icon("Wallet") + " Open EMPIRE PAY", "app:0") + button(icon("Files") + " View Records", "nav:6"))}</div>
 ${box("Recent Activity", history(d.logs.slice(0, 4)))}`;
}

const tabs = (labels) =>
  '<div class="tabs">' +
  labels
    .map((l, i) => button(l, "tab:" + i, i === tab ? "active" : ""))
    .join("") +
  "</div>";

function studioArtwork(a) {
  const id = a.id || "";
  const [bg, mid, accent, badge] = [
    "#0f203f",
    "#1e3a6d",
    "#f5c35e",
    a.category || a.kind,
  ];
  const isSim = a.kind === "SIM" || a.kind === "Package";
  let shape = "";
  if (a.kind === "Vehicle") {
    shape = `<ellipse cx="200" cy="214" rx="145" ry="12" fill="rgba(0,0,0,0.55)"/><path d="M58 178 L72 152 L124 118 L248 118 L314 148 L342 158 L342 182 L58 182 Z" fill="url(#vehBody)" stroke="rgba(255,255,255,0.38)" stroke-width="2"/><path d="M128 124 L240 124 L286 148 L106 148 Z" fill="rgba(186,230,253,0.28)"/><circle cx="118" cy="184" r="22" fill="#090f1d" stroke="${accent}" stroke-width="5"/><circle cx="118" cy="184" r="9" fill="#94a3b8"/><circle cx="286" cy="184" r="22" fill="#090f1d" stroke="${accent}" stroke-width="5"/><circle cx="286" cy="184" r="9" fill="#94a3b8"/>`;
  } else if (a.kind === "Property") {
    shape = `<rect x="40" y="210" width="320" height="6" rx="3" fill="rgba(255,255,255,0.12)"/><rect x="86" y="72" width="110" height="140" rx="8" fill="url(#vehBody)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/><rect x="206" y="102" width="108" height="110" rx="8" fill="rgba(15,28,54,0.85)" stroke="${accent}" stroke-width="2"/>`;
  } else if (isSim) {
    shape = `<rect x="132" y="54" width="136" height="154" rx="18" fill="url(#vehBody)" stroke="${accent}" stroke-width="3"/><polygon points="222,54 268,96 268,54" fill="${bg}"/><rect x="160" y="108" width="80" height="62" rx="10" fill="${accent}" opacity="0.9"/><path d="M160 128 H240 M160 148 H240 M188 108 V170 M212 108 V170" stroke="${bg}" stroke-width="2.5"/>`;
  } else {
    shape = `<rect x="44" y="210" width="312" height="6" rx="3" fill="rgba(255,255,255,0.12)"/><rect x="78" y="84" width="244" height="126" rx="12" fill="url(#vehBody)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>`;
  }
  return `<div class="studioArt">
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="glow-${esc(id)}" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stop-color="${mid}" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="${bg}" stop-opacity="1"/>
        </radialGradient>
        <linearGradient id="vehBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="rgba(255,255,255,0.28)"/>
          <stop offset="100%" stop-color="rgba(15,28,54,0.92)"/>
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="url(#glow-${esc(id)})"/>
      ${shape}
    </svg>
    <span class="studioLabel">${esc(badge)}</span>
  </div>`;
}

function art(a) {
  const fallback = studioArtwork(a);
  return a.image
    ? `<div class="mediaBox"><img loading="lazy" src="/art/${a.image}.webp" alt="${esc(a.name)}" referrerpolicy="no-referrer" onerror="this.remove();this.parentElement.querySelector('.studioArt').style.display='flex'">${fallback.replace('class="studioArt"', 'style="display:none" class="studioArt"')}</div>`
    : fallback;
}

function catalog(arr, mode = "default") {
  let categories = [...new Set(arr.map((a) => a.category).filter(Boolean))];
  return (
    (categories.length
      ? `<select id="filter" aria-label="Category"><option value="">All categories (${arr.length})</option>${categories.map((c) => `<option ${filter === c ? "selected" : ""}>${c}</option>`).join("")}</select>`
      : "") +
    `<div class="grid">${
      arr
        .filter((a) => !filter || filter === a.category)
        .map((a) => {
          let o = p.own[a.id],
            status = o
              ? a.driver
                ? "Level " +
                  o.level +
                  (o.paused ? " · Paused" : o.end ? " · Upgrading" : " · Operating")
                : a.rent
                  ? o.tenant
                    ? "Occupied · " + o.tenant
                    : "Vacant · Ready to lease"
                  : "Registered"
              : a.driver
                ? `+${(a.gross - a.cost).toFixed(2)} BC/10m · ${a.tierLabel || "Normal"} · ${a.driver}`
                : a.rent
                  ? `+${(a.rent - a.cost).toFixed(2)} BC/10m · ${a.tierLabel || "Normal"} · ${a.area}`
                  : a.minutes || a.sms || a.dataMb
                    ? [
                        a.minutes ? `${a.minutes}m Call` : "",
                        a.sms ? `${a.sms} SMS` : "",
                        a.dataMb ? `${(a.dataMb / 1000).toFixed(1).replace(".0", "")} GB` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") + ` · ${a.days}d`
                    : a.desc || a.status || a.kind;

          if (mode === "propertyOwned" && o && a.rent) {
            const netRate = (a.rent - a.cost).toFixed(2);
            const ready = accruedRent(a, o);
            const cond = Math.round(o.condition ?? 100);
            return `<article class="tile tileCard">
              <div class="tileTap" data-act="detail:${a.id}">${art(a)}<div>
                <small>${a.category} · ${a.tierLabel || "Normal"} · Cond ${cond}%</small>
                <h3>${a.name}</h3>
                <p>${status} · +${netRate} BC/10m</p>
                <div class="row"><span>${o.tenant ? "Rent Ready" : "Status"}</span><strong class="num ${o.tenant ? "pos" : ""}" ${o.tenant ? `data-rent="${a.id}"` : ""}>${o.tenant ? "+" + money(ready) + " BC" : "Vacant"}</strong></div>
              </div></div>
              <div class="tileActions">
                ${o.tenant ? button(icon("Coins") + "Collect Rent", "collectRent:" + a.id, "gold") : button(icon("User") + "Find Tenant", "lease:" + a.id, "gold")}
                ${cond < 100 ? button(icon("Wrench") + "Repair", "repairProperty:" + a.id, "ghostBtn") : button("Manage", "detail:" + a.id, "ghostBtn")}
              </div>
            </article>`;
          }

          if (mode === "businessOwned" && o && a.driver) {
            const ready = o.uncollected || 0;
            return `<article class="tile tileCard">
              <div class="tileTap" data-act="detail:${a.id}">${art(a)}<div>
                <small>${a.category} · ${a.tierLabel || "Normal"} · ${a.id}</small>
                <h3>${a.name}</h3>
                <p>${status}</p>
                <div class="row"><span>Profit Ready (BC)</span><strong class="num ${ready > 0 ? "pos" : ""}">${money(ready)} BC</strong></div>
              </div></div>
              <div class="tileActions">
                ${ready > 0 ? button(icon("Coins") + "Collect Profit", "collectProfit:" + a.id, "gold") : button(o.paused ? "Resume" : "Pause", "pause:" + a.id, "ghostBtn")}
                ${button("Details", "detail:" + a.id, "ghostBtn")}
              </div>
            </article>`;
          }

          const simInstalled = a.kind === "SIM" && p.sim?.type === a.id;
          const simHigher =
            a.kind === "SIM" &&
            p.sim &&
            Number(p.sim.type.slice(1)) > Number(a.id.slice(1));
          const pTax = getPurchaseTaxRate(a);
          const priceLabel = o
            ? "Owned"
            : simInstalled
              ? "Active · " + p.sim.id
              : simHigher
                ? "Lower tier"
                : `${a.price.toLocaleString()} ${a.c || "BC"} (+${Math.round(pTax.rate * 100)}% tax)`;
          return `<button type="button" class="tile ${o ? "ownedTile" : ""}" data-act="detail:${a.id}">${art(a)}<div><small>${a.category || a.kind}${a.tierLabel ? " · " + a.tierLabel : ""} · ${a.id}${o ? " · OWNED" : ""}</small><h3>${a.name}</h3><p>${status}</p>${row(priceLabel, icon("ArrowUpRight"))}</div></button>`;
        })
        .join("") || blank("No assets here yet.")
    }</div>`
  );
}

function businessesView() {
  const ownBiz = ownedAllBusinesses();
  const operating = ownBiz.filter((a) => !p.own[a.id]?.paused).length;
  const readyProfit = totalCollectableProfit();
  const totalProfit = ownBiz.reduce(
    (sum, a) => sum + (p.own[a.id]?.profit || 0),
    0,
  );
  const summary = ownBiz.length
    ? `<article class="rentBar">
        <div class="rentBarInfo">
          <small>${icon("Briefcase")} BUSINESS OPERATIONS (BC PROFIT ONLY)</small>
          <div class="rentBarStats">
            <div><span>Operating</span><strong class="num">${operating} / ${ownBiz.length}</strong></div>
            <div><span>Profit Ready</span><strong class="num pos">${money(readyProfit)} BC</strong></div>
            <div><span>Lifetime Net</span><strong class="num">${money(totalProfit)} BC</strong></div>
          </div>
        </div>
        <div class="rentBarActions">
          ${readyProfit > 0 ? button(icon("Coins") + `Collect All Profit (+${money(readyProfit)} BC)`, "collectProfit:all", "gold") : ""}
          ${button("Shift Report", "reportSheet", "ghostBtn")}
          ${button(icon("Receipt") + "Tax Desk", "openPayTax", "ghostBtn")}
        </div>
      </article>`
    : "";
  return (
    `<div class="sectionBar">${tabs(["Business Market · " + businesses.length, "My Businesses · " + ownBiz.length])}</div>` +
    summary +
    catalog([businesses, ownBiz][tab], tab === 1 ? "businessOwned" : "default")
  );
}

function propertiesView() {
  const ownProp = owned(houses);
  const occupied = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const vacant = ownProp.length - occupied;
  const ready = totalAccruedRent();
  const rentSummary = ownProp.length
    ? `<article class="rentBar">
      <div class="rentBarInfo">
        <small>${icon("Building2")} PROPERTY RENT MANAGEMENT (${ECONOMY_CONFIG.rentCurrency})</small>
        <div class="rentBarStats">
          <div><span>Rent Ready</span><strong class="num pos" data-rent="all">+${money(ready)} BC</strong></div>
          <div><span>Occupied</span><strong class="num">${occupied} / ${ownProp.length}</strong></div>
          <div><span>Vacant</span><strong class="num">${vacant}</strong></div>
        </div>
      </div>
      <div class="rentBarActions">
        ${occupied ? button(icon("Coins") + "Collect All Rent", "collectRent:all", "gold") : ""}
        ${button(icon("Receipt") + "Tax Desk", "openPayTax", "ghostBtn")}
        ${tab === 0 ? button("Manage Owned (" + ownProp.length + ")", "tab:1", "ghostBtn") : ""}
      </div>
    </article>`
    : "";
  return (
    tabs(["Property Market · " + houses.length, "My Properties · " + ownProp.length]) +
    rentSummary +
    catalog([houses, ownProp][tab], tab === 1 ? "propertyOwned" : "default")
  );
}

function garage() {
  const list = tab ? owned(vehicles) : vehicles;
  const chosen = list.filter((a) => !filter || a.category === filter);
  const a = chosen.find((a) => a.id === featured) || chosen[0];
  if (a) featured = a.id;
  const filters = [...new Set(list.map((a) => a.category))];
  const ownVeh = a ? p.own[a.id] : null;
  const cond = ownVeh ? Math.round(ownVeh.condition ?? 100) : 100;
  const pTax = a ? getPurchaseTaxRate(a) : { rate: 0.1 };
  const top = `<div class="garageTop">${tabs(["Vehicle Market · " + vehicles.length, "My Garage · " + owned(vehicles).length])}
 <select id="filter" aria-label="Vehicle category"><option value="">All 6 vehicle categories</option>${filters.map((c) => `<option ${filter === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>`;
  if (!a)
    return (
      top +
      box("Your garage is empty", button("Explore Vehicle Market", "tab:0", "gold"))
    );
  return (
    top +
    `<div class="showcase">
 <div class="model">${art(a)}${chosen.length > 1 ? button("‹", "cycle:-1", "previous") + button("›", "cycle:1", "next") : ""}</div>
 <div class="spec"><small>${a.category} · ${a.tierLabel || "Normal"} &nbsp; / &nbsp; ${String(chosen.indexOf(a) + 1).padStart(2, "0")} OF ${chosen.length}</small>
 <h2>${a.name}</h2><p>${a.desc} &nbsp; · &nbsp; ${ownVeh ? `Condition ${cond}%` : a.status}</p>
 ${
   ownVeh
     ? `<div class="vehBtnRow">
          ${button("Open Registration & Valuation", "detail:" + a.id, "gold")}
          ${cond < 100 ? button(icon("Wrench") + "Repair", "repairVehicle:" + a.id, "ghostBtn") : ""}
          ${button("Sell / Trade-In", "confirmSellVehicle:" + a.id, "ghostBtn")}
        </div>`
     : button(`${a.price.toLocaleString()} BC (+${Math.round(pTax.rate * 100)}% Tax) · Inspect` + icon("ChevronRight"), "detail:" + a.id, "gold")
 }
 </div></div><div class="fleet">${chosen.map((v) => `<button type="button" class="vehicle ${v.id === a.id ? "selected" : ""}" data-act="showcase:${v.id}">${art(v)}<span>${v.name}</span><small>${v.category}</small><b class="num">${p.own[v.id] ? "Owned · " + Math.round(p.own[v.id].condition ?? 100) + "%" : v.price.toLocaleString() + " BC"}</b></button>`).join("")}</div><p>6 vehicle categories · Exact model illustrations · Condition wear and dealership buybacks supported.</p>`
  );
}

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
            row("Rent / upkeep per 10 min", a.rent.toFixed(2) + " / " + a.cost.toFixed(2) + " " + ECONOMY_CONFIG.rentCurrency) +
            "<p>Occupied properties accrue BC rent per 10-minute shift. Collect anytime manually.</p>"
          : "") +
      (a.desc ? "<p>" + a.desc + (a.status ? " · " + a.status : "") + "</p>" : "") +
      (a.minutes || a.sms || a.dataMb
        ? row("Allowances", `${a.minutes || 0}m Call · ${a.sms || 0} SMS · ${a.dataMb || 0} MB (${a.days}d)`)
        : "") +
      (isSim && p.sim?.type === id
        ? row("Installed SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) +
          row("Prepaid SIM Balance", `<span class="num">${money(p.sim.balance || 0)} WC</span>`) +
          button("Open SIM Market", "app:1", "gold")
        : isSim && ownedSimTier > thisSimTier
          ? row("Current SIM", esc(find(p.sim.type).name)) +
            "<p>You already own a higher SIM tier.</p>"
          : o
            ? row("Owned since", date(o.t)) +
              (o.receipt ? button("Ownership document", "receipt:" + o.receipt) : "") +
              (a.driver || a.rent
                ? row("Lifetime net", money(o.profit || 0) + " BC") +
                  row("Arrears", money(o.arrears || 0) + " BC") +
                  (a.rent ? row("Condition", Math.round(o.condition ?? 100) + "%") : "")
                : "") +
              (a.driver
                ? row("Level", `${o.level} / 10`) +
                  row("Profit Ready", `<span class="num pos">${money(readyProfit)} BC</span>`) +
                  (readyProfit > 0 ? button(icon("Coins") + "Collect Profit", "collectProfit:" + id, "gold") : "") +
                  button(o.paused ? "Resume Operations" : "Pause Operations", "pause:" + id) +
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
                          "gold",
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
                        ) + button(icon("Coins") + "Collect Rent", "collectRent:" + id, "gold")
                      : button(icon("User") + "Find Tenant", "lease:" + id, "gold"))
                  : row("Registration", "BE-" + (o.receipt || id).slice(-8)) +
                    row("Condition", Math.round(o.condition ?? 100) + "%") +
                    ((o.condition ?? 100) < 100
                      ? button(icon("Wrench") + "Service & Repair", "repairVehicle:" + id, "ghostBtn")
                      : "") +
                    button("Sell / Trade-In to Dealership", "confirmSellVehicle:" + id, "ghostBtn")) +
              history(d.byAsset[id] || [])
            : a.legacy
              ? "<p>Legacy item — no longer sold in catalog.</p>"
              : button("Review & Sign Agreement", "buy:" + id, "gold")),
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
        : `<div class="simCustomBox"><small>9-DIGIT SIM NUMBER (OPTIONAL CUSTOMIZATION)</small><input id="checkoutSimNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Leave blank for random 9-digit number"><p>Blank = free random 9-digit number. Custom number adds +${CUSTOM_SIM_FEE_WC} WC + 2.5% tax.</p></div>`
      : "";
  dialog(
    a.kind === "Property" ? "Property Purchase Agreement" : "Purchase Agreement",
    row(a.name, ref) +
      row("Holder", esc(p.name) + " · " + esc(myId())) +
      row("Base Price", money(baseCents) + " " + u.c) +
      row(`Purchase Tax (${(taxRate * 100).toFixed(1).replace(".0", "")}%)`, money(taxCents) + " " + u.c) +
      row("Total Payable", `<strong class="num">${money(totalCents)} ${u.c}</strong>`) +
      simCustomInput +
      "<p>Hold button for 1 second to authorize payment. If funds are insufficient, zero partial charges occur.</p>" +
      button(icon("Fingerprint") + " Hold to Sign", "hold", "gold"),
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
      (l.baseCents !== undefined ? row("Base Amount", money(l.baseCents) + " " + l.c) : "") +
      (l.taxRate !== undefined ? row("Tax Rate", (l.taxRate * 100).toFixed(2).replace(/\.00$/, "") + "%") : "") +
      row("Tax / Fee", money(l.taxCents ?? l.fee ?? 0) + " " + l.c) +
      row("Wallet Net Change", `${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}`) +
      (l.taxType ? row("Tax Classification", esc(l.taxType)) : "") +
      (a?.kind === "Vehicle" ? row("Plate", "BE-" + id.slice(-8)) : "") +
      (l.shifts
        ? row("Gross / Costs", l.gross + " / " + l.expense) +
          row("Occupied Shifts", l.occupied) +
          (l.collectableDelta ? row("Added to Collectable Pool", "+" + money(l.collectableDelta) + " " + l.c) : "") +
          (l.changes ? `<p>${esc(l.changes)}</p>` : "")
        : "") +
      (l.quantity ? row("Unit Price", money(l.unit) + " " + l.c) : ""),
  );
}

function ledger() {
  return (
    history(d.logs) +
    (page ? button("Newer", "newer") : "") +
    ((page + 1) * 40 < d.total ? button("Older", "older") : "")
  );
}

function records() {
  const ach = Object.values(p.achievements || {});
  const stats = p.stats || {};
  const listViews = [
    () => ledger(),
    () => history(d.documents || []),
    () => history(d.taxReceipts?.length ? d.taxReceipts : d.purchases || []),
    () =>
      `<div class="statsSummaryGrid">
        ${row("Business Profit Collected", money(stats.collectedProfit || 0) + " BC")}
        ${row("Property Rent Collected", money(stats.collectedRent || 0) + " BC")}
        ${row("Total Taxes Paid (BC eq)", money(stats.taxPaidTotal || 0) + " BC")}
        ${row("Market Trades Executed", String(stats.trades || 0))}
        ${row("P2P Transfers Completed", String(stats.transfers || 0))}
        ${row("Currency Conversions", String(stats.conversions || 0))}
        ${row("Calls / SMS Sent", `${stats.callsMade || 0} / ${stats.smsSent || 0}`)}
      </div>
      <div class="achGrid">
        ${
          ach.length
            ? ach
                .map(
                  (x) =>
                    `<div class="achTile">${icon("Award")}<div><strong>${esc(x.title)}</strong><small>${date(x.t)}</small></div></div>`,
                )
                .join("")
            : blank("Accomplish business, property, SIM, and tax milestones to unlock achievements.")
        }
      </div>`,
  ];
  return (
    tabs(["All Transactions", "Deeds & Registrations", "Tax & Purchase Receipts", "Achievements & Stats"]) +
    box(
      ["Transactions Ledger", "Signed Deeds & Registrations", "Tax & Purchase Receipts", "Empire Achievements & Statistics"][tab],
      listViews[tab](),
    )
  );
}

function market() {
  return (
    tabs(["Stocks · WC", "Crypto · BC", "Portfolio"]) +
    '<p>Shared minute quotes · Buy includes +2.5% Purchase Tax · Sell applies 1.25% brokerage fee</p><div class="grid">' +
    (d.q
      .filter((a) =>
        tab === 2 ? p.hold[a.id]?.qty : a.c === ["WC", "BC"][tab],
      )
      .map((a) => {
        let h = p.hold[a.id] || { qty: 0, basis: 0 };
        const pnl = a.quote * h.qty - h.basis;
        return box(
          a.id + " · " + money(a.quote) + " " + a.c,
          "<p>" +
            a.name +
            "</p>" +
            chart(a.history) +
            row("30 min", a.event) +
            row(
              "Shares / average",
              h.qty + " / " + money(h.qty ? h.basis / h.qty : 0) + " " + a.c,
            ) +
            row(
              "Value / P&L",
              money(a.quote * h.qty) +
                " " +
                a.c +
                ` / <span class="${pnl > 0 ? "pos" : pnl < 0 ? "neg" : ""}">${pnl > 0 ? "+" : ""}${money(pnl)} ${a.c}</span>`,
            ) +
            button("Buy (+2.5% Tax)", "Buy:" + a.id, "gold") +
            (h.qty ? button("Sell (-1.25% Fee)", "Sell:" + a.id) : ""),
        );
      })
      .join("") || blank("No positions yet.")) +
    "</div>"
  );
}

function profileAndSupport() {
  let retry = null;
  try {
    retry = JSON.parse(localStorage.retry || "null");
  } catch {}
  const isGuestAccount = local ? d.account?.isGuest !== false : auth?.isAnonymous?.();
  const auditItems = (p.audit || []).slice(0, 10);

  return (
    `<div class="split">` +
    box(
      esc(p.name) + " · Account & Security",
      row(
        "Session Status",
        isGuestAccount
          ? '<span class="neg">Guest Session (Link Google Recommended)</span>'
          : `<span class="pos">${esc(d.account?.email || user?.email || "Google Connected")}</span>`,
      ) +
        (isGuestAccount
          ? button(icon("ShieldCheck") + "Link Google Account (Keep All Progress)", "linkGoogle", "gold")
          : "") +
        row("UID (9-Digit)", `<span class="num">${esc(myId())}</span> ` + button("Copy", "copyVal:" + myId(), "linkBtn")) +
        row(
          "SIM Number",
          p.sim
            ? `<span class="num">${esc(p.sim.id)}</span> ` + button("Copy", "copyVal:" + p.sim.id, "linkBtn")
            : "No SIM installed",
        ) +
        row("Empire Valuation", d.worth.toLocaleString() + " BC equivalent") +
        row("Owned Assets", String(Object.keys(p.own).length)) +
        row("Active Tab Lock", `Tab ${TAB_ID.slice(0, 8)} · Verified`) +
        row("Security Warnings", String(p.security?.warnings || 0)) +
        form("name", input("text", "New display name"), "Rename Founder") +
        row("App Version", "v" + esc(APP_VERSION) + (BUILD_ID ? " · " + esc(BUILD_ID.slice(-6)) : "")) +
        button(icon("RefreshCw") + "Check Updates", "checkUpdate") +
        button(icon("AlertTriangle") + "Diagnostics (" + errorLog.length + ")", "errors") +
        button("Sign out", "logout") +
        (retry?.uid === p.uid ? button("Retry " + retry.x.op, "retry") : ""),
    ) +
    box(
      "Support & Integrity Audit",
      `<p>All currency balances live securely inside EMPIRE PAY. Client DevTools warnings act as deterrence; every wallet, tax, SIM, and asset mutation is validated server-side with atomic session locking.</p>` +
        form(
          "support",
          '<select name="subject"><option>Bug report</option><option>Account assistance</option><option>Tax & Economy question</option></select>' +
            input("text", "Describe the issue"),
          "Submit Support Ticket",
        ) +
        `<div class="auditMini"><h4>Recent Security Audit Events</h4>${
          auditItems.length
            ? auditItems
                .map((ev) => row(esc(ev.type), `${esc(ev.detail)} · ${date(ev.t)}`))
                .join("")
            : blank("No security events recorded.")
        }</div>`,
    ) +
    `</div>` +
    box(
      "Support Ticket History",
      Object.values(p.tickets || {})
        .map((v) => row(esc(v.subject), esc(v.text)))
        .join("") || blank("No tickets submitted."),
    )
  );
}

function preferences() {
  const qualityModes = ["auto", "high", "balanced", "eco"];
  const curQ = settings.quality || "auto";
  return box(
    "Device & 3D Graphics Settings",
    `<div class="prefToggleGrid">` +
      ["sound", "notifications", "motion", "compact"]
        .map((k) =>
          button(k + " · " + (settings[k] !== false ? "On" : "Off"), "pref:" + k),
        )
        .join("") +
      `</div>` +
      `<div class="qualityBlock">
        <small>3D DISTRICT GRAPHICS QUALITY</small>
        <div class="tabs">${qualityModes
          .map((qMode) =>
            button(
              qMode[0].toUpperCase() + qMode.slice(1),
              "quality:" + qMode,
              curQ === qMode ? "active" : "",
            ),
          )
          .join("")}</div>
        <p>Auto adapts dynamically to GPU/WebGL support. Eco uses an ultra-lightweight 2D tactical skyline for weak devices.</p>
      </div>`,
  );
}

const myId = () => p?.publicId || p?.uid || "";
const dirId = (u) => u?.publicId || u?.uid || "";
const others = () => d.directory.filter((u) => u.uid !== p.uid);
const playerName = (id) => {
  const hit = d.directory.find(
    (u) => u.uid === id || u.publicId === id || u.simId === id,
  );
  return esc(hit?.name || id);
};

// SINGLE AUTHORITATIVE CURRENCY DISPLAY: EMPIRE PAY (Wallet, Bank, FX, P2P Transfer, Tax & Freeze Authority)
function pay() {
  const mask = (v) => (hideBalance ? "••••••" : v);
  const tax = p.tax || { principal: { BC: 0, WC: 0, BE: 0 }, penalty: { BC: 0, WC: 0, BE: 0 }, maintenance: 0, paid: 0 };
  const taxInfo = taxStatusSummary(tax);
  const dueBC = (tax.principal?.BC || 0) + (tax.penalty?.BC || 0);
  const dueWC = (tax.principal?.WC || 0) + (tax.penalty?.WC || 0);
  const dueBE = (tax.principal?.BE || 0) + (tax.penalty?.BE || 0);
  const dueMaint = tax.maintenance || 0;

  const subTabs = [
    ["overview", "Wallet & Bank"],
    ["send", "Send & FX"],
    ["tax", `Tax & Freeze${taxInfo.debtEquiv > 0 ? " (!)" : ""}`],
  ];

  const overviewBody = `
    <div class="jazzGrid">
      ${[
        ["Send Money (2–5%)", "Send", "wallet:transfer", "jcRed"],
        ["Bank Deposit", "Landmark", "wallet:deposit", "jcGold"],
        ["Bank Withdraw", "Wallet", "wallet:withdraw", "jcBlue"],
        ["FX Convert (5% Tax)", "ArrowLeftRight", "wallet:exchange", "jcEmerald"],
        ["SIM Top-Up & Packs", "CardSim", "app:1", "jcAmber"],
        ["Empire Card", "CreditCard", "empireCard", "jcSlate"],
        ["Receive QR", "QrCode", "receiveQR", "jcSlate"],
        ["Daily Tax Authority", "Receipt", "payTab:tax", "jcSlate"],
      ]
        .map(([label, ic, act, tone]) =>
          button(`<span class="jazzIcon ${tone}">${icon(ic)}</span><span>${label}</span>`, act, "jazzTile"),
        )
        .join("")}
    </div>
    <article class="bankPanel">
      <div class="bankInfo">
        <small>${icon("Landmark")} PERSONAL BANK VAULT (BC)</small>
        <div class="bankStats">
          <div><span>Deposited Balance</span><strong class="num">${mask(money(p.bank) + " BC")}</strong></div>
          <div><span>Wallet Cash BC</span><strong class="num">${mask(money(p.BC) + " BC")}</strong></div>
        </div>
      </div>
      <div class="bankActions">
        ${button("Deposit BC", "wallet:deposit", "gold")}
        ${button("Withdraw BC", "wallet:withdraw", "ghostBtn")}
      </div>
    </article>`;

  const sendFxBody = `<div class="split">
    ${box(
      "P2P Transfer (2%–5% Slab Tax)",
      `<p>Transfer BC or WC directly to any player by Directory, 9-digit UID, or SIM number. Daily limit equals earned operating income (${money(p.earned)} BC eq). Frozen accounts cannot send.</p>` +
        button(icon("Send") + "Open Transfer Form", "wallet:transfer", "gold"),
    )}
    ${box(
      "FX Conversion (BC · WC · BE)",
      `<p>1 WC = 4 BC · 1 BE = 200 WC = 800 BC. Flat 5% conversion tax applies. Daily cap remaining: <strong class="num">${Math.max(0, ECONOMY_CONFIG.dailyConversionCapBC - (p.used || 0)).toLocaleString()} BC</strong>.</p>` +
        button(icon("ArrowLeftRight") + "Convert Currency", "wallet:exchange", "gold"),
    )}
  </div>`;

  const dailyHistory = (tax.history || []).slice(0, 8);
  const taxBody = `<article class="rentBar ${tax.frozen ? "frozenAlert" : ""}">
    <div class="rentBarInfo">
      <small>${icon("Receipt")} EMPIRE DAILY 24H TAX & FREEZE AUTHORITY</small>
      <div class="rentBarStats">
        <div><span>BC Tax + Penalty</span><strong class="num ${dueBC ? "neg" : ""}">${money(dueBC)} BC</strong></div>
        <div><span>WC Tax + Penalty</span><strong class="num ${dueWC ? "neg" : ""}">${money(dueWC)} WC</strong></div>
        <div><span>BE Tax + Penalty</span><strong class="num ${dueBE ? "neg" : ""}">${money(dueBE)} BE</strong></div>
        <div><span>Maintenance</span><strong class="num ${dueMaint ? "neg" : ""}">${money(dueMaint)} BC</strong></div>
      </div>
    </div>
    <div class="rentBarActions">
      ${taxInfo.debtEquiv > 0 ? button(icon("Coins") + "Pay All Outstanding Taxes", "payTax:all", "gold") : `<span class="packStatusTag">All Taxes Settled</span>`}
    </div>
  </article>
  <div class="taxSummaryGrid">
    ${box(
      "BC & Maintenance",
      row("BC Principal", money(tax.principal?.BC || 0) + " BC") +
        row("BC Late Penalty (max 50%)", money(tax.penalty?.BC || 0) + " BC") +
        row("Property Maintenance", money(dueMaint) + " BC") +
        (dueBC ? button("Pay BC Tax", "payTax:BC", "gold") : "") +
        (dueMaint ? button("Maintain Properties", "payTax:maintenance", "ghostBtn") : ""),
    )}
    ${box(
      "WC & BE Liabilities",
      row("WC Principal + Penalty", money(dueWC) + " WC") +
        row("BE Principal + Penalty", money(dueBE) + " BE") +
        row("7-Day Freeze Countdown", tax.frozen ? '<span class="neg">FROZEN</span>' : `${taxInfo.daysLeft} days remaining`) +
        (dueWC ? button("Pay WC Tax", "payTax:WC", "gold") : "") +
        (dueBE ? button("Pay BE Tax", "payTax:BE", "gold") : ""),
    )}
    ${box(
      "Recent 24h Assessments",
      dailyHistory.length
        ? dailyHistory
            .map((h) =>
              row(
                date(h.t) + ` (${h.days}d)`,
                `${money(h.BC)} BC · ${money(h.WC)} WC · ${money(h.BE)} BE`,
              ),
            )
            .join("")
        : blank("No 24h tax assessments accrued yet."),
    )}
  </div>`;

  return `<div class="jazzWallet">
      <div class="jazzTop">
        <div>
          <span class="jazzBrand">EMPIRE PAY · AUTHORITATIVE WALLET</span>
          <small>${esc(p.name)} · 9-Digit UID ${esc(myId())}${p.tax?.frozen ? " · FROZEN" : ""}</small>
        </div>
        ${button(icon(hideBalance ? "EyeOff" : "Eye") + (hideBalance ? "Show" : "Hide"), "toggleMask", "maskBtn")}
      </div>
      <div class="jazzCurrencyGrid">
        <div class="curTile primary"><small>Black Cash (BC)</small><strong class="num">${mask(money(p.BC) + " BC")}</strong></div>
        <div class="curTile"><small>White Cash (WC)</small><strong class="num">${mask(money(p.WC) + " WC")}</strong></div>
        <div class="curTile"><small>Empire Bullion (BE)</small><strong class="num">${mask(money(p.BE) + " BE")}</strong></div>
        <div class="curTile"><small>Bank Vault (BC)</small><strong class="num">${mask(money(p.bank) + " BC")}</strong></div>
      </div>
    </div>
    <div class="tabs paySubTabs">
      ${subTabs.map(([k, lbl]) => button(lbl, "payTab:" + k, payTab === k ? "active" : "")).join("")}
    </div>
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
            '</select><input name="toManual" type="text" inputmode="numeric" pattern="\\d{9}" maxlength="9" placeholder="Or enter 9-digit UID / SIM number (optional)" aria-label="9-digit UID or SIM number"><select name="c"><option value="BC">Black Cash (BC)</option><option value="WC">White Cash (WC)</option></select><p>Slab tax: 2% (≤10k BC eq), 3% (≤50k), 4% (≤250k), 5% (>250k). Earned limit: ' +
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
          `<article data-person="${esc(u.name)} ${u.uid} ${dirId(u)} ${u.simId || ""}"><h3>${esc(u.name)}</h3><p>UID: ${esc(dirId(u))}${u.simId ? " · SIM: " + esc(u.simId) : ""}</p>${p.contacts[u.uid] ? "Saved " : button("Save", "contact:" + u.uid)}${button("Chat", "chat:" + u.uid)}${button("Call", "dial:" + u.uid)}${button(p.blocked[u.uid] ? "Unblock" : "Block", "block:" + u.uid)}${button("Report", "report:" + u.uid)}</article>`,
      )
      .join("") +
    (others().length ? "" : blank("No other players in directory yet."))
  );
}

function messages() {
  if (!chat)
    return (
      others()
        .map((u) =>
          button(
            esc(u.name) +
              " · UID " +
              esc(dirId(u)) +
              " · " +
              (d.counts[u.uid] || 0) +
              " unread",
            "chat:" + u.uid,
          ),
        )
        .join("") || blank("No conversations yet.")
    );
  const simSmsNote = p.sim
    ? p.sim.expiry > liveNow() && (p.sim.sms || 0) > 0
      ? `Active Package: ${p.sim.sms} SMS left`
      : `Pay-As-You-Go SIM (${ECONOMY_CONFIG.simTariffs.smsWcPerMsg} WC/SMS · Bal ${money(p.sim.balance || 0)} WC)`
    : "Direct App Chat (Install SIM for metered SMS bundles)";
  return (
    button("All Chats", "app:4") +
    box(
      playerName(chat),
      `<small>${simSmsNote}</small>` +
        (d.more ? button("Earlier messages", "earlier") : "") +
        (offset ? button("Later messages", "later") : "") +
        '<div id="thread">' +
        (d.thread.length
          ? d.thread
              .map((m) =>
                row(m.from === chat ? playerName(chat) : "You", esc(m.text)),
              )
              .join("")
          : blank("No messages yet. Say hello!")) +
        "</div>" +
        form("message", input("text", "Private message"), "Send"),
    )
  );
}

function freePackCard(sim) {
  if (sim?.type !== "S2") return "";
  const now = liveNow();
  const today = Math.floor(now / 86400000);
  const claimedToday = sim.freeDay === today;
  const activePack = sim.expiry > now && (sim.ms > 0 || sim.sms > 0);
  return `<article class="freePackCard">
    <div class="freePackInfo">
      <small>EXECUTIVE SIM BENEFIT · DAILY FREE PACK</small>
      <h3>${FREE_EXEC_PACK.minutes}m Call · ${FREE_EXEC_PACK.sms} SMS · ${FREE_EXEC_PACK.hours}h Window</h3>
      <p>${
        claimedToday
          ? "Claimed for today (UTC). Resets daily at 00:00 UTC."
          : activePack
            ? "Wait until your current active pack expires before claiming."
            : "Claim your complimentary Executive SIM daily bundle."
      }</p>
    </div>
    <div class="freePackActions">
      ${
        !claimedToday && !activePack
          ? button(icon("Package") + "Claim Free Daily Pack", "claimFreePack", "gold")
          : `<span class="packStatusTag">${claimedToday ? "Claimed Today" : "Pack Active"}</span>`
      }
    </div>
  </article>`;
}

function mobile() {
  let sim = p.sim;
  const activeApp = app;
  const now = liveNow();
  const minsLeft = sim ? Math.floor((sim.ms || 0) / 60000) : 0;
  const secsLeft = sim ? Math.floor(((sim.ms || 0) % 60000) / 1000) : 0;
  const simActive = Boolean(sim && sim.expiry > now && ((sim.ms || 0) > 0 || (sim.sms || 0) > 0 || (sim.dataMb || 0) > 0));
  const taxInfo = taxStatusSummary(p.tax);
  const simStatus = sim
    ? `<div class="simPill">
        <div>
          <strong>${esc(find(sim.type).name)} · <span class="num">${esc(sim.id)}</span></strong>
          <span>${simActive ? `${minsLeft}m ${secsLeft}s · ${sim.sms || 0} SMS` : `Prepaid ${money(sim.balance || 0)} WC`}</span>
        </div>
        <span class="simSignal">${simActive ? "5G PACK" : "PREPAID"}</span>
      </div>`
    : `<div class="simPill"><div><strong>No SIM Installed</strong><span>Tap SIM Market to activate</span></div><span class="simSignal">NO SIM</span></div>`;

  const upgradeSims = sim
    ? sims.filter((s) => Number(s.id.slice(1)) > Number(sim.type.slice(1)))
    : [];

  const appViews = [
    pay, // 0: Empire Pay (Authoritative Balances + Tax + FX + P2P)
    () => // 1: SIM Market (Prepaid Load 1,000-100,000 WC + SIM Transfer 2.5% + Custom SIM)
      sim
        ? box(
            find(sim.type).name + " · SIM Control",
            row("9-Digit SIM Number", `<span class="num">${esc(sim.id)}</span> ` + button("Copy", "copyVal:" + sim.id, "linkBtn")) +
              row("Prepaid SIM Balance", `<strong class="num pos">${money(sim.balance || 0)} WC</strong>`) +
              row("Active Call / SMS / Data", `${Math.floor((sim.ms || 0) / 60000)}m · ${sim.sms || 0} SMS · ${sim.dataMb || 0} MB`) +
              button("Browse SIM Packages", "app:2", "gold") +
              `<div class="split simFormsSplit">
                <div class="simCustomBox">
                  <small>LOAD PREPAID BALANCE (${ECONOMY_CONFIG.simLoadMinWC.toLocaleString()}–${ECONOMY_CONFIG.simLoadMaxWC.toLocaleString()} WC + 2.5% TAX)</small>
                  ${form("simLoad", input("qty", "WC Amount (1000–100000)", "number"), "Load SIM WC")}
                </div>
                <div class="simCustomBox">
                  <small>SIM-TO-SIM BALANCE TRANSFER (2.5% FEE)</small>
                  ${
                    others().some((u) => u.simId)
                      ? form(
                          "simTransfer",
                          '<select name="to">' +
                            others()
                              .filter((u) => u.simId)
                              .map((u) => `<option value="${u.simId}">${esc(u.name)} · SIM ${u.simId}</option>`)
                              .join("") +
                            "</select>" +
                            input("qty", "WC Amount", "number"),
                          "Transfer SIM WC",
                        )
                      : blank("No other active SIM recipients in directory.")
                  }
                </div>
              </div>` +
              (sim.type !== "S0"
                ? `<div class="simCustomBox"><small>CHOOSE CUSTOM 9-DIGIT SIM NUMBER (${CUSTOM_SIM_FEE_WC} WC + 2.5% TAX)</small>` +
                  form(
                    "customSim",
                    `<input required name="simNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Enter 9-digit number (e.g. 399887766)" aria-label="Custom 9-digit SIM number">`,
                    `Set Custom Number · ${CUSTOM_SIM_FEE_WC} WC`,
                  ) +
                  `</div>`
                : `<p>Basic SIM uses a random number only. Upgrade to Premium or Executive SIM for custom numbers.</p>`),
          ) +
          freePackCard(sim) +
          box(
            "SIM Usage & Billing History",
            (sim.usage || []).length
              ? sim.usage
                  .slice(0, 12)
                  .map((u) =>
                    row(
                      `${esc(u.type)} · ${esc(u.detail)}`,
                      u.cost ? `${money(u.cost)} WC · ${date(u.t)}` : date(u.t),
                    ),
                  )
                  .join("")
              : blank("No SIM charges or loads yet."),
          ) +
          (upgradeSims.length ? box("Upgrade SIM Tier", catalog(upgradeSims)) : "")
        : box(
            "SIM Tiers & Benefits",
            row("1 · Basic SIM", "500 BC (+2.5% tax) · Random 9-digit number") +
              row("2 · Premium SIM", `5,000 WC (+2.5% tax) · Custom number option`) +
              row("3 · Executive SIM", "10,000 WC (+2.5% tax) · Custom number + Daily Free Pack"),
          ) + catalog(sims),
    () => // 2: SIM Packages (Daily 1000 BC, Weekly/Monthly WC)
      !sim
        ? box("SIM Required", button("Acquire SIM in SIM Market", "app:1", "gold"))
        : freePackCard(sim) +
          box(
            find(sim.type).name + " · Active Allowances",
            row("SIM Number", `<span class="num">${esc(sim.id)}</span>`) +
              row("Prepaid Balance", `<span class="num pos">${money(sim.balance || 0)} WC</span>`) +
              row("Status", simActive ? "Active Pack" : "Pay-As-You-Go") +
              row("Call / SMS / Data", `${minsLeft}m ${secsLeft}s · ${sim.sms || 0} SMS · ${sim.dataMb || 0} MB`) +
              row("Expires", sim.expiry ? date(sim.expiry) : "—"),
          ) +
          `<div class="tabs">${["ALL", "Daily", "Weekly", "Monthly"]
            .map((pk) =>
              button(
                pk === "ALL" ? "All Packages" : pk === "Daily" ? "Daily (1,000 BC)" : pk + " (WC)",
                "packFilter:" + pk,
                packFilter === pk ? "active" : "",
              ),
            )
            .join("")}</div>` +
          catalog(
            packs.filter(
              (v) =>
                (v.sim === sim.type || v.sim === "ALL") &&
                (packFilter === "ALL" || v.period === packFilter),
            ),
          ),
    contacts, // 3: Contacts
    messages, // 4: Messages
    () => // 5: Calls
      box(
        "Voice Calls & Tariffs",
        row("Call Priority", "Active SIM Minutes → Prepaid SIM Balance (2 WC/min)") +
          row("Zero-Charge Rule", "Missed, Rejected, Cancelled & Failed calls are never billed") +
          button("Call a Contact", "app:3", "gold") +
          (d.calls.length
            ? d.calls
                .map((c) =>
                  row(
                    playerName(p.uid === c.from ? c.to : c.from) +
                      " · " +
                      date(c.t),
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
    preferences, // 6: Settings
  ];

  const appTones = [
    "toneGold",
    "toneSky",
    "toneMint",
    "toneIndigo",
    "toneCoral",
    "toneEmerald",
    "toneSlate",
  ];
  const quickDockApps = [0, 1, 2, 4, 5, 6];

  const homeScreen = `<div class="phoneProfileHero">
    <div class="phoneHeroTop">
      <div class="phoneUserRow">
        <div class="phoneAvatar">${esc(p.name.slice(0, 2).toUpperCase())}</div>
        <div class="phoneUserMeta">
          <small>EMPIRE OS · UID ${esc(myId())}</small>
          <h3>${esc(p.name)}</h3>
        </div>
      </div>
      ${simStatus}
    </div>
    <div class="phoneQuickStatusRow">
      <button type="button" class="phoneStatusCard" data-act="app:0">
        <span>Authoritative Wallet</span>
        <strong>Open EMPIRE PAY</strong>
      </button>
      <button type="button" class="phoneStatusCard" data-act="openPayTax">
        <span>Tax Compliance</span>
        <strong class="${taxInfo.tone}">${esc(taxInfo.label)}</strong>
      </button>
      <button type="button" class="phoneStatusCard" data-act="app:4">
        <span>Private Inbox</span>
        <strong class="num">${d.unread} Unread</strong>
      </button>
    </div>
  </div>
  <div class="phoneLauncherCard">
    <div class="phoneLauncherHead">
      <small>EMPIRE MOBILE · 7 CORE APPS</small>
      <span>${apps.length} apps installed</span>
    </div>
    <div class="dockGrid">
      ${apps
        .map((s, i) =>
          button(
            `<span class="appIconBubble ${appTones[i] || ""}">${icon(ai[i])}</span>` +
              `<span class="appName">${s}${i === 4 && d.unread ? ` <b>${d.unread}</b>` : ""}${i === 0 && taxInfo.debtEquiv > 0 ? ` <b>!</b>` : ""}</span>`,
            "app:" + i,
            "appTile",
          ),
        )
        .join("")}
    </div>
  </div>`;

  const openAppScreen =
    activeApp >= 0 && appViews[activeApp]
      ? `<div class="inPhoneAppBar">
          ${button(icon("ChevronLeft") + "Mobile Home", "app:-1", "ghostBtn")}
          <div class="stageTitleWrap">
            <span class="stageBadge ${appTones[activeApp] || ""}">${icon(ai[activeApp])}</span>
            <div>
              <small>EMPIRE OS</small>
              <h2>${apps[activeApp]}</h2>
            </div>
          </div>
          ${activeApp !== 0 ? button(icon("Wallet") + "Empire Pay", "app:0", "ghostBtn") : `<span class="inPhoneTag">Verified Vault</span>`}
        </div>
        <div class="inPhoneAppBody">${appViews[activeApp]()}</div>`
      : homeScreen;

  return `<div class="mobileConsoleWrap">
    <section class="mobilePhoneShell mobileConsole">
      <div class="phoneBezelTop">
        <div class="phoneBezelLeft">
          ${activeApp >= 0 ? button(icon("ChevronLeft") + "Apps", "app:-1", "phoneBackMini") : `<span class="phoneTime num">EMPIRE OS · 5G</span>`}
        </div>
        <span class="phoneIsland"><span>${sim ? esc(find(sim.type).name) : "NO SIM"}</span></span>
        <div class="phoneEye">
          ${button(icon(hideBalance ? "EyeOff" : "Eye"), "toggleMask", "phoneIconTiny")}
        </div>
      </div>
      <div class="phoneViewport">${openAppScreen}</div>
      <div class="phoneBottomPill">
        ${button(icon("House"), "app:-1", "pillDockBtn " + (activeApp < 0 ? "active" : ""))}
        ${quickDockApps
          .map((i) =>
            button(
              icon(ai[i]) + (i === 4 && d.unread ? `<em>${d.unread}</em>` : ""),
              "app:" + i,
              "pillDockBtn " + (activeApp === i ? "active" : ""),
            ),
          )
          .join("")}
      </div>
    </section>
  </div>`;
}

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
  if (op === "cam") {
    cameraPreset = id || "iso";
    sceneHandle?.setCameraPreset?.(cameraPreset);
    document.querySelectorAll(".camBtn").forEach((el) => {
      el.classList.toggle("active", el.dataset.act === "cam:" + cameraPreset);
    });
    return;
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
        row("Daily FX Cap", `${ECONOMY_CONFIG.dailyConversionCapBC.toLocaleString()} BC eq`),
    );
  if (op === "receiveQR")
    return dialog(
      "Receive Money · EMPIRE PAY",
      `<div class="qrBox"><svg viewBox="0 0 21 21" width="132" height="132"><rect width="21" height="21" fill="#fff"/><path fill="#0b1526" d="M1 1h7v7H1zm1 1v5h5V2zm1 1h3v3H3zm10-2h7v7h-7zm1 1v5h5V2zm1 1h3v3h-3zM1 13h7v7H1zm1 1v5h5v-5zm1 1h3v3H3zm7-12h2v2h-2zm0 4h2v2h-2zm3 4h2v2h-2zm-3 2h2v3h-2zm4 2h3v2h-3zm2 3h3v2h-3zm-5 1h2v3h-2zm4-5h2v2h-2z"/></svg></div>` +
        row("Account Holder", esc(p.name)) +
        row("Player ID (9-Digit)", `<span class="num">${esc(myId())}</span>`) +
        (p.sim ? row("SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) : "") +
        "<p>Share your 9-digit Account ID or SIM number with other founders to receive transfers (works even while frozen).</p>",
    );
  if (op === "reportSheet") return dialog("Empire Shift Report", reportSheet());
  if (op === "showcase") {
    featured = id;
    render();
    document.querySelector(".showcase")?.scrollIntoView({ block: "nearest" });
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
            button("Switch to Existing Google Empire", "switchGoogleAccount", "gold") +
            button("Keep Current Guest Empire", "close"),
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
      .querySelectorAll(".choices button")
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
        button("Sign out", "confirmLogout", "gold") +
        button("Cancel", "close"),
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
      "More Game Sections",
      [3, 4, 6, 7]
        .map((j) => button(icon(ni[j]) + nav[j], "nav:" + j))
        .join(""),
    );
  if (op === "alerts")
    return dialog(
      "Inbox & Activity",
      button(d.unread + " unread messages", "app:4") +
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
  if (op === "quality") {
    settings.quality = id;
    applyPrefs();
    if (user) auth.savePrefs(user.uid, settings).catch(() => {});
    toast("3D Graphics Quality: " + id.toUpperCase());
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
    modal.innerHTML = '<div class="processing">Validating transaction…</div>';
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
    const taxCents = Math.round(baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
    pending = { op, ref: id };
    return dialog(
      op === "repairProperty" ? "Confirm Property Repair" : "Confirm Garage Service",
      row("Asset", esc(a?.name || id)) +
        row("Condition", `${Math.round(o?.condition ?? 100)}% → 100%`) +
        row("Service Base Cost", money(baseCents) + " BC") +
        row("Purchase Tax (2.5%)", money(taxCents) + " BC") +
        row("Total Payable", `<strong class="num">${money(baseCents + taxCents)} BC</strong>`) +
        button("Confirm Repair", "commit", "gold"),
    );
  }
  if (op === "confirmSellVehicle") {
    const a = find(id);
    const o = p.own[id];
    if (!a || !o) return;
    const condFactor = Math.max(0.5, (o.condition ?? 100) / 100);
    const grossCents = Math.round(a.price * 100 * ECONOMY_CONFIG.vehicleResaleRatio * condFactor);
    const taxCents = Math.round(grossCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
    const netCents = grossCents - taxCents;
    pending = { op: "sellVehicle", ref: id };
    return dialog(
      "Dealership Trade-In · " + esc(a.name),
      row("Vehicle Condition", Math.round(o.condition ?? 100) + "%") +
        row("Dealership Gross Valuation", money(grossCents) + " BC") +
        row("Transaction Tax (2.5%)", "-" + money(taxCents) + " BC") +
        row("Net Payout to Wallet", `<strong class="num pos">+${money(netCents)} BC</strong>`) +
        button("Confirm Trade-In", "commit", "gold"),
    );
  }
  if (op === "claimFreePack") {
    if (await sync({ op: "claimFreePack" })) {
      toast(
        `Claimed ${FREE_EXEC_PACK.minutes}m Call + ${FREE_EXEC_PACK.sms} SMS (${FREE_EXEC_PACK.hours}h)!`,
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
        "Review",
      ),
    );
  }
  if (op === "contact" || op === "block") return sync({ op, to: id });
  if (op === "report")
    return dialog(
      "Report player",
      form(
        "report",
        '<input type="hidden" name="to" value="' +
          id +
          '">' +
          input("text", "Reason"),
        "Submit",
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
      `<p>Recent client, network, auth, and server diagnostics appear here.</p>` +
        (errorLog.length
          ? `<div class="errActions">${button(icon("Copy") + "Copy Report", "copyErrors", "ghostBtn")}${button(icon("Trash2") + "Clear Log", "clearErrors")}</div>` +
            `<div class="errList">${errorLog
              .map(
                (e) =>
                  `<div class="errItem"><div class="errMeta"><span class="errCode">${esc(e.code)}</span><span>${esc(e.source)} · ${date(e.time)}</span></div><strong>${esc(e.message)}</strong>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}</div>`,
              )
              .join("")}</div>`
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
            button("Switch to Existing Google Empire", "confirmGoogleSwitch", "gold") +
            button("Cancel", "close"),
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
          button("Confirm Conversion", "commit", "gold"),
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
          button("Send Transfer", "commit", "gold"),
      );
    }

    if (x.op === "simLoad") {
      const baseCents = x.qty * 100;
      const taxCents = Math.round(baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
      return dialog(
        "Confirm SIM Prepaid Load",
        row("SIM Number", p.sim?.id || "—") +
          row("Prepaid Load", `${money(baseCents)} WC`) +
          row("Purchase Tax (2.5%)", `${money(taxCents)} WC`) +
          row("Total Payable", `<strong class="num">${money(baseCents + taxCents)} WC</strong>`) +
          button("Confirm SIM Load", "commit", "gold"),
      );
    }

    if (x.op === "simTransfer") {
      const baseCents = x.qty * 100;
      const feeCents = Math.round(baseCents * ECONOMY_CONFIG.simTransferTaxRate);
      return dialog(
        "Confirm SIM Balance Transfer",
        row("Recipient SIM", esc(x.to)) +
          row("Transfer Amount", `${money(baseCents)} WC`) +
          row("SIM Transfer Fee (2.5%)", `${money(feeCents)} WC`) +
          row("Total Deducted from SIM", `<strong class="num">${money(baseCents + feeCents)} WC</strong>`) +
          button("Confirm SIM Transfer", "commit", "gold"),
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
        button("Confirm", "commit", "gold"),
    );
  }

  if (x.op === "customSim") {
    if (!p.sim || p.sim.type === "S0") {
      reportError("Basic SIM uses a random number only. Upgrade to Premium or Executive SIM first.", "Validation");
      return;
    }
    const simNumber = String(x.simNumber || "").trim();
    if (!/^\d{9}$/.test(simNumber)) {
      reportError("Enter an exact 9-digit SIM number", "Validation");
      return;
    }
    const baseCents = CUSTOM_SIM_FEE_WC * 100;
    const taxCents = Math.round(baseCents * ECONOMY_CONFIG.normalPurchaseTaxRate);
    pending = { op: "customSim", simNumber };
    return dialog(
      "Confirm Custom SIM Number",
      row("Current Number", `<span class="num">${esc(p.sim?.id || "—")}</span>`) +
        row("New 9-Digit Number", `<span class="num">${esc(simNumber)}</span>`) +
        row("Fee + Tax (2.5%)", `${money(baseCents)} + ${money(taxCents)} WC`) +
        button("Confirm Custom Number", "commit", "gold"),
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
      const u = pending?.op === "upgrade" && a ? upgrade(a, pending.level) : { price: a?.price || 0, c: a?.c || "BC" };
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
          button(icon("Nfc") + " Tap Terminal & Pay", "commit", "gold"),
      );
    }
  }, 1000);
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

document.onkeydown = (e) => {
  if (e.code === "Space" && !e.repeat) startHold(e);
  // Anti-cheat deterrence for DevTools inspection shortcuts
  const k = String(e.key || "").toUpperCase();
  const isDevShortcut =
    e.key === "F12" ||
    ((e.ctrlKey || e.metaKey) && e.shiftKey && ["I", "J", "C"].includes(k)) ||
    ((e.ctrlKey || e.metaKey) && k === "U");
  if (isDevShortcut) {
    e.preventDefault();
    toast("Security Notice: Developer inspection shortcuts are disabled during gameplay.", true);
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

// Background inactivity & return tracking (Phase 12)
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
          root.innerHTML =
            '<div class="start"><div class="splash"><h2>Loading your empire…</h2></div></div>';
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
