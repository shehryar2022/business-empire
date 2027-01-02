import { gzipSync, gunzipSync } from "node:zlib";
import { randomBytes } from "node:crypto";
import { execute, SUPPORT_ID } from "./engine.js";
const uidOK = (s) =>
  typeof s === "string" &&
  /^[a-zA-Z0-9_-]{8,100}$/.test(s) &&
  !Object.hasOwn(Object.prototype, s);
const encode = (value) => gzipSync(JSON.stringify(value)).toString("base64");
const decode = (fields) =>
  JSON.parse(
    gunzipSync(Buffer.from(fields.payload.bytesValue, "base64")).toString(),
  );
const person = (id) => "p_" + id;
const activePeer = (entry, uid) => {
  const call = Object.values(entry?.calls || {}).find((c) => !c.end);
  if (call) return call.to === uid ? call.from : call.to;
};
// Only the authenticated player, a targeted account and active call peers
// enter the engine. Commits compare all changed document versions atomically.
export async function runWorld({
  project,
  token,
  uid,
  google,
  cmd,
  host = "https://firestore.googleapis.com",
}) {
  if (
    !uidOK(uid) ||
    !cmd ||
    typeof cmd !== "object" ||
    (cmd.op !== "exchange" && cmd.to !== undefined && !uidOK(cmd.to))
  )
    return { error: "Invalid player" };
  const db = "projects/" + project + "/databases/(default)/documents";
  const name = (k) => db + "/empireCloud/" + k;
  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token,
  };
  async function request(op, body) {
    const r = await fetch(host + "/v1/" + db + ":" + op, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(9000),
    });
    if (op === "commit" && [409, 412, 400].includes(r.status)) {
      const result = await r.json();
      if (
        [
          "FAILED_PRECONDITION",
          "ALREADY_EXISTS",
          "ABORTED",
          "NOT_FOUND",
        ].includes(result.error?.status)
      )
        return false;
    }
    if (!r.ok) throw Error(op + " failed " + r.status);
    return r.json();
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const records = new Map(),
      versions = new Map();
    async function read(keys) {
      const missing = [...new Set(keys)].filter((k) => !versions.has(k));
      if (!missing.length) return;
      const response = await request("batchGet", {
        documents: missing.map(name),
      });
      for (const row of response) {
        const key = (row.found?.name || row.missing).split("/").pop();
        versions.set(key, row.found?.updateTime || null);
        if (row.found) records.set(key, decode(row.found.fields));
      }
      if (missing.some((k) => !versions.has(k)))
        throw Error("Incomplete snapshot");
    }
    const parties = new Set([uid]);
    if (cmd.op !== "exchange" && cmd.to) parties.add(cmd.to);
    await read(["index", ...[...parties].map(person)]);
    const index = records.get("index") || {
      players: {},
      seed: randomBytes(32).toString("hex"),
    };
    const oldIndex = JSON.stringify(index);
    if(cmd.op==="bid"&&index.auction?.uid)parties.add(index.auction.uid);
    const resolvedCmd = { ...cmd };
    if (
      resolvedCmd.to &&
      !index.players[resolvedCmd.to] &&
      /^\d{9}$/.test(resolvedCmd.to)
    ) {
      const matches = Object.values(index.players).filter(
        (pl) => pl.publicId === resolvedCmd.to || pl.simId === resolvedCmd.to,
      );
      if(matches.length>1) return {error:"Ambiguous number. Choose from Contacts."};
      const hit=matches[0];
      if (hit) {
        resolvedCmd.to = hit.uid;
        parties.delete(cmd.to);
        parties.add(hit.uid);
        await read([person(hit.uid)]);
      }
    }
    if(cmd.op==="support"||cmd.op==="report"){
      const owners=Object.values(index.players).filter(v=>String(v.publicId)===SUPPORT_ID);
      if(owners.length!==1)return {error:"Support unavailable. Please retry later."};
      parties.add(owners[0].uid);
      await read([person(owners[0].uid)]);
    }
    const original = new Map();
    for (const id of [...parties]) {
      const peer = activePeer(records.get(person(id)), id);
      if (peer) parties.add(peer);
    }
    await read([...parties].map(person));
    const world = { auction:index.auction,listings:index.listings||{},promotion:index.promotion,users: {}, messages: {}, calls: {} };
    for (const id of parties) {
      const rec = records.get(person(id));
      if (!rec) continue;
      original.set(id, JSON.stringify(rec));
      world.users[id] = rec.player;
      Object.assign(world.messages, rec.messages);
      for (const [key, c] of Object.entries(rec.calls)) {
        if ((!c.end && !parties.has(c.from)) || (!c.end && !parties.has(c.to)))
          continue;
        world.calls[key] = c;
      }
    }
    let result;
    try {
      const provider = google ? "google" : "guest";
      if (world.users[uid]?.loginType && world.users[uid].loginType !== provider)
        throw Error("Guest and Google saves are separate. Sign in with your original method.");
      process.env.GAME_SECRET = index.seed;
      world.takenSims = Object.values(index.players)
        .filter((pl) => pl.uid !== uid && pl.simId)
        .map((pl) => pl.simId);
      world.takenPublicIds = Object.values(index.players)
        .filter((pl) => pl.uid !== uid && pl.publicId)
        .map((pl) => pl.publicId);
      // The index and player are committed together with version preconditions.
      // A concurrent claim retries against the winning name.
      world.directoryForNames = index.players;
      result = execute(world, uid, resolvedCmd, Date.now(), google);
      world.users[uid].loginType = provider;
      index.listings=world.listings;
      if(world.auction)index.auction=world.auction;
      if(world.promotion)index.promotion=world.promotion;
    } catch (e) {
      if (!e.challengeChanged || cmd.op!=="bgVerify") return {error:e.message};
      // A wrong code must persist its attempt counter without committing any gameplay mutations.
      const prior=JSON.parse(original.get(uid));
      prior.player.security.challenge=world.users[uid].security.challenge;
      prior.player.audit=world.users[uid].audit;
      const write={update:{name:name(person(uid)),fields:{payload:{bytesValue:encode(prior)}}},currentDocument:{updateTime:versions.get(person(uid))}};
      if(!(await request("commit",{writes:[write]})))continue;
      return {error:e.message};
    } finally {
      delete world.takenSims;
      delete world.takenPublicIds;
    }
    const writes = [];
    function save(key, value) {
      const version = versions.get(key);
      const payload = encode(value);
      if (payload.length > 1300000) throw Error("Archive capacity reached");
      writes.push({
        update: {
          name: name(key),
          fields: { payload: { bytesValue: payload } },
        },
        currentDocument: version ? { updateTime: version } : { exists: false },
      });
    }
    for (const [id, player] of Object.entries(world.users)) {
      const includes = ([, v]) => v.from === id || v.to === id;
      const rec = {
        player,
        messages: Object.fromEntries(
          Object.entries(world.messages).filter(includes),
        ),
        calls: {
          ...records.get(person(id))?.calls,
          ...Object.fromEntries(Object.entries(world.calls).filter(includes)),
        },
      };
      if (JSON.stringify(rec) !== original.get(id)) save(person(id), rec);
      if (id === uid)
        index.players[id] = {
          uid: id,
          publicId: player.publicId,
          simId: player.sim?.id || "",
          name: player.name,
          count: Object.keys(player.own).length,
        };
    }
    if (!versions.get("index") || oldIndex !== JSON.stringify(index))
      save("index", index);
    if (writes.length && !(await request("commit", { writes }))) continue;
    result.directory = Object.values(index.players).sort(
      (a, b) => b.count - a.count,
    );
    if(String(result.me?.publicId)===SUPPORT_ID){
      const roster=Object.values(index.players);
      result.monitor={players:roster.length,assets:roster.reduce((n,u)=>n+(u.count||0),0),owners:roster.filter(u=>u.count>0).length};
    }
    return result;
  }
  throw Error("World busy");
}

