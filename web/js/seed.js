// Seeds are whole numbers from 0 to 4294967295.

// Everyone gets the same castle on the same UTC day.
export function dailySeed(date) {
  return date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
}

// Any text works as ?seed=: numbers are used as they are and words are hashed into one.
export function parseSeed(text) {
  const clean = String(text ?? "").trim();
  if (!clean) return null;
  if (/^\d+$/.test(clean) && Number(clean) <= 0xffffffff) return Number(clean);
  let hash = 0x811c9dc5;
  for (const char of clean.toLowerCase()) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193) >>> 0;
  return hash;
}
