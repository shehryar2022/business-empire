import {art,button,esc,money,row,find,date} from "./shared.js";
import {service,prestige} from "../empire.js";

export function rankStrip(p,t){
 const r=prestige(p);
 return `<div class="rankStrip ${r.score>=80?"vip":""}">
 <button data-act="club:3"><i>♛</i><span>${r.title}<progress value="${r.score}" max="100"></progress></span></button>
 ${button("Manage","club:0")}${button(p.invite?.end>t?"Invite •":"Company","club:1")}${button("Auction ↗","club:2")}</div>`;
}

function contracts(d,p){
 const owned=Object.values(p.own).filter(o=>!o.end&&find(o.id)&&!find(o.id).legacy);
 return '<h3>Staff &amp; insurance</h3><p>Managers add 6% to positive business shifts for 30 days. Insurance reduces vehicle and property wear by 60% for 7 days. Prepaid once, no renewal.</p>'+
 (owned.length?owned.map(o=>{
   const a=find(o.id),op=a.driver?"hire":"insure",plan=service(a,o,op);
   return `<section class="contract">${art(a)}<div><b>${esc(a.name)}</b><small>${o.edition?"Edition "+o.edition+" · ":""}${plan.title}</small>
   ${o[plan.field]?.end>d.t?"Until "+date(o[plan.field].end):o.listing?"Listed":button(money(plan.total)+" "+plan.c+" →","plan:"+op+":"+a.id,"btnGhost")}</div></section>`;
 }).join(""):button("Find your first business","nav:1","btnPrimary"));
}

function company(d,p){
 const c=p.company,v=p.invite;
 return '<h3>Co-founders</h3><p>Two Google players, one company. Both must own a business. Earn 1% more on positive shifts while partnered. Wallets and assets stay separate.</p>'+
 (c?row("Company",esc(c.brand))+row("Partner",esc(c.name))+button("Leave company","depart","btnGhost"):
 v?.end>d.t?row("Invitation",esc(v.brand))+row("From",esc(v.name))+row("Expires",date(v.end))+button("Accept","acceptPartner","btnPrimary")+button("Decline","declinePartner","btnGhost"):
 `<form data-op="invitePartner"><label>Company name<input name="companyName" required minlength="3" maxlength="24" placeholder="City Motors"></label><label>Partner's player ID<input name="to" required pattern="[0-9]{9}" maxlength="9" inputmode="numeric" placeholder="9 digits"></label><button class="btnPrimary">Invite for 24 hours</button><small role="alert"></small></form>`);
}

function auction(d,p,r){
 const lot=d.auction;
 if(!lot)return "<p>Checking auction…</p>";
 const a=find(lot.ref);
 return `<div class="auctionArt">${art(a)}</div><h3>${esc(a.name)}</h3>
 ${row("Limited edition",lot.period)}${row("Closes",date(lot.until))}${row("Highest bid",lot.amount?lot.amount+" BE":"No bids")}
 <p>One edition daily. Your bid plus 12% tax is held until close. Outbid players get a full refund. The winner receives a permanent asset on sync.</p>
 ${lot.leading?"You’re leading":p.own[lot.ref]?"Already owned":r.score<10?"Unlock at 10 reputation with Google sign-in":
 `<form data-op="offerBid"><label>Bid in BE · Google players<input type="number" name="qty" min="${lot.minimum}" value="${lot.minimum}" max="1000000" required></label><button class="btnPrimary">Review bid</button></form>`}`;
}

export function club(d,p,i){
 const r=prestige(p);
 return `<div class="club ${r.score>=80?"vip":""}"><header><small>EMPIRE CLUB  /  ${r.score} REP</small><strong>${r.title}</strong>
 <progress value="${r.score}" max="100"></progress></header>
 <nav>${["Manage","Company","Auction","Rank"].map((v,n)=>button(v,"club:"+n,n===i?"chosen":"")).join("")}</nav>
 ${[contracts,company,auction,()=>`<h3>${r.next?r.next[1]+" at "+r.next[0]+" REP":"VIP gold crest unlocked"}</h3>
 <p>Owned assets earn 5 points each, up to 40. Completed shifts earn 1 point per 24 per asset, up to 20 each and 40 total. Achievements earn 2 each, up to 20. Selling can lower your rank.</p>
 ${row("10 · Operator","Auction access")}${row("25 · Director","Title")}${row("50 · Magnate","Title")}${row("80 · Empire VIP","Gold crest")}`][i](d,p,r)}</div>`;
}
