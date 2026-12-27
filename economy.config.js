// Centralized, configurable Business Empire economy & tax configuration.
// All tunable tariffs, daily tax percentages, conversion ratios, and package
// allowances below are documented defaults pending final stakeholder approval.

export const CURRENCIES = ["BC", "WC", "BE"];

export const ECONOMY_CONFIG = {
  startingCapitalBC: 10000, // 10,000 BC founding capital
  shiftMinutes: 10,
  maxOfflineShifts: 144, // 24 hours max shift catch-up per return
  dayHours: 24,

  // Property rent currency is explicitly configured here (do not assume silently).
  rentCurrency: "WC",

  // Business scaling (10 levels): controlled growth without economy spikes
  businessLevelRevenueBonus: 0.075, // +7.5% gross per level above 1
  businessLevelExpenseGrowth: 0.06, // +6% cost per level above 1

  businessProfitCurrency: "WC",

  // Property wear & occupancy
  propertyOccupancyRate: 0.28,
  propertyTurnoverRate: 0.065,
  propertyWearPerShift: 0.25,
  propertyRepairCostRatio: 0.004, // 0.4% of price to restore full 100% condition

  // Vehicle wear, maintenance & trading
  vehicleWearPerDay: 2.5,
  vehicleRepairCostRatio: 0.015, // 1.5% of value scaled by wear
  vehicleResaleRatio: 0.75, // 75% dealership buyback * condition factor

  // Universal purchase tax policy
  normalPurchaseTaxRate: 0.025, // 2.5% for normal game purchases (SIM, load, packages, repairs, market buys)
  marketSellFeeRate: 0.0125, // 1.25% market brokerage fee on sells

  // Special asset purchase taxes (8%-15%, REPLACES normal 2.5% — never stacks)
  businessPurchaseTaxById: {
    B0: 0.08,
    B1: 0.08,
    B2: 0.10,
    B3: 0.10,
    B4: 0.11,
    B5: 0.12,
    B6: 0.12,
    B7: 0.13,
    B8: 0.14,
    B9: 0.15,
  },
  propertyPurchaseTaxByCategory: {
    "Budget Houses": 0.08,
    Apartments: 0.09,
    "Standard Houses": 0.10,
    "Premium Houses": 0.12,
    "Commercial Properties": 0.13,
    "Luxury Houses": 0.15,
  },
  vehiclePurchaseTaxByCategory: {
    Motorcycles: 0.08,
    "Budget Cars": 0.09,
    "Standard Cars": 0.10,
    "Premium Cars": 0.12,
    "Luxury Cars": 0.14,
    Airplanes: 0.15,
  },

  dailyRates: {Business:[0.006,0.006,0.006],Property:[0.004,0.006,0.008],Vehicle:[0.003,0.005,0.0075]},
  // Late penalty & 7-day freeze configuration
  taxDueGraceDays: 1, // First 24h becomes due; days 2..6 accrue daily penalty
  taxLatePenaltyDailyRate: 0.05, // +5% of unpaid principal per overdue day
  taxMaxPenaltyRatio: 0.5, // Capped at 50% of principal to avoid runaway debt
  taxFreezeAfterDays: 7, // Account frozen after 7 days unpaid

  // Currency Conversion Engine (BC and WC only)
  conversionTaxRate: 0.05,
  dailyMarketCapBC: 12500,
  dailyConversionCapBC: 500000,
  // Leaderboard valuation only. BE is earned, never exchanged.
  currencyInBC: {
    BC: 1,
    WC: 4,
    BE: 800,
  },

  // Player-to-player transfer slabs (2%-5% configurable by BC-equivalent size)
  transferSlabs: [
    { maxEquivBC: 10000, rate: 0.02 },
    { maxEquivBC: 50000, rate: 0.03 },
    { maxEquivBC: 250000, rate: 0.04 },
    { maxEquivBC: Infinity, rate: 0.05 },
  ],

  // Prepaid SIM system & configurable package/transfer/offer parameters
  simLoadMinWC: 1000,
  simLoadMaxWC: 100000,
  simTransferTaxRate: 0.025, // 2.5% configurable SIM-to-BC-Bank transfer fee
  simPackagePurchaseTaxRate: 0.025, // 2.5% mandatory purchase tax on every SIM package
  simRareOfferChancePct: 1, // 1% appearance probability per cycle (NOT a 1% discount)
  simMultiPackageTransferPolicy: "MAX_ACTIVE_TIER", // Highest active package tier limits apply without stacking counts/amounts
  simCycleHours: {
    Daily: 24,
    Weekly: 24 * 7,
    Monthly: 24 * 30,
  },
  simTariffs: {
    callWcPerMin: 2,
    smsWcPerMsg: 0.5,
    dataSessionMbMin: 10,
    dataSessionMbMax: 2000,
  },
  // Security configuration
  backgroundAwayThresholdMs: 2 * 60 * 1000, // 2 minutes away requires return verification
  backgroundChallengeTtlMs: 5 * 60 * 1000, // 5 minute challenge expiry
  backgroundMaxAttempts: 5,
  tabHeartbeatTtlMs: 25 * 1000, // 25 seconds atomic active-tab lease TTL
  rateLimitWindowMs: 10 * 1000,
  rateLimitMaxActions: 28,
};

export function getPurchaseTaxRate(asset) {
  if (!asset) return { rate: ECONOMY_CONFIG.normalPurchaseTaxRate, special: false };
  if(asset.c==="BE") return {rate:0.01,special:true};
  if (asset.kind === "Business") {
    const rate =
      ECONOMY_CONFIG.businessPurchaseTaxById[asset.id] ?? 0.1;
    return { rate, special: true };
  }
  if (asset.kind === "Property") {
    const rate =
      ECONOMY_CONFIG.propertyPurchaseTaxByCategory[asset.category] ?? 0.1;
    return { rate, special: true };
  }
  if (asset.kind === "Vehicle") {
    const rate =
      ECONOMY_CONFIG.vehiclePurchaseTaxByCategory[asset.category] ?? 0.1;
    return { rate, special: true };
  }
  return { rate: ECONOMY_CONFIG.normalPurchaseTaxRate, special: false };
}

export function getTransferTaxRate(currency, qty) {
  const equivBC = qty * (ECONOMY_CONFIG.currencyInBC[currency] || 1);
  for (const slab of ECONOMY_CONFIG.transferSlabs) {
    if (equivBC <= slab.maxEquivBC) return slab.rate;
  }
  return 0.05;
}

export function computeDailyAssetTax(asset, ownedState) {
 const result={BC:0,WC:0,BE:0};
 const rate=ECONOMY_CONFIG.dailyRates[asset?.kind]?.[asset?.tier==="luxury"?2:asset?.tier==="premium"?1:0];
 if(!ownedState || !rate)return result;
 const scale=asset.driver ? 1+0.05*Math.max(0,(ownedState.level||1)-1):1;
 result[asset.c]=asset.c==="BE" ? (asset.driver ? 3 : 1) : Math.max(1,Math.round(asset.price*100*rate*scale));
 return result;
}

// Return principal in the original quote currency. Only realized crypto gains settle in WC.
export function saleBreakdown(holding,qty,net,currency){
 const basis=holding?.basis||0;
 const remaining=holding?.qty ? Math.round(basis*(holding.qty-qty)/holding.qty) : 0;
 const gain=currency==="BC"?Math.max(0,net-(basis-remaining)):0;
 return {remaining,principal:net-gain,profitWC:Math.floor(gain/4),remainder:gain%4};
}
export function resale(asset,own){
 const c=own.paidCurrency||"BC";
 const paid=own.paidPrice??asset.oldBC??asset.price;
 return {c,gross:Math.round(paid*100*ECONOMY_CONFIG.vehicleResaleRatio*Math.max(.5,(own.condition??100)/100))};
}

export function fxQuote(qty,from) {
 const debit=qty*100;
 const tax=Math.round(debit*ECONOMY_CONFIG.conversionTaxRate);
 // Forward price includes the levy. The reverse desk deducts it before conversion.
 return {debit,tax,credit:from==="BC"?debit/4:(debit-tax)*4};
}
