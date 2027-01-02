import {icon,art,button,esc,money,row,find,date,form} from "./shared.js";
import {cards,activeCard,listingRange,rewards,dayMs,needMs} from "../campaigns.js";
import {resale} from "../economy.config.js";
export function marketplace(d,p){
 const listings=d.listings||[],count=listings.filter(l=>l.owner===p.uid).length;
 const eligible=Object.values(p.own).filter(o=>{
  const a=find(o.id);
  return a&&!o.traded&&!o.listing&&!o.end&&!o.arrears&&o.paidCurrency===a.c&&resale(a,o);
 });
 const offers=listings.map(l=>{
  const a=find(l.ref),mine=l.owner===p.uid;
  return `<article class="marketAd" data-name="${esc(a.name.toLowerCase())}" data-kind="${a.kind}" data-own="${mine}" data-price="${l.qty}" data-time="${l.t}" data-currency="${l.c}">${art(a)}<small>${mine?"MY LISTING":a.kind} · ${l.ref}</small><h3>${esc(a.name)}</h3><strong>${l.qty.toLocaleString()} ${l.c}</strong><p>Condition ≥ ${l.floor}% ${a.driver?"· Level "+l.level:""}</p>${mine?button("Edit","adEdit:"+l.ref)+button("Cancel listing","unlist:"+l.key):button("Review purchase","adBuy:"+l.key,"btnPrimary")}</article>`;
 }).join("");
 return `<section class="bazaar"><header class="bazHead"><span><small>EMPIRE / LOCAL EXCHANGE</small><h2>Marketplace</h2></span><b>${count}/3 listed</b></header>
 <div class="bazCats">${[["","All"],["Vehicle","Motors"],["Property","Homes"],["Business","Stores"],["mine","My ads"]].map(([k,name],i)=>button('<i>'+icon(["Store","Car","House","Briefcase","User"][i])+'</i>'+name,"baz:"+k,"bazCat")).join("")}</div>
 <p>Google accounts · 3 listings · 50–150% · Seller fee 2.5% · One player transfer per asset. Dealer resale stays available.</p>
 <details><summary>List an asset · ${eligible.length} available</summary>${eligible.map(o=>button(esc(find(o.id).name),"adEdit:"+o.id,"btnGhost fullWidth")).join("")||"Buy an eligible asset first. Clear arrears and finish upgrades before listing."}</details>
 <input id="adSearch" type="search" placeholder="Search listings" aria-label="Search listings">
 <div class="actionCluster"><select id="adKind" aria-label="Category"><option value="">All categories</option><option>Business</option><option>Property</option><option>Vehicle</option><option value="mine">My listings</option></select>
 <select id="adCurrency" aria-label="Currency"><option value="">All currencies</option><option>BC</option><option>WC</option></select>
 <select id="adOrder" aria-label="Order"><option value="0">Newest</option><option value="1">Lowest price</option><option value="-1">Highest price</option></select></div>
 <div id="adGrid">${offers}</div><p id="noAds" ${offers?"hidden":""}>No listings here yet. Try another category or list your first asset.</p>
 <h3>Purchases &amp; sales</h3>${d.deals.map(l=>button(esc(l.label)+" · "+money(l.delta)+" "+l.c,"receipt:"+l.id,"btnGhost fullWidth")).join("")||"No deals yet."}</section>`;
}
export function filterAds(){
 const el=id=>document.getElementById(id),grid=el("adGrid");if(!grid)return;
 const q=el("adSearch").value.toLowerCase(),k=el("adKind").value,c=el("adCurrency").value,order=+el("adOrder").value;
 let n=0;
 for(const a of [...grid.children].sort((a,b)=>order?order*(a.dataset.price-b.dataset.price):b.dataset.time-a.dataset.time)){
  const v=a.dataset;
  a.hidden=!v.name.includes(q)||!!(c&&c!==v.currency)||!!(k&&(k==="mine"?v.own!=="true":k!==v.kind));
  if(!a.hidden)n++;
  grid.append(a);
 }
 el("noAds").hidden=n>0;
 document.querySelectorAll(".bazCat").forEach(b=>b.classList.toggle("selected",b.dataset.act==="baz:"+k));
}
export function cardCenter(p){
 const active=activeCard(p);
 return `<p>BC · WC · BE | Bank balance · ${money(p.bank)} BC. One card at a time. No borrowing. Benefits pause below the minimum balance.</p><div class="cardGrid">${cards.map((c,i)=>`<article class="creditFace ${c.c}" style="--tone:${210+i*30}"><small>EMPIRE PAY · ${p.activeCard===c.id?active?"ACTIVE":"BELOW MINIMUM":p.cards?.[c.id]?"OWNED":"AVAILABLE"}</small><div class="metalChip"></div><h3>${c.name}</h3><p>Hold ${c.min.toLocaleString()} BC in bank</p><p>${+(c.discount*100).toFixed(1)}% daily tax saving · +${c.profit/10}% net business profit · +${(c.bonus/1000).toFixed(3)}% hourly interest for full eligible hours</p>${p.activeCard===c.id?"":button(p.cards?.[c.id]?"Equip":c.price?"Buy · "+c.price.toLocaleString()+" "+c.c:"Claim free","chooseCard:"+c.id,"btnGhost")}</article>`).join("")}</div>`;
}
export function promotion(d,p){
 const start=d.promotion?.start,day=Math.floor((d.t-start)/dayMs),active=start&&day>=0&&day<3;
 const c=p.cashback,ms=c?.day===day&&c.start===start?c.ms:0;
 const pkt=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Karachi"})+" PKT";
 const locked=d.promotion?.locked||active||day<0;
 return '<div class="club"><header><small>GLOBAL  /  72 HOURS</small><strong>Cashback</strong></header><p>Play for 5 active hours per day. Idle time stops counting after 60 seconds. Claim before each 24-hour window closes.</p>'+
 rewards.map(([cur,n],i)=>row("Day "+(i+1),n.toLocaleString()+" "+cur)).join("")+
 (active?row("Day "+(day+1),Math.floor(ms/60000)+" / 300 min")+row("Deadline",pkt(start+(day+1)*dayMs))+(c?.claimed?"Claimed":ms>=needMs?button("Collect cashback","takeCash","btnPrimary"):"In progress"):
 locked?(day<0?row("Starts",pkt(start))+row("Ends",pkt(start+3*dayMs)):"Campaign ended"):
 `<form data-op="schedule" autocomplete="off"><label>Event code<input name="eventKey" type="password" autocomplete="off" maxlength="8" minlength="8" required></label>
 <label>Start in Pakistan time · blank starts now<input name="when" type="datetime-local"></label>
 <label><input type="checkbox" required> I understand the first valid schedule locks this event for all players. It cannot be restarted.</label>
 <button class="btnPrimary">Confirm global event</button><small role="alert"></small></form>`)+"</div>";
}
