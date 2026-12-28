# Business Empire · By Downfall

[Play online](https://business-empire-six.vercel.app/) · [Architecture](ARCHITECTURE.md) · [Proposed economy](ECONOMY.md) · [Test notes](QA.md)

Sign in with Google for the same account on multiple devices. Guest access is tied to the original Firebase UID. Guest and Google saves are separate. Signing out or clearing storage loses guest access. Use Mobile → Contacts to find other players. Work toward business upgrades through signed transactions and ten-minute shifts.

## Production operations

The production project uses Vercel Hobby and Firebase Spark. EMPIRE_FIRESTORE_PROJECT must equal pakora-message in Production. Keep the authorized domain business-empire-six.vercel.app. No service account JSON is stored in this repository. Never expose .runtime in static output, logs or source control.

Each clean production build provisions a new server-only identity. Check the new production build log for its public server UID and compare it to GET /api/game on the verified production domain. Replace PRODUCTION_SERVER_UID in firestore.rules with that UID and publish to the same Firebase project. The template denies any unpinned deployment. Do not publish the template literally. Retire previous UID access on rotation. For zero downtime stage both specific identities briefly before promoting the new build, then revoke the previous one. Do not grant general authenticated users access to empireCloud. Leave database.rules.json unchanged.

## Local QA

Use Node 24. Run npm ci, npm run build, npm test and npm start. The loopback multiplayer harness at http://127.0.0.1:4173 uses a separate JSON file. For browser QA use a new SAVE path on the server, with PORT=4173, then CHROME=/path/to/chromium python test/browser.py with Playwright installed.

With Java 21, run npx firebase-tools@14 emulators:exec --project demo-business --only auth,firestore 'node test/firestore.mjs'. The isolated emulator test dynamically pins its own temporary identity. No production player credentials are used.

## Save checks

Foreground sessions check the game API every five seconds. Action responses already contain the refreshed player. Navigation taps share a short debounce and in-flight checks do not overlap. Background tabs pause idle polling and refresh when visible again. Recent unconfirmed commands retry with their original transaction ID for up to 90 seconds on the same account and build. Older commands remain available for manual review in Profile.

For the lost-response regression run a fresh local server with PORT=4174 and an isolated SAVE file, then run CHROME=/path/to/chromium python test/sync.py.

### Voice calls

Both players need SIM minutes or prepaid credit and microphone access over HTTPS. Billing starts after both peers confirm a connection. Connected time consumes both voice allowances in expiry order, followed by prepaid at 8 BC per minute. The server stops charging after a missing heartbeat, with a 15-second grace period.

For cellular networks that block direct WebRTC, configure a TURN REST provider with EMPIRE_TURN_URLS (comma-separated turn: and turns: endpoints including transport where needed) and EMPIRE_TURN_SECRET in the server environment. Only short-lived credentials reach authenticated players with minutes. Without these settings calls use direct WebRTC and STUN. No Realtime Database rules are required.

Run test/calls.py with Python Playwright against an isolated local server on port 4173 using a fresh SAVE path. CHROME selects a Chromium executable. The test uses two fake microphones and checks playback, rejection, mute, billing and hang-up.
