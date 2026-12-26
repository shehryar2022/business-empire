# Online architecture

A signed-in browser submits game intents to /api/game. The production function uses Firebase Auth lookup to validate each user, with a 30-second cache of token digests. The browser cannot write player documents. Private Firestore preferences are limited to four booleans.

The production build provisions a dedicated Firebase Auth identity. Its refresh material is restricted to .runtime/world.json inside the server function package. The static dist directory and repository must never contain it. The server principal has access only to direct documents in empireCloud after the project owner pins the exact UID in Firestore rules. No project-wide Admin key is required. This identity must stay enabled. Use separate service identities and no preview access.

A shared index contains founder display names, ownership counts and the server-only economy seed. Each p_UID document contains compressed JSON with the player's progress, journal, messages and call state. The server loads only the requesting player, recipient and active call peers. A single Firestore commit checks document versions for each write. Concurrent conflicts retry with the same UUID. A direct audio connection uses WebRTC, while call state and messages are exchanged through Firestore and authenticated polling. Realtime Database remains closed.

The free-tier implementation targets a small group. Document size limits still apply. Large histories require archival before a player's compressed save reaches 975 KB. Polls consume quota. A blocked network route may prevent voice calls. Connected peer reports are not independent proof of audio delivery.

Earlier device practice data stays in the browser. It is untrusted and cannot seed online balances, ownership or rewards. Only the cloud world is playable on the hosted build.
