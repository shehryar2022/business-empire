// Reproducible simulation noise for isolated practice only.
export function random(key) {
  let h = 17;
  for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
