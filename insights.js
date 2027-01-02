const day=86400000, hour=3600000;
import {activeCard} from "./campaigns.js";
export const targets=[25000,100000,1000000,5000000,100000000,1000000000];
export const tasks={collect:"Collect profit or rent",buy:"Acquire an asset",upgrade:"Fund an upgrade",trade:"Execute a market order",repair:"Maintain an asset"};
export function eventAt(t){
 const start=Math.floor(t/day)*day+12*hour;
 return {start,end:start+3*hour,active:t>=start&&t<start+3*hour,bonus:0.04};
}
export function notify(p,key,t,text,page){
 const list=p.alerts??=[];
 if(list.some(a=>a.key===key))return;
 list.unshift({key,t,text,page,read:false});
 list.length=Math.min(60,list.length);
}
export function begin(p,t,journal){
 const today=Math.floor(t/day);
 if(p.daily?.day!==today)p.daily={day:today,done:{},claimed:{}};
 const event=eventAt(t);
 if(event.active && p.eventSeen!==event.start){
   notify(p,"event"+event.start,event.start,"Rush hour · +4% business sales until 15:00 UTC",0);
   p.eventSeen=event.start;
 }
 // Minimum eligible balance throughout a completed hour. Interest goes to wallet.
 const b=p.interest??={since:t,eligible:p.bank,dust:0};
 const hours=Math.floor((t-b.since)/hour);
 if(hours>0){
  const units=b.eligible+(hours-1)*p.bank+b.dust;
  if(!Number.isSafeInteger(units))throw Error("Invalid interest balance");
  const card=activeCard(p);
  const bonusHours=card?Math.max(0,hours-Math.ceil(Math.max(0,p.cardSince-b.since)/hour)):0;
  const bonusUnits=bonusHours===hours?units-b.dust:bonusHours*p.bank;
  const bonus=Math.floor(bonusUnits*(card?.bonus||0)/100000);
  const amount=Math.floor(units/10000)+bonus;
  b.since+=hours*hour;b.eligible=p.bank;b.dust=units%10000;
  if(amount){
   journal(p,"interest"+b.since,t,"Bank interest","BC",amount);
   notify(p,"interest"+b.since,t,"Bank interest credited to BC",5);
  }
 }
}
export function complete(p,t,op,asset){
 const key=(op==="buy"||op==="buyAd")&&asset?"buy":op.startsWith("repair")?"repair":op==="collectProfit"||op==="collectRent"?"collect":op;
 if(!Object.hasOwn(tasks,key)||p.daily.done[key])return;
 p.daily.done[key]=t;
 notify(p,key+p.daily.day,t,"Goal ready · "+tasks[key],0);
}
export function finishInsights(p,t,value){
 p.interest.eligible=Math.min(p.bank,p.interest.eligible);
 for(const target of targets)if(value>=target&&!p.achievements["worth"+target]){
   const title=target.toLocaleString("en-US")+" BC net worth";
   p.achievements["worth"+target]={title,t,key:"worth"+target};
   notify(p,"worth"+target,t,title,0);
 }
 const key=new Date(t).toISOString().slice(0,7);
 const reports=p.months??={};
 const last=reports[Object.keys(reports).at(-1)];
 const end={BC:p.BC,WC:p.WC,BE:p.BE,bank:p.bank,assets:Object.keys(p.own).length,value};
 const month=reports[key]??={start:last?.end||p.opening||end,since:t};
 month.end=end;delete p.opening;
}
export function reputation(o,t,net){
 const rec=o.rep??={shifts:0,wins:0,history:[],score:0};
 rec.shifts++;
 if(net>0)rec.wins++;
 const score=Math.min(100,Math.floor(rec.shifts/144)+Math.floor(40*rec.wins/(rec.shifts+24))+3*(o.level-1));
 if(score!==rec.score){
  rec.history.unshift({t,score,reason:rec.wins+" profitable shifts of "+rec.shifts+" · L"+o.level});
  rec.history.length=Math.min(8,rec.history.length);
  rec.score=score;
 }
}

export function financialReport(p,requested,item){
 const keys=Object.keys(p.months),key=keys.includes(requested)?requested:keys.at(-1);
 const totals={"Cash in":0,"Cash out":0,"Net change":0,"Business sales (adjusted)":0,"Operating costs":0,"Business net":0,"Rent net":0,"Marketplace buys":0,"Marketplace sales":0,"Asset spending":0,"Vehicle spending":0,"Stock P/L":0,"Crypto P/L":0,"Taxes and fees":0};
 const major=[];
 for(const l of Object.values(p.log)){
  if(l.id==="grant"||l.t<p.months[key].since||new Date(l.t).toISOString().slice(0,7)!==key)continue;
  const scale=l.c==="BE"?800:l.c==="WC"?4:1;
  if(l.shifts){
   const gross=Math.round(l.gross*100)*4,cost=Math.round(l.expense*100)*4;
   if(item(l.ref)?.driver){
    totals["Business sales (adjusted)"]+=gross;totals["Operating costs"]+=cost;totals["Business net"]+=gross-cost;
   }else totals["Rent net"]+=gross-cost;
   continue;
  }
  if(/^Bank (Deposit|Withdrawal)$/.test(l.label))continue;
  const value=(l.delta||0)*scale+(l.bankDelta||0);
  totals[value>=0?"Cash in":"Cash out"]+=Math.abs(value);
  totals["Net change"]+=value;
  if(l.realized)totals[l.c==="BC"?"Crypto P/L":"Stock P/L"]+=l.realized*scale;
  if(l.principal!==undefined&&l.isTaxReceipt)totals["Taxes and fees"]-=value;
  if(l.fee)totals["Taxes and fees"]+=l.fee*scale;
  const a=item(l.ref);
  if(l.marketBuy)totals["Marketplace buys"]-=value;
  else if(l.marketSale)totals["Marketplace sales"]+=value;
  else if(value<0&&a&&(a.driver||a.rent||a.kind==="Vehicle"))totals[a.kind==="Vehicle"?"Vehicle spending":"Asset spending"]-=value;
  if(value)major.push({label:l.label,value});
 }
 return {key,totals,major:major.sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)).slice(0,5)};
}
