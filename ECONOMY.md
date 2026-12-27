# Business Empire — Economy, Tax & SIM Configuration

All currency values are virtual game units (`BC` Black Cash, `WC` White Cash, `BE` Business Empire Currency). All configurable parameters are centralized in `/economy.config.js` and `/catalog.js`.

## 1. Currencies & Conversion Engine
- Starting capital: **10,000 BC** once per new account (`WC = 0`, `BE = 0`, `Bank = 0`).
- Exchange is one-way. 100 BC pays 2 BC tax and credits 24.50 WC. Daily cap is 500,000 BC. Net operating results use 100% foreground and 20% offline weighting per shift, capped at 24 hours of shift catch-up. Ownership taxes and BE clocks are unchanged.
- BE cannot be traded through FX or sent to a player. Each WC business and each WC property independently credits 1 BE per completed 24 hours of ownership. Vehicles and BE-priced assets do not qualify. Existing WC listings owned before the update begin their reward clock on the first settlement after migration.
- For reporting, 1 BE contributes 800 BC to net worth. This valuation is not redeemable.
- Purchases of shares and crypto share a daily 12,500 BC equivalent limit. Sales are unrestricted by this limit. Crypto trades cost 8% per side. Share trades cost 2.5% per side. Shares settle in WC. Crypto returns the recovered cost basis in BC, including the original purchase tax. Positive gains after fees convert to WC at 4 to 1. Fractional WC cents carry forward.

## 2. Businesses (18 businesses, B0–B9 and B18–B25)
- 18 businesses across approved categories, each with 10 upgrade levels (`1..10`).
- Unlock purely by purchase price (+ purchase tax) — no Player Rank, XP, or Level unlock gates.
- Most businesses cost WC. The arena, mall and solar business cost BE. Every 10 minutes, revenue and operating expenses settle against a WC reserve. Arrears must be recovered before further profit can be collected.
- Revenue scales by 7.5% and expenses by 6% per level above level one. Early upgrades charge WC. Later upgrades require earned BE. Duration is 10 minutes times the current level squared.

## 3. Properties (6 Approved Categories, P0–P8 and P17–P24)
- Categories: `Budget Houses`, `Standard Houses`, `Premium Houses`, `Luxury Houses`, `Apartments`, `Commercial Properties` with `Normal`, `Premium`, and `Luxury` tiers.
- Configured rent currency: **`WC`** (`ECONOMY_CONFIG.rentCurrency`).
- 10-minute shift rent accrues as **manually collectable rent** (`o.uncollected`). Never auto-deposited into wallet.
- Maintenance wear applies per shift; owners can maintain/repair properties back to 100% condition.

## 4. Vehicles (6 Approved Categories, V0–V17 and V31–V76, 21 cars, 22 bikes and 21 planes)
- Categories: `Budget Cars`, `Standard Cars`, `Premium Cars`, `Luxury Cars`, `Motorcycles`, `Airplanes` with `Normal`, `Premium`, and `Luxury` tiers.
- Includes garage condition tracking, paid maintenance/repair (listing currency + 2.5% tax), and resale based on the original purchase price.

## 5. Universal Tax System & 7-Day Freeze
### Purchase Taxes (never stacked)
- **Normal game purchases** (SIM cards, SIM load, SIM packages, repairs, shares): **2.5%**.
- Business, property and vehicle purchases pay 8% to 12% in the listing currency, including 12% on BE listings.
- P2P transfers pay 2.5%. FX tax is deducted before conversion.

### Maintenance and resale
Business and property condition declines each active shift. Vehicle wear accrues daily. Condition bottoms out at 50%. Positive margins scale with condition while losses remain payable. Paid maintenance restores 100%.

For eligible businesses, vehicles and properties, the original currency receives 35% at minimum condition through 40% at mint condition, net of the 2.5% transaction levy. Upgrades and purchase taxes are excluded. BE and retired listings cannot be sold. Asset and market sales require a server offer with a five-second wait. Expired or changed offers require a fresh review.

### Daily ownership
Each asset has its own anniversary. Pausing operations stops shift income and expenses while ownership bills and rewards continue. Previously purchased vehicles preserve the original price and currency for resale.

- Businesses pay 0.60% per day with 5% scaling per upgrade level.
- Properties pay 0.40%, 0.60% or 0.80% according to tier.
- Vehicles pay 0.30%, 0.50% or 0.75% according to tier.
- Rates apply in the listing currency. BE businesses instead pay 0.03 BE daily, and BE vehicles pay 0.01 BE daily.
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
- Google players share one earned-income allowance across wallet and SIM bank sends. The SIM route consumes the BC credit amount from that allowance and still applies the original SIM fees and package limits.
- New automatic shift entries older than two days are summarized per asset and UTC day. Purchase receipts, manual transactions and prior-version records remain intact.
