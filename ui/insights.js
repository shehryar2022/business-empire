import {tasks,targets,eventAt} from "../insights.js";
import {esc,button,row,money,date} from "./shared.js";
export function goals(p,d){
 const next=targets.find(v=>!p.achievements["worth"+v]);
 return '<p>Optional · Resets at midnight UTC. Collect one badge per completed goal. Claim the collection goal for 125 BC once a day.</p>'+
 Object.entries(tasks).map(([k,label])=>row(label,p.daily.claimed[k]?"✓ Claimed":p.daily.done[k]?button(k==="collect"?"Claim 125 BC":"Claim badge","badge:"+k,"btnPrimary"):"0 / 1")).join("")+
 row("Badges collected",Object.values(p.badges||{}).reduce((s,n)=>s+n,0))+
 '<h3>Financial milestones</h3>'+
 (next?row("Next goal",d.worth.toLocaleString()+" / "+next.toLocaleString()+" BC")+'<progress style="width:100%" max="'+next+'" value="'+d.worth+'"></progress>':"All milestones achieved")+
 Object.values(p.achievements).map(a=>row(esc(a.title),esc(date(a.t)))).join("");
}
export function eventPanel(t){
 const e=eventAt(t);
 return '<h3>Rush hour · '+(e.active?"Active":"Daily")+'</h3><p>12:00–15:00 UTC · Business shifts ending during rush hour earn 4% extra gross sales. Operating costs still apply.</p>'+row("Server time",new Date(t).toISOString().slice(11,16)+" UTC");
}
export function analysis(o){
 if(!o?.rep)return "<small>Business analysis starts after the first operating shift.</small>";
 const a=o.analysis,r=o.rep;
 return '<details class="glassSubCard"><summary>Business health · Reputation '+r.score+'/100</summary>'+
 row("Last shift",date(a.at))+row("Demand",Math.round(a.factor*100)+"%")+row("Business cycle",Math.round(a.cycle*100)+"%")+row("Rush hour",a.event?"+4%":"Inactive")+
 row("Sales before wear & offline adjustment",a.sales.toFixed(2)+" WC")+
 '<p>Demand follows the business category and time of day. Each level adds 7.5% of base sales and 6% of base costs. Reputation tracks operating days, profitable shifts and upgrades. It does not change payouts.</p>'+
 r.history.map(h=>row(date(h.t),h.score+" · "+esc(h.reason))).join("")+'</details>';
}
export function inbox(p){
 return (p.alerts||[]).map(a=>button((a.read?"":"● ")+esc(a.text)+" · "+esc(date(a.t)),"nav:"+a.page,"btnGhost fullWidth")).join("")+
 button("Mark all read","markAlerts","btnPrimary fullWidth");
}
export function reports(p,report){
 const {key,totals,major}=report;
 const max=Math.max(1,totals["Cash in"],totals["Cash out"]);
 const chart=["Cash in","Cash out"].map(label=>'<label>'+label+' <progress style="width:65%" value="'+totals[label]+'" max="'+max+'"></progress></label>').join("<br>");
 const keys=Object.keys(p.months).reverse(),m=p.months[key],prev=p.months[keys[keys.indexOf(key)+1]];
 const cash=v=>money(v.BC+v.bank+4*v.WC+800*v.BE);
 return '<div class="actionCluster">'+keys.map(k=>button(k,"finance:"+k,k===key?"btnPrimary":"btnGhost")).join("")+'</div>'+
 '<p>UTC · '+key+' · Recorded from '+date(m.since)+'. Earlier snapshots unavailable. BC equivalent uses 4 BC per WC and 800 per BE.</p>'+
 ["BC","WC","BE","bank"].map(k=>row(k==="bank"?"Bank BC":k,money(m.start[k])+" → "+money(m.end[k]))).join("")+
 row("Liquid total",cash(m.start)+" → "+cash(m.end))+
 row("Assets",m.start.assets+" → "+m.end.assets)+row("Estimated worth",m.start.value+" → "+m.end.value+" BC")+
 row("Previous recorded month change",prev?(prev.end.value-prev.start.value)+" BC":"Unavailable")+
 '<h3>Cash flow · BC equivalent</h3>'+chart+Object.entries(totals).map(([k,v])=>row(k,money(v))).join("")+
 '<p>Operating and trade breakdowns are included for context. Only wallet and bank movements count toward cash flow.</p><h3>Largest movements</h3>'+
 major.map(a=>row(esc(a.label),money(a.value)+" BC eq.")).join("");
}
