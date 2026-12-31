// Turns keys into direction requests. The simulation keeps the last one until it can turn.

// Direction codes for `step`: up 1, right 2, down 3, left 4. 0 means nothing new.
const KEYS = {
  ArrowUp: 1, KeyW: 1,
  ArrowRight: 2, KeyD: 2,
  ArrowDown: 3, KeyS: 3,
  ArrowLeft: 4, KeyA: 4,
};

export function createInput({ onPause, isPlaying }) {
  let pending = 0;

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

  return {
    take() {
      const input = pending;
      pending = 0;
      return input;
    },
    clear() { pending = 0; },
  };
}
