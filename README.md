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

## Hosted build

The production hostname is https://business-empire-six.vercel.app/. Firebase Auth uses the BUSINESS EMPIRE web app in pakora-message. Google and guest authentication are enabled and the hostname is authorized. Firestore rules restrict personal preferences to their owner. Leave Realtime Database rules closed.

Without private multiplayer configuration the hosted game runs in clearly labeled solo mode after sign-in. Its practice world is stored only in this browser for this UID. Do not sign out of an unlinked guest session or clear storage if you intend to keep your progress. No practice save or transaction can be imported into the shared economy.

For a limited online test configure private Vercel environment variables FIREBASE_ADMIN_JSON (dedicated service account with Firestore access and user lookup for token revocation checks), GAME_SECRET (stable random server secret) and ECONOMY_MODE=sandbox. Redeploy the same project. Keep secrets outside source and browser code. No database URL environment variable is needed. The shared Firestore world is a small-test implementation with one document. Partition its ledger and signaling before opening to a large audience. No migration of RTDB data occurs automatically.

## Repeat verification

```sh
npm test
node simulate.js
npx firebase-tools@14 emulators:exec --project demo-business --only auth,firestore 'node test/firestore.mjs'
```

For browser tests install Python Playwright and point CHROME at a Chromium executable. Start a fresh local server with SAVE set to a new disposable path. Run python test/browser.py in a second terminal. This suite uses synthetic microphones. Java 21 was used for the emulators.
