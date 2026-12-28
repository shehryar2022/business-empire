// Monetary prices are prepaid hundredths. Transfer limits use whole BC equivalents.
export const networks={
 S0:{name:"3G",minutes:10},
 S1:{name:"4G",minutes:12},
 S2:{name:"5G",minutes:15}
};
export const rates={transfer:1500,minute:800,sms:500,internetMinute:500};
export const canStartData=sim=>!!sim&&(sim.dataMb>=1 || (!sim.balanceSave && sim.prepaid>=rates.internetMinute));
export const webApps=[0,3,7,8];
export const onData=(sim,t)=>!!sim&&sim.dataUntil>t;
export function policyFor(active,sim,t){
 const policy={transfersPerDay:2,maxPerTransfer:5000,dailyAmount:10000};
 if(active.length)for(const k of Object.keys(policy))
   policy[k]=Math.max(...active.map(pk=>pk[k]||0));
 const counter=sim?.dailyTransfer?.dayEpoch===Math.floor(t/86400000)?sim.dailyTransfer:{};
 const usedTodayCount=counter.count||0,usedTodayAmount=counter.amount||0;
 return {...policy,policy:"MAX_ACTIVE_TIER",hasActivePackage:active.length>0,activeCount:active.length,
   usedTodayCount,usedTodayAmount,remainingCount:Math.max(0,policy.transfersPerDay-usedTodayCount),
   remainingAmount:Math.max(0,policy.dailyAmount-usedTodayAmount)};
}
