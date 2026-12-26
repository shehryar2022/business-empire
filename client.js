import {
  businesses,
  houses,
  vehicles,
  sims,
  packs,
  assets,
  upgrade,
  taxRate,
  CUSTOM_SIM_FEE_WC,
  FREE_EXEC_PACK,
} from "./catalog.js";
import {
  createIcons,
  House,
  Building2,
  ChartNoAxesCombined,
  Car,
  Files,
  User,
  LifeBuoy,
  Smartphone,
  Bell,
  Wallet,
  CardSim,
  Package,
  Contact,
  MessageCircle,
  Phone,
  Settings,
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
  Briefcase,
  ArrowLeftRight,
  Send,
  Plus,
  Eye,
  EyeOff,
  QrCode,
  CreditCard,
  Trophy,
  MapPin,
  Coins,
  Receipt,
  Power,
  Mail,
  Crown,
  AlertTriangle,
  RefreshCw,
  Copy,
  Trash2,
} from "lucide";
import * as voice from "./voice.js";
const icons = {
  House,
  Wallet,
  Briefcase,
  Building2,
  ChartNoAxesCombined,
  Car,
  Smartphone,
  Files,
  Trophy,
  User,
  LifeBuoy,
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
  MapPin,
  Coins,
  Receipt,
  Power,
  Mail,
  Crown,
  AlertTriangle,
  RefreshCw,
  Copy,
  Trash2,
};
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog"),
  APP_VERSION =
    typeof __APP_VERSION__ === "undefined" ? "3.1.0" : __APP_VERSION__,
  BUILD_ID = typeof __BUILD_ID__ === "undefined" ? "" : __BUILD_ID__,
  local =
    typeof __EMPIRE_ONLINE__ === "undefined"
      ? ["localhost", "127.0.0.1"].includes(location.hostname)
      : !__EMPIRE_ONLINE__;
const nav = [
    "HQ",
    "Businesses",
    "Properties",
    "Markets",
    "Showroom",
    "Mobile",
    "Ledger",
    "Profile",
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
const apps = [
    "Empire Pay",
    "SIM Market",
    "SIM Packages",
    "Contacts",
    "Messages",
    "Calls",
    "Leaderboard",
    "Settings",
    "Empire Tax",
  ],
  ai = [
    "Wallet",
    "CardSim",
    "Package",
    "Contact",
    "MessageCircle",
    "Phone",
    "Trophy",
    "Settings",
    "Receipt",
  ];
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
    (v / 100).toLocaleString("en-US", { maximumFractionDigits: 2 }),
  date = (t) => new Date(t).toLocaleString(),
  find = (id) => assets.find((a) => a.id === id);
const button = (label, act, cl = "") =>
  `<button class="${cl}" data-act="${act}">${label}</button>`;
const box = (title, body, extraClass = "") =>
  `<article class="${extraClass}"><h3>${title}</h3>${body}</article>`;
const blank = (t) => `<p class="empty">${t}</p>`;
const row = (l, r) =>
  `<div class="row"><span>${l}</span><strong>${r}</strong></div>`;
const input = (name, placeholder, type = "text") =>
  `<input required name="${name}" type="${type}" placeholder="${placeholder}" aria-label="${placeholder}" ${type === "number" ? 'min="1" step="1"' : 'maxlength="400"'}>`;
const form = (op, fields, label) =>
  `<form data-op="${op}">${fields}<button class="gold">${label}</button></form>`;
const logo = `<div class="brand"><div class="brandMark">${icon("Crown")}</div><div>BUSINESS<br>EMPIRE<small>BY DOWNFALL</small></div></div>`;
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
  filter = "",
  page = 0,
  chat = "",
  busy = false,
  pending,
  timer,
  hold,
  hideBalance = false,
  updateState = null,
  dismissedErrorId = "",
  errorLog = (() => {
    try {
      return JSON.parse(sessionStorage.empireErrors || "[]");
    } catch {
      return [];
    }
  })(),
  settings = JSON.parse(localStorage.prefs || "{}");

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
    if (!res.ok) throw Object.assign(Error("Version manifest unavailable"), { code: "ERR_UPDATE_CHECK" });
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
  root.innerHTML = `<section class="start"><div class="splash"><div class="crest">${logo}</div>
 <small>FOUNDERS EDITION · v${esc(APP_VERSION)}</small><h1>Business<br><i>Empire</i></h1>
 <div class="signature">BY DOWNFALL</div>
 <div class="choices">${signed ? button("Resume empire", "resume", "gold") + button("Switch account", "logout") : button(icon("Store") + "Continue as Guest", "guest", "gold") + button("Sign in with Google", "google")}</div>
 <p id="authNote" role="status" class="${isError ? "errorNote" : ""}">${esc(reason || (signed ? "Signed in · Reconnect to your world" : "Guest access stays separate from Google accounts."))}</p></div></section>`;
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
        ...(BUILD_ID ? { "X-Build-Id": BUILD_ID } : {}),
        ...(local
          ? localStorage.localSession
            ? { "X-Session-Id": localStorage.localSession }
            : {}
          : { Authorization: "Bearer " + (await auth.token()) }),
      },
      body: JSON.stringify({
        ...x,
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
    e.definite = res.status === 400;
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
    let mut = !["view", "login", "googleLogin", "logout"].includes(x.op);
    if (mut && quiet) x.id ??= crypto.randomUUID();
    if (mut && !quiet) {
      if (
        localStorage.retry &&
        JSON.parse(localStorage.retry).uid === p?.uid &&
        !x.id
      )
        throw Object.assign(Error("Resolve pending request in Profile"), {
          code: "ERR_PENDING_RETRY",
          source: "client",
          definite: false,
        });
      x.id ??= crypto.randomUUID();
      localStorage.retry = JSON.stringify({ uid: p.uid, x });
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
      (prev.directory.length !== d.directory.length &&
        !modal.open &&
        !$("form :focus")) ||
      (section === 5 &&
        [4, 5, 6].includes(app) &&
        !$("form :focus") &&
        !modal.open) ||
      (!modal.open &&
        !$("main :focus") &&
        (section === 3 || prev.total !== d.total))
    )
      render();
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
    if (!d) login(`[${e.code || "ERR"}] ${e.message}`, true);
    reportError(e, e.source || "Sync", `op: ${x.op}`);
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
function tycoonTier(worth) {
  const tiers = [
    { level: 1, title: "Street Starter", min: 0, next: 50000 },
    { level: 2, title: "Rising Founder", min: 50000, next: 250000 },
    { level: 3, title: "Venture Baron", min: 250000, next: 1000000 },
    { level: 4, title: "Metro Mogul", min: 1000000, next: 5000000 },
    { level: 5, title: "Empire Titan", min: 5000000, next: 10000000 },
  ];
  let cur = tiers[0];
  for (const t of tiers) {
    if (worth >= t.min) cur = t;
  }
  const span = Math.max(1, cur.next - cur.min);
  const pct =
    cur.level === 5
      ? 100
      : Math.max(4, Math.min(100, Math.round(((worth - cur.min) / span) * 100)));
  return { ...cur, pct };
}
function render() {
  if (updateState) return renderUpdateGate();
  let n = (i, cls = "") =>
    button(
      icon(ni[i]) + "<span>" + nav[i] + "</span>",
      "nav:" + i,
      (section === i ? "active " : "") + cls,
    );
  const activeErr = errorLog.length && errorLog[0].id !== dismissedErrorId ? errorLog[0] : null;
  const mask = (v) => (hideBalance ? "••••" : v);
  const tier = tycoonTier(d.worth || 0);
  const myPos = d.directory.findIndex((u) => u.uid === p.uid) + 1;
  const dueTax = (p.tax?.business || 0) + (p.tax?.property || 0) + (p.tax?.maintenance || 0);
  root.dataset.scene = section === 0 ? "dashboard" : "menu";
  root.innerHTML = `<div class="gameShell">
  <header class="gameHud">
    <button class="hudPlayer" data-act="nav:7" title="Founder Profile">
      <div class="hudLevelCrest">
        <span class="hudAvatar">${esc(p.name.slice(0, 2).toUpperCase())}</span>
        <b class="hudLvlTag num">L${tier.level}</b>
      </div>
      <div class="hudPlayerMeta">
        <div class="hudPlayerRow">
          <strong>${esc(p.name)}</strong>
          <span class="hudRankText">${tier.title}${myPos ? ` · #${myPos}` : ""}</span>
        </div>
        <div class="hudXpTrack" aria-label="Rank progress"><i style="width:${tier.pct}%"></i></div>
      </div>
    </button>
    <button class="hudResources" data-act="app:0" title="Open Empire Pay">
      <span class="resChip bc"><em>BC</em><b class="num">${mask(money(p.BC))}</b></span>
      <span class="resChip wc"><em>WC</em><b class="num">${mask(money(p.WC))}</b></span>
      <span class="resChip be"><em>BE</em><b class="num">${mask(money(p.BE))}</b></span>
      <span class="resChip vault"><em>BANK</em><b class="num">${mask(money(p.bank))}</b></span>
    </button>
    <div class="hudControls">
      ${button(icon("Wallet") + "<span>Pay</span>", "app:0", "gold hudPayBtn")}
      ${button(icon("Mail") + (d.unread ? `<em>${d.unread}</em>` : ""), "app:4", "iconBtn")}
      ${button(icon("Bell"), "alerts", "iconBtn")}
      ${errorLog.length ? button(icon("AlertTriangle") + `<em>${errorLog.length}</em>`, "errors", "iconBtn errBtn hasErrors") : ""}
      ${button(icon("Power"), "logout", "iconBtn")}
    </div>
  </header>
  <main class="gameStage">
    ${activeErr ? `<div class="errorBanner" role="alert"><div class="errBannerBody">${icon("AlertTriangle")}<div><span class="errCode">${esc(activeErr.code)}</span><strong>${esc(activeErr.message)}</strong><small>${esc(activeErr.source)} · ${date(activeErr.time)}</small></div></div><div class="errBannerActions">${button("Details", "errors", "ghostBtn")}${button("Dismiss", "dismissError", "linkBtn")}</div></div>` : ""}
    ${localStorage.retry ? button("Unresolved request · Review", "nav:7", "ghostBtn") : ""}
    ${[home, businessesView, propertiesView, market, garage, mobile, records, profileAndSupport][section]()}
  </main>
  <nav class="gameDock" aria-label="Game Navigation">
    <div class="dockDesktop">${nav.map((_, i) => n(i, i === 5 && (d.unread || dueTax) ? "hasDot" : "")).join("")}</div>
    <div class="dockMobile">${[0, 1, 2, 5].map((i) => n(i)).join("")}${button(icon("Menu") + "<span>More</span>", "more")}</div>
  </nav>
</div>`;
  paint();
  updateClock();
  if ($("#thread")) $("#thread").scrollTop = $("#thread").scrollHeight;
}
function liveNow() {
  return d ? d.t + Math.max(0, Date.now() - syncAt) : Date.now();
}
function accruedRent(a, o, now = liveNow()) {
  if (!a?.rent || !o?.tenant) return 0;
  const netPerShift = Math.max(0, Math.round((a.rent - a.cost) * 100));
  const elapsed = Math.max(0, now - (o.last || now));
  return Math.floor((Math.min(elapsed, 600000) * netPerShift) / 600000);
}
function totalAccruedRent(now = liveNow()) {
  if (!p) return 0;
  return owned(houses).reduce(
    (sum, a) => sum + accruedRent(a, p.own[a.id], now),
    0,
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
const owned = (arr) => arr.filter((a) => p.own[a.id]);
function home() {
  const ownBiz = owned(businesses);
  const ownProp = owned(houses);
  const ownVeh = owned(vehicles);
  const occupiedCount = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const readyRent = totalAccruedRent();
  const totalAssets = ownBiz.length + ownProp.length + ownVeh.length;
  const active = ownBiz.filter((a) => !p.own[a.id].paused);
  const first = active
    .map((a) => p.own[a.id].last + 600000)
    .sort((a, b) => a - b)[0];
  const next = businesses.find((v) => !p.own[v.id]);
  const primaryAction = !ownBiz.length
    ? "detail:B0"
    : !ownProp.length
      ? "nav:2"
      : next
        ? "detail:" + next.id
        : "nav:1";
  const tier = tycoonTier(d.worth || 0);
  const myPos = d.directory.findIndex((u) => u.uid === p.uid) + 1;
  const dueTax =
    (p.tax?.business || 0) + (p.tax?.property || 0) + (p.tax?.maintenance || 0);
  const wcEquiv = Math.round(d.worth / 4);
  const bizPerShift = active.reduce(
    (sum, a) => sum + Math.max(0, (a.gross - a.cost) * (1 + (p.own[a.id].level - 1) * 0.12)),
    0,
  );
  const rentPerShift = ownProp
    .filter((a) => p.own[a.id]?.tenant)
    .reduce((sum, a) => sum + Math.max(0, a.rent - a.cost), 0);
  const topQuote = (d.q || [])[0];
  const gameModes = [
    ["Businesses", `${ownBiz.length}/${businesses.length} Owned`, "Briefcase", "nav:1", "toneGold"],
    ["Properties", ownProp.length ? `${occupiedCount}/${ownProp.length} Leased` : `${houses.length} Listings`, "Building2", "nav:2", "toneMint"],
    ["Stock & Crypto", topQuote ? `${topQuote.id} · ${money(topQuote.quote)} ${topQuote.c}` : "Live Quotes", "ChartNoAxesCombined", "nav:3", "toneSky"],
    ["Vehicle Showroom", `${ownVeh.length}/${vehicles.length} Fleet`, "Car", "nav:4", "toneIndigo"],
    ["Empire Pay", `${money(p.BC + p.bank)} BC`, "Wallet", "app:0", "toneAmber"],
    ["Leaderboard", myPos ? `Rank #${myPos}` : "Founders Podium", "Trophy", "app:6", "toneCoral"],
    ["Empire Tax", dueTax ? `${money(dueTax)} BC Due` : "All Clear", "Receipt", "app:8", "toneRose"],
    ["Comms & Calls", d.unread ? `${d.unread} Unread` : "Messages & 5G", "MessageCircle", "app:4", "toneEmerald"],
  ];
  const bizList = ownBiz
    .slice(0, 4)
    .map((a) => {
      const o = p.own[a.id];
      return `<button class="miniRow" data-act="detail:${a.id}"><div><strong>${a.name}</strong><small>Level ${o.level} · ${o.paused ? "Paused" : o.end ? "Upgrading" : "Active"}</small></div><span class="num pos">${money(o.profit || 0)} BC</span></button>`;
    })
    .join("");
  const recentLogs = d.logs.slice(0, 3);
  return `<div class="tycoonArena">
    <section class="empireWorldCard">
      <div class="worldTop">
        <div>
          <span class="worldLevelKicker">LEVEL ${tier.level} · ${tier.title}</span>
          <h2>${esc(p.name)}’s Empire HQ</h2>
        </div>
        <div class="worldWorthBox">
          <small>EMPIRE NET WORTH</small>
          <strong class="num">${d.worth.toLocaleString()} <em>BC</em></strong>
          <span class="num">≈ ${wcEquiv.toLocaleString()} WC</span>
        </div>
      </div>
      <div class="worldProgress">
        <div class="worldProgressMeta">
          <span>Rank Progress</span>
          <span class="num">${tier.level === 5 ? "Max Rank Reached" : `${d.worth.toLocaleString()} / ${tier.next.toLocaleString()} BC`}</span>
        </div>
        <div class="worldXpBar"><i style="width:${tier.pct}%"></i></div>
      </div>
      <div class="worldPillars">
        <div class="pillarBox">
          <span>Shift Yield</span>
          <strong class="num pos">+${Math.round(bizPerShift + rentPerShift).toLocaleString()} BC/10m</strong>
        </div>
        <div class="pillarBox">
          <span>Next Payout</span>
          <strong class="num" ${first ? `id="countdown" data-seconds="${Math.max(0, Math.ceil((first - d.t) / 1000))}"` : ""}>${first ? "" : "Idle"}</strong>
        </div>
        <div class="pillarBox">
          <span>Total Assets</span>
          <strong class="num">${totalAssets} Owned</strong>
        </div>
      </div>
      <div class="heroActions">
        ${button((!ownBiz.length ? "Start First Business" : next ? "Expand: " + next.name : "Manage Businesses") + icon("ChevronRight"), primaryAction, "gold")}
        ${ownProp.length && occupiedCount ? button(icon("Coins") + `Collect Rent (+${money(readyRent)} BC)`, "collectRent:all", "ghostBtn") : button(icon("Smartphone") + "Open Mobile", "nav:5", "ghostBtn")}
        ${button(icon("TrendingUp") + "Shift Report", "reportSheet", "ghostBtn")}
      </div>
    </section>
    <div class="tycoonOpsCol">
      ${
        ownProp.length
          ? `<article class="vaultPulseCard">
              <div class="panelHead"><h3>${icon("Coins")} Rent Vault</h3>${button("Manage", "propTab:1", "linkBtn")}</div>
              <div class="vaultReadout">
                <div><span>Ready to Collect</span><strong class="num pos" data-rent="all">+${money(readyRent)} BC</strong></div>
                <div><span>Leased</span><strong class="num">${occupiedCount} / ${ownProp.length}</strong></div>
              </div>
              ${occupiedCount ? button(icon("Coins") + "Collect All Rent", "collectRent:all", "gold") : button(icon("User") + "Lease Property", "propTab:1", "gold")}
            </article>`
          : `<article class="vaultPulseCard">
              <div class="panelHead"><h3>${icon("Briefcase")} Next Empire Goal</h3>${button("Catalog", "nav:1", "linkBtn")}</div>
              <p>${!ownBiz.length ? "Launch your first business to unlock 10-minute payouts and WC earnings." : "Acquire your first property to start accruing live rent every second."}</p>
              ${button(!ownBiz.length ? "Buy Street Food Cart (B0)" : "Browse Properties", !ownBiz.length ? "detail:B0" : "nav:2", "gold")}
            </article>`
      }
      <article class="glassPanel">
        <div class="panelHead"><h3>${icon("Briefcase")} Active Businesses</h3>${button("All", "bizTab:1", "linkBtn")}</div>
        ${ownBiz.length ? `<div class="miniList">${bizList}</div>` : blank("No businesses running yet.")}
      </article>
      <article class="glassPanel">
        <div class="panelHead"><h3>${icon("Files")} Recent Activity</h3>${button("Ledger", "nav:6", "linkBtn")}</div>
        <div class="miniList">${recentLogs.length ? recentLogs.map((l) => `<button class="miniRow" data-act="receipt:${l.id}"><div><strong>${esc(l.label)}</strong><small>${date(l.t)}</small></div><span class="num ${l.delta > 0 ? "pos" : l.delta < 0 ? "neg" : ""}">${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}</span></button>`).join("") : blank("No transactions yet.")}</div>
      </article>
    </div>
  </div>
  <section class="tycoonModeSection">
    <div class="panelHead"><h3>${icon("Crown")} Empire Zones</h3><span class="zoneSub">${totalAssets} Assets Active · Select a zone</span></div>
    <div class="tycoonModeGrid">
      ${gameModes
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
    `<small>NET PER STATEMENT · BC BEFORE SPLIT</small>` +
      chart(d.trend.map((l) => l.gross - l.expense)) +
      d.trend
        .slice(-3)
        .reverse()
        .map((l) =>
          row(find(l.ref).name, Math.round((l.gross - l.expense) * 100) / 100),
        )
        .join(""),
  )}
 ${box("Quick access", button(icon("Landmark") + " Trade assets", "nav:3") + button(icon("Wallet") + " Open Empire Pay", "app:0") + button(icon("Files") + " View records", "nav:6"))}</div>
 ${box("Recent activity", history(d.logs.slice(0, 4)))}${button("What’s new " + icon("ChevronRight"), "nav:7")}`;
}
const tabs = (labels) =>
  '<div class="tabs">' +
  labels
    .map((l, i) => button(l, "tab:" + i, i === tab ? "active" : ""))
    .join("") +
  "</div>";
function studioArtwork(a) {
  const id = a.id || "";
  const palettes = {
    V19: ["#0d1b36", "#1d4ed8", "#ef4444", "Civic RS"],
    V20: ["#0e1e36", "#334155", "#f5c35e", "Sonata 2.5"],
    V21: ["#0c1d2e", "#0f766e", "#e2e8f0", "Fortuner 4x4"],
    V22: ["#081c15", "#15803d", "#4ade80", "Ninja ZX-6R"],
    V23: ["#220a10", "#b91c1c", "#fca5a5", "Panigale V4"],
    P10: ["#0c1e34", "#0284c7", "#f5c35e", "Logistics Hub"],
    P11: ["#0d1b38", "#4338ca", "#7dd3fc", "Tech Park"],
    P12: ["#0b221a", "#15803d", "#fcd34d", "Orchard Estate"],
    P14: ["#1b1536", "#7c3aed", "#fbbf24", "Retail Arcade"],
    P15: ["#0f172a", "#d97706", "#fef08a", "Crown Sky"],
    B10: ["#092229", "#0ea5e9", "#6ee7b7", "Clinic & Rx"],
    B11: ["#131c36", "#2563eb", "#f5c35e", "Showroom"],
    B12: ["#1f152e", "#9333ea", "#fde68a", "Boutique Hotel"],
    B13: ["#1e1b2e", "#475569", "#fb923c", "Textile Works"],
    B14: ["#0a1e2e", "#0284c7", "#facc15", "Solar Grid"],
    B15: ["#0b1a38", "#1d4ed8", "#5eead4", "FinTech Hub"],
    B17: ["#070b1e", "#312e81", "#f5c35e", "Aerospace"],
  };
  const [bg, mid, accent, badge] = palettes[id] || [
    "#0f203f",
    "#1e3a6d",
    "#f5c35e",
    a.category || a.kind,
  ];
  const isBike = id === "V22" || id === "V23";
  const isSuv = id === "V21";
  const isSim = a.kind === "SIM" || a.kind === "Package";
  let shape = "";
  if (a.kind === "Vehicle") {
    shape = isBike
      ? `<ellipse cx="200" cy="212" rx="125" ry="12" fill="rgba(0,0,0,0.55)"/><circle cx="122" cy="184" r="30" fill="none" stroke="${accent}" stroke-width="7"/><circle cx="122" cy="184" r="10" fill="#cbd5e1"/><circle cx="278" cy="184" r="30" fill="none" stroke="${accent}" stroke-width="7"/><circle cx="278" cy="184" r="10" fill="#cbd5e1"/><path d="M120 182 L162 135 L220 128 L268 152 L286 180 L236 180 L204 152 L162 178 Z" fill="url(#vehBody)" stroke="rgba(255,255,255,0.4)" stroke-width="2"/><path d="M215 128 L242 110 L264 134" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>`
      : isSuv
        ? `<ellipse cx="200" cy="214" rx="145" ry="13" fill="rgba(0,0,0,0.55)"/><path d="M68 176 L76 140 L122 106 L256 104 L308 134 L334 148 L334 182 L68 182 Z" fill="url(#vehBody)" stroke="rgba(255,255,255,0.38)" stroke-width="2"/><path d="M128 112 L248 112 L286 136 L114 136 Z" fill="rgba(186,230,253,0.28)"/><circle cx="122" cy="184" r="24" fill="#090f1d" stroke="${accent}" stroke-width="5"/><circle cx="122" cy="184" r="10" fill="#94a3b8"/><circle cx="282" cy="184" r="24" fill="#090f1d" stroke="${accent}" stroke-width="5"/><circle cx="282" cy="184" r="10" fill="#94a3b8"/><rect x="314" y="150" width="18" height="8" rx="3" fill="${accent}"/>`
        : `<ellipse cx="200" cy="214" rx="145" ry="12" fill="rgba(0,0,0,0.55)"/><path d="M58 178 L72 152 L124 118 L248 118 L314 148 L342 158 L342 182 L58 182 Z" fill="url(#vehBody)" stroke="rgba(255,255,255,0.38)" stroke-width="2"/><path d="M128 124 L240 124 L286 148 L106 148 Z" fill="rgba(186,230,253,0.28)"/><circle cx="118" cy="184" r="22" fill="#090f1d" stroke="${accent}" stroke-width="5"/><circle cx="118" cy="184" r="9" fill="#94a3b8"/><circle cx="286" cy="184" r="22" fill="#090f1d" stroke="${accent}" stroke-width="5"/><circle cx="286" cy="184" r="9" fill="#94a3b8"/><rect x="320" y="156" width="20" height="6" rx="3" fill="${accent}"/>`;
  } else if (a.kind === "Property") {
    shape = `<rect x="40" y="210" width="320" height="6" rx="3" fill="rgba(255,255,255,0.12)"/><rect x="86" y="72" width="110" height="140" rx="8" fill="url(#vehBody)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/><rect x="206" y="102" width="108" height="110" rx="8" fill="rgba(15,28,54,0.85)" stroke="${accent}" stroke-width="2"/><g fill="${accent}" opacity="0.82"><rect x="104" y="92" width="22" height="18" rx="3"/><rect x="148" y="92" width="22" height="18" rx="3"/><rect x="104" y="124" width="22" height="18" rx="3"/><rect x="148" y="124" width="22" height="18" rx="3"/><rect x="104" y="156" width="22" height="18" rx="3"/><rect x="148" y="156" width="22" height="18" rx="3"/><rect x="224" y="122" width="72" height="14" rx="3"/><rect x="224" y="148" width="72" height="14" rx="3"/></g><path d="M126 212 V186 H154 V212" fill="rgba(255,255,255,0.22)"/>`;
  } else if (isSim) {
    shape = `<rect x="132" y="54" width="136" height="154" rx="18" fill="url(#vehBody)" stroke="${accent}" stroke-width="3"/><polygon points="222,54 268,96 268,54" fill="${bg}"/><rect x="160" y="108" width="80" height="62" rx="10" fill="${accent}" opacity="0.9"/><path d="M160 128 H240 M160 148 H240 M188 108 V170 M212 108 V170" stroke="${bg}" stroke-width="2.5"/>`;
  } else {
    shape = `<rect x="44" y="210" width="312" height="6" rx="3" fill="rgba(255,255,255,0.12)"/><rect x="78" y="84" width="244" height="126" rx="12" fill="url(#vehBody)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/><rect x="102" y="108" width="56" height="44" rx="6" fill="rgba(255,255,255,0.16)" stroke="${accent}" stroke-width="1.5"/><rect x="172" y="108" width="56" height="44" rx="6" fill="rgba(255,255,255,0.16)" stroke="${accent}" stroke-width="1.5"/><rect x="242" y="108" width="56" height="44" rx="6" fill="rgba(255,255,255,0.16)" stroke="${accent}" stroke-width="1.5"/><rect x="165" y="168" width="70" height="42" rx="4" fill="${accent}" opacity="0.88"/>`;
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
      <circle cx="315" cy="48" r="78" fill="${accent}" opacity="0.09"/>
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
function catalog(arr, propertyActions = false) {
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
                  (o.paused ? " · Paused" : o.end ? " · Upgrading" : " · Open")
                : a.rent
                  ? o.tenant
                    ? "Occupied · " + o.tenant
                    : "Vacant · Ready to lease"
                  : "Registered"
              : a.driver
                ? `+${Math.max(0, a.gross - a.cost)} BC/10m · ${a.share}% WC · ${a.driver}`
                : a.rent
                  ? `+${Math.max(0, a.rent - a.cost)} BC/10m · ${a.area}`
                  : a.minutes
                    ? a.minutes + " minutes · " + a.days + "d"
                    : a.desc || a.status || a.kind;
          if (propertyActions && o && a.rent) {
            const netRate = (a.rent - a.cost).toFixed(2);
            const ready = accruedRent(a, o);
            return `<article class="tile tileCard">
              <div class="tileTap" data-act="detail:${a.id}">${art(a)}<div>
                <small>${a.category || a.kind} · ${a.id}</small>
                <h3>${a.name}</h3>
                <p>${status} · +${netRate} BC/10m</p>
                <div class="row"><span>${o.tenant ? "Rent Ready" : "Status"}</span><strong class="num ${o.tenant ? "pos" : ""}" ${o.tenant ? `data-rent="${a.id}"` : ""}>${o.tenant ? "+" + money(ready) + " BC" : "Vacant"}</strong></div>
              </div></div>
              <div class="tileActions">
                ${o.tenant ? button(icon("Coins") + "Collect Rent", "collectRent:" + a.id, "gold") : button(icon("User") + "Find Tenant", "lease:" + a.id, "gold")}
                ${button("Manage", "detail:" + a.id, "ghostBtn")}
              </div>
            </article>`;
          }
          const simInstalled = a.kind === "SIM" && p.sim?.type === a.id;
          const simHigher =
            a.kind === "SIM" &&
            p.sim &&
            Number(p.sim.type.slice(1)) > Number(a.id.slice(1));
          const priceLabel = o
            ? "Owned"
            : simInstalled
              ? "Active · " + p.sim.id
              : simHigher
                ? "Lower tier"
                : a.price.toLocaleString() + " " + (a.c || "BC");
          return `<button class="tile ${o ? "ownedTile" : ""}" data-act="detail:${a.id}">${art(a)}<div><small>${a.category || a.kind} · ${a.id}${o ? " · OWNED" : ""}</small><h3>${a.name}</h3><p>${status}</p>${row(priceLabel, icon("ArrowUpRight"))}</div></button>`;
        })
        .join("") || blank("No assets here yet.")
    }</div>`
  );
}
function businessesView() {
  const ownBiz = owned(businesses);
  const operating = ownBiz.filter((a) => !p.own[a.id]?.paused).length;
  const upgrading = ownBiz.filter((a) => p.own[a.id]?.end).length;
  const totalProfit = ownBiz.reduce(
    (sum, a) => sum + (p.own[a.id]?.profit || 0),
    0,
  );
  const summary =
    tab === 1 && ownBiz.length
      ? `<article class="rentBar">
        <div class="rentBarInfo">
          <small>${icon("Briefcase")} BUSINESS OPERATIONS</small>
          <div class="rentBarStats">
            <div><span>Operating</span><strong class="num">${operating} / ${ownBiz.length}</strong></div>
            <div><span>Upgrading</span><strong class="num">${upgrading}</strong></div>
            <div><span>Lifetime Net</span><strong class="num pos">${money(totalProfit)} BC</strong></div>
          </div>
        </div>
        <div class="rentBarActions">
          ${button("Shift Report", "reportSheet", "ghostBtn")}
          ${button(icon("Receipt") + "Empire Tax", "app:8", "ghostBtn")}
        </div>
      </article>`
      : "";
  return (
    `<div class="sectionBar">${tabs(["Business Market · " + businesses.length, "My Businesses · " + ownBiz.length])}</div>` +
    summary +
    catalog([businesses, ownBiz][tab])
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
        <small>${icon("Building2")} RENT MANAGEMENT</small>
        <div class="rentBarStats">
          <div><span>Ready Rent</span><strong class="num pos" data-rent="all">+${money(ready)} BC</strong></div>
          <div><span>Occupied</span><strong class="num">${occupied} / ${ownProp.length}</strong></div>
          <div><span>Vacant</span><strong class="num">${vacant}</strong></div>
        </div>
      </div>
      <div class="rentBarActions">
        ${occupied ? button(icon("Coins") + "Collect All Rent", "collectRent:all", "gold") : ""}
        ${button(icon("Receipt") + "Empire Tax", "app:8", "ghostBtn")}
        ${tab === 0 ? button("Manage Owned (" + ownProp.length + ")", "tab:1", "ghostBtn") : ""}
      </div>
    </article>`
    : "";
  return (
    tabs(["Property Market · " + houses.length, "My Properties · " + ownProp.length]) +
    rentSummary +
    catalog([houses, ownProp][tab], tab === 1)
  );
}
function garage() {
  const list = tab ? owned(vehicles) : vehicles;
  const chosen = list.filter((a) => !filter || a.category === filter);
  const a = chosen.find((a) => a.id === featured) || chosen[0];
  if (a) featured = a.id;
  const filters = [...new Set(list.map((a) => a.category))];
  const top = `<div class="garageTop">${tabs(["Dealership · " + vehicles.length, "Garage · " + owned(vehicles).length])}
 <select id="filter" aria-label="Vehicle type"><option value="">All vehicles</option>${filters.map((c) => `<option ${filter === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>`;
  if (!a)
    return (
      top +
      box("Your garage is empty", button("Explore showroom", "tab:0", "gold"))
    );
  return (
    top +
    `<div class="showcase">
 <div class="model">${art(a)}${chosen.length > 1 ? button("‹", "cycle:-1", "previous") + button("›", "cycle:1", "next") : ""}</div>
 <div class="spec"><small>${a.category} &nbsp; / &nbsp; ${String(chosen.indexOf(a) + 1).padStart(2, "0")} OF ${chosen.length}</small>
 <h2>${a.name}</h2><p>${a.desc} &nbsp; · &nbsp; ${p.own[a.id] ? "Registered" : a.status}</p>
 ${button((p.own[a.id] ? "Open registration" : a.price.toLocaleString() + " BC · Inspect") + icon("ChevronRight"), "detail:" + a.id, "gold")}
 </div></div><div class="fleet">${chosen.map((v) => `<button class="vehicle ${v.id === a.id ? "selected" : ""}" data-act="showcase:${v.id}">${art(v)}<span>${v.name}</span><b class="num">${p.own[v.id] ? "Registered" : v.price.toLocaleString() + " BC"}</b></button>`).join("")}</div><p>Model illustrations · Details may vary by trim.</p>`
  );
}
function detail(id) {
  let a = find(id),
    o = p.own[id],
    u = o && upgrade(a, o.level);
  const readyRent = a?.rent && o ? accruedRent(a, o) : 0;
  const upgradeMinsLeft =
    o?.end && o.end > d.t ? Math.ceil((o.end - d.t) / 60000) : 0;
  const cur = a.c || "BC";
  const isSim = a.kind === "SIM";
  const ownedSimTier = isSim && p.sim ? Number(p.sim.type.slice(1)) : -1;
  const thisSimTier = isSim ? Number(id.slice(1)) : -1;
  dialog(
    a.name,
    art(a) +
      row(a.category || a.kind, id) +
      (a.kind === "Vehicle"
        ? "<p>Illustration · Exact trim unverified</p>"
        : "") +
      row("Purchase price", a.price.toLocaleString() + " " + cur) +
      (a.driver
        ? row("Demand driver", a.driver) +
          row(
            "Base sales / costs per 10 min",
            a.gross + " / " + a.cost + " BC",
          ) +
          row("WC share of positive net", a.share + "%") +
          "<p>Variable demand and shutdowns can cause losses. Auto-settles up to 24 hours on return.</p>"
        : a.rent
          ? row(a.area, a.size) +
            row("Rent / upkeep per 10 min", a.rent + " / " + a.cost + " BC") +
            row("WC share from rent profit", (a.share || 10) + "% WC") +
            row(
              "Tax / Maintenance (10m)",
              money(taxRate(a).property) +
                " / " +
                money(taxRate(a).maintenance) +
                " BC",
            ) +
            "<p>Occupied properties earn BC + WC every 10-minute shift or whenever you tap Collect Rent.</p>"
          : "") +
      (a.desc ? "<p>" + a.desc + (a.status ? " · " + a.status : "") + "</p>" : "") +
      (a.minutes ? row("Shared minutes", a.minutes) : "") +
      (isSim && p.sim?.type === id
        ? row("Installed SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) +
          row("9-Digit Owner UID", `<span class="num">${esc(myId())}</span>`) +
          button("Open SIM Market & Custom Number", "app:1", "gold")
        : isSim && ownedSimTier > thisSimTier
          ? row("Current SIM", esc(find(p.sim.type).name)) +
            "<p>You already own a higher SIM tier.</p>"
          : o
            ? row("Owned since", date(o.t)) +
              button("Ownership document", "receipt:" + o.receipt) +
              (a.driver || a.rent
                ? row("Lifetime net", money(o.profit || 0) + " BC") +
                  row("Outstanding costs", money(o.arrears || 0) + " BC") +
                  (a.rent ? row("House condition", Math.round(o.condition ?? 100) + "%") : "")
                : "") +
              (a.driver
                ? row("Level", o.level) +
                  button(o.paused ? "Resume" : "Pause", "pause:" + id) +
                  (o.end
                    ? row(
                        "Upgrading",
                        (upgradeMinsLeft ? upgradeMinsLeft + " min left · " : "") +
                          date(o.end),
                      )
                    : o.level < 10
                      ? button(
                          "Upgrade · " +
                            u.minutes +
                            " min · " +
                            u.price +
                            " " +
                            u.c,
                          "upgrade:" + id,
                          "gold",
                        )
                      : "Max level")
                : a.rent
                  ? row("Tenant", o.tenant || "Vacant") +
                    (o.tenant
                      ? row(
                          "Accrued Rent Ready",
                          `<span data-rent="${id}" class="num pos">+${money(readyRent)} BC</span>`,
                        ) + button(icon("Coins") + "Collect Rent", "collectRent:" + id, "gold")
                      : button(icon("User") + "Find Tenant", "lease:" + id, "gold"))
                  : row("Registration", "BE-" + o.receipt.slice(-8))) +
              history(d.byAsset[id] || [])
            : button("Review agreement", "buy:" + id, "gold")),
  );
}
function checkout(op, ref) {
  let a = find(ref),
    level = p.own[ref]?.level,
    u = op === "upgrade" ? upgrade(a, level) : { price: a.price, c: a.c || "BC" };
  pending = { op, ref, level };
  const simCustomInput =
    op === "buy" && a.kind === "SIM"
      ? ref === "S0"
        ? row("SIM Number", "Random 9-digit number (auto-assigned)")
        : `<div class="simCustomBox"><small>9-DIGIT SIM NUMBER (OPTIONAL CUSTOMIZATION)</small><input id="checkoutSimNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Leave blank for random 9-digit number"><p>Blank = free random 9-digit SIM number. Custom 9-digit number adds +${CUSTOM_SIM_FEE_WC} WC.</p></div>`
      : "";
  dialog(
    a.kind === "Property" ? "Property papers" : "Purchase agreement",
    row(a.name, ref) +
      row("Holder", esc(p.name) + " · " + esc(myId())) +
      row("Fee", "0") +
      row("Total", u.price.toLocaleString() + " " + u.c) +
      simCustomInput +
      "<p>In-game agreement only. Hold for one second to sign. No biometric data collected.</p>" +
      button(icon("Fingerprint") + " Hold to sign", "hold", "gold"),
  );
}
function history(logs) {
  return (
    logs
      .map((l) =>
        button(
          `<span>${esc(l.label)}<p>${date(l.t)}</p></span><strong class="num ${l.delta > 0 ? "pos" : l.delta < 0 ? "neg" : ""}">${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}</strong>`,
          "receipt:" + l.id,
          "entry",
        ),
      )
      .join("") || blank("No entries yet.")
  );
}
function receipt(id) {
  let l =
    d.logs.find((v) => v.id === id) ||
    d.documents?.find((v) => v.id === id) ||
    d.purchases.find((v) => v.id === id) ||
    Object.values(d.byAsset)
      .flat()
      .find((v) => v.id === id);
  if (!l) return toast("Open the original page in My Records");
  let a = find(l.ref);
  dialog(
    a && p.own[l.ref]?.receipt === id
      ? a.kind === "Vehicle"
        ? "Vehicle registration"
        : a.kind + " deed"
      : "Receipt",
    row("Settled", date(l.t)) +
      row("ID", l.id) +
      row("Holder", myId()) +
      row("Item", esc(l.label)) +
      row("Reference", l.ref || l.id) +
      row("Amount before fee", money(l.delta + l.fee) + " " + l.c) +
      row("Fee", money(l.fee)) +
      row("Total change", money(l.delta) + " " + l.c) +
      (a?.kind === "Vehicle" ? row("Plate", "BE-" + id.slice(-8)) : "") +
      (l.shifts
        ? row("Gross / costs", l.gross + " / " + l.expense) +
          row("Occupied shifts", l.occupied) +
          esc(l.changes)
        : "") +
      (l.quantity ? row("Unit price", money(l.unit)) : ""),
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
  return (
    tabs(["All receipts", "Documents", "Purchases"]) +
    box(
      ["Transactions", "Signed agreements & deeds", "Purchase history"][tab],
      tab === 0 ? ledger() : history(tab === 1 ? d.documents : d.purchases),
    )
  );
}
function market() {
  return (
    tabs(["Stocks · WC", "Crypto · BC", "Portfolio"]) +
    '<p>Shared minute quotes · 1.25% each trade · Fictional markets</p><div class="grid">' +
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
            button("Buy", "Buy:" + a.id, "gold") +
            (h.qty ? button("Sell", "Sell:" + a.id) : ""),
        );
      })
      .join("") || blank("No positions yet.")) +
    "</div>"
  );
}
function leaderboard() {
  const top3 = d.directory.slice(0, 3);
  const rest = d.directory.slice(3);
  const podiumOrder = [
    top3[1] ? { u: top3[1], rank: 2, cls: "silver" } : null,
    top3[0] ? { u: top3[0], rank: 1, cls: "gold" } : null,
    top3[2] ? { u: top3[2], rank: 3, cls: "bronze" } : null,
  ].filter(Boolean);
  return `<div class="leaderStage">
    <div class="leaderHero">
      <div class="leaderHeroTop">
        <div>
          <small>LIVE GLOBAL RANKINGS</small>
          <h3>Founders Leaderboard</h3>
        </div>
        <span class="leaderCount num">${d.directory.length} Founders</span>
      </div>
      ${
        podiumOrder.length
          ? `<div class="podiumGrid">${podiumOrder
              .map(
                ({ u, rank, cls }) => `<div class="podiumCol ${cls}">
                  <div class="podiumAvatar">${rank === 1 ? `<span class="podiumCrown">${icon("Crown")}</span>` : ""}${esc(u.name.slice(0, 2).toUpperCase())}</div>
                  <strong class="podiumName">${esc(u.name)}${u.uid === p.uid ? " (You)" : ""}</strong>
                  <span class="podiumScore num">${u.count} assets</span>
                  <div class="podiumBlock"><span>${rank}</span></div>
                </div>`,
              )
              .join("")}</div>`
          : ""
      }
    </div>
    <div class="leaderCardList">
      ${
        rest.length
          ? rest
              .map(
                (u, idx) =>
                  `<div class="leaderRow ${u.uid === p.uid ? "meRow" : ""}"><span class="rankNum num">${idx + 4}</span><div class="leaderAvatarSmall">${esc(u.name.slice(0, 2).toUpperCase())}</div><div class="leaderMeta"><strong>${esc(u.name)}${u.uid === p.uid ? " (You)" : ""}</strong><small>ID ${esc(dirId(u))}${u.simId ? " · SIM " + esc(u.simId) : ""}</small></div><span class="leaderAssets num">${u.count} assets</span>${u.uid !== p.uid ? button("Chat", "chat:" + u.uid, "ghostBtn") : ""}</div>`,
              )
              .join("")
          : d.directory.length <= 3
            ? blank("Top podium rankings shown above.")
            : blank("No founders ranked yet.")
      }
    </div>
  </div>`;
}
function profileAndSupport() {
  let retry = JSON.parse(localStorage.retry || "null");
  return (
    `<div class="split">` +
    box(
      esc(p.name),
      row(
        "Account",
        local
          ? d.account?.email
            ? esc(d.account.email) + " (Google)"
            : "Guest"
          : esc(user?.email || "Guest"),
      ) +
        row("UID (9-Digit)", `<span class="num">${esc(myId())}</span> ` + button("Copy", "copyVal:" + myId(), "linkBtn")) +
        row(
          "SIM Number",
          p.sim
            ? `<span class="num">${esc(p.sim.id)}</span> ` + button("Copy", "copyVal:" + p.sim.id, "linkBtn")
            : "No SIM installed",
        ) +
        row("Net worth", d.worth.toLocaleString() + " BC equivalent") +
        row("Assets", Object.keys(p.own).length) +
        row(
          "Achievements",
          [
            owned(businesses).length ? "Founder" : "",
            owned(houses).length ? "Landlord" : "",
            owned(vehicles).length ? "Collector" : "",
          ]
            .filter(Boolean)
            .join(" · ") || "Buy your first asset",
        ) +
        form("name", input("text", "New display name"), "Rename") +
        row("App Version", "v" + esc(APP_VERSION) + (BUILD_ID ? " · " + esc(BUILD_ID.slice(-6)) : "")) +
        button(icon("RefreshCw") + "Check for Updates", "checkUpdate") +
        button(icon("AlertTriangle") + "Error Log (" + errorLog.length + ")", "errors") +
        button("Sign out", "logout") +
        (retry?.uid === p.uid ? button("Retry " + retry.x.op, "retry") : ""),
    ) +
    box(
      "Contact Support & Guide",
      `<p>Grow across ${businesses.length} businesses, ${houses.length} properties, ${vehicles.length} vehicles, and ${d.q.length} market listings. Shifts settle every 10 minutes. Manage all currencies, messages, calls, and leaderboard inside Mobile.</p>` +
        form(
          "support",
          '<select name="subject"><option>Bug report</option><option>Account assistance</option><option>Support request</option></select>' +
            input("text", "Describe the issue"),
          "File ticket",
        ),
    ) +
    `</div>` +
    box(
      "Issue History",
      Object.values(p.tickets)
        .map((v) => row(esc(v.subject), esc(v.text)))
        .join("") || blank("No tickets"),
    )
  );
}
function preferences() {
  return box(
    "Phone & App Settings",
    ["sound", "notifications", "motion", "compact"]
      .map((k) =>
        button(k + " · " + (settings[k] !== false ? "On" : "Off"), "pref:" + k),
      )
      .join("") + "<p>Language · English only. Music unavailable.</p>",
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
function pay() {
  const mask = (v) => (hideBalance ? "••••••" : v);
  const actions = [
    ["Money Transfer", "Send", "wallet:transfer", "jcRed"],
    ["Bank Deposit", "Landmark", "wallet:deposit", "jcGold"],
    ["Withdraw", "Wallet", "wallet:withdraw", "jcBlue"],
    ["FX Exchange", "ArrowLeftRight", "wallet:exchange", "jcEmerald"],
    ["SIM Packages", "CardSim", "app:2", "jcAmber"],
    ["Empire Card", "CreditCard", "empireCard", "jcSlate"],
    ["Receive QR", "QrCode", "receiveQR", "jcSlate"],
    ["Empire Tax", "Receipt", "app:8", "jcSlate"],
  ];
  return `<div class="jazzShell">
    <div class="jazzWallet">
      <div class="jazzTop">
        <div>
          <span class="jazzBrand">EMPIRE PAY</span>
          <small>${esc(p.name)} · ID ${esc(myId())}</small>
        </div>
        ${button(icon(hideBalance ? "EyeOff" : "Eye") + (hideBalance ? "Show" : "Hide"), "toggleMask", "maskBtn")}
      </div>
      <div class="jazzCurrencyGrid">
        <div class="curTile primary"><small>Black Cash (BC)</small><strong class="num">${mask(money(p.BC) + " BC")}</strong></div>
        <div class="curTile"><small>White Cash (WC)</small><strong class="num">${mask(money(p.WC) + " WC")}</strong></div>
        <div class="curTile"><small>BE Currency</small><strong class="num">${mask(money(p.BE) + " BE")}</strong></div>
        <div class="curTile"><small>Bank Deposited (BC)</small><strong class="num">${mask(money(p.bank) + " BC")}</strong></div>
      </div>
    </div>
    <div class="jazzGrid">
      ${actions.map(([label, ic, act, tone]) => button(`<span class="jazzIcon ${tone}">${icon(ic)}</span><span>${label}</span>`, act, "jazzTile")).join("")}
    </div>
  </div>
  <article class="bankPanel">
    <div class="bankInfo">
      <small>${icon("Landmark")} PERSONAL BANK VAULT</small>
      <div class="bankStats">
        <div><span>Deposited Balance</span><strong class="num">${mask(money(p.bank) + " BC")}</strong></div>
        <div><span>Available Wallet BC</span><strong class="num">${mask(money(p.BC) + " BC")}</strong></div>
      </div>
    </div>
    <div class="bankActions">
      ${button("Deposit to Bank", "wallet:deposit", "gold")}
      ${button("Withdraw", "wallet:withdraw", "ghostBtn")}
    </div>
  </article>
  ${box("Recent Transactions", ledger())}`;
}
function wallet(op) {
  let transfer = op === "transfer";
  if (transfer && !others().length)
    return dialog("Transfer", blank("No other players yet."));
  dialog(
    op === "deposit"
      ? "Bank Deposit"
      : op === "withdraw"
        ? "Bank Withdraw"
        : op,
    row("Deposited in Bank", money(p.bank) + " BC") +
      row("Wallet BC", money(p.BC) + " BC") +
      form(
        op,
        (transfer
          ? '<select name="to">' +
            others()
              .map(
                (u) =>
                  `<option value="${dirId(u)}">${esc(u.name)} · ID ${dirId(u)}${u.simId ? " · SIM " + u.simId : ""}</option>`,
              )
              .join("") +
            '</select><input name="toManual" type="text" inputmode="numeric" pattern="\\d{9}" maxlength="9" placeholder="Or enter 9-digit UID / SIM number (optional)" aria-label="9-digit UID or SIM number"><select name="c"><option>BC</option><option>WC</option></select><p>Operating income limit · ' +
            money(p.earned) +
            " BC equivalent.</p>"
          : op === "exchange"
            ? "<p>100 BC → 24.50 WC after 2% tax. Daily cap 500,000 BC. Multiples of 100 only.</p>"
            : op === "deposit"
              ? "<p>Move Black Cash (BC) from your wallet into your Personal Bank Vault.</p>"
              : "<p>Withdraw deposited Black Cash (BC) back to your wallet.</p>") +
          input("qty", "Amount (BC)", "number"),
        "Review",
      ),
  );
}
function contacts() {
  return (
    input("search", "Search by name, 9-digit ID, or SIM number") +
    others()
      .map(
        (u) =>
          `<article data-person="${esc(u.name)} ${u.uid} ${dirId(u)} ${u.simId || ""}"><h3>${esc(u.name)}</h3><p>ID: ${esc(dirId(u))}${u.simId ? " · SIM: " + esc(u.simId) : ""}</p>${p.contacts[u.uid] ? "Saved " : button("Save", "contact:" + u.uid)}${button("Chat", "chat:" + u.uid)}${button("Call", "dial:" + u.uid)}${button(p.blocked[u.uid] ? "Unblock" : "Block", "block:" + u.uid)}${button("Report", "report:" + u.uid)}</article>`,
      )
      .join("") +
    (others().length ? "" : blank("No other players yet."))
  );
}
function messages() {
  if (!chat)
    return (
      others()
        .map((u) =>
          button(
            esc(u.name) +
              " · ID " +
              esc(dirId(u)) +
              " · " +
              (d.counts[u.uid] || 0) +
              " unread",
            "chat:" + u.uid,
          ),
        )
        .join("") || blank("No conversations yet.")
    );
  return (
    button("All chats", "app:4") +
    box(
      playerName(chat),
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
  const activePack = sim.expiry > now && sim.ms > 0;
  return `<article class="freePackCard">
    <div class="freePackInfo">
      <small>${icon("Crown")} EXECUTIVE SIM BENEFIT · DAILY FREE PACK</small>
      <h3>${FREE_EXEC_PACK.minutes} Free Minutes · ${FREE_EXEC_PACK.hours}h Window</h3>
      <p>${
        claimedToday
          ? "Already claimed for today (UTC). Resets daily at 00:00 UTC."
          : activePack
            ? "Wait until your current active minutes finish or expire before claiming."
            : "Claim your free limited-time daily voice package once per day."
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
function empireTax() {
  const tax = p.tax || { business: 0, property: 0, maintenance: 0, paid: 0 };
  const ownBiz = owned(businesses);
  const ownProp = owned(houses);
  const bizDue = tax.business || 0;
  const propDue = tax.property || 0;
  const maintDue = tax.maintenance || 0;
  const totalDue = bizDue + propDue + maintDue;
  const avgCondition = ownProp.length
    ? Math.round(
        ownProp.reduce((sum, a) => sum + (p.own[a.id]?.condition ?? 100), 0) /
          ownProp.length,
      )
    : 100;
  const perShiftBiz = ownBiz
    .filter((a) => !p.own[a.id]?.paused)
    .reduce((sum, a) => sum + taxRate(a).business, 0);
  const perShiftProp = ownProp.reduce((sum, a) => sum + taxRate(a).property, 0);
  const perShiftMaint = ownProp.reduce(
    (sum, a) => sum + taxRate(a).maintenance,
    0,
  );
  const items = [...ownBiz, ...ownProp]
    .map((a) => {
      const o = p.own[a.id];
      const rate = taxRate(a);
      const isBiz = Boolean(a.driver);
      const bill = isBiz
        ? money(rate.business) + " BC / 10m Tax"
        : money(rate.property) +
          " BC Tax · " +
          money(rate.maintenance) +
          " BC Maint";
      const cond = !isBiz ? ` · Cond ${Math.round(o?.condition ?? 100)}%` : "";
      return `<div class="taxAssetRow"><div><strong>${esc(a.name)}</strong><small>${a.kind} · +${a.share || 10}% WC Yield${cond}</small></div><span class="num">${bill}</span></div>`;
    })
    .join("");
  return `<article class="rentBar">
    <div class="rentBarInfo">
      <small>${icon("Receipt")} EMPIRE TAX & MAINTENANCE AUTHORITY</small>
      <div class="rentBarStats">
        <div><span>Total Due</span><strong class="num">${money(totalDue)} BC</strong></div>
        <div><span>House Condition</span><strong class="num ${avgCondition >= 85 ? "pos" : "neg"}">${avgCondition}%</strong></div>
        <div><span>Total Paid</span><strong class="num pos">${money(tax.paid || 0)} BC</strong></div>
      </div>
    </div>
    <div class="rentBarActions">
      ${totalDue ? button(icon("Coins") + `Pay All (${money(totalDue)} BC)`, "payTax:all", "gold") : `<span class="packStatusTag">All Clear</span>`}
    </div>
  </article>
  <div class="taxSummaryGrid">
    ${box(
      "Business Tax",
      row("Owned Businesses", ownBiz.length) +
        row("Rate / 10m shift", money(perShiftBiz) + " BC") +
        row("Tax Due", `<span class="num">${money(bizDue)} BC</span>`) +
        (bizDue
          ? button("Pay Business Tax", "payTax:business", "gold")
          : "<p>No business tax due.</p>"),
    )}
    ${box(
      "Property Tax",
      row("Owned Properties", ownProp.length) +
        row("Rate / 10m shift", money(perShiftProp) + " BC") +
        row("Tax Due", `<span class="num">${money(propDue)} BC</span>`) +
        (propDue
          ? button("Pay Property Tax", "payTax:property", "gold")
          : "<p>No property tax due.</p>"),
    )}
    ${box(
      "House Maintenance",
      row("Average Condition", avgCondition + "%") +
        row("Upkeep / 10m shift", money(perShiftMaint) + " BC") +
        row("Maintenance Due", `<span class="num">${money(maintDue)} BC</span>`) +
        (maintDue
          ? button("Maintain All Houses", "payTax:maintenance", "gold")
          : "<p>All houses maintained at peak condition.</p>"),
    )}
  </div>
  ${box(
    "WC Earnings & Asset Assessments",
    `<p>Every occupied Property Rent and operating Business Profit automatically awards White Cash (WC) based on each asset's WC yield %.</p>` +
      (items || blank("Buy a business or property to view tax & WC assessments.")),
  )}`;
}
function mobile() {
  let sim = p.sim;
  const activeApp = app;
  const minsLeft = sim ? Math.floor(sim.ms / 60000) : 0;
  const secsLeft = sim ? Math.floor((sim.ms % 60000) / 1000) : 0;
  const simActive = Boolean(sim && sim.expiry > d.t);
  const simStatus = sim
    ? `<div class="simPill">
        <div>
          <strong>${esc(find(sim.type).name)} · <span class="num">${esc(sim.id)}</span></strong>
          <span>${simActive ? `${minsLeft}m ${secsLeft}s remaining` : "No active voice pack"}</span>
        </div>
        <span class="simSignal">${simActive ? "5G LIVE" : "READY"}</span>
      </div>`
    : `<div class="simPill"><div><strong>No SIM Installed</strong><span>Tap SIM Market to activate</span></div><span class="simSignal">OFF</span></div>`;
  const upgradeSims = sim
    ? sims.filter((s) => Number(s.id.slice(1)) > Number(sim.type.slice(1)))
    : [];
  const appViews = [
    pay,
    () =>
      sim
        ? box(
            find(sim.type).name,
            row("9-Digit SIM Number", `<span class="num">${esc(sim.id)}</span> ` + button("Copy", "copyVal:" + sim.id, "linkBtn")) +
              row("9-Digit Owner UID", `<span class="num">${esc(sim.owner || myId())}</span> ` + button("Copy", "copyVal:" + (sim.owner || myId()), "linkBtn")) +
              row(
                "Remaining Minutes",
                Math.floor(sim.ms / 60000) +
                  " min (" +
                  Math.floor(sim.ms / 1000) +
                  "s)",
              ) +
              button("View SIM Packages", "app:2", "gold") +
              (sim.type !== "S0"
                ? `<div class="simCustomBox"><small>CHOOSE CUSTOM 9-DIGIT SIM NUMBER (${CUSTOM_SIM_FEE_WC} WC)</small>` +
                  form(
                    "customSim",
                    `<input required name="simNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Enter 9-digit number (e.g. 399887766)" aria-label="Custom 9-digit SIM number">`,
                    `Set Custom Number · ${CUSTOM_SIM_FEE_WC} WC`,
                  ) +
                  `<p>Pick any available 9-digit SIM number using White Cash (WC).</p></div>`
                : `<p>Basic SIM uses an auto-assigned random 9-digit number. Upgrade to Premium or Executive SIM to choose your own number.</p>`),
          ) +
          freePackCard(sim) +
          (upgradeSims.length
            ? box("Upgrade SIM Tier", catalog(upgradeSims))
            : "")
        : box(
            "SIM Tiers & Benefits",
            row("1 · Basic SIM", "500 BC · Random 9-digit number only") +
              row("2 · Premium SIM", `5,000 WC · Custom number (${CUSTOM_SIM_FEE_WC} WC)`) +
              row("3 · Executive SIM", "10,000 WC · Custom number + Daily Free 15m/2h Pack"),
          ) + catalog(sims),
    () =>
      !sim
        ? box("SIM Required", button("Choose SIM first", "app:1", "gold"))
        : freePackCard(sim) +
          box(
            find(sim.type).name,
            row("SIM Number", `<span class="num">${esc(sim.id)}</span>`) +
              row("Status", sim.expiry > d.t ? "Active" : "Inactive") +
              row(
                "Minutes left",
                Math.floor(sim.ms / 60000) +
                  "m " +
                  Math.floor((sim.ms % 60000) / 1000) +
                  "s",
              ) +
              row("Expires", sim.expiry ? date(sim.expiry) : "—"),
          ) +
          catalog(packs.filter((v) => v.sim === sim.type)),
    contacts,
    messages,
    () =>
      box(
        "Recent Calls",
        button("Call a contact", "app:3", "gold") +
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
    leaderboard,
    preferences,
    empireTax,
  ];

  const mask = (v) => (hideBalance ? "••••" : v);
  const appTones = [
    "toneGold",
    "toneSky",
    "toneMint",
    "toneIndigo",
    "toneCoral",
    "toneEmerald",
    "toneAmber",
    "toneSlate",
    "toneRose",
  ];
  const quickDockApps = [0, 1, 4, 6, 8];
  const myRank = d.directory.findIndex((u) => u.uid === p.uid) + 1;
  const homeScreen = `<div class="phoneProfileHero">
    <div class="phoneHeroTop">
      <div class="phoneUserRow">
        <div class="phoneAvatar">${esc(p.name.slice(0, 2).toUpperCase())}</div>
        <div class="phoneUserMeta">
          <small>FOUNDER · UID ${esc(myId())}</small>
          <h3>${esc(p.name)}</h3>
        </div>
        ${myRank ? `<span class="phoneRankTag num">#${myRank}</span>` : ""}
      </div>
      ${simStatus}
    </div>
    <div class="phoneHeroStats">
      <div class="phoneStatCard primary">
        <span>Black Cash (BC)</span>
        <strong class="num">${mask(money(p.BC))}</strong>
      </div>
      <div class="phoneStatCard">
        <span>White Cash (WC)</span>
        <strong class="num">${mask(money(p.WC))}</strong>
      </div>
      <div class="phoneStatCard">
        <span>BE Currency</span>
        <strong class="num">${mask(money(p.BE))}</strong>
      </div>
      <div class="phoneStatCard mint">
        <span>Bank Vault</span>
        <strong class="num">${mask(money(p.bank))}</strong>
      </div>
    </div>
  </div>
  <div class="phoneLauncherCard">
    <div class="phoneLauncherHead">
      <small>DOWNFALL MOBILE · TAP AN APP TO OPEN</small>
      <span>${apps.length} apps</span>
    </div>
    <div class="dockGrid">
      ${apps
        .map((s, i) =>
          button(
            `<span class="appIconBubble ${appTones[i] || ""}">${icon(ai[i])}</span>` +
              `<span class="appName">${s}${i === 4 && d.unread ? ` <b>${d.unread}</b>` : ""}</span>`,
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
              <small>EMPIRE OS APP</small>
              <h2>${apps[activeApp]}</h2>
            </div>
          </div>
          <div class="inPhoneCash num">${mask(money(p.BC))} BC</div>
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
          <span class="phoneBezelCash num">${mask(money(p.BC))} BC</span>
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
  localStorage.prefs = JSON.stringify(settings);
}
function go(i) {
  section = i;
  tab = 0;
  if (i === 5) app = -1;
  filter = chat = "";
  page = offset = 0;
  modal.close();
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
      `<div class="card">EMPIRE PAY · JAZZCASH<br><br>5241 &nbsp; •••• &nbsp; •••• &nbsp; ${esc(myId().slice(-4))}<p>${esc(p.name)} · Virtual NFC Card</p></div>` +
        row("Account ID", myId()) +
        row("Available BC", money(p.BC) + " BC") +
        row("Available WC", money(p.WC) + " WC") +
        row("Daily FX Cap", "500,000 BC"),
    );
  if (op === "receiveQR")
    return dialog(
      "Receive Money · Empire Pay",
      `<div class="qrBox"><svg viewBox="0 0 21 21" width="132" height="132"><rect width="21" height="21" fill="#fff"/><path fill="#0b1526" d="M1 1h7v7H1zm1 1v5h5V2zm1 1h3v3H3zm10-2h7v7h-7zm1 1v5h5V2zm1 1h3v3h-3zM1 13h7v7H1zm1 1v5h5v-5zm1 1h3v3H3zm7-12h2v2h-2zm0 4h2v2h-2zm3 4h2v2h-2zm-3 2h2v3h-2zm4 2h3v2h-3zm2 3h3v2h-3zm-5 1h2v3h-2zm4-5h2v2h-2z"/></svg></div>` +
        row("Account Holder", esc(p.name)) +
        row("Player ID (9-Digit)", `<span class="num">${esc(myId())}</span>`) +
        (p.sim ? row("SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) : "") +
        "<p>Share your 9-digit Account ID or SIM number with other founders to receive instant Empire Pay transfers.</p>",
    );
  if (op === "reportSheet") return dialog("Empire report", reportSheet());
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
  if (op === "guest" || op === "google") {
    if (local) {
      if (op === "google")
        return dialog(
          "Sign in with Google",
          "<p>Enter your Google account details to create or restore your Google-backed empire. Guest accounts remain separate.</p>" +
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
    note.textContent = "Opening your empire…";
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
      "<p>Sign out of this session? Guest accounts remain separate from Google accounts.</p>" +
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
      "More Sections",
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
  if (op === "jump") {
    go(i === 2 ? 4 : i === 1 ? 2 : 1);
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
        .catch(() => toast("Preferences saved on this device only"));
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
    } else modal.close();
    return;
  }
  if (op === "retry") {
    let retry = JSON.parse(localStorage.retry);
    if (retry?.uid === p.uid) return sync(retry.x);
    return;
  }
  if (op === "pause") {
    modal.close();
    return sync({ op, ref: id });
  }
  if (op === "lease") {
    const wasOpen = modal.open;
    if (await sync({ op: "lease", ref: id })) {
      toast("Tenant moved in! Rent is now accruing.");
      if (wasOpen) detail(id);
    }
    return;
  }
  if (op === "claimFreePack") {
    if (await sync({ op: "claimFreePack" })) {
      toast(
        `Claimed ${FREE_EXEC_PACK.minutes} free minutes (valid ${FREE_EXEC_PACK.hours}h)!`,
      );
    }
    return;
  }
  if (op === "payTax") {
    const before = p.BC;
    if (await sync({ op: "payTax", ref: id || "all" })) {
      const paidNow = Math.max(0, before - p.BC);
      toast(
        id === "maintenance"
          ? `Paid ${money(paidNow)} BC — houses restored to 100%!`
          : `Paid ${money(paidNow)} BC in Empire Tax!`,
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
    const beforeWc = p.WC;
    if (await sync({ op: "collectRent", ref: id || "all" })) {
      const gained = Math.max(0, p.BC - before);
      const gainedWc = Math.max(0, p.WC - beforeWc);
      toast(
        "Collected +" +
          money(gained) +
          " BC" +
          (gainedWc ? " & +" + money(gainedWc) + " WC" : "") +
          " rent!",
      );
      if (wasOpen && id && id !== "all") detail(id);
    }
    return;
  }
  if (["Buy", "Sell"].includes(op)) {
    let a = d.q.find((a) => a.id === id);
    return dialog(
      op + " " + id,
      form(
        "trade",
        `<input type="hidden" name="ref" value="${id}"><input type="hidden" name="quote" value="${a.quote}"><input type="hidden" name="side" value="${op}">${money(a.quote)} ${a.c} each + 1.25% fee` +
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
    toast("Error log cleared");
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
      toast("Error report copied");
    } catch {
      reportError("Clipboard permission unavailable", "Client");
    }
    return;
  }
  if (op === "errors") {
    return dialog(
      "Error & Diagnostics Log",
      `<p>All recent client, network, auth, and server errors appear here with their error codes.</p>` +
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
  if (x.qty) {
    x.qty = Number(x.qty);
    if (x.quote) x.quote = Number(x.quote);
    pending = x;
    const nextBank =
      x.op === "deposit"
        ? money(p.bank + x.qty * 100) + " BC"
        : x.op === "withdraw"
          ? money(Math.max(0, p.bank - x.qty * 100)) + " BC"
          : "";
    const tradeMeta = x.quote
      ? d.q.find((m) => m.id === x.ref)
      : null;
    const feeCents = x.quote ? Math.ceil(x.qty * x.quote * 0.0125) : 0;
    const totalCents = x.quote
      ? x.qty * x.quote + (x.side === "Buy" ? feeCents : -feeCents)
      : 0;
    return dialog(
      "Confirm " + x.op,
      row(x.side || x.c || "BC", x.qty.toLocaleString() + " " + (x.ref || "")) +
        (nextBank ? row("New Bank Balance", nextBank) : "") +
        (x.to ? row(playerName(x.to), x.to) : "") +
        (x.quote && tradeMeta
          ? row("Fee", money(feeCents) + " " + tradeMeta.c) +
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
    pending = { op: "customSim", simNumber };
    return dialog(
      "Confirm Custom SIM Number",
      row("Current Number", `<span class="num">${esc(p.sim?.id || "—")}</span>`) +
        row("New 9-Digit Number", `<span class="num">${esc(simNumber)}</span>`) +
        row("Fee", CUSTOM_SIM_FEE_WC.toLocaleString() + " WC") +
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
    if (modal.open && b.isConnected)
      dialog(
        "Tap to pay",
        '<div class="card">EMPIRE PAY<br><br>•••• &nbsp; ' +
          esc(myId().slice(-4)) +
          "<p>Fictional game card</p></div>" +
          (pending?.simNumber
            ? row("Custom 9-Digit SIM", esc(pending.simNumber)) +
              row("Custom Number Fee", "+" + CUSTOM_SIM_FEE_WC + " WC")
            : "") +
          button(icon("Nfc") + " Tap terminal", "commit", "gold"),
      );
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
};
document.onkeyup = release;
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
    (!document.hidden || d.calls.some((c) => !c.end))
  )
    await sync({ op: "view" }, true);
  setTimeout(
    poll,
    d?.calls.some((c) => !c.end) ? 1500 : section === 5 ? 2500 : 10000,
  );
}
poll();
