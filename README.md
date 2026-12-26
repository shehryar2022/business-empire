# BUSINESS EMPIRE · BY DOWNFALL

Independent playable sandbox. Start with 10,000 BC, buy a business, wait for a ten-minute shift and inspect the statement in My Records. See [economy proposal](ECONOMY.md) and [verification report](QA.md).

## Play locally

Use Node 24 from the repository root.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173 and continue as Guest. Use an incognito window for a second founder. A local cookie identifies each session. Progress lives in .sandbox.json. Logging out of a local guest removes the session binding. Local mode has no Google integration and treats local founders as verified for transfer testing. Keep this server on loopback. Rebuild after edits.

For calls, buy a SIM and matching package on both accounts. Open Mobile → Contacts to dial. Allow microphone access. The loopback test uses local candidates. Hosted calls use STUN. Browser microphone support and a direct route are necessary.

## Separate online sandbox

1. The Firebase console for pakora-message shows Spark, anonymous and Google providers enabled. The empty Singapore Realtime Database has the server-only policy in database.rules.json. No Firebase Storage, Cloud Functions or paid relay is required.
2. Import shehryar2022/business-empire into a **new** Vercel Hobby project called business-empire. Choose Other, repository root, Node 24, npm ci, npm run build, dist. Keep api/game.js as a Node function. Do not attach another project's domains.
3. Set private server environment values in Vercel. FIREBASE_DATABASE_URL is https://pakora-message-default-rtdb.asia-southeast1.firebasedatabase.app. FIREBASE_ADMIN_JSON must be the JSON for a dedicated Firebase service account with RTDB administrative access and permission to look up users for revocation checks. GAME_SECRET must be a stable random server secret. Set ECONOMY_MODE to sandbox only for a controlled test. Never commit credentials or put them into a browser variable. No paid service is required. Without these settings the API returns 503.
4. Add the actual new hostname to Firebase Authentication → Settings → Authorized domains. Redeploy, open the URL, check /api/game through guest sign-in and verify Google linking, two-player balances and audio on separate devices. Production economy remains disabled. See QA.md before opening access.

## Repeat verification

```sh
npm test
node simulate.js
npx firebase-tools@14 emulators:exec --project demo-business --only auth,database 'node test/emulator.mjs'
```

For browser tests install Python Playwright and point CHROME at a Chromium executable. Start a fresh local server with SAVE set to a new disposable path. Run python test/browser.py in a second terminal. This suite uses synthetic microphones. Java 21 was used for the emulators.
