# Online edition · Test notes

The command engine and HTTP backend have 16 automated tests across `test/game.js` and `test/http.test.js` covering starting capital, catalog inventories, business shifts/upgrades, properties/vehicles, daily taxes & freeze logic, FX & P2P slabs, shared markets, active-package SIM rules (+2.5% tax, cycle BC/WC rotation, zero rollover, MAX_ACTIVE_TIER transfer caps, UTC daily resets, 1% rare BC offers, data sessions, calls/SMS), security challenges/tab lock, and standalone HTTP auth flows. `node simulate.js` verifies 30-day economy balance across Grocery, Coffee, Rental, and Reinvest strategies.

The showroom includes 18 original generated illustrations from V0 through V17 (`public/art/`), alongside Business (`B0..B9`) and Property (`P0..P8`) artwork. The interface uses a layered Glass Touch design language across independent Desktop (`>= 900px`) and Mobile (`< 900px`) layouts without any 3D city map. Note: Chromium/Playwright browser automation and Firebase emulators were not available in this container; end-to-end visual verification on physical mobile devices and live Firebase Spark projects remains recommended before production release.

Review ARCHITECTURE.md before scaling. The game is online-only in production. The local JSON server is for local sandbox testing only. No client balances are ever treated as authoritative.
