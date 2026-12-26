# Business Empire by Downfall

The browser renders eight sections and sends intent with a stable request UUID. A single Node handler authenticates each online player and applies commands through the shared rules engine. Local development uses a loopback-only server and atomic JSON file replacement.

Hosted sign-in uses Firebase Authentication. Vercel verifies ID tokens with Admin and commits online world state in a Firestore transaction. The server owns empireWorlds/founders. Firestore clients have access only to four typed preferences belonging to their own UID. Realtime Database remains closed. No client path grants wallet, transaction or signaling access.

When the online server has no credentials or the sandbox switch is off, the endpoint announces practice mode. The client then opens a device-only practice save for the signed-in UID. This simulation is untrusted. It has no access to multiplayer accounts, trades with other players, private calls or online settlement. It never syncs into an online world. An active online session does not switch to practice on a failed request.

Use integer hundredths for balances. Derive documents from journal entries. Resolve online operations lazily on server time. Only provisional economy values are present. Use direct peer audio, private signaling via the API and no paid relay.
