import {rankStrip} from "./club.js";
import { businesses, houses, vehicles } from "../catalog.js";
import { ECONOMY_CONFIG, getPurchaseTaxRate } from "../economy.config.js";
import {
  icon,
  esc,
  money,
  button,
  row,
  blank,
  chart,
  history,
  myId,
  taxStatusSummary,
  totalAccruedRent,
  totalCollectableProfit,
  owned,
  ownedAllBusinesses,
} from "./shared.js";

function homeMetrics(d, p, now) {
  const ownBiz = ownedAllBusinesses(p);
  const ownProp = owned(p, houses);
  const ownVeh = owned(p, vehicles);
  const occupiedCount = ownProp.filter((a) => p.own[a.id]?.tenant).length;
  const readyProfit = totalCollectableProfit(p);
  const readyRent = totalAccruedRent(p, now);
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
  const taxInfo = taxStatusSummary(p.tax, now);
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

export function renderHome({ d, p, now, isMobile }) {
  const m = homeMetrics(d, p, now);
  const velocity = Math.round(m.bizPerShift + m.rentPerShift);
  const countdownAttr = m.first
    ? `id="countdown" data-seconds="${Math.max(0, Math.ceil((m.first - d.t) / 1000))}"`
    : "";
  const countdownText = m.first ? "" : "Idle";

  const gem=n=>`<i class="jewel" style="background-position:${(n%4)*100/3}% ${Math.floor(n/4)*100/3}%"></i>`;
  const tile=(n,label,value,action)=>button(gem(n)+`<span>${label}<b>${value}</b></span>`,action,"prism");
  const picks=[[2,"Business","nav:1"],[3,"Property","nav:2"],[7,"Showroom","nav:4"],[8,"Mobile","nav:5"],[5,"Bank","app:0"],[4,"Stocks","marketTab:0"],[14,"Crypto","marketTab:1"],[6,"Exchange","wallet:exchange"],[9,"Records","nav:6"],[10,"Profile","nav:7"]];
  const lead=m.ownBiz[0];
  const starter=businesses.find(a=>a.id==="B0");
  const checkout=Math.round(starter.price*100*(1+getPurchaseTaxRate(starter).rate));
  
  const offer="Grocery Store · "+money(checkout)+" BC";
  const firstTip=starter.name+" · "+money(checkout)+" BC incl. tax · 10 min per shift";
  const movers=d.q.map(a=>({...a,change:100*(a.quote/a.history[0]-1)})).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)).slice(0,isMobile?3:6);
  return `<div class="night">
    <div class="commander">
      <div>${gem(13)}<span><small>EMPIRE OF</small><h1>${esc(p.name)}</h1></span></div>
      ${button("<small>NET WORTH</small><b>"+d.worth.toLocaleString()+" BC</b>","nav:7")}
    </div>
    <div class="districtBoard">
      <section class="cityMap" aria-label="City districts">
       ${button("Exchange","marketTab:0","pin stocks")}${button("Estates","nav:2","pin property")}
       ${button("Ventures","nav:1","pin stores")}${button("Motors","nav:4","pin garage")}
      </section>
      <section class="briefing">
       <small>${m.totalAssets?m.active.length+" OPERATING  /  "+m.occupiedCount+" LEASED":"YOUR FIRST MOVE"}</small>
       ${button(m.readyProfit?"Collect "+money(m.readyProfit)+" WC":m.readyRent?"Collect "+money(m.readyRent)+" WC":lead?"Expand your empire →":offer,m.readyProfit?"collectProfit:all":m.readyRent?"collectRent:all":m.primaryAction,"btnPrimary")}
       <div class="hubActions">${button("Goals "+Object.keys(p.daily.done).length+"/5","goals")}${button("Finance","finance")}${button("Events","events")}${button("Alerts · "+(p.alerts||[]).filter(a=>!a.read).length,"alerts")}</div>
      </section>
    </div>
    ${rankStrip(p,d.t)}
    <div class="earnNote">Profit &amp; rent · Online 100% · Offline 20% up to 24h</div>
    <div class="prisms">
    ${tile(1,"Empire Pay","Open wallet ↗","app:0")}
    ${tile(2,"Businesses",m.ownBiz.length+" / "+businesses.length,"bizTab:1")}
    ${tile(3,"Properties",m.ownProp.length+" / "+houses.length,"propTab:1")}
    ${tile(4,"Profit ready",money(m.readyProfit)+" WC","reportSheet")}
    </div>
    <div class="nightGrid">
      <section class="glassPanel"><h3>⚡ Quick access</h3><div class="launch">${picks.map(([n,title,op])=>button(gem(n)+title,op,"launcher")).join("")}</div></section>
      <section class="glassPanel"><h3>My businesses</h3><div class="firstBiz">${gem(11)}<b>${lead?esc(lead.name):"Your first store awaits"}</b><small>${lead?m.active.length+" operating · Next shift <span "+countdownAttr+">"+countdownText+"</span>":firstTip}</small>${button(lead?"Manage businesses":"View first business",lead?"bizTab:1":"detail:B0","btnPrimary")}</div></section>
      <section class="glassPanel"><h3>Notifications</h3><div class="signals">
      ${button(gem(12)+(d.unread?d.unread+" unread":"Inbox clear"),"app:4","signal")}
      ${button(gem(9)+"Tax · "+esc(m.taxInfo.label),"openPayTax","signal")}
      ${button(gem(3)+(m.readyRent?"Collect rent":m.occupiedCount+" tenants"),m.readyRent?"collectRent:all":"nav:2","signal")}
      </div></section>
    </div>
    <section class="glassPanel tape"><h3>Market movers · 29 min</h3>${movers.map(a=>button(esc(a.id)+"<b class='"+(a.change>=0?"pos":"neg")+"'>"+(a.change>=0?"+":"")+a.change.toFixed(1)+"%</b>","openQuote:"+a.id,"ticker")).join("")}</section>
  </div>`;
}
