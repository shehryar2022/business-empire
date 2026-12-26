import { execute } from "./engine.js";
// Device-only save per signed-in player. Never accepts or exports online state.
export async function play(uid, cmd) {
  const key = "empire:practice:v1:" + uid;
  const apply = () => {
    const before = localStorage.getItem(key) || "{}";
    const db = JSON.parse(before);
    let result;
    try {
      result = execute(db, uid, cmd, Date.now(), false);
    } catch (error) {
      error.definite = true;
      throw error;
    }
    const saved = JSON.stringify(db);
    if (saved !== before) localStorage.setItem(key, saved);
    return result;
  };
  return navigator.locks ? navigator.locks.request(key, apply) : apply();
}
