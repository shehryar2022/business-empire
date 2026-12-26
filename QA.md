# Karachi district update

The first report below is historical. Current storage and hosting supersede its original sections 5–10 and 25–28. The login correction matches the case-sensitive Firebase web configuration. The deployed domain is authorized. Firestore now holds authenticated personal settings and is the server target for multiplayer transactions. Direct RTDB access stays disabled. Solo sessions are browser-local and separate from multiplayer.

The Firestore emulator passed owner get and update, denied another account and unauthenticated access, rejected extra balance fields, denied direct online ledger access and verified a repeated concurrent purchase committed once. The local browser test covered 1366px and 360px layouts, checkout, messaging, simulated microphones, vehicles, properties and logout. No physical Android or hosted multiplayer test is implied.

## Historical first delivery

# Delivery report · Business Empire by Downfall

Test environment on 26 December 2026. The release is a sandbox. There is no verified public game URL.

| Area | Status | Evidence and limits |
| --- | --- | --- |
| 1. Independent project | IMPLEMENTED AND TESTED | New code in the separate shehryar2022/business-empire repository. Country Economy Simulator was untouched. |
| 2–4. Architecture, stack and files | IMPLEMENTED AND TESTED | JavaScript, Node 24, esbuild, Lucide, WebRTC, local.js, engine.js, catalog.js, client.js, voice.js, public/, api/game.js and test/. The local game uses the same command engine as the hosted API. |
| 5. Firebase configuration | IMPLEMENTED BUT NOT FULLY TESTED | Verified pakora-message, Spark and Singapore RTDB in console. Supplied web config in auth.js. Server credentials and the deployed origin are outstanding. |
| 6. Authentication | IMPLEMENTED BUT NOT FULLY TESTED | Console showed Anonymous and Google enabled. Guest, Google popup, linking and logout code included. |
| 7. Database | IMPLEMENTED BUT NOT FULLY TESTED | businessEmpire/sandbox contains users, calls and messages. Per-user records contain wallet, bank, assets, tenants, holdings, SIM, contacts, blocks, receipts, tickets and replay IDs. Server derives documents, notifications and quotes. RTDB emulator restored a purchase and rejected a stale write. |
| 8. Security rules | IMPLEMENTED AND TESTED | Console showed an empty root and temporary open rules. Published deny-all client reads and writes at root. Live unauthenticated GET on /businessEmpire.json returned HTTP 401 Permission denied. Emulator rejected authenticated and anonymous direct GET and PUT. No live write test. |
| 9. Guest tests | IMPLEMENTED AND TESTED | Local sessions survived reload and logout returned to sign-in. Firebase Auth emulator created a UID and Admin verified the token. Engine tests verified a single grant per UID. No live account was created. A new anonymous identity is a different account. |
| 10. Google login | IMPLEMENTED BUT NOT FULLY TESTED | Live login, restoration and guest link require a configured host. Linking uses the existing UID and does not merge conflicts. |
| 11. Business system | IMPLEMENTED AND TESTED | Ten types. Tested grocery purchase, shifts, delayed upgrades through 10, milestone cap and simulated multi-business growth. Level tests preload upgrade funds. No exhaustive browser run for every type. |
| 12. Property | IMPLEMENTED AND TESTED | Browser purchased a cottage. Engine tests observed vacant and occupied shifts, tenant changes, upkeep and no property BE. |
| 13. Property images | IMPLEMENTED AND TESTED | Reviewed original generated artwork P0–P8 in listing order. Modest brick, compact urban, basic family, wider family, modern villa, stone mansion, pool villa, residential tower and commercial plaza. Fictional illustrations do not prove dimensions or interiors. |
| 14. Vehicles | IMPLEMENTED BUT NOT FULLY TESTED | 18 catalogue entries in six categories. CD 70 purchase and registration tested, duplicate rejected. Full variant, year, specification, performance and market availability checks are incomplete. Dealer stock indicates game inventory. |
| 15. Vehicle imagery | MISSING OR UNVERIFIED IMAGE | All 18 listings use explicit unverified panels. See inventory below. |
| 16. Wallet and records | IMPLEMENTED AND TESTED | Deposit, withdrawal, exchange, decline, insufficient balance, transfer, invalid recipient, duplicate ID and blocked BE transfer tests passed. Browser exercised agreement, hold, fictional tap and receipt. Recovery after a real server outage remains untested. |
| 17. Markets | IMPLEMENTED AND TESTED | Browser stock purchase. Tests bought and sold all six instruments, checked consistent quotes, fees, invalid quantities, altered quotes, overselling and currency separation. No claim of economic exploit resistance over long horizons. |
| 18. SIM | IMPLEMENTED AND TESTED | Two local players purchased Basic and Daily. Verified expiry, missed-call zero cost and both parties charged once for six seconds in the engine test. Other allowance tiers are configured. |
| 19. Messaging | IMPLEMENTED AND TESTED | Message delivered to the second Chromium session, unread count observed. Tests checked third-party isolation, spam cooldown and blocking. Polling introduces delay. |
| 20. WebRTC | IMPLEMENTED BUT NOT FULLY TESTED | Two Chromium contexts with synthetic microphones and loopback candidates both advanced remote audio playback. Mute and hangup exercised. No physical microphones, NAT traversal, network handover or speaker-output test. |
| 21. Desktop | IMPLEMENTED AND TESTED | Chromium 1366×820 visited all sections and phone apps, checked document width and captured zero uncaught page errors on the passing path. |
| 22. Android | IMPLEMENTED BUT NOT FULLY TESTED | Portrait Chromium at 360×820 covered navigation, phone apps and checkout. 390px covered property checkout. Physical Android, software keyboard, Android-to-Android and Android-to-desktop calls were not tested. |
| 23. Performance | IMPLEMENTED BUT NOT FULLY TESTED | Local build occupied 928 KiB on disk. Minified client 35,095 bytes, Firebase Auth loaded separately. WebP images, lazy loading and paged records. No low-end device timings or concurrent load test. |
| 24. Build | IMPLEMENTED AND TESTED | npm run build, npm test (six groups), emulator suite and production dependency audit passed. No vulnerabilities reported by the audit. No type checker or lint configuration. |
| 25–26. Vercel and URL | REQUIRES MANUAL AUTHORIZATION | Vercel showed a login screen. No project creation, deployment, custom domain or URL verified. README lists exact private settings and steps. |
| 27. Remaining work | NOT IMPLEMENTED | Music, additional languages, complete vehicle specs and verified vehicle art, automatic full ICE restart, background calling and administrator ticket interface. Contacts and support submissions persist in the game database. |
| 28. Trusted media accounting | BLOCKED BY INFRASTRUCTURE | Peer audio has no trusted independent observer. Both clients signal connected and send heartbeats. Timeout can overcount lost audio by up to 15 seconds. Modified peers can misreport connection. Do not treat this as tamper-proof metering. |
| 29. Balancing | REQUIRES ECONOMY APPROVAL | See ECONOMY.md. No live economy approved or enabled. |

## Vehicle artwork backlog

V0 Mehran VX, V1 Alto VXR, V2 Cultus VXL, V3 Wagon R VXR, V4 Bolan VX, V5 Ravi Pickup, V6 Corolla Altis 1.6, V7 City 1.2 LS, V8 Swift GL, V9 BMW 330i, V10 BMW 740i, V11 CD 70, V12 CG 125, V13 CB 150F, V14 Yamaha YBR 125, V15 GD 110S, V16 GS 150, V17 Cessna Skyhawk 172S. No unrelated photos were substituted. Product references include [Atlas Honda](https://www.atlashonda.com.pk/cd70/), [Honda Pakistan](https://www.honda.com.pk/city1-2l), [BMW](https://www.bmwusa.com/vehicles/3-series/3-series-sedan/bmw-3-series-sedan.html/) and [Pak Suzuki](https://suzukipakistan.com/). These references grant no image license.

## Operational limits

The Firebase handler verifies ID tokens and uses conditional writes across the sandbox subtree. Whole-subtree reads and conflicts become costly as activity grows. Restrict to small tests. Before public launch, separate historical records and signaling from account state, implement bounded request rates, add monitoring and measure quota usage. No paid infrastructure was configured.

Calls require the game open. Direct peers may learn network addresses. A blocked route can prevent connection without TURN. A free improvement is mutual short leases with foreground-only use, strict disconnect on lost consent and reconciliation of peer reports. This still cannot prove media delivery. Keep minutes as a sandbox mechanic unless a trusted metering option is approved. No recordings are made.
