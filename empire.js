import {vehicles,houses} from "./catalog.js";
import {ownershipTerms} from "./economy.config.js";
export const DAY=86400000;
export function service(a,o,op){
 const manager=op==="hire";
 const terms=ownershipTerms(a,o);
 const base=Math.max(100,Math.ceil(terms.price*(manager?3:0.75)));
 const tax=Math.round(base*.025);
 return {base,tax,total:base+tax,c:terms.c,days:manager?30:7,
  field:manager?"manager":"policy",title:manager?"Operations manager":"Wear insurance"};
}
export function prestige(p){
 const assets=Object.values(p.own);
 const experience=assets.reduce((n,o)=>n+Math.min(20,Math.floor((o.rep?.shifts||0)/24)),0);
 const score=Math.min(100,Math.min(40,assets.length*5)+Math.min(40,experience)+Math.min(20,Object.keys(p.achievements||{}).length*2));
 const titles=[[0,"Founder"],[10,"Operator"],[25,"Director"],[50,"Magnate"],[80,"Empire VIP"]];
 return {score,title:titles.filter(([n])=>score>=n).at(-1)[1],next:titles.find(([n])=>n>score)};
}
const cars=vehicles.filter(a=>a.c==="BE"&&a.category==="Luxury Cars"),manors=houses.filter(a=>a.c==="BE"&&a.category==="Luxury Houses");
export function auctionAt(t,auction,uid){
 const period=Math.floor(t/DAY),group=period%2?cars:manors;
 const asset=group[Math.floor(period/2)%group.length];
 const bid=auction?.period===period?auction:null;
 const amount=bid?.amount||0;
 return {period,ref:asset.id,until:(period+1)*DAY,amount,leading:bid?.uid===uid,
  minimum:amount?amount+1:Math.ceil(asset.price*.85)};
}
export const bidTax=amount=>Math.round(amount*12);
