# Business Empire — Economy, Tax & SIM Configuration

All currency values are virtual game units (`BC` Black Cash, `WC` White Cash, `BE` Business Empire Currency). All configurable parameters are centralized in `/economy.config.js` and `/catalog.js`.

## 1. Currencies & Conversion Engine
- Starting capital: **10,000 BC** once per new account (`WC = 0`, `BE = 0`, `Bank = 0`).
- Configurable conversion equivalences (pending final stakeholder sign-off):
  - `1 WC = 4 BC`
  - `1 BE = 200 WC = 800 BC`
- Supported conversions: any pair across `BC`, `WC`, `BE` through one authoritative conversion engine.
- **Conversion Tax**: **5%** flat conversion tax on all conversions, capped at `500,000 BC` equivalent per UTC day.

## 2. Businesses (10 Approved Businesses, B0–B9)
- Exactly 10 approved businesses across approved categories, each with 10 upgrade levels (`1..10`).
- Unlock purely by purchase price (+ purchase tax) — no Player Rank, XP, or Level unlock gates.
- 10-minute shift income accrues as **manually collectable BC profit** (`o.uncollected`). Never auto-deposited into wallet.
- All business profits are paid strictly in **BC only** (all automatic WC profit-sharing and BE milestone auto-minting removed).
- Revenue scales +14% per level above 1; expenses scale +10% per level; upgrade delay `10 × L²` minutes.

## 3. Properties (6 Approved Categories, P0–P8)
- Categories: `Budget Houses`, `Standard Houses`, `Premium Houses`, `Luxury Houses`, `Apartments`, `Commercial Properties` with `Normal`, `Premium`, and `Luxury` tiers.
- Configured rent currency: **`BC`** (`ECONOMY_CONFIG.rentCurrency`).
- 10-minute shift rent accrues as **manually collectable rent** (`o.uncollected`). Never auto-deposited into wallet.
- Maintenance wear applies per shift; owners can maintain/repair properties back to 100% condition.

## 4. Vehicles (6 Approved Categories, V0–V17)
- Categories: `Budget Cars`, `Standard Cars`, `Premium Cars`, `Luxury Cars`, `Motorcycles`, `Airplanes` with `Normal`, `Premium`, and `Luxury` tiers.
- Includes garage condition tracking, paid maintenance/repair (`BC` + 2.5% tax), and dealership resale/trade-in (`75% × condition`).

## 5. Universal Tax System & 7-Day Freeze
### Purchase Taxes (never stacked)
- **Normal game purchases** (SIM cards, SIM load, SIM packages, repairs, market buys): **2.5%**.
- **Business, Property & Vehicle purchases**: category/tier-specific **8%–15%** (replaces 2.5%).
- **Currency conversions**: **5%**.
- **Player-to-player transfers**: **2%–5%** slab based on transfer size.

### 24-Hour Daily Ownership Tax (Provisional Configurable Rates)
Assessed every 24 hours regardless of uncollected profit/rent:
- **Businesses**: `0.60%` daily in BC (scaled +5% per upgrade level), plus `0.05%` WC equiv on Enterprise (`B6+`) and `0.25 BE/day` on Mega tier (`B8–B9`).
- **Properties**: Normal `0.40%` BC/day; Premium `0.60%` BC + `0.03%` WC/day; Luxury `0.80%` BC + `0.06%` WC + `0.20 BE/day`.
- **Vehicles**: Normal `0.30%` BC/day; Premium `0.50%` BC + `0.02%` WC/day; Luxury `0.75%` BC + `0.05%` WC + `0.15 BE/day`.
- **Late Penalty & Freeze**: Day 1 due -> Days 2–6 accrue `+5%/day` late penalty (strictly **capped at 50%** of principal) -> Day 7+ unpaid freezes account (`buy`, `upgrade`, `trade`, `sell`, outgoing `transfer` blocked; `EMPIRE PAY`, tax payment, incoming cash, messages & support remain active). Full payment automatically restores `Active` status.

## 6. Prepaid SIM System (Configurable Tariffs)
- **SIM Load**: `WC` only, `1,000 WC` min to `100,000 WC` max per transaction (+ `2.5%` tax), credited to `sim.balance`.
- **Packages**: Daily package base **`1,000 BC`** (+ `2.5%` tax = `1,025 BC`); Weekly & Monthly packages priced in `WC` (+ `2.5%` tax) across Call, SMS, Data, and Combined tiers.
- **Pay-Per-Use Tariffs (when package allowance inactive)**: `2 WC/min` connected call (`0` on missed/rejected/failed), `0.5 WC` per delivered SIM SMS (`0` on failed), `2.5%` SIM-to-SIM transfer fee. All tariffs & package allowances are configurable in `/economy.config.js` & `/catalog.js`.
