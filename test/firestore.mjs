import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { execute } from "../engine.js";
import { randomUUID } from "node:crypto";
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error("Emulators required");
const base =
  "http://127.0.0.1:8080/v1/projects/demo-business/databases/(default)/documents/";
async function guest() {
  const r = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test",
    {
      method: "POST",
      body: JSON.stringify({ returnSecureToken: true }),
      headers: { "Content-Type": "application/json" },
    },
  );
  return r.json();
}
const a = await guest(),
  b = await guest();
const prefs = "empirePreferences/" + a.localId;
const fields = Object.fromEntries(
  ["sound", "motion", "notifications", "compact"].map((k) => [
    k,
    { booleanValue: true },
  ]),
);
async function access(who, path, data) {
  let r = await fetch(base + path, {
    method: data ? "PATCH" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(who ? { Authorization: "Bearer " + who.idToken } : {}),
    },
    body: data ? JSON.stringify({ fields: data }) : undefined,
  });
  return r.status;
}
assert.equal(await access(a, prefs, fields), 200);
assert.equal(await access(a, prefs), 200);
for (let other of [b, null]) {
  assert.equal(await access(other, prefs), 403);
  assert.equal(await access(other, prefs, fields), 403);
}
assert.equal(
  await access(a, prefs, { ...fields, BC: { integerValue: 3000 } }),
  403,
);
assert.equal(await access(a, "empireWorlds/founders", fields), 403);
const store = getFirestore(initializeApp({ projectId: "demo-business" }));
const ref = store.doc("empireWorlds/founders");
const id = randomUUID();
const purchase = () =>
  store.runTransaction(async (tx) => {
    const world = JSON.parse((await tx.get(ref)).data()?.state || "{}");
    const out = execute(world, a.localId, { op: "buy", id, ref: "B0" });
    tx.set(ref, { state: JSON.stringify(world) });
    return out;
  });
await Promise.all([purchase(), purchase()]);
assert.equal((await purchase()).me.BC, 580000);
assert.equal(await access(a, "empireWorlds/founders"), 403);
console.log(
  "PASS preferences ownership, schema, private ledger, concurrent replay",
);
await store.terminate();
