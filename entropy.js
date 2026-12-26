import { createHmac } from "node:crypto";
export function random(key) {
  return (
    createHmac("sha256", process.env.GAME_SECRET || "local-test")
      .update(key)
      .digest()
      .readUInt32LE() /
    2 ** 32
  );
}
