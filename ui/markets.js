import {marketRate,ECONOMY_CONFIG} from "../economy.config.js";
function netPnl(a,h){
 const gross=a.quote*h.qty;
 return gross-Math.ceil(gross*marketRate(a))-h.basis;
}
function spark(m){
 const lo=Math.min(...m.history),hi=Math.max(...m.history);
 const points=m.history.map((q,i)=>[i*2,20-18*(q-lo)/(hi-lo||1)]);
 return `<svg class="microTrend" viewBox="0 0 58 22" aria-hidden="true"><polyline points="${points.join(" ")}" stroke="${m.quote>=m.history[0]?"#56e6b4":"#ff758d"}" stroke-width="1.6" fill="none"/></svg>`;
}
import {
  icon,
  esc,
  money,
  button,
  row,
  blank,
  tabs,
  box,

} from "./shared.js";

export function renderMarkets({ d, p, tab, selectedMarket, chartMinutes=30, isMobile }) {
  if (tab === 2) {
    const held = d.q.filter((a) => (p.hold[a.id]?.qty || 0) > 0);
    return `<div class="workspaceShell exchange">
      <div class="sectorToolbar glassPanel">
        ${tabs(["Shares · WC", "Crypto · BC", "Portfolio"], tab)}
        <small class="mutedProse">Crypto sales return the remaining value up to your cost in BC. Only net gains pay WC. Each buy and sell costs 8% for crypto or 2.5% for shares.</small>
      </div>
      <div class="glassPanel">
        <div class="panelHead">
          <div>
            <small class="kicker">Open Positions</small>
            <h3>Market Portfolio (${held.length})</h3>
          </div>
        </div>
        ${
          held.length
            ? isMobile
              ? `<div class="mobPosStack">${held
                  .map((a) => {
                    const h = p.hold[a.id];
                    const pnl = netPnl(a,h);
                    return `<article class="glassSubCard">
                      <div class="panelHead">
                        <div><strong>${esc(a.id)}</strong><small>${esc(a.name)}</small></div>
                        <span class="num ${pnl >= 0 ? "pos" : "neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)} ${a.c}</span>
                      </div>
                      ${row("Shares / Avg Basis", `<span class="num">${h.qty} · ${money(h.qty ? h.basis / h.qty : 0)} ${a.c}</span>`)}
                      ${row("Live Quote", `<span class="num">${money(a.quote)} ${a.c}</span>`)}
                      <div class="actionCluster">
                        ${button("Buy", "Buy:" + a.id, "btnPrimary")}
                        ${button("Sell", "Sell:" + a.id, "btnAccent")}
                      </div>
                    </article>`;
                  })
                  .join("")}</div>`
              : `<div class="tableScroll"><table class="portfolioTable">
                  <thead><tr><th>Symbol</th><th>Shares</th><th>Avg Basis</th><th>Quote</th><th>Net P&amp;L</th><th>Action</th></tr></thead>
                  <tbody>
                    ${held
                      .map((a) => {
                        const h = p.hold[a.id];
                        const pnl = netPnl(a,h);
                        return `<tr>
                          <td><strong>${esc(a.id)}</strong><small>${esc(a.name)}</small></td>
                          <td class="num">${h.qty}</td>
                          <td class="num">${money(h.qty ? h.basis / h.qty : 0)} ${a.c}</td>
                          <td class="num">${money(a.quote)} ${a.c}</td>
                          <td class="num ${pnl >= 0 ? "pos" : "neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)} ${a.c}</td>
                          <td><div class="actionCluster">${button("Buy", "Buy:" + a.id, "btnGhost")} ${button("Sell", "Sell:" + a.id, "btnAccent")}</div></td>
                        </tr>`;
                      })
                      .join("")}
                  </tbody>
                </table></div>`
            : blank("No market positions open yet. Select Stocks or Crypto to place your first trade.")
        }
      </div>
    </div>`;
  }

  const pct=tab===1?"8%":"2.5%";
  const targetCur = tab === 1 ? "BC" : "WC";
  const instruments = d.q.filter((a) => a.c === targetCur);
  const active =
    instruments.find((a) => a.id === selectedMarket) || instruments[0];
  const h = active
    ? p.hold[active.id] || { qty: 0, basis: 0 }
    : { qty: 0, basis: 0 };
  const pnl = active ? netPnl(active,h) : 0;
  const series=active?.history.slice(-chartMinutes) || [];
  const firstPt = series[0] ?? active?.quote ?? 0;
  const deltaPct =
    firstPt > 0 ? (((active.quote - firstPt) / firstPt) * 100).toFixed(2) : "0.00";
  const up = Number(deltaPct) >= 0;

  const ranked=instruments.map(m=>({...m,move:100*(m.quote/m.history[0]-1)})).sort((a,b)=>b.move-a.move);
  const pulse='<div class="pulse">'+[ranked[0],ranked.at(-1),ranked.find((m,i)=>i>0&&i<ranked.length-1&&p.hold[m.id]?.qty)||ranked[Math.floor(ranked.length/2)]].map((m,i)=>button("<small>"+(i===0?"STRONGEST":i===1?"WEAKEST":p.hold[m.id]?.qty?"OWNED":"MIDPOINT")+" · 29M</small><b>"+esc(m.id)+"</b><span class='"+(m.move>=0?"pos":"neg")+"'>"+(m.move>=0?"+":"")+m.move.toFixed(1)+"%</span>","openQuote:"+m.id)).join("")+'</div>';
  const search=`<div class="tickerSearch"><input type="search" id="tickerSearch" aria-label="Search market" placeholder="Search by symbol, company or sector" autocomplete="off"><small hidden id="noTicker">No matching instruments</small></div>`;
  const risers=instruments.filter(m=>m.quote>m.history[0]).length;
  const remaining=Math.max(0,ECONOMY_CONFIG.dailyMarketCapBC*100-(p.tradeVolume||0));
  const ribbon=`<div class="spotRibbon"><div><small>${tab?"DIGITAL ASSETS":"EQUITIES"} · SPOT</small><strong>${tab?"Crypto":"Shares"}</strong></div>
  <div><small>Available</small><b>${money(p[targetCur])} ${targetCur}</b></div>
  <div><small>Rising · 29m</small><b>${risers} / ${instruments.length}</b></div>
  <div><small>Buy limit left</small><b>${money(remaining)} BC eq.</b></div></div>`;
  if (isMobile) {
    return `<div class="mobSectionStack exchange spot ${tab?"digital":"stock"}">${ribbon}${pulse}
      ${tabs(["Shares · WC", "Crypto · BC", "Portfolio"], tab)}
      ${search}<div class="mobChipScroller">
        ${instruments
          .map((m) =>
            button(
              `<b>${esc(m.id)}</b>${spark(m)}<span class="issuer">${esc(m.name.split(" · ")[0])}</span><small>${money(m.quote)} ${m.c}</small>`,
              "selectMarket:" + m.id,
              `chipBtn ${active?.id === m.id ? "active" : ""}`,
            ),
          )
          .join("")}
      </div>
      ${
        active
          ? `<section class="glassPanel">
              <div class="panelHead">
                <div>
                  <small class="kicker">${esc(active.id)} · ${esc(active.event)}</small>
                  <h2>${esc(active.name)}</h2>
                </div>
                <div class="rightStack">
                  <strong class="num goldText">${money(active.quote)} ${active.c}</strong>
                  <small class="num ${up ? "pos" : "neg"}">${up ? "+" : ""}${deltaPct}% (${chartMinutes}m)</small>
                </div>
              </div>
              ${pricePlot(series,chartMinutes,up,targetCur)}
              <div class="mobSnapRail">
                <div class="snapCell"><small>${chartMinutes}m Low</small><strong class="num">${money(Math.min(...series))} ${active.c}</strong></div>
                <div class="snapCell"><small>${chartMinutes}m High</small><strong class="num">${money(Math.max(...series))} ${active.c}</strong></div>
                <div class="snapCell"><small>Held</small><strong class="num">${h.qty}</strong></div>
              </div>
              ${row("Position Value", `<span class="num">${money(active.quote * h.qty)} ${active.c}</span>`)}
              ${row("After-fee P&L", `<span class="num ${pnl >= 0 ? "pos" : "neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)} ${active.c}</span>`)}
              <div class="actionCluster">
                ${button(icon("TrendingUp") + `Buy ${active.id} (+${pct})`, "Buy:" + active.id, "btnPrimary")}
                ${h.qty ? button(`Sell ${active.id} (-${pct})`, "Sell:" + active.id, "btnAccent") : ""}
              </div>
            </section>`
          : ""
      }
    </div>`;
  }

  return `<div class="workspaceShell exchange spot ${tab?"digital":"stock"}">${ribbon}${pulse}
    <div class="sectorToolbar glassPanel">
      ${tabs(["Shares · WC", "Crypto · BC", "Portfolio"], tab)}
      <small class="mutedProse">Live minute quotes · ${pct} tax per trade</small>
    </div>

    <div class="terminalGrid">
      <div class="glassPanel termWatchCol">
        <small class="kicker">Watchlist (${targetCur})</small>
        ${search}<div class="rosterList">
          ${instruments
            .map((m) => {
              const base = m.history?.[0] ?? m.quote;
              const pct = base > 0 ? (((m.quote - base) / base) * 100).toFixed(1) : "0.0";
              return button(
                `<div class="rosterMeta"><strong>${esc(m.id)}</strong><small>${esc(m.name.split(" · ")[0])}</small></div>${spark(m)}<div class="rightStack"><strong class="num">${money(m.quote)} ${m.c}</strong><small class="num ${Number(pct) >= 0 ? "pos" : "neg"}">${Number(pct) >= 0 ? "+" : ""}${pct}%</small></div>`,
                "selectMarket:" + m.id,
                `rosterRow ${active?.id === m.id ? "selected" : ""}`,
              );
            })
            .join("")}
        </div>
      </div>

      ${
        active
          ? `<div class="glassPanel termChartCol">
              <div class="panelHead">
                <div>
                  <small class="kicker">${esc(active.id)} · ${esc(active.event)}</small>
                  <h2>${esc(active.name)}</h2>
                </div>
                <div class="rightStack">
                  <strong class="num heroWorth goldText">${money(active.quote)} ${active.c}</strong>
                  <small class="num ${up ? "pos" : "neg"}">${up ? "+" : ""}${deltaPct}% · ${chartMinutes}m window</small>
                </div>
              </div>
              ${pricePlot(series,chartMinutes,up,targetCur)}
              <div class="kpiStrip">
                <div><small>${chartMinutes}m Low</small><strong class="num">${money(Math.min(...series))} ${active.c}</strong></div>
                <div><small>${chartMinutes}m High</small><strong class="num">${money(Math.max(...series))} ${active.c}</strong></div>
                <div><small>Position Value</small><strong class="num">${money(active.quote * h.qty)} ${active.c}</strong></div>
              </div>
            </div>

            <div class="glassPanel termOrderCol">
              <small class="kicker">Empire Trade · Spot</small>
              <h3>${esc(active.id)} Ticket</h3>
              ${row("Units held", `<span class="num">${h.qty}</span>`)}
              ${row("Average Basis", `<span class="num">${money(h.qty ? h.basis / h.qty : 0)} ${active.c}</span>`)}
              ${row("After-fee P&L", `<span class="num ${pnl >= 0 ? "pos" : "neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)} ${active.c}</span>`)}
              ${row("Buy tax",pct)}
              ${row("Sell tax",pct)}
              <div class="orderBtns">
                ${button(icon("TrendingUp") + `Buy ${active.id} (+${pct} Tax)`, "Buy:" + active.id, "btnPrimary fullWidth")}
                ${h.qty ? button(`Sell ${active.id} (-${pct} Fee)`, "Sell:" + active.id, "btnAccent fullWidth") : ""}
              </div>
            </div>`
          : ""
      }
    </div>
  </div>`;
}


function pricePlot(series,minutes,up,currency){
 const lo=Math.min(...series),hi=Math.max(...series),tone=up?"#26e3a8":"#ff5975";
 const pts=series.map((v,i)=>[i*494/(series.length-1),hi===lo?100:184-168*(v-lo)/(hi-lo)]);
 const y=pts.at(-1)[1];
 return `<div class="pricePlot">
 <div class="windows"><b>● 60s ticks</b>${[5,15,30].map(n=>button(n+"m","window:"+n,n===minutes?"current":"")).join("")}</div>
 <div class="scrubArea" data-prices="${series.join(',')}" data-currency="${currency}">
 <svg viewBox="0 0 500 200" preserveAspectRatio="none" role="img" aria-label="${minutes} minute price history">
 <defs><linearGradient id="priceWash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${tone}" stop-opacity=".34"/><stop offset="1" stop-color="${tone}" stop-opacity=".01"/></linearGradient></defs>
 ${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="2" fill="${tone}"/>`).join("")}
 <polygon fill="url(#priceWash)" points="0,200 ${pts.join(" ")} 494,200"/>
 <path stroke="${tone}" stroke-dasharray="4 4" opacity=".6" d="M0 ${y}H500"/>
 <polyline fill="none" stroke="${tone}" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${pts.join(" ")}"/>
 <circle cx="494" cy="${y}" r="5" fill="${tone}"/></svg>
 <i hidden></i><output hidden></output></div>
 <div class="axis"><span>${minutes-1}m ago</span><span>Now</span></div></div>`
}
