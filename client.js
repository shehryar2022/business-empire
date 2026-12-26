import {
  businesses,
  houses,
  vehicles,
  sims,
  packs,
  assets,
  upgrade,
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
  ShieldCheck,
  TrendingUp,
} from "lucide";
import * as voice from "./voice.js";
const icons = {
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
  ShieldCheck,
  TrendingUp,
};
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog"),
  local = ["localhost", "127.0.0.1"].includes(location.hostname);
const nav = [
    "Home",
    "Empire",
    "Markets",
    "Vehicles",
    "My Records",
    "Profile",
    "Help & Support",
    "Mobile",
  ],
  ni = Object.keys(icons).slice(0, 8);
const apps = [
    "Empire Pay",
    "SIM Marketplace",
    "SIM Packages",
    "Contacts",
    "Messages",
    "Calls",
    "Phone Settings",
  ],
  ai = Object.keys(icons).slice(9, 16);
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
const box = (title, body) => `<article><h3>${title}</h3>${body}</article>`;
const blank = (t) => `<p class="empty">${t}</p>`;
const row = (l, r) =>
  `<div class="row"><span>${l}</span><strong>${r}</strong></div>`;
const input = (name, placeholder, type = "text") =>
  `<input required name="${name}" type="${type}" placeholder="${placeholder}" aria-label="${placeholder}" ${type === "number" ? 'min="1" step="1"' : 'maxlength="400"'}>`;
const form = (op, fields, label) =>
  `<form data-op="${op}">${fields}<button class="gold">${label}</button></form>`;
const logo = `<div class="brand"><svg viewBox="0 0 50 50" width="45" fill="currentColor"><path d="M2 42V22l10-6v26zm14 0V10L26 3v39zm14 0V13l9 6v23zm13 0V26l5 4v12z"/></svg><div>BUSINESS<br>EMPIRE<small>BY DOWNFALL</small></div></div>`;
let featured = "V6",
  offset = 0,
  d,
  p,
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
  settings = JSON.parse(localStorage.prefs || "{}");
function toast(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 4500);
}
function dialog(title, s) {
  modal.innerHTML = button("×", "close", "close") + `<h2>${title}</h2>` + s;
  modal.showModal();
  paint();
}
function login(reason = "") {
  const signed = !!user && !local;
  root.innerHTML = `<section class="start"><div class="splash"><div class="crest">${logo}</div>
 <small>FOUNDERS EDITION</small><h1>Business<br><i>Empire</i></h1>
 <div class="signature">BY DOWNFALL</div>
 <div class="choices">${signed ? button("Resume empire", "resume", "gold") + button("Switch account", "logout") : button(icon("Store") + "Continue as Guest", "guest", "gold") + (local ? "" : button("Sign in with Google", "google"))}</div>
 <p id="authNote" role="status">${esc(reason || (signed ? "Signed in · Reconnect to your world" : "Keep this browser to retain guest access."))}</p></div></section>`;
  paint();
}
async function api(x) {
  let res = await fetch("/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(local ? {} : { Authorization: "Bearer " + (await auth.token()) }),
    },
    body: JSON.stringify(x),
    signal: AbortSignal.timeout(25000),
  });
  let data = await res.json().catch(() => null);
  if (!data) throw Error("World connection failed. Tap Resume to reconnect.");
  if (!res.ok && !data.error) throw Error("World unavailable. Retry shortly.");
  if (!local && !data.me && !data.error)
    throw Error("Online world unavailable. Try again shortly.");
  if (data.error) {
    let e = Error(data.error);
    e.definite = res.status === 400;
    throw e;
  }
  return data;
}
async function sync(x = { op: "view" }, quiet = false) {
  if (busy) {
    if (!quiet) toast("Please wait for sync");
    return;
  }
  busy = true;
  try {
    let mut = !["view", "login", "logout"].includes(x.op);
    if (mut && quiet) x.id ??= crypto.randomUUID();
    if (mut && !quiet) {
      if (
        localStorage.retry &&
        JSON.parse(localStorage.retry).uid === p.uid &&
        !x.id
      )
        throw Object.assign(Error("Resolve pending request in Profile"), {
          definite: false,
        });
      x.id ??= crypto.randomUUID();
      localStorage.retry = JSON.stringify({ uid: p.uid, x });
    }
    let result = await api({ ...x, page, thread: chat, offset });
    if (mut && !quiet) delete localStorage.retry;
    if (result.login || x.op === "logout") {
      d = p = null;
      login();
      return;
    }
    let prev = d;
    d = result;
    p = d.me;
    if (
      !quiet ||
      !prev ||
      (prev.directory.length !== d.directory.length &&
        !modal.open &&
        !$("form :focus")) ||
      (section === 7 &&
        [4, 5].includes(app) &&
        !$("form :focus") &&
        !modal.open) ||
      (!modal.open &&
        !$("main :focus") &&
        (section === 2 || prev.total !== d.total))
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
    if (!d) login(e.message);
    toast(e.message);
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
    let ctx = new AudioContext(),
      osc = ctx.createOscillator(),
      g = ctx.createGain();
    g.gain.value = 0.04;
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
    osc.onended = () => ctx.close();
  }
}
function render() {
  let n = (i) =>
    button(
      icon(ni[i]) + "<span>" + nav[i] + "</span>",
      "nav:" + i,
      section === i ? "active" : "",
    );
  root.dataset.scene = section === 0 ? "map" : "menu";
  root.innerHTML = `<aside>${logo}${nav.map((_, i) => n(i)).join("")}<footer>${button(icon("Bell") + " Inbox " + (d.unread || ""), "alerts")}${button(icon("User") + esc(p.name), "nav:5")}</footer></aside>
 <main><header><div class="region"><small><i class="beacon"></i>${local ? "LOCAL WORLD" : "ONLINE · " + d.directory.length + " FOUNDERS"}</small><h2>${section === 0 ? "Karachi District" : nav[section]}</h2></div><div class="headButtons">${section === 0 ? button(icon("ChartNoAxesCombined"), "reportSheet", "reportbtn") : ""}${button(icon("Bell") + (d.unread || ""), "alerts")} ${button(esc(p.name.slice(0, 2).toUpperCase()), "nav:5", "avatar")}</div></header>
 ${localStorage.retry ? button("Unresolved request · Review", "nav:5") : ""}
 ${[home, empire, market, garage, records, profile, help, mobile][section]()}</main><nav>${[0, 1, 2, 7].map(n).join("")}${button(icon("Menu") + "More", "more")}</nav>`;
  paint();
  updateClock();
  if ($("#thread")) $("#thread").scrollTop = $("#thread").scrollHeight;
}
function updateClock() {
  const el = $("#countdown");
  if (!el) return;
  const seconds = Number(el.dataset.seconds);
  el.textContent = seconds
    ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
    : "Settling…";
  el.dataset.seconds = Math.max(0, seconds - 1);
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
  let stats = [
    ["Businesses", businesses, "Store"],
    ["Properties", houses, "Building2"],
    ["Vehicles", vehicles, "Car"],
  ];
  const lineup = businesses.slice(0, 6);
  const count = owned(businesses).length;
  const next = businesses.find((v) => !p.own[v.id]);
  const target = !count
    ? "Buy your first shop"
    : !owned(houses).length
      ? "Buy your first home"
      : count < 10
        ? "Expand your business network"
        : "Manage your holdings";
  const action = !count
    ? "detail:B0"
    : !owned(houses).length
      ? "jump:1"
      : next
        ? "detail:" + next.id
        : "nav:1";
  const active = owned(businesses).filter((a) => !p.own[a.id].paused);
  const first = active
    .map((a) => p.own[a.id].last + 600000)
    .sort((a, b) => a - b)[0];
  const pins = lineup
    .map((a, i) => {
      const o = p.own[a.id];
      return `<button class="pin ${o ? "owned" : ""}" style="left:${i % 2 ? 75 : 25}%;top:${[24, 24, 54, 54, 87, 87][i]}%" data-act="detail:${a.id}"><span>${o ? "◆" : "＋"} ${a.name}</span><b>${o ? "Lv " + o.level + " · " + (o.paused ? "Paused" : o.end ? "Upgrading" : "Open") : a.price.toLocaleString() + " BC"}</b></button>`;
    })
    .join("");
  return `<div class="playfield"><div class="district" aria-label="Tap a business to manage or buy it">
 <div class="streetcar"></div><div class="streetcar second"></div>${pins}
 </div><div class="command">
 <div class="identity"><div class="ownerBadge">${icon("User")} ${esc(p.name)}</div><small>NET WORTH</small><strong>${d.worth.toLocaleString()} <em>BC equiv.</em></strong></div>
 <div class="mission"><small>${icon("TrendingUp")} ACTIVE MISSION</small><h3>${target}</h3><progress max="10" value="${count}"></progress><p>${count} / 10 businesses · ${active.length} operating</p>
 ${button((!count ? "View shop" : !owned(houses).length ? "Find a property" : next ? "Visit " + next.name : "Manage empire") + icon("ChevronRight"), action, "gold")}</div>
 <div class="shift">${first ? `<small>NEXT SHIFT</small><strong id="countdown" data-seconds="${Math.max(0, Math.ceil((first - d.t) / 1000))}"></strong>` : "<small>DISTRICT GUIDE</small><p>Tap a price tag to buy a business. Each shift lasts 10 minutes.</p>"}</div>
 ${button("All businesses " + icon("ArrowUpRight"), "nav:1", "allshops")}
 <div class="stats">${stats.map(([label, arr, i], k) => button(icon(i) + `<span>${label}<b>${owned(arr).length}</b></span>`, "jump:" + k)).join("")}</div></div></div>
 `;
}
function reportSheet() {
  return ` <div class="split">${box(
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
 ${box("Quick access", button(icon("Landmark") + " Trade assets", "nav:2") + button(icon("Smartphone") + " Open Empire Pay", "app:0") + button(icon("Files") + " View records", "nav:4"))}</div>
 ${box("Recent activity", history(d.logs.slice(0, 4)))}${button("What’s new " + icon("ChevronRight"), "nav:6")}`;
}
const tabs = (labels) =>
  '<div class="tabs">' +
  labels
    .map((l, i) => button(l, "tab:" + i, i === tab ? "active" : ""))
    .join("") +
  "</div>";
function art(a) {
  return a.image
    ? `<img loading="lazy" src="/art/${a.image}.webp" alt="${a.name}">`
    : `<div class="placeholder">${icon(a.kind === "Vehicle" ? "Car" : "CardSim")}${a.kind === "Vehicle" ? "Image unverified · " + a.id : a.name}</div>`;
}
function catalog(arr) {
  let categories = [...new Set(arr.map((a) => a.category).filter(Boolean))];
  return (
    (categories.length
      ? `<select id="filter" aria-label="Category"><option value="">All categories</option>${categories.map((c) => `<option ${filter === c ? "selected" : ""}>${c}</option>`).join("")}</select>`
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
                    : "Vacant"
                  : "Registered"
              : a.minutes
                ? a.minutes + " minutes"
                : a.area || a.status || a.driver || a.kind;
          return `<button class="tile" data-act="detail:${a.id}">${art(a)}<div><small>${a.category || a.kind} · ${a.id}</small><h3>${a.name}</h3><p>${status}</p>${row(o ? "Owned" : a.price.toLocaleString() + " BC", icon("ArrowUpRight"))}</div></button>`;
        })
        .join("") || blank("No assets here yet.")
    }</div>`
  );
}
function empire() {
  return (
    tabs(["Businesses", "Properties", "My properties", "My businesses"]) +
    catalog([businesses, houses, owned(houses), owned(businesses)][tab])
  );
}
function garage() {
  const list = tab ? owned(vehicles) : vehicles;
  const chosen = list.filter((a) => !filter || a.category === filter);
  const a = chosen.find((a) => a.id === featured) || chosen[0];
  if (a) featured = a.id;
  const filters = [...new Set(list.map((a) => a.category))];
  const top = `<div class="garageTop">${tabs(["Showroom", "Garage · " + owned(vehicles).length])}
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
 </div></div><div class="fleet">${chosen.map((v) => `<button class="vehicle ${v.id === a.id ? "selected" : ""}" data-act="showcase:${v.id}">${art(v)}<span>${v.name}</span><b>${p.own[v.id] ? "Registered" : v.price.toLocaleString() + " BC"}</b></button>`).join("")}</div><p>Model illustrations · Details may vary by trim.</p>`
  );
}
function detail(id) {
  let a = find(id),
    o = p.own[id],
    u = o && upgrade(a, o.level);
  dialog(
    a.name,
    art(a) +
      row(a.category || a.kind, id) +
      (a.kind === "Vehicle"
        ? "<p>Illustration · Exact trim unverified</p>"
        : "") +
      row("Purchase price", a.price.toLocaleString() + " BC") +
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
            "<p>Only occupied homes earn rent. Vacancies still incur upkeep.</p>"
          : "") +
      (a.desc ? "<p>" + a.desc + " · " + (a.status || "") + "</p>" : "") +
      (a.minutes ? row("Shared minutes", a.minutes) : "") +
      (o
        ? row("Owned since", date(o.t)) +
          button("Ownership document", "receipt:" + o.receipt) +
          (a.driver || a.rent
            ? row("Lifetime net", money(o.profit || 0) + " BC") +
              row("Outstanding costs", money(o.arrears || 0) + " BC")
            : "") +
          (a.driver
            ? row("Level", o.level) +
              button(o.paused ? "Resume" : "Pause", "pause:" + id) +
              (o.end
                ? row("Ready", date(o.end))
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
              ? row("Tenant", o.tenant || "Vacant")
              : row("Registration", "BE-" + o.receipt.slice(-8))) +
          history(d.byAsset[id] || [])
        : button("Review agreement", "buy:" + id, "gold")),
  );
}
function checkout(op, ref) {
  let a = find(ref),
    level = p.own[ref]?.level,
    u = op === "upgrade" ? upgrade(a, level) : { price: a.price, c: "BC" };
  pending = { op, ref, level };
  dialog(
    a.kind === "Property" ? "Property papers" : "Purchase agreement",
    row(a.name, ref) +
      row("Holder", esc(p.name)) +
      row("Fee", "0") +
      row("Total", u.price + " " + u.c) +
      "<p>In-game agreement only. Hold for one second to sign. No biometric data collected.</p>" +
      button(icon("Fingerprint") + " Hold to sign", "hold", "gold"),
  );
}
function history(logs) {
  return (
    logs
      .map((l) =>
        button(
          `<span>${esc(l.label)}<p>${date(l.t)}</p></span><strong>${l.delta > 0 ? "+" : ""}${money(l.delta)} ${l.c}</strong>`,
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
      row("Holder", p.uid) +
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
        return box(
          a.id + " · " + money(a.quote) + " " + a.c,
          "<p>" +
            a.name +
            "</p>" +
            chart(a.history) +
            row("30 min", a.event) +
            row(
              "Shares / average",
              h.qty + " / " + money(h.qty ? h.basis / h.qty : 0),
            ) +
            row(
              "Value / P&L",
              money(a.quote * h.qty) + " / " + money(a.quote * h.qty - h.basis),
            ) +
            button("Buy", "Buy:" + a.id, "gold") +
            (h.qty ? button("Sell", "Sell:" + a.id) : ""),
        );
      })
      .join("") || blank("No positions yet.")) +
    "</div>"
  );
}
function profile() {
  let retry = JSON.parse(localStorage.retry || "null");
  return (
    box(
      esc(p.name),
      row("Account", local ? "Local guest" : esc(user.email || "Guest")) +
        row("UID", p.uid) +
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
        (!local && user.isAnonymous ? button("Link Google", "link") : "") +
        button("Sign out", "logout") +
        (retry?.uid === p.uid ? button("Retry " + retry.x.op, "retry") : " "),
    ) +
    preferences() +
    box(
      "Public leaderboard · assets",
      d.directory.map((u) => row(esc(u.name), u.count)).join(""),
    )
  );
}
function preferences() {
  return box(
    "Settings",
    ["sound", "notifications", "motion", "compact"]
      .map((k) =>
        button(k + " · " + (settings[k] !== false ? "On" : "Off"), "pref:" + k),
      )
      .join("") + "<p>Language · English only. Music unavailable.</p>",
  );
}
function help() {
  return (
    box(
      "What’s new · Founders edition",
      "<p>Buy a Grocery Store or Coffee Shop in Empire. A shift closes every 10 minutes. Review actual costs in My Records. Earn one BE per 25% of purchase cost in cumulative business profit, up to 28 per business.</p><p>Empire Pay lives in Mobile. Prices and limits are proposed sandbox rules. Guest sign-out may permanently lose access. Link Google before switching devices online.</p>",
    ) +
    box(
      "Contact support",
      form(
        "support",
        '<select name="subject"><option>Bug report</option><option>Account assistance</option><option>Support request</option></select>' +
          input("text", "Describe the issue"),
        "File ticket",
      ) +
        "<p>Saved for administrator review. Local tickets stay on this server.</p>",
    ) +
    box(
      "Issue history",
      Object.values(p.tickets)
        .map((v) => row(esc(v.subject), esc(v.text)))
        .join("") || blank("No tickets"),
    )
  );
}
const others = () => d.directory.filter((u) => u.uid !== p.uid);
const playerName = (id) =>
  esc(d.directory.find((u) => u.uid === id)?.name || id);
function pay() {
  return (
    box(
      "Empire Pay",
      ["BC", "WC", "BE"]
        .map((c, i) =>
          row(
            ["Black Cash", "White Cash", "BE Currency"][i],
            money(p[c]) + " " + c,
          ),
        )
        .join("") +
        row("Personal Bank", money(p.bank) + " BC") +
        ["deposit", "withdraw", "exchange", "transfer"]
          .map((s) => button(s, "wallet:" + s))
          .join(""),
    ) + box("Wallet history", ledger())
  );
}
function wallet(op) {
  let transfer = op === "transfer";
  if (transfer && !others().length)
    return dialog("Transfer", blank("No other players yet."));
  dialog(
    op,
    form(
      op,
      (transfer
        ? '<select name="to">' +
          others()
            .map(
              (u) =>
                `<option value="${u.uid}">${esc(u.name)} · ${u.uid.slice(-6)}</option>`,
            )
            .join("") +
          '</select><select name="c"><option>BC</option><option>WC</option></select><p>Operating income limit · ' +
          money(p.earned) +
          " BC equivalent. Google required online.</p>"
        : op === "exchange"
          ? "<p>100 BC → 24.50 WC after 2% tax. Daily cap 500,000 BC. Multiples of 100 only.</p>"
          : "Personal Bank · BC only") + input("qty", "Amount", "number"),
      "Review",
    ),
  );
}
function contacts() {
  return (
    input("search", "Search by name or ID") +
    others()
      .map(
        (u) =>
          `<article data-person="${esc(u.name)} ${u.uid}"><h3>${esc(u.name)}</h3><p>${u.uid}</p>${p.contacts[u.uid] ? "Saved " : button("Save", "contact:" + u.uid)}${button("Chat", "chat:" + u.uid)}${button("Call", "dial:" + u.uid)}${button(p.blocked[u.uid] ? "Unblock" : "Block", "block:" + u.uid)}${button("Report", "report:" + u.uid)}</article>`,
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
            esc(u.name) + " · " + (d.counts[u.uid] || 0) + " unread",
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
        d.thread
          .map((m) =>
            row(m.from === chat ? playerName(chat) : "You", esc(m.text)),
          )
          .join("") +
        "</div>" +
        form("message", input("text", "Private message"), "Send"),
    )
  );
}
function mobile() {
  let sim = p.sim;
  return `<div class="phone ${app < 0 ? "launcher" : ""}">${app < 0 ? `<small>DOWNFALL &nbsp; / &nbsp; MOBILE</small><h2>${esc(p.name)}</h2><div class="apps">${apps.map((s, i) => button(icon(ai[i]) + s + (i === 4 && d.unread ? " (" + d.unread + ")" : ""), "app:" + i)).join("")}</div>` : button("‹ Apps", "nav:7") + "<h2>" + apps[app] + "</h2>" + [pay, () => (sim ? box(find(sim.type).name, row("Identity", sim.id) + row("Owner", sim.owner) + button("View packages", "app:2")) : catalog(sims)), () => (!sim ? button("Choose SIM first", "app:1") : box(find(sim.type).name, row("Status", sim.expiry > d.t ? "Active" : "Inactive") + row("Seconds left", Math.floor(sim.ms / 1000)) + row("Expires", sim.expiry ? date(sim.expiry) : "—")) + catalog(packs.filter((v) => v.sim === sim.type))), contacts, messages, () => button("Call a contact", "app:3") + d.calls.map((c) => row(playerName(p.uid === c.from ? c.to : c.from) + " · " + date(c.t), c.state + " · " + Math.floor(((c.end || d.t) - (c.start || c.end || d.t)) / 1000) + "s")).join(""), preferences][app]()}</div>`;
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
  app = -1;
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
    if (local) return sync({ op: "login" });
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
      login(
        error.code === "auth/popup-closed-by-user"
          ? "Google window closed. Try again."
          : error.code === "auth/network-request-failed"
            ? "Check your connection and try again."
            : error.message,
      );
    }
    return;
  }
  if (op === "link") {
    await auth.link();
    user = { ...user, isAnonymous: false, email: "Google linked" };
    return render();
  }
  if (op === "logout") {
    if (localStorage.retry) return toast("Resolve the pending request first");
    if (!confirm("Sign out? Unlinked guest progress may become inaccessible."))
      return;
    voice.stop();
    go(0);
    return local ? sync({ op }) : auth.logout();
  }
  if (op === "more")
    return dialog(
      "More",
      [3, 4, 5, 6]
        .map((j) => button(icon(ni[j]) + nav[j], "nav:" + j))
        .join(""),
    );
  if (op === "alerts")
    return dialog(
      "Inbox",
      button(d.unread + " unread messages", "app:4") +
        history(d.logs.slice(0, 4)),
    );
  if (op === "nav") go(i);
  if (op === "jump") {
    go(i === 2 ? 3 : 1);
    tab = i === 1 ? 1 : 0;
  }
  if (op === "app") {
    go(7);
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
    go(7);
    app = 4;
    chat = id;
    return sync({ op: "read", to: id });
  }
  if (op === "dial") {
    toast("Requesting microphone and connecting…");
    return voice.dial(id, signal);
  }
  if (op === "voice") return voice.control(id);
  render();
}
document.onclick = (e) => {
  let a = e.target.closest("[data-act]");
  if (a) act(a.dataset.act).catch((e) => toast(e.message));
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
  if (x.qty) {
    x.qty = Number(x.qty);
    if (x.quote) x.quote = Number(x.quote);
    pending = x;
    return dialog(
      "Confirm " + x.op,
      row(x.side || x.c || "BC", x.qty + " " + (x.ref || "")) +
        (x.to ? row(playerName(x.to), x.to) : "") +
        (x.quote
          ? row("Fee", money(Math.ceil(x.qty * x.quote * 0.0125)))
          : "") +
        button("Confirm", "commit", "gold"),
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
  b.classList.add("holding");
  hold = setTimeout(() => {
    if (modal.open && b.isConnected)
      dialog(
        "Tap to pay",
        '<div class="card">EMPIRE PAY<br><br>•••• &nbsp; ' +
          esc(p.uid.slice(-4)) +
          "<p>Fictional game card</p></div>" +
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
if (local) sync();
else
  import("./auth.js")
    .then((m) => {
      auth = m;
      m.observe((u) => {
        user = u;

        if (u) {
          root.innerHTML =
            '<div class="start"><div class="splash"><h2>Loading your district…</h2></div></div>';
          m.readPrefs(u.uid)
            .then((values) => {
              if (values && u.uid === user?.uid) {
                settings = values;
                applyPrefs();
              }
            })
            .catch(() => {});
          sync();
        } else {
          d = p = null;
          login();
        }
      });
    })
    .catch(() => login("Authentication unavailable. Tap to retry."));
async function poll() {
  if (
    p &&
    navigator.onLine &&
    (!document.hidden || d.calls.some((c) => !c.end))
  )
    await sync({ op: "view" }, true);
  setTimeout(
    poll,
    d?.calls.some((c) => !c.end) ? 1500 : section === 7 ? 2500 : 10000,
  );
}
poll();
