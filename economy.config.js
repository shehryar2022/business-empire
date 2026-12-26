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
  rentCurrency: "BC",

  // Business scaling (10 levels): controlled growth without economy spikes
  businessLevelRevenueBonus: 0.14, // +14% gross per level above 1
  businessLevelExpenseGrowth: 0.10, // +10% cost per level above 1
  // Business profits are paid strictly in BC only (no automatic WC or BE shares).
  businessProfitCurrency: "BC",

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

  // Daily 24-hour ownership tax rates (provisional configurable rates)
  // Supports BC, WC, and BE tax liabilities per tier/category.
  dailyOwnershipTax: {
    business: {
      bcRate: 0.006, // 0.60% of price in BC per 24h
      wcMinPrice: 200000, // Luxury/Enterprise tier B6+
      wcRate: 0.0005, // 0.05% of value in WC equiv
      beMinPrice: 700000, // Mega tier B8-B9
      beFlat: 0.25, // 0.25 BE/day
    },
    property: {
      normal: { bcRate: 0.004, wcRate: 0, beFlat: 0 },
      premium: { bcRate: 0.006, wcRate: 0.0003, beFlat: 0 },
      luxury: { bcRate: 0.008, wcRate: 0.0006, beFlat: 0.2 },
    },
    vehicle: {
      normal: { bcRate: 0.003, wcRate: 0, beFlat: 0 },
      premium: { bcRate: 0.005, wcRate: 0.0002, beFlat: 0 },
      luxury: { bcRate: 0.0075, wcRate: 0.0005, beFlat: 0.15 },
    },
  },

  // Late penalty & 7-day freeze configuration
  taxDueGraceDays: 1, // First 24h becomes due; days 2..6 accrue daily penalty
  taxLatePenaltyDailyRate: 0.05, // +5% of unpaid principal per overdue day
  taxMaxPenaltyRatio: 0.5, // Capped at 50% of principal to avoid runaway debt
  taxFreezeAfterDays: 7, // Account frozen after 7 days unpaid

  // Currency Conversion Engine (5% flat conversion tax across BC, WC, BE)
  conversionTaxRate: 0.05,
  dailyConversionCapBC: 500000,
  // Equivalence values in BC units: 1 BC = 1, 1 WC = 4 BC, 1 BE = 800 BC (200 WC)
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
  simTransferTaxRate: 0.025, // 2.5% configurable SIM-to-SIM balance transfer fee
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
  if (!asset || !ownedState) return { BC: 0, WC: 0, BE: 0 };
  if (asset.kind === "Business") {
    if (ownedState.paused) return { BC: 0, WC: 0, BE: 0 };
    const cfg = ECONOMY_CONFIG.dailyOwnershipTax.business;
    const scale = 1 + 0.05 * Math.max(0, (ownedState.level || 1) - 1);
    const bc = Math.max(100, Math.round(asset.price * cfg.bcRate * scale * 100));
    const wc =
      asset.price >= cfg.wcMinPrice
        ? Math.round((asset.price * cfg.wcRate * 100) / ECONOMY_CONFIG.currencyInBC.WC)
        : 0;
    const be =
      asset.price >= cfg.beMinPrice ? Math.round(cfg.beFlat * 100) : 0;
    return { BC: bc, WC: wc, BE: be };
  }
  if (asset.kind === "Property") {
    const tier = asset.tier || "normal";
    const cfg =
      ECONOMY_CONFIG.dailyOwnershipTax.property[tier] ||
      ECONOMY_CONFIG.dailyOwnershipTax.property.normal;
    const bc = Math.max(100, Math.round(asset.price * cfg.bcRate * 100));
    const wc = cfg.wcRate
      ? Math.round((asset.price * cfg.wcRate * 100) / ECONOMY_CONFIG.currencyInBC.WC)
      : 0;
    const be = cfg.beFlat ? Math.round(cfg.beFlat * 100) : 0;
    return { BC: bc, WC: wc, BE: be };
  }
  if (asset.kind === "Vehicle") {
    const tier = asset.tier || "normal";
    const cfg =
      ECONOMY_CONFIG.dailyOwnershipTax.vehicle[tier] ||
      ECONOMY_CONFIG.dailyOwnershipTax.vehicle.normal;
    const bc = Math.max(100, Math.round(asset.price * cfg.bcRate * 100));
    const wc = cfg.wcRate
      ? Math.round((asset.price * cfg.wcRate * 100) / ECONOMY_CONFIG.currencyInBC.WC)
      : 0;
    const be = cfg.beFlat ? Math.round(cfg.beFlat * 100) : 0;
    return { BC: bc, WC: wc, BE: be };
  }
  return { BC: 0, WC: 0, BE: 0 };
}
