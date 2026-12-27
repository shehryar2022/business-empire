# Business Empire — Economy, Tax & SIM Configuration

All currency values are virtual game units (`BC` Black Cash, `WC` White Cash, `BE` Business Empire Currency). All configurable parameters are centralized in `/economy.config.js` and `/catalog.js`.

## 1. Currencies & Conversion Engine
- Starting capital: **10,000 BC** once per new account (`WC = 0`, `BE = 0`, `Bank = 0`).
- Configurable conversion equivalences (pending final stakeholder sign-off):
  - `1 WC = 4 BC`
  - `1 BE = 200 WC = 800 BC`
- Supported conversions: any pair across `BC`, `WC`, `BE` through one authoritative conversion engine.
- **Conversion Tax**: **5%** flat conversion tax on all conversions, capped at `500,000 BC` equivalent per UTC day.

## 2. Businesses (18 businesses, B0–B9 and B18–B25)
- 18 businesses across approved categories, each with 10 upgrade levels (`1..10`).
- Unlock purely by purchase price (+ purchase tax) — no Player Rank, XP, or Level unlock gates.
- 10-minute shift income accrues as **manually collectable BC profit** (`o.uncollected`). Never auto-deposited into wallet.
- All business profits are paid strictly in **BC only** (all automatic WC profit-sharing and BE milestone auto-minting removed).
- Revenue scales +14% per level above 1; expenses scale +10% per level; upgrade delay `10 × L²` minutes.

## 3. Properties (6 Approved Categories, P0–P8 and P17–P24)
- Categories: `Budget Houses`, `Standard Houses`, `Premium Houses`, `Luxury Houses`, `Apartments`, `Commercial Properties` with `Normal`, `Premium`, and `Luxury` tiers.
- Configured rent currency: **`BC`** (`ECONOMY_CONFIG.rentCurrency`).
- 10-minute shift rent accrues as **manually collectable rent** (`o.uncollected`). Never auto-deposited into wallet.
- Maintenance wear applies per shift; owners can maintain/repair properties back to 100% condition.

## 4. Vehicles (6 Approved Categories, V0–V17 and V31–V76, 21 cars, 22 bikes and 21 planes)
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

## 6. Complete SIM Package & Transfer System (Configurable Tariffs)
- **Active Package Requirement**: An active (unexpired) SIM package is mandatory for outgoing connected Calls, SMS/messages, SIM monetary balance transfers, and package-based Internet Data sessions.
- **SIM Load**: `WC` only, `1,000 WC` min to `100,000 WC` max per transaction (+ `2.5%` tax), credited directly to `sim.balance` (kept strictly separate from MB/GB, Call minutes, and SMS counts).
- **Daily Packages (BC Only)**: `Daily Basic` (`3,000 BC`, 500 MB / 20m / 15 SMS), `Daily Plus` (`5,000 BC`, 1 GB / 40m / 30 SMS), `Daily Premium` (`8,000 BC`, 2 GB / 60m / 50 SMS).
- **Weekly & Monthly Packages**: Base + schedule-rotating offers alternating between `BC` and `WC` (`Weekly Basic` 22.5k BC, `Weekly Plus` 37.5k BC, `Weekly Premium` 500 WC; `Monthly Basic` 75k BC, `Monthly Plus` 2,000 WC, `Monthly Premium` 4,000 WC), each + `2.5%` purchase tax.
- **Offer Rotation & Independent Package Protection**: Offers rotate on authoritative Daily (`24h`), Weekly (`7d`), and Monthly (`30d`) cycles. Purchased packages are stored independently with their own activation/expiry timestamps and remaining allowances—never cancelled, shortened, or reset by new offers.
- **Rare 1% BC Offers**: Independent per-player cryptographic `1%` appearance chance once per Weekly/Monthly cycle (`RW_BC`, `RM_BC`), visible and purchasable only by qualifying players.
- **SIM Monetary Transfers & Non-Stacking Policy**: Daily transfer counts (`3`–`35/day`), max-per-transfer (`10,000`–`500,000`), and daily volume limits (`20,000`–`7,500,000`) follow the active package tier (`+2.5%` SIM transfer fee). When multiple active packages exist simultaneously, **effective limits use the `MAX_ACTIVE_TIER` non-stacking policy** (taking the maximum of each limit across active packages without summing them). Daily counters reset automatically at UTC day boundaries.
- **Zero-Charge Unconnected Rules**: Missed, rejected, cancelled, and blocked calls/SMS deduct zero minutes/SMS. Data usage deducts strictly connected package MB without unlimited plans.



## Sync and settlement in 4.2

- A completed shift updates the asset reserve in cents. Losses reduce uncollected earnings before accruing arrears against future income. A partial shift is never withdrawable.
- Businesses that operated during an assessment day remain liable even if paused just before the deadline. Whole idle days while paused remain exempt. Overdue charges use the principal outstanding on each assessment day.
- Google players share one earned-income allowance across wallet and SIM bank sends. The SIM route consumes the BC credit amount from that allowance and still applies the original SIM fees and package limits.
- New automatic shift entries older than two days are summarized per asset and UTC day. Purchase receipts, manual transactions and prior-version records remain intact.
