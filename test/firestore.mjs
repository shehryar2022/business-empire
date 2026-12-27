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
    if(!world.users?.[a.localId])execute(world,a.localId,{op:"exchange",from:"BC",c:"WC",qty:4536,id:randomUUID()});
    const out = execute(world, a.localId, { op: "buy", id, ref: "B0" });
    tx.set(ref, { state: JSON.stringify(world) });
    return out;
  });
await Promise.all([purchase(), purchase()]);
assert.equal((await purchase()).me.BC, 546400);
assert.equal(await access(a, "empireWorlds/founders"), 403);
console.log(
  "PASS preferences ownership, schema, private ledger, concurrent replay",
);
await store.terminate();
import { readFileSync } from "node:fs";
import { runWorld } from "../world.js";
const server = await guest();
const policy = readFileSync("firestore.rules", "utf8").replace(
  "PRODUCTION_SERVER_UID",
  server.localId,
);
const loaded = await fetch(
  "http://127.0.0.1:8080/emulator/v1/projects/demo-business:securityRules",
  {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rules: { files: [{ content: policy }] } }),
  },
);
assert.ok(loaded.ok);
const run = (u, cmd = { op: "view" }) =>
  runWorld({
    project: "demo-business",
    token: server.idToken,
    uid: u.localId,
    google: true,
    host: "http://127.0.0.1:8080",
    cmd: { id: randomUUID(), ...cmd },
  });
assert.equal((await run(a)).me.BC, 1000000);
assert.equal((await run(b)).directory.length, 2);
await run(a,{op:"exchange",from:"BC",c:"WC",qty:4536});
const buy = { op: "buy", ref: "B0", id: randomUUID() };
await Promise.all([run(a, buy), run(a, buy)]);
assert.equal((await run(a)).me.BC, 546400);
assert.equal((await run(b)).me.BC, 1000000);
for (const u of [a, b])
  for (const ref of ["S0", "D00"])
    assert.ok((await run(u, { op: "buy", ref })).me.sim);
assert.equal((await run(a,{op:"message",text:"Hi!",to:b.localId})).error,undefined);
assert.equal((await run(b)).messages[0].text,"Hi!");
assert.equal((await run(a,{op:"exchange",from:"BC",to:"WC",qty:100})).error,undefined);
assert.equal(await access(server,"empireCloud/foreign",fields),403);
assert.equal(await access(server,"empireCloud/index",fields),403);
const call = (await run(a, { op: "dial", to: b.localId, sdp: "offer" }))
  .calls[0];
assert.equal((await run(b)).calls[0].id, call.id);
await run(b, { op: "end", ref: call.id });
assert.equal((await run(a)).calls[0].state, "Rejected");
assert.equal(await access(a, "empireCloud/p_" + a.localId), 403);
assert.equal(await access(a, "empireCloud/index", fields), 403);
console.log(
  "PASS isolated cloud players, chat, calls, atomic purchase replay and direct access denied",
);

const signGoogle=async()=> {
 const id_token=JSON.stringify({sub:"test-founder",email:"founder@example.com",email_verified:true});
 const res=await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=test",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({requestUri:"http://localhost",postBody:new URLSearchParams({providerId:"google.com",id_token}).toString(),returnSecureToken:true})});
 const who=await res.json();
 assert.ok(who.localId,who.error?.message);
 return who;
};
const guestPlayer=await guest(),googlePlayer=await signGoogle();
const play=(u,google,cmd={op:"view"})=>runWorld({project:"demo-business",token:server.idToken,uid:u.localId,google,host:"http://127.0.0.1:8080",cmd:{id:randomUUID(),...cmd}});
await play(guestPlayer,false,{op:"exchange",from:"BC",c:"WC",qty:3412});
assert.ok((await play(guestPlayer,false,{op:"buy",ref:"B18"})).me.own.B18);
assert.match((await play(guestPlayer,true)).error,/separate/);
assert.equal((await play(googlePlayer,true)).me.own.B18,undefined);
assert.ok((await play(googlePlayer,true,{op:"buy",ref:"P17"})).me.own.P17);
assert.ok((await play(await signGoogle(),true)).me.own.P17);
assert.ok((await play(guestPlayer,false)).me.own.B18);
console.log("PASS Google IdP emulator, anonymous guest, no save linking and persistent purchases");
const owner=await guest();
const spend=qty=>play(owner,false,{op:"deposit",qty});
const concurrent=await Promise.all([spend(7000),spend(7000)]);
assert.equal(concurrent.filter(r=>r.error).length,1);
const final=(await play(owner,false)).me;
assert.equal(final.BC,300000);
assert.equal(final.bank,700000);
console.log("PASS simultaneous distinct debits cannot overdraw a cloud player");
