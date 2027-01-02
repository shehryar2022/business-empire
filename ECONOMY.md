# Business Empire — Economy, Tax & SIM Configuration

All currency values are virtual game units (`BC` Black Cash, `WC` White Cash, `BE` Business Empire Currency). All configurable parameters are centralized in `/economy.config.js` and `/catalog.js`.

## 1. Currencies & Conversion Engine
- Starting capital: **10,000 BC** once per new account (`WC = 0`, `BE = 0`, `Bank = 0`).
- Exchange is one-way. 100 BC pays 5 BC tax and credits 23.75 WC. Daily cap is 500,000 BC. Net operating results use 100% foreground and 20% offline weighting per shift, capped at 24 hours of shift catch-up. Ownership taxes and BE clocks are unchanged.
- BE cannot be traded through FX or sent to a player. Each WC business and each WC property independently credits 1 BE per completed 24 hours of ownership. Vehicles and BE-priced assets do not qualify. Existing WC listings owned before the update begin their reward clock on the first settlement after migration.
- For reporting, 1 BE contributes 800 BC to net worth. This valuation is not redeemable.
- Purchases of shares and crypto share a daily 12,500 BC equivalent limit. Sales are unrestricted by this limit. Crypto trades cost 8% per side. Share trades cost 2.5% per side. Shares settle in WC. Crypto returns the recovered cost basis in BC, including the original purchase tax. Positive gains after fees convert to WC at 4 to 1. Fractional WC cents carry forward.

The market lists 122 shares and 17 crypto instruments. The 105 new shares use fictional quotes and give no ownership rewards. Each new business follows the existing net income formula.

## 2. Businesses (143 businesses, B0–B9 and B18–B150)
- 143 businesses across approved categories, each with 10 upgrade levels (`1..10`).
- Unlock purely by purchase price (+ purchase tax) — no Player Rank, XP, or Level unlock gates.
- Budget assets cost BC, medium assets cost WC and premium assets cost BE. Every 10 minutes, revenue and operating expenses settle against a WC reserve. Arrears must be recovered before further profit can be collected.
- Revenue scales by 7.5% and expenses by 6% per level above level one. Early upgrades charge WC. Later upgrades require earned BE. Duration is 10 minutes times the current level squared.

## 3. Properties (6 Approved Categories, P0–P8 and P17–P68)
- Categories: `Budget Houses`, `Standard Houses`, `Premium Houses`, `Luxury Houses`, `Apartments`, `Commercial Properties` with `Budget`, `Medium`, and `Premium` tiers.
- Configured rent currency: **`WC`** (`ECONOMY_CONFIG.rentCurrency`).
- 10-minute shift rent accrues as **manually collectable rent** (`o.uncollected`). Never auto-deposited into wallet.
- Maintenance wear applies per shift; owners can maintain/repair properties back to 100% condition.

## 4. Vehicles (6 Approved Categories, V0–V17 and V31–V202, 74 cars, 64 bikes and 52 planes)
- Categories: `Budget Cars`, `Standard Cars`, `Premium Cars`, `Luxury Cars`, `Motorcycles`, `Airplanes` with `Budget`, `Medium`, and `Premium` tiers.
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
- Rates apply in the listing currency. BE businesses instead pay 0.03 BE daily, and BE properties and vehicles pay 0.01 BE daily.
- **Late Penalty & Freeze**: Day 1 due -> Days 2–6 accrue `+5%/day` late penalty (strictly **capped at 50%** of principal) -> Day 7+ unpaid freezes account (`buy`, `upgrade`, `trade`, `sell`, outgoing `transfer` blocked; `EMPIRE PAY`, tax payment, incoming cash, messages & support remain active). Full payment automatically restores `Active` status.

## 6. SIM packages and prepaid service
- All three SIMs consume included minutes by earliest expiry, then prepaid at 8 BC per connected minute, rounded up to the nearest cent per call. SMS uses one included unit or 5 BC from the sender.
- Empire Pay transfers consume one daily count plus gross BC equivalent. Without a package, each costs 15 prepaid BC with 2 transfers/day, 5,000 BC per send and 10,000 BC/day. Active packages include the service fee. Highest active limits apply. Resets at 00:00 UTC. Wallet tax remains 2.5%.
- Empire Pay, Contacts, Marketplace and Cards connect automatically and share data. One included MB gives 10, 12 or 15 minutes on 3G, 4G or 5G. Without package data, prepaid costs 5 BC per minute on every tier. Each started minute costs 5 BC. Unexpired time is shared. Bundle access ends at package expiry. Optional Balance Save blocks out-of-bundle data charges and defaults to off. Another unit starts only while an online app is in the foreground. SIM management, tax recovery, withdrawals, calls, SMS and local settings remain accessible.
- **Prepaid** accepts 100–100,000 BC per load. The 2.5% fee comes out of the amount loaded. 100 BC adds 97.50 prepaid for BC packages. Legacy WC balances remain separate.
- **Daily Packages (BC Only)**: `Daily Basic` (`3,000 BC`, 500 MB / 20m / 15 SMS), `Daily Plus` (`5,000 BC`, 1 GB / 40m / 30 SMS), `Daily Premium` (`8,000 BC`, 2 GB / 60m / 50 SMS).
- **Weekly & Monthly Packages**: Base + schedule-rotating offers alternating between `BC` and `WC` (`Weekly Basic` 22.5k BC, `Weekly Plus` 37.5k BC, `Weekly Premium` 500 WC; `Monthly Basic` 75k BC, `Monthly Plus` 2,000 WC, `Monthly Premium` 4,000 WC), each + `2.5%` purchase tax.
- **Offer Rotation & Independent Package Protection**: Offers rotate on authoritative Daily (`24h`), Weekly (`7d`), and Monthly (`30d`) cycles. Purchased packages are stored independently with their own activation/expiry timestamps and remaining allowances—never cancelled, shortened, or reset by new offers.
- **Rare 1% BC Offers**: Independent per-player cryptographic `1%` appearance chance once per Weekly/Monthly cycle (`RW_BC`, `RM_BC`), visible and purchasable only by qualifying players.
- **Zero-Charge Unconnected Rules**: Missed, rejected, cancelled, and blocked calls/SMS deduct zero minutes/SMS. Data usage deducts strictly connected package MB without unlimited plans.



## Sync and settlement in 4.2

- A completed shift updates the asset reserve in cents. Losses reduce uncollected earnings before accruing arrears against future income. A partial shift is never withdrawable.
- Only wallet sends remain available. SIM credit cannot be transferred to bank accounts.
- New automatic shift entries older than two days are summarized per asset and UTC day. Purchase receipts, manual transactions and prior-version records remain intact.

## Player marketplace and cards

Google players can list up to three eligible assets at up to 150% of original price. Sellers pay 2.5% at settlement. Secondary purchases cannot be listed again. The dealer buyback remains separate.

One of ten cards can be active. Benefits require the qualifying bank deposit. Crown reduces daily ownership tax by 8% of the bill and boosts positive business income by 1.5%.

The first valid schedule locks the global campaign permanently. A blank time starts immediately. Entered times use Pakistan time. Three consecutive 24-hour windows each require five hours of active play. Rewards are 2,000 BC, 450 WC and 1 BE respectively.

## Empire Club

- Daily goals pay 125 BC once for claiming the collection goal. Base bank interest is 0.01% per completed hour.
- Managers cost 3% for 30 days and boost positive business shifts by 6%. Property and vehicle insurance costs 0.75% for seven days and reduces wear by 60%. The minimum fee is one unit. Both contracts charge 2.5% service tax.
- Google founders with businesses can form pairs with separate funds and earn 1% more on positive shifts.
- At 10 reputation, Google players can bid on a limited edition each UTC day. The top offer and 12% tax are reserved. Outbid players receive their full reserve. The winner receives the edition on their next sync. At 80 reputation, Empire VIP unlocks a gold crest.
