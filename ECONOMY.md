# Proposed sandbox economy

**REQUIRES ECONOMY APPROVAL** for every tuning value except the specified package minutes and fixed progression and currency constraints. All amounts are fictional. See catalog.js for each proposed BC price, shift expense, base sale, rent, upgrade and package. No interest or paid messaging quota.

A new UID receives 10,000 BC once. WC and BE start at zero. The personal bank holds BC. Exchange in multiples of 100 BC for 24.50 WC net, after 2% tax, up to 500,000 BC per UTC day. No reverse conversion. Transfers are BC or WC only. For testing, online senders must be Google-linked and consume a cumulative operating income allowance at 1 BC or 4 BC per WC. This discourages cashing out initial grants. It does not prove one account per human.

Each shift lasts ten minutes with up to 144 shifts settled on return. Sales use keyed demand, a business cycle, a shutdown probability of 1.5% times the risk parameter and level growth. Grocery basket sizes, morning coffee, fashion launches, meal peaks, supermarket weekends, bank defaults, truck loads, software renewals, event tickets and mall opening hours modify demand separately. Sales scale by 18% per level above one, costs by 10%. Losses consume BC and unpaid costs carry forward.

After expenses, allocate the numeric net across BC and WC. WC shares in catalogue order are 5%, 8%, 10%, 12%, 14%, 17%, 18%, 20%, 21%, 22%. The larger firms therefore generate more upgrade and investment funds without a route to convert WC to BC. Each business can earn at most 28 BE, one per new 25% of cost in cumulative profit. The account ceiling is 280 BE. No BE from property, exchange, trades or transfers.

From level L, wait 10 × L² minutes. First two upgrades cost 4% and 8% of purchase price rounded up in WC. Later upgrades cost 1 through 7 BE. Rent requires a tenant. Occupied units have a 6.5% turnover chance each shift. Vacant units have a 28% letting chance. Upkeep applies regardless of occupancy.

Stock settlement stays in WC. Crypto stays in BC. Each side costs 1.25%, rounded up to hundredths. Server-derived rolling quotes use 20 keyed samples, with larger shocks for crypto. No browser can supply a settlement price. Same-quote round trips lost fees across all six instruments. Mean reversion and long-term strategic trading still need adversarial balance testing. A 4× WC accounting weight estimates net worth and does not permit redemption.

## Simulated progression

Run node simulate.js with no secret set for the reproducible test seed. Twelve independent founders per strategy, one visit a day for thirty days. Values show the lower of the two middle net worth estimates in BC equivalent.

| Strategy | Day 1 | Day 7 | Day 30 | Day 30 range |
| --- | ---: | ---: | ---: | ---: |
| Hold grocery | 10,674 | 14,755 | 30,213 | 29,992–30,662 |
| Hold coffee | 11,047 | 17,132 | 40,664 | 39,967–41,209 |
| Hold cottage | 10,314 | 12,291 | 19,874 | 19,407–20,258 |
| Reinvest from grocery | 10,674 | 17,511 | 332,661 | 327,468–356,579 |

The reinvestment strategy buys in catalogue order while keeping 1,000 BC and starts affordable upgrades at each visit. The middle run owned two businesses by day seven and six by day thirty. The first tuning reached ten too soon. The revised version reduces both sales and recurring costs to one fifth. The results describe test seeds, not guaranteed income. A player can exhaust liquid funds on collectibles. A recovery mechanic and late-game money sinks need design review before launch.
