// localStorage may be blocked or full; the game works without it.

export function load(key) {
  try { return localStorage.getItem(`dripula.${key}`); } catch { return null; }
}

export function save(key, value) {
  try { localStorage.setItem(`dripula.${key}`, value); } catch { /* playing without saved progress */ }
}
