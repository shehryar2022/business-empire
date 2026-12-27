import {
  icon,
  esc,
  date,
  button,
  row,
  blank,
  input,
  form,
  myId,
} from "./shared.js";

export function renderProfile({
  d,
  p,
  user,
  local,
  errorLog,
  tabId,
  appVersion,
  retry,
  isMobile,
}) {
  const isGuestAccount = local
    ? d.account?.isGuest !== false
    : !user || user.isAnonymous;
  const auditItems = (p.audit || []).slice(0, 10);

  return `<div class="${isMobile ? "mobSectionStack" : "dossierGrid"}">
    <section class="glassPanel">
      <div class="panelHead">
        <div>
          <small class="kicker">Founder Passport</small>
          <h2>${esc(p.name)}</h2>
        </div>
        <span class="${isGuestAccount ? "warn" : "pos"} statusLabel">${isGuestAccount ? "Guest Session" : "Google Verified"}</span>
      </div>
      ${row(
        "Session Authentication",
        isGuestAccount
          ? '<span class="warn">Guest Session (Separate save)</span>'
          : `<span class="pos">${esc(d.account?.email || user?.email || "Google Connected")}</span>`,
      )}
      ${
        isGuestAccount
          ? "<p>Keep this browser signed in to retain guest access.</p>"
          : ""
      }
      ${row("9-Digit UID", `<span class="num">${esc(myId(p))}</span> ` + button("Copy", "copyVal:" + myId(p), "btnText"))}
      ${row("SIM Number", p.sim ? `<span class="num">${esc(p.sim.id)}</span> ` + button("Copy", "copyVal:" + p.sim.id, "btnText") : "No SIM installed")}
      ${row("Total Valuation", `<span class="num">${d.worth.toLocaleString()} BC eq</span>`)}
      ${row("Owned Assets", `<span class="num">${Object.keys(p.own || {}).length}</span>`)}
      ${row("Tab Integrity Lock", `Tab ${esc(tabId.slice(0, 8))} · Verified`)}
      ${row("Client Security Warnings", `<span class="num">${p.security?.warnings || 0}</span>`)}
      ${form("name", input("text", "New display name"), "Update Display Name")}
      <div class="actionCluster" style="margin-top:12px;">
        ${button(icon("RefreshCw") + "Check Updates (v" + esc(appVersion) + ")", "checkUpdate", "btnGhost")}
        ${button(icon("AlertTriangle") + "Diagnostics (" + errorLog.length + ")", "errors", "btnGhost")}
        ${button("Sign out", "logout", "btnGhost")}
      </div>
      ${retry?.uid === p.uid ? `<div style="margin-top:10px;">${button("Retry Pending " + esc(retry.x.op), "retry", "btnPrimary")}</div>` : ""}
    </section>

    <section class="glassPanel">
      <div class="panelHead">
        <div>
          <small class="kicker">Integrity &amp; Support Desk</small>
          <h2>Help &amp; Security Audit</h2>
        </div>
      </div>
      <p class="mutedProse">Private support · UID 629315151. Only the support account receives your message and player ID.</p>
      ${d.monitor?boxMonitor(d.monitor):""}
      ${p.supportInbox?`<h3>Private inbox · ${p.supportInbox.length}</h3><div style="max-height:45vh;overflow:auto;overflow-wrap:anywhere">${p.supportInbox.map(v=>`<article class="glassSubCard"><small>${esc(date(v.t))} · UID ${esc(v.from)}</small><h4>${esc(v.subject)}</h4><p>${esc(v.text)}</p></article>`).join("")||blank("No complaints yet.")}</div>`:""}
      ${form(
        "support",
        '<select name="subject"><option>Bug report</option><option>Account assistance</option><option>Tax & Economy question</option></select>' +
          input("text", "Describe the issue"),
        "Submit Support Ticket",
      )}
      <div class="divider"></div>
      <h3 class="subHead">Recent Security Events</h3>
      ${
        auditItems.length
          ? auditItems
              .map((ev) => row(esc(ev.type), `${esc(ev.detail)} · ${date(ev.t)}`))
              .join("")
          : blank("No security events recorded.")
      }
      <div class="divider"></div>
      <h3 class="subHead">Support Ticket History</h3>
      ${
        Object.values(p.tickets || {})
          .map((v) => row(esc(v.subject), esc(v.text)))
          .join("") || blank("No tickets submitted.")
      }
    </section>
  </div>`;
}


function boxMonitor(m){
 return '<h3>Economy monitor</h3>'+row("Registered players",m.players)+row("Players with assets",m.owners)+row("Owned assets",m.assets);
}
