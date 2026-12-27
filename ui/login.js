import { button, esc, icon } from "./shared.js";
export const logo = `<div class="brand"><div class="brandMark">${icon("Landmark")}</div><div class="brandCopy"><span>BUSINESS EMPIRE</span><small>BY DOWNFALL</small></div></div>`;
export function loginScreen(APP_VERSION, signed=false, reason="", isError=false, pending=false){
  return `<section class="authViewport">
    <div class="authHeroPane">
      ${logo}
      <div class="authHeroCopy">
        <div class="authKicker">Online tycoon · v${esc(APP_VERSION)}</div>
        <h1>Build your <span>empire</span></h1>
      </div>
    </div>
    <div class="authActionPane">
      <div class="glassPanel authBox">
        <small class="kicker">Business Empire · By Downfall</small>
        <h2>${signed ? "Session Ready" : "Start playing"}</h2>
        <div class="authButtons" ${pending ? 'inert aria-busy="true"' : ""}>
          ${
            signed
              ? button(icon("ArrowUpRight") + "Resume Empire", "resume", "btnPrimary fullWidth") +
                button("Switch Account", "logout", "btnGhost fullWidth")
              : button(icon("Store") + "Continue as Guest", "guest", "btnPrimary fullWidth") +
                button(icon("ShieldCheck") + "Sign in with Google", "google", "btnGhost fullWidth")
          }
        </div>
        <p id="authNote" role="status" class="${isError ? "errorNote" : "mutedProse"}">${esc(
          reason ||
            (signed
              ? "Authenticated · Reconnect to your saved empire."
              : "Guest saves stay separate. Signing out loses guest access. Use Google to play across devices."),
        )}</p>
      </div>
    </div>
  </section>`;
}
