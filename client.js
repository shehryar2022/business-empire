import {club} from "./ui/club.js";
import {service,bidTax} from "./empire.js";
import {onData,rates,webApps,canStartData} from "./telecom.js";
import {reference} from "./ui/shared.js";
import {cardCenter,filterAds,promotion} from "./ui/commerce.js";
import {cards,marketFee,listingRange} from "./campaigns.js";
let touched=false;
for(const type of ["pointerdown","keydown","wheel","touchmove"])document.addEventListener(type,e=>{if(e.isTrusted)touched=true},{passive:true});
import {goals,eventPanel,analysis,inbox,reports} from "./ui/insights.js";
import {
  businesses,
  houses,
  vehicles,
  upgrade,
  CUSTOM_SIM_FEE_WC,
  FREE_EXEC_PACK,
} from "./catalog.js";
import {
  ECONOMY_CONFIG,
  CURRENCIES,
  getPurchaseTaxRate,
  getTransferTaxRate,
  ownershipTerms, computeDailyAssetTax, fxQuote,resale,saleBreakdown,marketRate,maintenance,
} from "./economy.config.js";
import * as voice from "./voice.js";
import {
  nav, matchesFleet,
  ni,
  apps,
  icon,
  paint,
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
  chart,
  history,
  myId,
  dirId,
  others,
  playerName,
  liveNow,
  taxStatusSummary,
  accruedRent,
  owned,
  ownedAllBusinesses,
  totalAccruedRent,
  totalCollectableProfit,
  formatDataMb,
} from "./ui/shared.js";
import { renderHome } from "./ui/home.js";

const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog"),
  APP_VERSION =
    typeof __APP_VERSION__ === "undefined" ? "1.0.0" : __APP_VERSION__,
  BUILD_ID = typeof __BUILD_ID__ === "undefined" ? "" : __BUILD_ID__,
  local =
    typeof __EMPIRE_ONLINE__ === "undefined"
      ? ["localhost", "127.0.0.1"].includes(location.hostname)
      : !__EMPIRE_ONLINE__;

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
const reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
let isMobileView = mobileMedia.matches;

import { loginScreen, logo } from "./ui/login.js";

// Lazy-loaded section renderers so esbuild splits each game sector into an async chunk
const loadedModules = { 0: renderHome };
const moduleLoaders = {
  1: () => import("./ui/businesses.js").then((m) => m.renderBusinesses),
  2: () => import("./ui/properties.js").then((m) => m.renderProperties),
  3: () => import("./ui/markets.js").then((m) => m.renderMarkets),
  4: () => import("./ui/vehicles.js").then((m) => m.renderVehicles),
  5: () => import("./ui/mobile.js").then((m) => m.renderMobileSection),
  6: () => import("./ui/records.js").then((m) => m.renderRecords),
  7: () => import("./ui/profile.js").then((m) => m.renderProfile),
};

async function resolveSectionRenderer(idx) {
  if (loadedModules[idx]) return loadedModules[idx];
  const fn = await moduleLoaders[idx]();
  loadedModules[idx] = fn;
  return fn;
}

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
  grade = "",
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
  renderSeq = 0,
  lastBannerHtml = "",
  lastStageSignature = "",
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
  lastStageSignature = "";
  if (updateState) renderUpdateGate();
  else if (p) render(true);
  else if (!d) login();
});

reducedMotionMedia.addEventListener("change", () => applyPrefs());

// BroadcastChannel coordinates single-tab lock across same-origin tabs
let tabChannel = null;
try {
  tabChannel = new BroadcastChannel("empire_active_tab");
  tabChannel.onmessage = (ev) => {
    if (ev.data?.type === "TAKEOVER" && ev.data.tabId !== TAB_ID && p) {
      if (p.security) p.security.tabConflict = true;
      render(true);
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
    render(true);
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
  $("#resumeGate")?.remove();
  if (modal.open) modal.close();
  root.innerHTML = `<section class="gateCenter"><div class="glassPanel gatePanel">
    ${logo}
    <small class="tealText">Mandatory Update Required</small>
    <h2>Client Upgrade Needed</h2>
    <p class="mutedProse">${esc(updateState.reason || "A newer required version is available. Update now to continue.")}</p>
    <div class="verCompare">
      <div><small>Installed</small><strong class="num">v${esc(APP_VERSION)}</strong></div>
      ${icon("ChevronRight")}
      <div><small>Required</small><strong class="num pos">v${esc(updateState.latest || APP_VERSION)}</strong></div>
    </div>
    ${updateState.notes ? `<div><small class="kicker">Release Notes</small><p class="mutedProse">${esc(updateState.notes)}</p></div>` : ""}
    ${button(icon("RefreshCw") + "Update Now", "applyUpdate", "btnPrimary fullWidth")}
  </div></section>`;
  paint(root);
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

async function showSale(cmd,title,body){
  pending=null;
  dialog(title,"Checking sale with server…");
  const marker=modal.querySelector(".modalBody");
  if(!await sync({op:"prepareSale",ask:cmd.op==="listAd"?cmd.qty:null,ref:cmd.ref,qty:cmd.qty,quote:cmd.quote}))return;
  if(!modal.open || !marker.isConnected || p.saleOffer?.ref!==cmd.ref)return;
  const offer=p.saleOffer;
  const summary=body();
  dialog(title,summary+'<button type="button" class="btnAccent fullWidth" data-act="commit" disabled>Confirm sale · 5s</button>');
  const btn=modal.querySelector('[data-act="commit"]');
  const start=performance.now();
  const timer=setInterval(()=>{
    if(!modal.open||!btn.isConnected){clearInterval(timer);return}
    const left=Math.ceil((ECONOMY_CONFIG.saleDelayMs-performance.now()+start)/1000);
    if(left>0){btn.textContent="Confirm sale · "+left+"s";return}
    clearInterval(timer);
    pending={...cmd,offer:offer.id};
    btn.disabled=false;
    btn.textContent="Confirm sale";
  },100);
}

const failures=new WeakMap(),quotes=new WeakMap();
function paySlip(state,amount,key,body){
 const tone=state==="Successful"?"ok":state==="Failed"?"bad":"wait";
 return `<article class="slip ${tone}"><header>Empire<b>Pay</b> <small>GAME RECEIPT</small></header>
 <div class="seal">${tone==="ok"?"✓":tone==="bad"?"×":"…"}</div><h3>${state}</h3>
 <div class="slipSum">${esc(amount)}</div>${row("Reference",reference(key))}${body}<footer>Business Empire · In-game transaction</footer></article>`;
}
function paymentError(cmd){
 const failure=failures.get(cmd);
 if(!failure)return modal.close();
 const label=cards.find(c=>c.id===cmd.ref)?.name||find(cmd.ref)?.name||cmd.ref||cmd.op;
 const rejected=failure.definite;
 dialog("Empire Pay",paySlip(rejected?"Failed":"Pending",rejected?"No charge":"Settlement unconfirmed",cmd.id,
 row("Attempted",date(Date.now()))+row("Player",esc(myId(p)))+row("Request",esc(label))+
 (quotes.get(cmd)||"")+row("Reason",esc(failure.message))+(rejected?"":"<p>Check My Records and the pending request in Profile before retrying.</p>")));
}
function dialog(title, s) {
  if(p&&pending&&/data-act="(hold|commit|equip:[^"]+)"/.test(s)&&!["Sell","listAd","sellAsset","sellVehicle"].includes(pending.side||pending.op)){
    pending.id??=crypto.randomUUID();
    const review=document.createElement("template");
    review.innerHTML=s;
    const charge=[...review.content.querySelectorAll(".kvRow")].findLast(r=>/total|cost|amount deducted|prepaid including tax/i.test(r.querySelector(".kvKey")?.textContent));
    if(charge)quotes.set(pending,row("Quoted amount",esc(charge.querySelector(".kvVal")?.textContent)));
    const a=find(pending.ref),market=d.q?.find(q=>q.id===pending.ref);
    s=`<article class="deed"><header><b>BE</b><div>EMPIRE REGISTRY<small>Virtual commerce · Game document</small></div></header>
    <h3>${esc(title)}</h3>${row("Document no.",reference(pending.id))}${row("Issued",date(Date.now()))}
    ${row("Applicant",esc(p.name)+" · "+esc(myId(p)))}
    ${a?row("Item",esc(a.name))+row("Class",esc([a.kind,a.tierLabel,a.area,a.size].filter(Boolean).join(" · "))):market?row("Instrument",esc(market.name||market.id)):""}
    ${s}<footer>Player authorization required · Valid in game only</footer></article>`;
  }
  modal.classList.toggle("cashDialog",section===5 && app===0);
  modal.innerHTML =
    `<div class="modalHeader"><h2>${title}</h2><small class="modalSync"></small>${button("×", "close", "closeBtn")}</div>` +
    `<div class="modalBody">${s}</div>`;
  if (!modal.open) modal.showModal();
  paint(modal);
  showSync();
}

function login(reason = "", isError = false) {
  $("#resumeGate")?.remove();
  if (updateState) return renderUpdateGate();
  const signed = !!user && !local;
  root.innerHTML = loginScreen(APP_VERSION,signed,reason,isError);
  paint(root);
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
        quoteTick: d?.q?.length ? Math.floor(d.t/60000) : undefined,
        foreground:!document.hidden, interaction:touched,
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

function buildStateSignature(res, me) {
  return JSON.stringify([
    me.invite,me.company,me.bid,res.listings,res.promotion,me.cards,me.activeCard,me.alerts?.[0]?.key,me.daily,me.supportInbox?.[0]?.t,
    section,
    tab,
    app,
    payTab,
    packFilter,
    simTab,
    simHistFilter,
    grade,filter,
    page,
    chat,
    offset,
    hideBalance,
    selectedBiz,
    selectedProp,
    selectedMarket,
    chartMinutes,
    featured,
    me?.BC,
    me?.WC,
    me?.BE,
    me?.bank,
    me?.name,
    me?.tax?.principal, me?.tax?.penalty, me?.used, me?.day,
    me?.own, me?.security?.challenge?.id, me?.security?.challenge?.attempts,
    me?.tax?.frozen,
    me?.tax?.maintenance,
    me?.sim?.balanceSave,me?.sim?.balance,me?.sim?.prepaid,me?.sim?.dataUntil,onData(me?.sim,res.t),me?.sim?.usage?.[0]?.t,
    me?.sim?.id,
    me?.sim?.dataMb,
    me?.sim?.ms,
    me?.sim?.sms,
    me?.sim?.packages?.length,
    res?.total,
    res?.unread,
    res?.worth,
    res?.directory?.length,
    section === 3 || section===0 ? res?.q?.map((m) => m.quote) : null,
    section === 5 ? [res?.thread?.at(-1)?.t,res?.directory,res?.simPolicy?.usedTodayCount] : null,
    section === 5 ? res?.calls?.map(c=>[c.id,c.state,c.end]) : null,
    errorLog.length,
    dismissedErrorId,
  ]);
}

const SYNC_MS = 5000;
let tail=Promise.resolve(), queued=0, clickTimer, lastRequest=0, failedSync=false;
const activeOps=new Set();
function savedAction(){
  try{
    const row=JSON.parse(localStorage.retry||"null");
    if(p && row?.uid===p.uid && typeof row.x?.id==="string")return row;
  }catch{}
  return null;
}
function showSync(){
  const badge=$("#cloudSync");
  if(!badge)return;
  const label=!navigator.onLine?"Offline":savedAction()?(busy?"Saving":"Pending"):failedSync?"Retrying":queued?"Syncing":"Saved";
  const modalStatus=$(".modalSync");
  if(modalStatus){modalStatus.textContent=label;modalStatus.dataset.ok=String(label==="Saved");}
  badge.textContent=label;
  badge.dataset.ok=String(label==="Saved");
  badge.title="Cloud sync every 5 seconds · "+new Date(syncAt).toLocaleTimeString();
}
// Serialize commands by account. Identical taps cannot toggle twice in flight.
function sync(x={op:"view"},quiet=false){
  if (quiet && x.op==="view" && queued) return Promise.resolve(false);
  const owner=user?.uid || p?.uid;
  const key=JSON.stringify(x);
  if (activeOps.has(key)) return Promise.resolve(false);
  activeOps.add(key);
  queued++;
  showSync();
  const job=tail.then(async()=>{
    if(owner && (user?.uid || p?.uid)!==owner)return false;
    return sendSync(x,quiet);
  }).finally(()=>{queued--;activeOps.delete(key);showSync()});
  tail=job.catch(()=>false);
  return job;
}
async function sendSync(x,quiet) {
  if (updateState) {
    renderUpdateGate();
    return;
  }
  busy = true;
  lastRequest=Date.now();
  const account=user?.uid;
  try {
    const nonMut = [
      "view",
      "login",
      "googleLogin",
      "logout",
      "heartbeat",
      "lookupRecipient",
    ].includes(x.op);
    const mut = !nonMut;
    if (mut && quiet) x.id ??= crypto.randomUUID();
    if (mut && !quiet) {
      const previous=savedAction();
      if (previous && previous.x.id!==x.id && !["claimTab","bgVerify","name"].includes(x.op))
        throw Object.assign(
          Error("Resolve pending request in Profile & Support"),
          {
            code: "ERR_PENDING_RETRY",
            source: "client",
            definite: false,
          },
        );
      x.id ??= crypto.randomUUID();
      if (!["name","bgVerify","launchCashback"].includes(x.op) && p?.uid && (!previous || previous.x.id===x.id)) localStorage.retry = JSON.stringify({ uid:p.uid,x,at:previous?.at || Date.now(),build:previous?.build || BUILD_ID });
      showSync();
    }
    const result = await api({ ...x, page, thread: chat, offset });
    if(!local && account!==user?.uid)return false;
    touched=false;
    failedSync=false;
    if (mut && savedAction()?.x.id===x.id) delete localStorage.retry;
    if (result.login || x.op === "logout") {
      if (local) delete localStorage.localSession;
      d = p = null;
      lastStageSignature = "";
      login();
      return;
    }
    const prev = d;
    if(result.sameQuotes && prev?.q)result.q=prev.q;
    d = result;
    p = d.me;
    if(modal.open&&modal.querySelector("#campaign")&&d.promotion&&(d.promotion.locked||d.t<d.promotion.start+259200000)){
      const panel=modal.querySelector("#campaign"),html=promotion(d,p);
      if(panel.dataset.last!==html){panel.innerHTML=html;panel.dataset.last=html}
    }
    const bidForm=modal.querySelector('[data-op="offerBid"]');
    if(modal.open&&bidForm&&prev?.auction?.period!==d.auction?.period)dialog("Empire Club",club(d,p,2));
    syncAt = Date.now();

    showBgChallengeModal();
    const sig = buildStateSignature(d, p);
    const urgentChange =
      Boolean(prev?.me?.security?.tabConflict) !== Boolean(p.security?.tabConflict) ||
      Boolean(prev?.me?.security?.challenge) !== Boolean(p.security?.challenge);

    if (!quiet || !prev || urgentChange || prev?.me?.security?.challenge?.id!==p.security?.challenge?.id) {
      await render(true);
    } else if (
      sig !== lastStageSignature &&
      !modal.open &&
      !$("form :focus")
    ) {
      await render(false);
    }

    voice.observe(d, signal, notify);
    if(!d.calls?.some(c=>!c.end)&&prev?.calls?.some(c=>!c.end)){
      const done=d.calls.find(c=>c.id===prev.calls.find(v=>!v.end)?.id);
      if(done)toast("Call · "+done.state);
    }
    if (
      chat &&
      d.counts[chat] &&
      quiet &&
      !offset &&
      !document.hidden &&
      !modal.open &&
      !$("form :focus")
    ) {
      setTimeout(() => sync({ op: "read", to: chat }, true), 0);
    }
    if (prev && d.unread > prev.unread) notify("New private message");
    return true;
  } catch (e) {
    if (
      !quiet &&
      e.definite &&
      x.id &&
      savedAction()?.x.id === x.id && e.code!=="ERR_UPDATE_REQUIRED"
    )
      delete localStorage.retry;
    failures.set(x,e);
    if (!e.definite) failedSync=true;
    if (updateState) return;
    if (e.code === "ERR_DUPLICATE_TAB" && p) {
      if (p.security) p.security.tabConflict = true;
      render(true);
    }
    if (!d) login(`[${e.code || "ERR"}] ${e.message}`, true);
    if (/background verification required/i.test(e.message) && x.op!=="view") {
      setTimeout(()=>sync({op:"view"},true),0);
      return false;
    }
    if (!quiet && !["name","bgVerify","launchCashback"].includes(x.op)) reportError(e, e.source || "Sync", `op: ${x.op}`);
  } finally {
    busy = false;
  }
}

async function signal(x) {
  while (busy) await new Promise((r) => setTimeout(r, 80));
  if (!(await sync(x, true))) throw failures.get(x)||Error("Call signaling failed");
}

function notify(msg) {
  if (settings.notifications !== false) toast(msg);
  if (settings.sound !== false) {
    try {
      const ctx = new AudioContext(),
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

function buildBannersHtml() {
  const activeErr =
    errorLog.length && !/background verification required/i.test(errorLog[0].message) && errorLog[0].id !== dismissedErrorId ? errorLog[0] : null;
  const freezeAlert = p.tax?.frozen
    ? `<div class="alertStrip freezeStrip" role="alert">
        <div class="alertBody">${icon("Lock")}<div><strong>Account Frozen · Taxes 7+ Days Overdue</strong><small>Acquisitions, market trades, FX, transfers, and SIM balance loads stay paused until settled.</small></div></div>
        <div>${button(icon("Receipt") + "Settle Taxes in Empire Pay", "openPayTax", "btnPrimary")}</div>
      </div>`
    : "";
  const errAlert = activeErr
    ? `<div class="alertStrip errorStrip" role="alert">
        <div class="alertBody">${icon("AlertTriangle")}<div><span class="errCode">${esc(activeErr.code)}</span><strong>${esc(activeErr.message)}</strong><small>${esc(activeErr.source)} · ${date(activeErr.time)}</small></div></div>
        <div class="actionCluster">${button("Details", "errors", "btnGhost")}${button("Dismiss", "dismissError", "btnText")}</div>
      </div>`
    : "";
  const retryAlert = savedAction()
    ? `<div class="alertStrip"><span>Unresolved pending action saved locally</span>${button("Review in Profile", "nav:7", "btnGhost")}</div>`
    : "";
  return freezeAlert + errAlert + retryAlert;
}

function ensureAppShell(taxStatus, readyProfit, totalAssets, isGuestAccount) {
  const mode = isMobileView ? "mobile" : "desktop";
  const existing = $("#appShell");
  if (existing && existing.dataset.mode === mode) {
    if (isMobileView) {
      const titleEl = $("#mobHeaderTitle");
      const backEl = $("#mobBackBtn");
      const headerTitle = section === 5 && app >= 0 ? apps[app] : nav[section];
      if (titleEl) titleEl.textContent = headerTitle;
      if (backEl) backEl.hidden = !(section === 5 && app >= 0);
      const unreadEl = $("#mobUnreadBadge");
      if (unreadEl) {
        unreadEl.textContent = d.unread ? String(d.unread) : "";
        unreadEl.hidden = !d.unread;
      }
      document.querySelectorAll(".mobTabBtn").forEach((btn) => {
        const actVal = btn.dataset.act || "";
        const isMore = actVal === "more";
        const idx = isMore ? -1 : Number(actVal.split(":")[1]);
        const isActive = isMore
          ? [3, 4, 6, 7].includes(section)
          : section === idx;
        btn.classList.toggle("active", isActive);
        if (idx === 5) {
          btn.classList.toggle(
            "hasIndicator",
            Boolean(d.unread || taxStatus.debtEquiv > 0),
          );
        }
      });
    } else {
      const subEl = $("#cmdTopMeta");
      const statEl = $("#cmdTopStats");
      const taxBtn = $("#cmdTaxBtn");
      const errBtn = $("#cmdErrBtn");
      const mailBadge = $("#cmdMailBadge");
      if (subEl) {
        subEl.textContent = `${nav[section]} · ${p.name} · UID ${myId(p)} · ${isGuestAccount ? "Guest" : "Verified"}`;
      }
      if (statEl) {
        statEl.textContent = `${totalAssets} Assets · ${money(readyProfit)} WC Ready`;
      }
      if (taxBtn) {
        taxBtn.textContent = "Tax: " + taxStatus.label;
        taxBtn.className = `cmdTaxBtn ${taxStatus.tone}`;
      }
      if (mailBadge) {
        mailBadge.textContent = d.unread ? String(d.unread) : "";
        mailBadge.hidden = !d.unread;
      }
      if (errBtn) {
        errBtn.hidden = !errorLog.length;
        const em = errBtn.querySelector("em");
        if (em) em.textContent = String(errorLog.length);
      }
      document.querySelectorAll(".railItem").forEach((btn) => {
        const idx = Number((btn.dataset.act || "").split(":")[1]);
        btn.classList.toggle("active", section === idx);
        if (idx === 5) {
          btn.classList.toggle(
            "hasIndicator",
            Boolean(d.unread || taxStatus.debtEquiv > 0),
          );
        }
      });
    }
    return existing;
  }

  if (isMobileView) {
    const mobileHeaderTitle =
      section === 5 && app >= 0 ? apps[app] : nav[section];
    root.innerHTML = `<div id="appShell" class="mobileShell" data-mode="mobile">
      <header class="mobTopBar">
        <div class="mobTitleGroup">
          <button id="mobBackBtn" type="button" class="iconBtn" data-act="app:-1" ${section === 5 && app >= 0 ? "" : "hidden"}>${icon("ChevronLeft")}</button>
          <strong id="mobHeaderTitle">${esc(mobileHeaderTitle)}</strong>
        </div>
        <div class="mobTopActions">
          ${button(icon("Bell"),"alerts","iconBtn")}
          ${button(icon("Wallet"), "app:0", "iconBtn")}
          <button type="button" class="iconBtn" data-act="app:4">${icon("Mail")}<em id="mobUnreadBadge" ${d.unread ? "" : "hidden"}>${d.unread || ""}</em></button>
          ${button(icon("Power"), "logout", "iconBtn")}
        </div>
      </header>
      <main class="mobStage">
        <div id="banners" data-role="banners"></div>
        <div id="stage" data-role="stage"></div>
      </main>
      <nav class="mobBottomBar" aria-label="Mobile Navigation">
        ${[
          [0, "Home"],
          [5,"Mobile"],
          [1, "Ventures"],
          [2, "Estates"],

        ]
          .map(([idx, lbl]) =>
            button(
              icon(ni[idx]) + `<span>${lbl}</span>`,
              "nav:" + idx,
              `mobTabBtn ${section === idx ? "active" : ""} ${idx === 5 && (d.unread || taxStatus.debtEquiv > 0) ? "hasIndicator" : ""}`,
            ),
          )
          .join("")}
        ${button(icon("Menu") + "<span>More</span>", "more", `mobTabBtn ${[3, 4, 6, 7].includes(section) ? "active" : ""}`)}
      </nav>
    </div>`;
  } else {
    root.innerHTML = `<div id="appShell" class="desktopShell" data-mode="desktop">
      <header class="cmdTopBar">
        <div class="cmdTopTitle"><i class="jewel"></i>
          <span class="cmdTopWordmark">BUSINESS <span>EMPIRE</span></span>
          <span id="cmdTopMeta" class="cmdTopSectionLabel">${esc(nav[section])} · ${esc(p.name)} · UID ${esc(myId(p))} · ${isGuestAccount ? "Guest" : "Verified"}</span>
        </div>
        <div class="cmdTopRight">
          <span id="cmdTopStats" class="cmdTopSectionLabel num">${totalAssets} Assets · ${money(readyProfit)} WC Ready</span>
          <button id="cmdTaxBtn" type="button" class="cmdTaxBtn ${taxStatus.tone}" data-act="openPayTax">Tax: ${esc(taxStatus.label)}</button>
          ${button(icon("Wallet") + "Empire Pay", "app:0", "btnPrimary")}
          <button type="button" class="iconBtn" data-act="app:4">${icon("Mail")}<em id="cmdMailBadge" ${d.unread ? "" : "hidden"}>${d.unread || ""}</em></button>
          ${button(icon("Bell"), "alerts", "iconBtn")}
          <button id="cmdErrBtn" type="button" class="iconBtn hasErrors" data-act="errors" ${errorLog.length ? "" : "hidden"}>${icon("AlertTriangle")}<em>${errorLog.length}</em></button>
          ${button(icon("Power"), "logout", "iconBtn")}
        </div>
      </header>
      <aside class="cmdRail" aria-label="Primary Game Sectors">
        ${[0,5,1,2,3,4,6,7].map(i =>
            button(
              icon(ni[i]) + `<span>${esc(nav[i])}</span>`,
              "nav:" + i,
              `railItem ${section === i ? "active" : ""} ${i === 5 && (d.unread || taxStatus.debtEquiv > 0) ? "hasIndicator" : ""}`,
            ),
          )
          .join("")}
      </aside>
      <main class="desktopWorkspace">
        <div id="banners" data-role="banners"></div>
        <div id="stage" data-role="stage"></div>
      </main>
    </div>`;
  }
  lastBannerHtml = "";
  paint(root);
  return $("#appShell");
}

async function render(force = false) {
  if (updateState) return renderUpdateGate();
  if (!p) return;

  if (p.security?.tabConflict) {
    if (modal.open) modal.close();
    lastStageSignature = "";
    root.innerHTML = `<section class="gateCenter"><div class="glassPanel gatePanel">
      ${logo}
      <small class="neg">Session Integrity Lock</small>
      <h2>Active Tab Detected</h2>
      <p class="mutedProse">Your account is active in another browser tab. Single-tab locking prevents duplicate deductions and conflicting writes.</p>
      <div class="actionCluster">
        ${button(icon("Lock") + "Take Over This Tab", "claimTabForce", "btnPrimary")}
        ${button("Refresh Status", "resume", "btnGhost")}
      </div>
      <small class="mutedProse">Taking over disconnects the older tab immediately.</small>
    </div></section>`;
    paint(root);
    return;
  }

  if (p.namePending) {
    if ($("#founderName")?.dataset.owner === p.uid) return;
    lastStageSignature = "";
    root.innerHTML = `<section class="nameGate">
      <div class="founderCard">
        <header><span class="founderCrest">${icon("Landmark")}</span><div>BUSINESS EMPIRE<small>FOUNDER REGISTRATION</small></div></header>
        <form id="founderName" data-owner="${esc(p.uid)}" data-op="name">
          <small class="kicker">Player ID · ${esc(myId(p))}</small>
          <h1>Choose your name</h1>
          <p>This is how other players will see you. Your name is unique and permanent.</p>
          <label for="playerName">Player name</label>
          <input id="playerName" name="text" required maxlength="24" minlength="3" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Enter your player name" aria-describedby="nameHint nameError">
          <small id="nameHint">3–24 chars · Letters, digits, spaces, _ or -</small>
          <div id="nameError" role="alert"></div>
          <button class="btnPrimary" type="submit">${icon("Lock")} Lock name &amp; play</button>
        </form>
      </div>
    </section>`;
    paint(root);
    return;
  }
  const now = liveNow(d, syncAt);
  const taxStatus = taxStatusSummary(p.tax, now);
  const readyProfit = totalCollectableProfit(p);
  const totalAssets = Object.keys(p.own || {}).length;
  const isGuestAccount = local
    ? d.account?.isGuest !== false
    : auth?.isAnonymous?.();

  ensureAppShell(taxStatus, readyProfit, totalAssets, isGuestAccount);
  if(!$("#cloudSync")){
    const badge=document.createElement("small");
    badge.id="cloudSync";
    $(".mobTopActions, .cmdTopRight")?.prepend(badge);
  }
  showSync();

  const bannersEl = $("#banners");
  const bannersHtml = buildBannersHtml();
  if (bannersEl && bannersHtml !== lastBannerHtml) {
    bannersEl.innerHTML = bannersHtml;
    lastBannerHtml = bannersHtml;
    paint(bannersEl);
  }

  const stageEl = $("#stage");
  if(stageEl) stageEl.dataset.sector=section;
  if (!stageEl) return;

  // Keep local selection valid
  if (section === 1) {
    const ownBiz = ownedAllBusinesses(p);
    const list = tab === 1 ? ownBiz : businesses;
    if (!list.find((a) => a.id === selectedBiz) && list.length) {
      selectedBiz = list[0].id;
    }
  } else if (section === 2) {
    const baseList = tab === 1 ? owned(p, houses) : houses;
    const filtered = baseList.filter((a) => !filter || a.category === filter);
    if (!filtered.find((a) => a.id === selectedProp) && filtered.length) {
      selectedProp = filtered[0].id;
    }
  } else if (section === 3 && tab !== 2) {
    const targetCur = tab === 1 ? "BC" : "WC";
    const instruments = d.q.filter((a) => a.c === targetCur);
    if (!instruments.find((a) => a.id === selectedMarket) && instruments.length) {
      selectedMarket = instruments[0].id;
    }
  } else if (section === 4) {
    const chosen = (tab ? owned(p, vehicles) : vehicles).filter(
      (a) => matchesFleet(a, filter) && (!grade||a.tierLabel===grade),
    );
    const activeVeh = chosen.find((v) => v.id === featured) || chosen[0];
    if (activeVeh) featured = activeVeh.id;
  }

  const seq = ++renderSeq;
  if (!loadedModules[section]) {
    stageEl.innerHTML = `<div class="glassPanel stageLoader"><p class="mutedProse">Loading ${esc(nav[section])}…</p><div class="loaderTrack"><div class="loaderBar"></div></div></div>`;
  }
  const renderer = await resolveSectionRenderer(section);
  if (seq !== renderSeq || !p) return;

  let retry = null;
  try {
    retry = JSON.parse(localStorage.retry || "null");
  } catch {}

  const sig = buildStateSignature(d, p);
  if (!force && sig === lastStageSignature && stageEl.childElementCount > 0) {
    updateClock();
    return;
  }
  lastStageSignature = sig;

  const prevTicker=$("#tickerSearch")?.value;
  stageEl.innerHTML = renderer({
    d,
    p,
    now,
    tab,
    grade,filter,
    page,
    app,
    payTab,
    packFilter,
    simTab,
    simHistFilter,
    chat,
    offset,
    settings,
    hideBalance,
    selectedBiz,
    selectedProp,
    selectedMarket,
    chartMinutes,
    featured,
    user,
    local,
    errorLog,
    tabId: TAB_ID,
    appVersion: APP_VERSION,
    retry,
    isMobile: isMobileView,
  });

  paint(stageEl);
  refreshListings();
  updateClock();
  if($("#tickerSearch")){
    if(prevTicker&&!force){$("#tickerSearch").value=prevTicker;filterTickers($("#tickerSearch"))}
    const picked=$(".rosterRow.selected, .exchange .mobChipScroller .chipBtn.active");
    if(picked&&!picked.hidden){
      const parent=picked.parentElement;
      parent.scrollLeft=picked.offsetLeft-parent.offsetLeft-(parent.clientWidth-picked.offsetWidth)/2;
      parent.scrollTop=picked.offsetTop-parent.offsetTop-(parent.clientHeight-picked.offsetHeight)/2;
    }
  }
  const threadEl = $("#thread");
  if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;

}

// Separate from purchase dialogs and the name form. Never replace typed input on a heartbeat.
function showBgChallengeModal() {
  const ch = p?.security?.challenge;
  let gate = $("#resumeGate");
  if (!ch || p.security.tabConflict || updateState) {
    gate?.remove();
    return;
  }
  if (!gate) {
    gate = document.createElement("dialog");
    gate.id = "resumeGate";
    gate.setAttribute("aria-labelledby","resumeTitle");
    gate.oncancel = event => event.preventDefault();
    document.body.append(gate);
  }
  if (gate.dataset.challenge !== ch.id) {
    gate.dataset.challenge = ch.id;
    gate.innerHTML = `<div class="bgVerifyBox">
      <small class="kicker">Empire security</small>
      <h2 id="resumeTitle">Welcome back</h2>
      <p>After 2 minutes away, enter the six characters shown here to resume. No SMS or email needed.</p>
      <div class="challengeSvgWrap">${ch.svg}</div>
      <div class="resumeStatus">Time left <b id="bgCountdown" data-exp="${ch.expiresAt}">${Math.max(0,Math.ceil((ch.expiresAt-liveNow(d,syncAt))/1000))}s</b>
      <span id="resumeTries"></span></div>
      <div role="alert" id="resumeError"></div>
      ${form("bgVerify",'<input required name="code" type="text" minlength="6" maxlength="6" spellcheck="false" autocomplete="off" autocapitalize="characters" placeholder="6-character code" aria-label="Verification code">',"Verify & Resume")}
    </div>`;
  }
  $("#resumeTries").textContent = Math.max(0,(ch.maxAttempts||5)-(ch.attempts||0))+" tries left";
  if (!gate.open) gate.showModal();
}

// Only a visible online app can start the next unit. SIM time is shared across apps.
let startingData=false, dataRetryAt=0;
async function ensureMobileData(){
  if(startingData || queued || section!==5 || !webApps.includes(app) ||
     (app===0 && payTab==="tax") || document.hidden || !navigator.onLine ||
     updateState || !p?.sim || p.namePending || p.security?.challenge ||
     p.security?.tabConflict || onData(p.sim,liveNow(d,syncAt)) ||
     !canStartData(p.sim) || Date.now()<dataRetryAt)return;
  startingData=true;
  try{
    const cmd={op:"connectData",autoData:true};
    if(!(await sync(cmd,true))){
      dataRetryAt=Date.now()+5000;
      const note=$("[data-connecting]");
      if(note)note.textContent="Reconnecting…";
    }
  }finally{startingData=false}
}
function updateClock() {
  const el = $("#countdown");
  if (el && el.dataset.seconds !== undefined) {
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
      Math.ceil((Number(bg.dataset.exp) - liveNow(d, syncAt)) / 1000),
    );
    bg.textContent = rem + "s";
  }
  if (p) {
    const now = liveNow(d, syncAt);
    ensureMobileData();
    const netClock=$("[data-net-clock]");
    if(netClock){
      const seconds=Math.max(0,Math.ceil((p.sim.dataUntil-now)/1000));
      netClock.textContent=seconds?(p.sim.dataSource==="package"?"Package data":money(p.sim.prepaid||0)+" BC · 5/min"):"Connecting…";
      if(!seconds&&!queued&&!startingData&&!modal.open&&!$("form :focus"))render(true);
    }
    document.querySelectorAll("[data-rent]").forEach((node) => {
      const ref = node.dataset.rent;
      const cents =
        ref === "all"
          ? totalAccruedRent(p, now)
          : accruedRent(find(ref), p.own[ref], now);
      node.textContent = "+" + money(cents) + " WC";
    });
  }
}
setInterval(updateClock, 1000);

function reportSheet() {
  return `<div class="splitPair">${box(
    "Operating Performance",
    `<small class="kicker">Net WC per shift statement</small>` +
      chart(d.trend.map((l) => (l.gross - l.expense)/(l.c==="BC"?4:1))) +
      d.trend
        .slice(-3)
        .reverse()
        .map((l) =>
          row(
            find(l.ref)?.name || l.ref,
            `<span class="num">${Math.round((l.gross - l.expense) * 100) / 100} ${l.c}</span>`,
          ),
        )
        .join(""),
  )}
 ${box(
   "Quick Navigation",
   `<div class="actionStack">` +
     button(icon("ChartNoAxesCombined") + "Trade Markets", "nav:3", "btnGhost fullWidth") +
     button(icon("Wallet") + "Open Empire Pay", "app:0", "btnPrimary fullWidth") +
     button(icon("Files") + "View Records", "nav:6", "btnGhost fullWidth") +
     `</div>`,
 )}</div>
 ${box("Recent Ledger Entries", history(d.logs.slice(0, 4)))}`;
}

function wallet(op, suggested=0) {
  const transfer = op === "transfer";
  if(transfer && !local && auth.isAnonymous()) return dialog("Send money",blank("Only Google players can send funds. Guest accounts stay separate."));
  if(transfer&&!onData(p.sim,liveNow(d,syncAt)))return act("app:0");
  if (transfer && !others(d, p).length)
    return dialog("P2P Transfer", blank("No other players online in directory yet."));
  const title =
    op === "deposit"
      ? "Bank Deposit (BC)"
      : op === "withdraw"
        ? "Bank Withdraw (BC)"
        : op === "exchange"
          ? "Currency Conversion (5% Tax)"
          : "P2P Transfer (2.5% tax)";

  dialog(
    title,
    row("Wallet BC / WC / BE", `<span class="num">${money(p.BC)} BC · ${money(p.WC)} WC · ${money(p.BE)} BE</span>`) +
      row("BC Bank Vault", `<span class="num">${money(p.bank)} BC</span>`) +
      (transfer?row("SIM fee",d.simPolicy.hasActivePackage?"Included":"15 BC prepaid")+row("Transfers left today",String(d.simPolicy.remainingCount))+row("Single / remaining BC eq.",d.simPolicy.maxPerTransfer.toLocaleString()+" / "+d.simPolicy.remainingAmount.toLocaleString()):"")+
      form(
        op,
        (transfer
          ? '<select name="to">' +
            others(d, p)
              .map(
                (u) =>
                  `<option value="${dirId(u)}">${esc(u.name)} · UID ${dirId(u)}${u.simId ? " · SIM " + u.simId : ""}</option>`,
              )
              .join("") +
            '</select><input name="toManual" type="text" inputmode="numeric" pattern="\\d{9}" maxlength="9" placeholder="Or enter 9-digit UID / SIM number (optional)" aria-label="9-digit UID or SIM number"><select name="c"><option value="BC">Black Cash (BC)</option><option value="WC">White Cash (WC)</option></select><p class="mutedProse">Cash transfer tax 2.5%. Earned limit: ' +
            money(p.earned) +
            " BC eq.</p>"
          : op === "exchange"
            ? `<input type="hidden" name="from" value="BC"><input type="hidden" name="c" value="WC">
              <p class="mutedProse">100 BC → 23.75 WC after tax. One way only. Keep BC for taxes. BE is earned only. Daily cap: ${ECONOMY_CONFIG.dailyConversionCapBC.toLocaleString()} BC eq.</p>`
            : op === "deposit"
              ? '<p class="mutedProse">Move Black Cash (BC) into your Personal BC Bank Vault.</p>'
              : '<p class="mutedProse">Withdraw Black Cash (BC) from your Personal BC Bank Vault.</p>') +
          input("qty", op === "exchange" ? "Amount in BC" : "Amount", "number"),
        "Preview Transaction",
      ),
  );
  if(op==="exchange" && suggested>0) $("dialog input[name=qty]").value=suggested;
}

function detail(id) {
  const a = find(id);
  if (!a) return toast("Asset not found");
  const now = liveNow(d, syncAt);
  const o = p.own[id],
    u = o && a.driver && upgrade(a, o.level);
  const readyRent = a?.rent && o ? accruedRent(a, o, now) : 0;
  const readyProfit = a?.driver && o ? o.uncollected || 0 : 0;
  const upgradeMinsLeft =
    o?.end && o.end > d.t ? Math.ceil((o.end - d.t) / 60000) : 0;
  const cur = a.c || "BC";
  const isSim = a.kind === "SIM";
  const ownedSimTier = isSim && p.sim ? Number(p.sim.type.slice(1)) : -1;
  const thisSimTier = isSim ? Number(id.slice(1)) : -1;
  const pTax = getPurchaseTaxRate(a);
  const taxPriceCents = Math.round(a.price * 100 * pTax.rate);
  const bcNeeded=Math.max(0,Math.ceil((a.price*100+taxPriceCents-p.WC)/23.75));
  const dailyTax = computeDailyAssetTax(a, o || { level: 1 });
  const dailyStr = CURRENCIES.filter((c) => dailyTax[c] > 0)
    .map((c) => `${money(dailyTax[c])} ${c}`)
    .join(" + ");

  dialog(
    esc(a.name),
    row(esc(a.category || a.kind), `${id}${a.tierLabel ? " · " + esc(a.tierLabel) : ""}`) +
      (o?.paidCurrency?row("Purchase record",money(o.paidPrice*100)+" "+o.paidCurrency):"")+
      (o?.edition?row("Auction edition",o.edition):"")+
      row(o?"Current catalog price":"Base price", `<span class="num">${a.price.toLocaleString()} ${cur}</span>`) +
      row(`Purchase tax (${Number((pTax.rate * 100).toFixed(2))}%)`, `<span class="num">${money(taxPriceCents)} ${cur}</span>`) +
      row("Total checkout price", `<strong class="num goldText">${money(a.price * 100 + taxPriceCents)} ${cur}</strong>`) +
      ((o?.paidCurrency||cur)==="WC"&&(a.driver||a.rent)?row("Ownership bonus",o?.rewardAt?"1 BE on "+date(o.rewardAt):"1 BE every 24 hours"):"")+
      ((o?.paidCurrency||a.c)==="BE"?row("Resale","Permanent · cannot sell"):!o&&(a.driver||a.rent||a.kind==="Vehicle")?row("Resale after tax","35–40% of base price in "+cur+" · depends on condition"):"")+
      (dailyStr ? row("Base daily tax before card discount", `<span class="num">${dailyStr}</span>`) : "") +
      (a.peak!=null?row("Peak sales · Pakistan",a.peak+":00–"+((a.peak+6)%24)+":00 · +12%") +row("Off peak","−4% sales"):"")+
      (a.vacancy?row("Tenant turnover per shift",(a.vacancy*100).toFixed(1)+"%"):"")+
      (a.wear?row("Wear per day",+a.wear.toFixed(2)+" pts"):"")+
      (a.driver&&o?analysis(o):"")+
      (a.driver
        ? row("Demand driver", esc(a.driver)) +
          row("Base sales / costs per 10 min", `<span class="num">${a.gross.toFixed(2)} / ${a.cost.toFixed(2)} WC</span>`) +
          row("Profit Settlement", "Manual Collect (WC only)") +
          '<p class="mutedProse">Sales vary. Each 10-minute shift can earn WC or make a loss. Collect manually. Offline net earnings run at 20% for up to 24h. Taxes stay full.</p>'
        : a.rent
          ? row(esc(a.area), esc(a.size)) +
            row("Rent / upkeep per 10 min", `<span class="num">${a.rent.toFixed(2)} / ${a.cost.toFixed(2)} ${ECONOMY_CONFIG.rentCurrency}</span>`) +
            '<p class="mutedProse">Find a tenant to earn rent every 10 minutes. Upkeep continues during vacancies. Offline net earnings run at 20% for up to 24h. Taxes stay full.</p>'
          : "") +
      (a.desc ? `<p class="mutedProse">${esc(a.desc)}${a.status ? " · " + esc(a.status) : ""}</p>` : "") +
      (a.sim&&cur==="BC"&&p.sim?button("Pay with prepaid · "+money(p.sim.prepaid||0)+" available","prepay:"+id,"btnGhost fullWidth"):"")+
      (a.minutes || a.sms || a.dataMb
        ? row("Package Allowances", `${formatDataMb(a.dataMb || 0)} Data · ${a.minutes || 0}m Call · ${a.sms || 0} SMS (${a.days}d)`) +

          '<p class="mutedProse">Benefits calculate strictly from base package cost; mandatory +2.5% purchase tax applies.</p>'
        : "") +
      (isSim && p.sim?.type === id
        ? row("Installed SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) +
          row("Prepaid",money(p.sim.prepaid||0)) +
          button("Open SIM Home", "openSimTab:home", "btnPrimary")
        : isSim && ownedSimTier > thisSimTier
          ? row("Current SIM", esc(find(p.sim.type).name)) +
            '<p class="mutedProse">You already own a higher SIM tier.</p>'
          : o
            ? row("Owned since", date(o.t)) +
              (o.receipt ? `<div style="margin:6px 0;">${button("Ownership Document", "receipt:" + o.receipt, "btnGhost")}</div>` : "") +
              (a.driver || a.rent
                ? row("Lifetime net", `<span class="num">${money(o.profit || 0)} WC</span>`) +
                  row("Arrears", `<span class="num">${money(o.arrears || 0)} WC</span>`) +
                  row("Condition", `${o.condition??100}% · lower condition reduces earnings`) +
                  (a.driver&&(o.condition??100)<100?button("Maintain business","repairBusiness:"+id,"btnGhost"):"")+
                  (resale(a,o)?button("Review sale","reviewSale:"+id,"btnAccent"):"")
                : "") +
              (a.driver
                ? row("Level", `<span class="num">${o.level} / 10</span>`) +
                  row("Profit Ready", `<span class="num pos">${money(readyProfit)} WC</span>`) +
                  `<div class="actionCluster" style="margin:8px 0;">` +
                  (readyProfit > 0 ? button(icon("Coins") + "Collect Profit", "collectProfit:" + id, "btnPrimary") : "") +
                  button(o.paused ? "Resume Operations" : "Pause Operations", "pause:" + id, "btnGhost") +
                  (o.level < 10 && !o.end
                    ? button(`Upgrade → L${o.level + 1} (${u.minutes}m · ${u.price} ${u.c} + 2.5%)`, "upgrade:" + id, "btnAccent")
                    : "") +
                  `</div>` +
                  (o.end
                    ? row("Upgrading", `${upgradeMinsLeft ? upgradeMinsLeft + " min left · " : ""}${date(o.end)}`)
                    : o.level >= 10
                      ? '<p class="mutedProse">Max business level reached (10/10).</p>'
                      : "")
                : a.rent
                  ? row("Tenant", esc(o.tenant || "Vacant")) +
                    `<div class="actionCluster" style="margin:8px 0;">` +
                    ((o.condition ?? 100) < 100
                      ? button(icon("Wrench") + `Repair Property (${o.condition.toFixed(2)}%)`, "repairProperty:" + id, "btnGhost")
                      : "") +
                    (readyRent
                      ? button(icon("Coins") + "Collect Rent", "collectRent:" + id, "btnPrimary")
                      : o.tenant ? "" : button(icon("User") + "Find Tenant", "lease:" + id, "btnPrimary")) +
                    `</div>` +
                    (readyRent || o.tenant
                      ? row("Accrued Rent Ready", `<span data-rent="${id}" class="num pos">+${money(readyRent)} WC</span>`)
                      : "")
                  : row("Registration", "BE-" + reference(o.receipt || id).slice(-9)) +
                    row("Condition", `<span class="num">${Math.round(o.condition ?? 100)}%</span>`) +
                    `<div class="actionCluster" style="margin:8px 0;">` +
                    ((o.condition ?? 100) < 100 ? button(icon("Wrench") + "Service & Repair", "repairVehicle:" + id, "btnGhost") : "") +
                    (resale(a,o)?button("Sell / Trade-In", "reviewSale:" + id, "btnAccent"):"") +
                    `</div>`) +
              history(d.byAsset[id] || [])
            : a.legacy
              ? '<p class="mutedProse">Legacy item — preserved read-only.</p>'
              : cur==="WC" && p.WC<a.price*100+taxPriceCents ? `<button class="btnPrimary fullWidth" data-act="wallet:exchange" data-suggested="${bcNeeded}">Exchange ${money(bcNeeded*100)} BC for ${money(fxQuote(bcNeeded,"BC").credit)} WC</button>` : button("Review & Sign Agreement", "buy:" + id, "btnPrimary fullWidth")),
  );
}

function checkout(op, ref) {
  const a = find(ref),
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
        : `<div class="glassSubCard"><small class="kicker">9-Digit SIM Number (Optional)</small><input id="checkoutSimNumber" type="text" inputmode="numeric" pattern="\\d{9}" minlength="9" maxlength="9" placeholder="Leave blank for random 9-digit number"><p class="mutedProse">Custom number adds +${CUSTOM_SIM_FEE_WC} WC + 2.5% tax.</p></div>`
      : "";
  dialog(
    a.kind === "Property" ? "Property Purchase Agreement" : "Purchase Agreement",
    row("Catalog code", ref) +
      row("Payment",u.c+" wallet") +
      row("Base Price", `<span class="num">${money(baseCents)} ${u.c}</span>`) +
      row(`Purchase Tax (${(taxRate * 100).toFixed(1).replace(".0", "")}%)`, `<span class="num">${money(taxCents)} ${u.c}</span>`) +
      row("Total Payable", `<strong class="num goldText">${money(totalCents)} ${u.c}</strong>`) +
      simCustomInput +
      '<p class="mutedProse">Hold button for 1 second to authorize payment. Failed checks produce zero partial charges.</p>' +
      button(icon("Fingerprint") + "Hold to Sign", "hold", "btnPrimary fullWidth"),
  );
}

function receipt(id) {
  const l =
    d.logs?.find((v) => v.id === id) || d.deals?.find(v=>v.id===id)||
    d.documents?.find((v) => v.id === id) ||
    d.purchases?.find((v) => v.id === id) ||
    d.taxReceipts?.find((v) => v.id === id) ||
    Object.values(d.byAsset || {})
      .flat()
      .find((v) => v.id === id);
  if (!l) return toast("Open the receipt from My Records");
  const a = find(l.ref);
  dialog(
    l.simToBank
      ? "SIM → BC Bank Transfer Receipt"
      : a && p.own[l.ref]?.receipt === id
        ? a.kind === "Vehicle"
          ? "Vehicle Registration & Tax Receipt"
          : a.kind + " Deed & Tax Receipt"
        : l.isTaxReceipt
          ? "Official Tax Receipt"
          : "Transaction Receipt",
    paySlip("Successful",l.prepaidDebit?"−"+money(l.prepaidDebit)+" prepaid":(l.delta>0?"+":"")+money(l.delta)+" "+l.c,l.txId||l.id,
    row("Settled", date(l.t)) +
      (l.prepaidCredit?row("Prepaid credit","+"+money(l.prepaidCredit)):"")+
      (l.simFee!=null?row("SIM charge",l.simFee?money(l.simFee)+" BC prepaid":"Included"):"")+
      (l.prepaidDebit?row("Prepaid debit","−"+money(l.prepaidDebit)):"")+

      row("Holder", `<span class="num">${esc(myId(p))}</span>`) +
      row("Item", esc(l.label)) +
      (l.destination ? row("Destination", esc(l.destination)) : "") +
      (l.recipientName ? row("Recipient", `${esc(l.recipientName)} (${esc(l.recipientUid)})`) : "") +
      (l.senderName ? row("Sender", `${esc(l.senderName)} (${esc(l.senderUid)})`) : "") +

      (l.baseCents !== undefined
        ? row("Base Amount", `<span class="num">${money(l.baseCents)} ${esc(l.c)}</span>`)
        : "") +
      (l.taxRate !== undefined
        ? row("Tax / Fee Rate", (l.taxRate * 100).toFixed(2).replace(/\.00$/, "") + "%")
        : "") +
      row("Tax / Fee", `<span class="num">${money(l.taxCents ?? l.fee ?? 0)} ${esc(l.c)}</span>`) +
      (l.simToBank
        ? (l.simDelta ? row("Sender SIM Debit", `<span class="num neg">${money(l.simDelta)} WC</span>`) : "") +
          (l.bankDelta ? row("Recipient BC Bank Credit", `<span class="num pos">+${money(l.bankDelta)} BC</span>`) : "")
        : row("Wallet Net Change", `<span class="num">${l.delta > 0 ? "+" : ""}${money(l.delta)} ${esc(l.c)}</span>`)) +
      (l.credit ? row("Received",money(l.credit)+" "+l.toCur):"")+
      (l.profitWC ? row("Realized gain",money(l.profitWC)+" WC"):"")+
      (l.taxType ? row("Tax Classification", esc(l.taxType)) : "") +
      (a?.kind === "Vehicle" ? row("Plate", "BE-" + reference(id).slice(-9)) : "") +
      (l.shifts
        ? row("Gross / Costs", `${l.gross} / ${l.expense}`) +
          row("Occupied Shifts", String(l.occupied)) +
          (l.collectableDelta
            ? row("Added to Collectable Pool", `<span class="num pos">+${money(l.collectableDelta)} ${l.c}</span>`)
            : "") +
          (l.changes ? `<p class="mutedProse">${esc(l.changes)}</p>` : "")
        : "") +
      (l.quantity ? row("Unit Price", `<span class="num">${money(l.unit)} ${l.c}</span>`) : "")),
  );
}

// =====================================================================
// NAVIGATION, ACTIONS & PREFERENCES
// =====================================================================
function applyPrefs() {
  const q = settings.quality || "auto";
  const eco =
    q === "eco" ||
    settings.motion === false ||
    (q === "auto" && reducedMotionMedia.matches);
  document.body.className = [
    eco ? "still" : "",
    settings.compact !== false ? "compact" : "",
    "quality-" + q,
  ]
    .filter(Boolean)
    .join(" ");
  try {
    localStorage.prefs = JSON.stringify(settings);
  } catch {}
}

let queryText="", priceOrder="", chartMinutes=30;
function refreshListings(){
 const q=$("#findListing");
 if(!q)return;
 if(q.value!==queryText)q.value=queryText;
 $("#priceOrder").value=priceOrder;
 for(const b of document.querySelectorAll(".shortcuts button"))b.classList.toggle("chosen",b.dataset.act==="narrow:"+queryText);
 const cards=[...document.querySelectorAll("[data-listing]")];
 let hits=0;
 for(const c of cards){
  c.hidden=!c.dataset.listing.toLowerCase().includes(queryText.trim().toLowerCase());
  if(!c.hidden)hits++;
 }
 cards.sort((a,b)=>Number(priceOrder)*(Number(a.dataset.price)-Number(b.dataset.price))).forEach((c,i)=>c.style.order=i);
 $("#emptyList").hidden=hits>0;
 const hero=$(".showroomStage");
 if(hero)hero.hidden=!!queryText.trim()&&!cards.some(c=>!c.hidden&&c.classList.contains("selected"));
}
function go(i) {
  queryText=priceOrder="";
  section = i;
  tab = 0;
  if (i === 5) app = -1;
  grade = filter = chat = "";
  page = offset = 0;
  if (modal.open) modal.close();
  document.querySelector("main")?.scrollTo(0,0);
  window.scrollTo(0, 0);
}

async function act(action, source) {
  const [op, id] = action.split(":"),
    i = Number(id);
  if (op === "close") {
    pending = null;
    return modal.close();
  }
  if(op==="narrow"){
    queryText=id;
    refreshListings();
    return;
  }
  if(op==="openQuote"){
    const asset=d.q.find(q=>q.id===id);
    if(!asset)return;
    go(3);tab=asset.c==="WC"?0:1;selectedMarket=id;
    return render(true);
  }
  if(op==="club")return dialog("Empire Club",club(d,p,i));
  if(op==="plan"){
    const ref=action.split(":")[2],a=find(ref),plan=service(a,p.own[ref],id);
    return dialog(plan.title,row("Asset",esc(a.name))+row("Term",plan.days+" days")+row("Prepaid",money(plan.base)+" "+plan.c)+row("Service tax",money(plan.tax)+" "+plan.c)+button("Confirm · "+money(plan.total)+" "+plan.c,"sign:"+id+":"+ref,"btnPrimary"));
  }
  if(op==="sign"){
    if(await sync({op:id,ref:action.split(":")[2]}))return act("club:0");
    return;
  }
  if(op==="depart")return dialog("Leave company?",'<p>Both partners lose the 1% bonus. You keep your own assets.</p>'+button("Confirm departure","leaveCompany","btnPrimary"));
  if(["acceptPartner","declinePartner","leaveCompany"].includes(op)){
    const cmd=op==="declinePartner"?{op}:op==="leaveCompany"?{op,to:p.company?.uid}:{op,to:p.invite?.uid,invite:p.invite?.id};
    if(await sync(cmd))return act("club:1");
    return;
  }
  if(op==="bid"){
    const [,period,ref,n]=action.split(":");
    if(await sync({op,period:+period,ref,qty:+n}))return act("club:2");
    return;
  }
  if(op==="grade"){grade=id;queryText=priceOrder="";return render(true)}
  if(op==="baz"){$("#adKind").value=id;return filterAds()}
  if (op === "toggleMask") {
    hideBalance = !hideBalance;
    return render(true);
  }
  if (op === "selectBiz") {
    selectedBiz = id;
    return render(true);
  }
  if (op === "selectProp") {
    selectedProp = id;
    return render(true);
  }
  if (op === "selectMarket") {
    selectedMarket = id;
    return render(true);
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
    return render(true);
  }
  if (op === "payTab") {
    payTab = id;
    return render(true);
  }
  if (op === "packFilter") {
    packFilter = id;
    return render(true);
  }
  if(op==="balanceSave")return sync({op,enabled:id==="on"});
  if (op === "simTab") {
    app=id==="market"?2:1;
    simTab = id;
    return render(true);
  }
  if (op === "simHistFilter") {
    simHistFilter = id;
    return render(true);
  }
  if (op === "openSimTab") {
    go(5);
    app=id==="market"?2:1;
    simTab = id || "home";
    return render(true);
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
      `<div class="card">EMPIRE PAY · DOWNFALL<br><br>5241 &nbsp; •••• &nbsp; •••• &nbsp; ${esc(myId(p).slice(-4))}<p>${esc(p.name)} · Virtual NFC Card</p></div>` +
        row("Account ID", myId(p)) +
        row("Available BC", (hideBalance?"••••":money(p.BC)) + " BC") +
        row("Available WC", (hideBalance?"••••":money(p.WC)) + " WC") +
        row("Available BE", (hideBalance?"••••":money(p.BE)) + " BE") +
        row("Daily FX Cap", `${ECONOMY_CONFIG.dailyConversionCapBC.toLocaleString()} BC eq`),
    );
  if (op === "receiveQR")
    return dialog(
      "Receive Money · Empire Pay",
      `<div class="payId"><b>${esc(myId(p))}</b>${button(icon("Copy")+" Copy ID","copyVal:"+myId(p),"btnPrimary")}</div>` +
        row("Account Holder", esc(p.name)) +

        (p.sim ? row("SIM Number", `<span class="num">${esc(p.sim.id)}</span>`) : "") +
        '<p class="mutedProse">Share your 9-digit Account ID or SIM number to receive P2P transfers (works even while frozen).</p>',
    );
  if (op === "reportSheet") return dialog("Empire Shift Report", reportSheet());
  if(op==="window"&&[5,15,30].includes(i)){chartMinutes=i;return render(true)}
  if (op === "showcase") {
    featured = id;
    await render(true);
    document.querySelector(".showroomStage")?.scrollIntoView({ block: "nearest" });
    return;
  }
  if(op==="fleet"){queryText="";filter=id; featured="";return render(true)}
  if (op === "cycle") {
    const list = (tab ? owned(p, vehicles) : vehicles).filter(
      (a) => matchesFleet(a, filter) && (!grade||a.tierLabel===grade),
    );
    if (!list.length) return;
    const index = Math.max(
      0,
      list.findIndex((a) => a.id === featured),
    );
    featured = list[(index + Number(id) + list.length) % list.length].id;
    return render(true);
  }
  if (op === "resume") return sync();
  if (op === "guest" || op === "google") {
    if (local) {
      if (op === "google")
        return dialog(
          "Sign in with Google",
          '<p class="mutedProse">Sign in with your Google email to create or restore your empire.</p>' +
            form(
              "googleLogin",
              input("email", "Google email", "email"),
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
    if (savedAction()) return toast("Resolve the pending request first");
    return dialog(
      "Sign out",
      '<p class="mutedProse">Sign out? Guest access is lost permanently on sign-out. Google accounts can sign back in.</p>' +
        `<div class="actionCluster">${button("Sign out", "confirmLogout", "btnPrimary")}${button("Cancel", "close", "btnGhost")}</div>`,
    );
  }
  if (op === "confirmLogout") {
    modal.close();
    if(d.calls?.some(c=>!c.end))await voice.control("end").catch(voice.stop);
    voice.stop();
    go(0);
    return local ? sync({ op: "logout" }) : auth.logout();
  }
  if (op === "more")
    return dialog(
      "Game Sectors",
      `<div class="actionStack">` +
        [3, 4, 6, 7]
          .map((j) =>
            button(icon(ni[j]) + nav[j], "nav:" + j, "btnGhost fullWidth"),
          )
          .join("") +
        `</div>`,
    );
  if(op==="cards"&&!onData(p.sim,liveNow(d,syncAt)))return act("app:8");
  if(op==="cards")return dialog("Credit cards",cardCenter(p));
  if(op==="chooseCard"){
    const card=cards.find(v=>v.id===id);
    pending={op:p.cards?.[id]?"cardEquip":"cardBuy",ref:id};
    return dialog(card.name+" card",row("Required deposit",card.min.toLocaleString()+" BC")+row("Daily tax saving",+(card.discount*100).toFixed(1)+"%")+row("Profit bonus",card.profit/10+"%")+row("Cost",p.cards?.[id]?"Owned":card.price.toLocaleString("en-US")+" "+card.c)+button("Confirm & equip","equip:"+id,"btnPrimary"));
  }
  if(op==="equip"){
    const cmd=pending;
    if(!cmd||cmd.ref!==id)return;
    pending=null;
    if(await sync(cmd)){
      if(cmd.op==="cardBuy")receipt(cmd.id);
      else dialog("Credit cards",cardCenter(p));
    }else paymentError(cmd);
    return;
  }
  if(op==="takeCash"){
    if(await sync({op:"cashback",start:p.cashback.start,day:p.cashback.day}))return act("events");
    return;
  }
  if(op==="adEdit"){
    const a=find(id),[min,max]=listingRange(a,p.own[id]),o=p.own[id];
    return dialog("List "+esc(a.name),row("Price range",min+"–"+max+" "+a.c)+
      form("askPrice",`<input name="ref" type="hidden" value="${id}"><input type="number" name="qty" required min="${min}" max="${max}" value="${d.listings.find(v=>v.key===o.listing)?.qty||max}">`,"Review listing"));
  }
  if(op==="unlist"||op==="adBuy"){
    const ad=d.listings.find(v=>v.key===id);
    if(!ad)return toast("Listing no longer available");
    if(op==="unlist"){await sync({op:"cancelAd",listing:id,ref:ad.ref});return}
    pending={op:"buyAd",listing:id,to:ad.owner,ref:ad.ref,qty:ad.qty};
    return dialog("Marketplace checkout",row("Seller",d.directory?.some(u=>u.uid===ad.owner)?playerName(d,ad.owner):"Player "+reference(ad.owner))+row("Buyer fee","0 "+ad.c)+row("Total",ad.qty+" "+ad.c)+row("Minimum condition",ad.floor+"%")+
     '<p>Player resale is locked after purchase. Daily ownership tax follows the asset.</p>'+button("Confirm purchase","commit","btnPrimary"));
  }
  if(op==="prepay"){
    const a=find(id),total=a.price*100+Math.round(a.price*100*.025);
    pending={op:"buy",ref:id,prepaid:true};
    return dialog("Pay with prepaid",row("Package price",a.price+" prepaid")+row("Tax (2.5%)",money(total-a.price*100))+row("Prepaid including tax",money(total))+button("Confirm","commit","btnPrimary"));
  }
  if(op==="goals")return dialog("Daily goals",goals(p,d));
  if(op==="badge"){
    if(await sync({op:"claimGoal",ref:id,day:p.daily.day}))dialog("Daily goals",goals(p,d));
    return;
  }
  if(op==="events")return dialog("Global events",'<div id="campaign">'+promotion(d,p)+"</div>"+eventPanel(d.t));
  if(op==="finance"){
    if(await sync({op:"view",month:id||"current"})&&d.report)dialog("Monthly financial plan",reports(p,d.report));
    return;
  }
  if(op==="markAlerts"){
    if(await sync({op:"readAlerts"}))dialog("Notifications",inbox(p));
    return;
  }
  if(op==="alerts")return dialog("Notifications",button(d.unread+" unread messages","app:4","btnPrimary fullWidth")+inbox(p));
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
    if(i===0)payTab="overview";
    if (i === 1) simTab = "home";
    if (i === 2) simTab = "market";
  }
  if (op === "tab") {
    queryText=priceOrder="";
    tab = i;
    grade = filter = "";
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
    settings.quality = ["auto", "high", "balanced", "eco"].includes(id)
      ? id
      : "auto";
    applyPrefs();
    if (user)
      auth
        .savePrefs(user.uid, settings)
        .catch(() => toast("Preferences saved locally"));
  }
  if (op === "detail") return detail(id);
  if (op === "receipt") return receipt(id);
  if (op === "wallet") return wallet(id,Number(source?.dataset?.suggested)||0);
  if (op === "buy" || op === "upgrade") return checkout(op, id);
  if (op === "hold") return;
  if (op === "commit") {
    if (!pending) return;
    if (!pending || !modal.open) return;
    const cmd = pending;
    pending = null;
    modal.innerHTML = '<div class="modalBody"><p class="mutedProse">Validating transaction…</p></div>';
    page = 0;
    if (await sync(cmd)) {
      notify("Transaction settled");
      receipt(cmd.id);
    } else if (modal.open) {
      paymentError(cmd);
    }
    return;
  }
  if (op === "retry") {
    const retry = JSON.parse(localStorage.retry);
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
    const before = p.WC;
    if (await sync({ op: "collectProfit", ref: id || "all" })) {
      const gained = Math.max(0, p.WC - before);
      toast(`Collected +${money(gained)} WC business profit!`);
      if (wasOpen && id && id !== "all") detail(id);
    }
    return;
  }
  if (["repairProperty","repairVehicle","repairBusiness"].includes(op)) {
    const a = find(id);
    const o = p.own[id];
    const {base:baseCents,tax:taxCents}=maintenance(a,o);
    const repairCur=ownershipTerms(a,o).c;
    pending = { op, ref: id };
    return dialog(
      "Confirm "+a.kind+" maintenance",
      row("Asset", esc(a?.name || id)) +
        row("Condition", `${o?.condition ?? 100}% → 100%`) +
        row("Service Base Cost", money(baseCents) + " "+repairCur) +
        row("Purchase Tax (2.5%)", money(taxCents) + " "+repairCur) +
        row("Total Payable", `<strong class="num goldText">${money(baseCents + taxCents)} ${repairCur}</strong>`) +
        button("Confirm Repair", "commit", "btnPrimary fullWidth"),
    );
  }
  if(op==="reviewSale"){
    const a=find(id);
    return showSale({op:"sellAsset",ref:id},"Sell · "+esc(a.name),()=>{
      const own=p.own[id];
      const {paid,c,rate,net,tax,gross}=resale(a,own);
      const wc=(own.uncollected||0)-(own.arrears||0);
      return row("Original price",paid.toLocaleString()+" "+c)+
        row("Condition",(own.condition??100)+"%")+
        row("Dealer offer",money(gross)+" "+c)+
        row("Trade tax (2.5%)","−"+money(tax)+" "+c)+
        row("Net sale ("+Number((rate*100).toFixed(3))+"%)",money(net)+" "+c)+
        (wc?row("Final operating balance",money(wc)+" WC"):"")+
        '<p class="mutedProse">Ownership and upgrades end on sale. Outstanding taxes remain payable.</p>';
    });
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
          ? `Settled ${parts.join(", ")} in Empire Pay!`
          : "Tax settlement processed!",
      );
    }
    return;
  }
  if (op === "collectRent") {
    const ownProp = owned(p, houses);
    if (!ownProp.length) {
      go(2);
      toast("Buy a property first to earn rent");
      return render(true);
    }
    if ((!id || id === "all") && !ownProp.some((a) => p.own[a.id]?.uncollected)) {
      go(2);
      tab = 1;
      toast("Rent is available after a completed occupied shift");
      return render(true);
    }
    const wasOpen = modal.open;
    const before = p.WC;
    if (await sync({ op: "collectRent", ref: id || "all" })) {
      const gained = Math.max(0, p.WC - before);
      toast(`Collected +${money(gained)} ${ECONOMY_CONFIG.rentCurrency} rent!`);
      if (wasOpen && id && id !== "all") detail(id);
    }
    return;
  }
  if (["Buy", "Sell"].includes(op)) {
    const a = d.q.find((m) => m.id === id);
    const feeLabel = (op==="Buy"?"+ ":"− ")+marketRate(a)*100+"% tax";
    return dialog(
      op + " " + id,
      form(
        "trade",
        `<input type="hidden" name="ref" value="${id}"><input type="hidden" name="quote" value="${a.quote}"><input type="hidden" name="side" value="${op}"><p class="mutedProse">${money(a.quote)} ${a.c} each (${feeLabel})</p>${op==="Buy"?`<p>Daily buy limit left · ${money(ECONOMY_CONFIG.dailyMarketCapBC*100-(p.tradeVolume||0))} BC equivalent</p>`:a.c==="BC"?"<p>Principal returns in BC. Net gains settle in WC.</p>":""}` +
          input("qty", "Quantity", "number"),
        "Review Order",
      ),
    );
  }
  if (op === "contact" || op === "block") return sync({ op, to: id });
  if (op === "report")
    return dialog(
      "Private player report",
      form(
        "report",
        '<input type="hidden" name="to" value="' + id + '">' + input("text", "Reason") + "<small>Only support UID 629315151 receives this report.</small>",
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
    const url =
      location.pathname +
      "?upd=" +
      encodeURIComponent(updateState?.buildId || updateState?.latest || Date.now());
    return location.replace(url);
  }
  if (op === "checkUpdate") return checkVersionUpdate(true);
  if (op === "dismissError") {
    dismissedErrorId = errorLog[0]?.id || "";
    return render(true);
  }
  if (op === "clearErrors") {
    errorLog.length = 0;
    dismissedErrorId = "";
    saveErrorLog();
    modal.close();
    toast("Diagnostics log cleared");
    return render(true);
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
      `<p class="mutedProse">Recent client, network, auth, and server diagnostics.</p>` +
        (errorLog.length
          ? `<div class="actionCluster" style="margin:8px 0;">${button(icon("Copy") + "Copy Report", "copyErrors", "btnGhost")}${button(icon("Trash2") + "Clear Log", "clearErrors", "btnGhost")}</div>` +
            errorLog
              .map(
                (e) =>
                  `<div class="glassSubCard" style="margin-top:8px;"><div><span class="errCode">${esc(e.code)}</span> <small class="mutedProse">${esc(e.source)} · ${date(e.time)}</small></div><strong>${esc(e.message)}</strong>${e.detail ? `<small class="mutedProse">${esc(e.detail)}</small>` : ""}</div>`,
              )
              .join("")
          : blank("No errors recorded in this session.")),
    );
  }
  if(op==="digit"){
    const field=$(".dialForm input");
    if(field)field.value=i===9?"":i===11?field.value.slice(0,-1):(field.value+(i===10?"0":String(i+1))).slice(0,9);
    return;
  }
  if (op === "dial") {
    if(!p.sim||!(p.sim.ms||p.sim.prepaid))return toast("Recharge prepaid or activate a voice package");
    toast("Requesting microphone and connecting…");
    return voice.dial(id, signal).catch((err) => {
      const message=err.name==="NotAllowedError"?"Allow microphone access in browser settings to call.":err.message;
      reportError(err,"Voice","Dial failed");
      toast(message);
    });
  }
  if (op === "voice") return voice.control(id);
  render(true);
}

document.onclick = (e) => {
  const a = e.target.closest("[data-act]");
  if(!a)return;
  const started=Date.now();
  act(a.dataset.act,a).catch((err)=>reportError(err,"Action",a.dataset.act));
  // UI-only taps still refresh the player. Collapse rapid navigation, never payments.
  clearTimeout(clickTimer);
  clickTimer=setTimeout(()=>{
    if(p && !queued && lastRequest<started && navigator.onLine && !document.hidden && !updateState)
      sync({op:"view"},true);
  },350);
};

function filterTickers(input){
 const query=input.value.trim().toLowerCase();
 const hits=new Set(d.q.filter(m=>(m.id+" "+m.name).toLowerCase().includes(query)).map(m=>m.id));
 let count=0;
 for(const el of document.querySelectorAll('[data-act^="selectMarket:"]')){
   el.hidden=!hits.has(el.dataset.act.split(":")[1]);
   if(!el.hidden)count++;
 }
 $("#noTicker").hidden=!!count;
}
function scrubPrice(e){
 const area=e.target.closest?.(".scrubArea");
 if(!area)return;
 if(e.type==="pointerdown")area.setPointerCapture(e.pointerId);
 const {left,width}=area.getBoundingClientRect();
 const values=area.dataset.prices.split(",").map(Number);
 const last=values.length-1;
 const index=Math.max(0,Math.min(last,Math.round((e.clientX-left)/width*last*500/494)));
 const line=area.querySelector("i"),tip=area.querySelector("output");
 line.hidden=tip.hidden=false;
 const x=index/last*98.8;
 line.style.left=x+"%";
 tip.style.left=Math.max(0,Math.min(width-150,width*x/100-75))+"px";
 tip.textContent=(index===last?"Now":(last-index)+"m ago")+" · "+money(values[index])+" "+area.dataset.currency;
}
document.addEventListener("pointerdown",scrubPrice);
document.addEventListener("pointermove",scrubPrice);
for(const type of ["pointercancel","pointerup","pointerout"])document.addEventListener(type,e=>{
 const area=e.target.closest?.(".scrubArea");
 if(!area||(type==="pointerout"&&area.contains(e.relatedTarget)))return;
 area.querySelector("i").hidden=area.querySelector("output").hidden=true;
});
document.oninput = (e) => {
  if(e.target.id==="tickerSearch")return filterTickers(e.target);
  if(e.target.id==="adSearch")return filterAds();
  if(e.target.id==="findListing"){queryText=e.target.value;return refreshListings()}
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
  if(["adOrder","adKind","adCurrency"].includes(e.target.id))return filterAds();
  if(e.target.id==="priceOrder"){priceOrder=e.target.value;return refreshListings()}
  if (e.target.id === "filter") {
    filter = e.target.value;
    render(true);
  }
};

document.onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target,
    x = { op: f.dataset.op, ...Object.fromEntries(new FormData(f)) };
  if(x.op==="offerBid"){
    const {period,ref}=d.auction,n=Number(x.qty);
    return dialog("Confirm binding bid",row("Edition",esc(find(ref).name)+" · "+period)+row("Bid",n+" BE")+row("Tax · 12%",money(bidTax(n))+" BE")+button("Reserve "+money(100*n+bidTax(n))+" BE","bid:"+period+":"+ref+":"+n,"btnPrimary"));
  }
  if(x.op==="schedule"||x.op==="invitePartner"){
    const submit=f.querySelector("button"),error=f.querySelector("[role=alert]");
    if(submit.disabled)return;
    submit.disabled=true;
    const cmd=x.op==="schedule"?{op:"launchCashback",eventKey:x.eventKey,start:x.when?Date.parse(x.when+"+05:00"):0}:x;
    if(await sync(cmd)){
      if(x.op==="schedule")return act("events");
      return dialog("Invitation sent","<p>Your partner has 24 hours to accept in Empire Club.</p>");
    }
    submit.disabled=false;
    error.textContent=failures.get(cmd)?.message||"Please retry.";
    return;
  }
  if (x.op === "name") {
    const submit=f.querySelector("button"), error=f.querySelector("[role=alert]");
    if(submit.disabled)return;
    submit.disabled=true;
    error.textContent="Saving your name…";
    if(!(await sync(x)) && f.isConnected){
      error.textContent=failures.get(x)?.message || "Check your connection and try again.";
      submit.disabled=false;
      f.elements.text.focus();
    }
    return;
  }
  if(x.op==="phoneDial"){
    if(!/^\d{9}$/.test(x.number)||[p.sim?.id,myId(p)].includes(x.number))return toast("Enter another player's 9-digit number");
    // The server resolves the latest number even when a new SIM has not reached the directory yet.
    return act("dial:"+x.number);
  }
  if (x.toManual?.trim()) x.to = x.toManual.trim();
  delete x.toManual;

  if (x.op === "googleLogin") {
    try {
      await sync(x);
      modal.close();
      f.reset();
    } catch (err) {
      reportError(err,"Auth");
    }
    return;
  }

  if (x.op === "bgVerify") {
    const submit=f.querySelector("button");
    if(submit.disabled)return;
    submit.disabled=true;
    const attempt={op:"bgVerify",code:x.code};
    if(await sync(attempt)){
      toast("Verification accepted. Session resumed.");
    }else{
      const message=failures.get(attempt)?.message;
      if(navigator.onLine)await sync({op:"view"},true);
      if($("#resumeError"))$("#resumeError").textContent=message || "Try again with the displayed code.";
      if(f.isConnected){
        submit.disabled=false;
        f.elements.code.select();
      }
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
    if (x.quote && (!Number.isSafeInteger(x.qty) || x.qty<1 || x.qty>1e8))return toast("Enter a positive whole quantity");
    if (x.quote) x.quote = Number(x.quote);

    if(x.op==="askPrice"){
      const a=find(x.ref),gross=x.qty*100;
      return showSale({op:"listAd",ref:x.ref,qty:x.qty,listing:p.own[x.ref].listing},"Confirm listing",()=>row("Price",x.qty+" "+a.c)+row("Seller fee",money(marketFee(gross))+" "+a.c)+row("Proceeds",money(gross-marketFee(gross))+" "+a.c)+"<p>Anyone eligible may buy instantly after listing.</p>");
    }
    pending = x;

    if (x.op === "exchange") {
      const fromCur = x.from || "BC";
      const toCur = x.c || "WC";
      if (fromCur === toCur) {
        return reportError("Choose two different currencies to convert", "Validation");
      }
      const {tax,credit}=fxQuote(x.qty,fromCur);
      return dialog(
        "Confirm Currency Conversion",
        row("Total debit", `${x.qty.toLocaleString()} ${fromCur}`) +
          row("Exchange tax (5%)", `${money(tax)} ${fromCur}`) +
          row("Net credited", `<strong class="num goldText">+${money(credit)} ${toCur}</strong>`) +
          button("Confirm Conversion", "commit", "btnPrimary fullWidth"),
      );
    }

    if (x.op === "transfer") {
      if(!onData(p.sim,liveNow(d,syncAt)))return act("app:0");
      x.simFee=d.simPolicy.hasActivePackage?0:rates.transfer;
      const cur = x.c || "BC";
      const rate = getTransferTaxRate(cur, x.qty);
      const grossCents = x.qty * 100;
      const taxCents = Math.round(grossCents * rate);
      const netCents = grossCents - taxCents;
      return dialog(
        "Confirm P2P Transfer",
        row("Recipient", `${playerName(d, x.to)} (${esc(x.to)})`) +
          row("SIM charge",x.simFee?"15 BC from prepaid":"Included in package")+
        row("Amount Deducted", `${money(grossCents)} ${cur}`) +
          row(`Transfer Tax (${rate * 100}%)`, `${money(taxCents)} ${cur}`) +
          row("Recipient Receives", `<strong class="num pos">${money(netCents)} ${cur}</strong>`) +
          button("Send Transfer", "commit", "btnPrimary fullWidth"),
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
          row("Prepaid credited",money(baseCents-taxCents)) +
          row("Tax included (2.5%)", `${money(taxCents)} BC`) +
          row("Total Payable", `<strong class="num goldText">${money(baseCents)} BC</strong>`) +
          button("Confirm SIM Load", "commit", "btnPrimary fullWidth"),
      );
    }

    const nextBank =
      x.op === "deposit"
        ? money(p.bank + x.qty * 100) + " BC"
        : x.op === "withdraw"
          ? money(Math.max(0, p.bank - x.qty * 100)) + " BC"
          : "";
    const tradeMeta = x.quote ? d.q.find((m) => m.id === x.ref) : null;
    const tradeRate = marketRate(tradeMeta);
    const feeCents = x.quote ? Math.ceil(x.qty * x.quote * tradeRate) : 0;
    const totalCents = x.quote
      ? x.qty * x.quote + (x.side === "Buy" ? feeCents : -feeCents)
      : 0;

    const sale=x.side==="Sell"&&tradeMeta?.c==="BC"?saleBreakdown(p.hold[x.ref],x.qty,totalCents,"BC"):null;
    const summary= row(x.side || x.c || "BC", x.qty.toLocaleString() + " " + (x.ref || "")) +
        (nextBank ? row("New Bank Vault Balance", nextBank) : "") +
        (x.quote && tradeMeta
          ? row(
              "Trade tax ("+tradeRate*100+"%)",
              money(feeCents) + " " + tradeMeta.c,
            ) +
            row(
              x.side === "Buy" ? "Total Cost" : "Net Proceeds",
              sale ? money(sale.principal)+" BC + "+money(sale.profitWC+Math.floor(((p.fxDust||0)+sale.remainder)/4))+" WC" : money(Math.max(0, totalCents)) + " " + tradeMeta.c,
            )
          : "") +
        "";
    if(x.side==="Sell")return showSale(x,"Sell · "+esc(x.ref),()=>summary);
    return dialog("Confirm "+x.op,summary+button("Confirm","commit","btnPrimary fullWidth"));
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
        button("Confirm Custom Number", "commit", "btnPrimary fullWidth"),
    );
  }

  if (x.op === "message") {
    x.to = chat;
    offset = 0;
  }
  if (await sync(x)) {
    modal.close();
    f.reset();
    if(["support","report"].includes(x.op))toast("Delivered privately to support");
  }
};

function startHold(e) {
  const b = e.target.closest('[data-act="hold"]');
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
          esc(myId(p).slice(-4)) +
          `<p>${esc(a?.name || "Asset")} · ${money(totalCents)} ${u.c}</p></div>` +
          (pending?.simNumber
            ? row("Custom 9-Digit SIM", esc(pending.simNumber)) +
              row("Custom Number Fee", "+" + CUSTOM_SIM_FEE_WC + " WC + 2.5% tax")
            : "") +
          button(icon("Nfc") + "Tap Terminal & Pay", "commit", "btnPrimary fullWidth"),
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

document.onkeydown = (e) => {
  if ($("#resumeGate")?.open) return;
  if (e.code === "Space" && !e.repeat) startHold(e);
  const tag = e.target?.tagName;
  const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(tag);
  if (p && !typing && !modal.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (/^[1-8]$/.test(e.key)) {
      go(Number(e.key) - 1);
      render(true);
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

window.onoffline=()=>{showSync();toast("Offline · waiting for connection")};
window.ononline=()=>{showSync();autoSync()};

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
          root.innerHTML = loginScreen(APP_VERSION,true,"Opening your saved empire…",false,true);
          paint(root);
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
          voice.stop();
          d = p = null;
          lastStageSignature = "";
          login();
        }
      });
    })
    .catch((err) => {
      reportError(err, "Auth", "Auth module failed to load");
      login("Authentication unavailable. Tap to retry.", true);
    });

function autoSync(){
  if(!p || queued || updateState || !navigator.onLine || (document.hidden && !d?.calls?.some(c=>!c.end)))return;
  const row=savedAction();
  // Only replay a recently submitted, identical command under the same build and owner.
  if(row && row.build===BUILD_ID && Date.now()-row.at<90000 && !p.security?.tabConflict && !p.security?.challenge){
    sync(row.x).then(ok=>{if(ok) toast("Transaction synced")});
  }else sync({op:"view"},true);
}
setInterval(autoSync,SYNC_MS);
setInterval(()=>{if(d?.calls?.some(c=>!c.end) && Date.now()-lastRequest>=1200)autoSync()},1500);
