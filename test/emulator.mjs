import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { execute } from "../engine.js";
import { randomUUID } from "node:crypto";
const signup = await fetch(
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test",
  {
    method: "POST",
    body: JSON.stringify({ returnSecureToken: true }),
    headers: { "Content-Type": "application/json" },
  },
);
const { localId, idToken } = await signup.json();
assert.ok(localId);
let user = await getAuth(
  initializeApp({ projectId: "demo-business" }),
).verifyIdToken(idToken, true);
assert.equal(localId, user.uid);
const url =
  "http://127.0.0.1:9000/businessEmpire/sandbox.json?ns=demo-business-default-rtdb";
for (let suffix of ["", "&auth=" + idToken]) {
  for (let method of ["GET", "PUT"]) {
    let r = await fetch(url + suffix, {
      method,
      body: method === "PUT" ? '{"BC":9999}' : undefined,
    });
    assert.equal(r.status, 401);
  }
}
const headers = { Authorization: "Bearer owner", "X-Firebase-ETag": "true" };
let r = await fetch(url, { headers }),
  db = (await r.json()) || {};
let out = execute(db, user.uid, { op: "buy", id: randomUUID(), ref: "B0" });
let save = () =>
  fetch(url, {
    method: "PUT",
    headers: {
      Authorization: "Bearer owner",
      "if-match": r.headers.get("etag"),
    },
    body: JSON.stringify(db),
  });
assert.equal((await save()).status, 200);
assert.equal((await save()).status, 412);
let loaded = await (await fetch(url, { headers })).json();
let session = execute(loaded, user.uid, { op: "view" });
assert.equal(session.me.BC, 546400);
assert.equal(session.total, 2);
console.log(
  "Emulated guest, admin verification, direct access denied, CAS conflict, purchase restoration passed",
);
