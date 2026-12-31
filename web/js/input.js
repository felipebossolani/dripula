// Turns keys and swipes into direction requests. The simulation keeps the last one until it can turn.

// Direction codes for `step`: up 1, right 2, down 3, left 4. 0 means nothing new.
const KEYS = {
  ArrowUp: 1, KeyW: 1,
  ArrowRight: 2, KeyD: 2,
  ArrowDown: 3, KeyS: 3,
  ArrowLeft: 4, KeyA: 4,
};
const SWIPE_PIXELS = 16;

export function createInput({ surface, onPause, isPlaying }) {
  let pending = 0;
  let anchor = null;

  addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === "KeyP" || event.code === "Escape") {
      onPause();
      event.preventDefault();
    } else if (isPlaying() && KEYS[event.code]) {
      if (!event.repeat) pending = KEYS[event.code];
      event.preventDefault();
    }
  });

  surface.addEventListener("pointerdown", (event) => {
    if (isPlaying() && event.isPrimary) anchor = { x: event.clientX, y: event.clientY };
  });
  // The finger never has to lift: every stretch of movement is a new swipe.
  surface.addEventListener("pointermove", (event) => {
    if (!anchor || !isPlaying() || !event.isPrimary) return;
    const dx = event.clientX - anchor.x;
    const dy = event.clientY - anchor.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PIXELS) return;
    if (Math.abs(dx) > Math.abs(dy)) pending = dx > 0 ? 2 : 4;
    else pending = dy > 0 ? 3 : 1;
    anchor = { x: event.clientX, y: event.clientY };
  });
  for (const type of ["pointerup", "pointercancel"]) surface.addEventListener(type, () => { anchor = null; });

  return {
    take() {
      const input = pending;
      pending = 0;
      return input;
    },
    clear() {
      pending = 0;
      anchor = null;
    },
  };
}
