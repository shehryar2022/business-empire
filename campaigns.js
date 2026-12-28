export const rewards=[["BC",50000],["WC",5000],["BE",1]];
export const dayMs=86400000,needMs=18000000;
export function campaign(db,p,t,x,conflict){
 const event=db.promotion;
 if(!event||t<event.start||t>=event.start+3*dayMs)return null;
 const day=Math.floor((t-event.start)/dayMs);
 if(p.cashback?.start!==event.start||p.cashback.day!==day)
  p.cashback={start:event.start,day,ms:0,claimed:false};
 const c=p.cashback;
 if(!conflict){
  const enabled=x.foreground===true&&!p.security.awaySince&&!p.security.challenge&&x.op!=="bgLeave"&&x.op!=="logout";
  if(enabled&&c.tab===x.tabId&&c.last>0&&t-c.last<=15000&&t>=c.last&&c.input){
   c.ms=Math.min(needMs,c.ms+Math.max(0,Math.min(t,c.input+60000)-c.last));
  }
  // Require actual game interactions, never accrue from polling alone.
  if(enabled&&x.tabId&&(x.interaction===true||!["view","heartbeat","ping","bgReturn","connected"].includes(x.op)))c.input=t;
  if(!enabled)c.input=0;
  c.tab=x.tabId||"";c.last=enabled?t:0;
 }
 return c;
}
export const cards=["Founders","Copper","Slate","Azure","Ruby","Emerald","Gold","Platinum","Obsidian","Crown"].map((name,i)=>({
 id:"card"+i,name,c:i<4?"BC":i<7?"WC":"BE",price:[0,25000,75000,180000,6000,12500,22000,12,30,65][i],min:[0,250,500,1000,1500,2000,3000,4000,5000,7500][i],
 discount:[0,1,2,3,4,5,6,6.5,7,8][i]/100,profit:[0,1,2,3,4,5,6,9,12,15][i],bonus:i+1
}));
export const activeCard=p=>cards.find(c=>p.cards?.[c.id]&&c.id===p.activeCard&&p.bank>=c.min*100);
export const marketFee=n=>Math.round(n*.025);
export function listingRange(a,o){const price=Math.min(a.price,o?.paidPrice??a.price);return [Math.ceil(price*.5),Math.floor(price*1.5)]}
