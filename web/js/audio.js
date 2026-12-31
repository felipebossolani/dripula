// Every sound is made here, from oscillators and noise. The game never depends on them.
import { EVENT, GHOST, PHASE } from "./engine.js";
import { load, save } from "./storage.js";

const DANGER_TILES = 7;
const DRIP_PITCHES = [520, 610, 470, 560];

export function createAudio() {
  let context = null;
  let out = null;
  let noise = null;
  let muted = load("muted") === "1";
  let drips = 0;
  let nextBeat = 0;

  // Browsers only allow sound after a click or a key.
  function wake() {
    if (muted) return;
    if (!context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      context = new Context();
      out = context.createGain();
      out.gain.value = 0.5;
      out.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (context.state === "suspended") context.resume();
  }

  function envelope(at, length, volume) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.012, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(out);
    return gain;
  }

  function tone(from, to, length, { type = "sine", volume = 0.2, delay = 0 } = {}) {
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    oscillator.connect(envelope(at, length, volume));
    oscillator.start(at);
    oscillator.stop(at + length);
  }

  function crunch(length, frequency, volume, delay = 0) {
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    source.connect(filter);
    filter.connect(envelope(at, length, volume));
    source.start(at);
    source.stop(at + length);
  }

  const sounds = {
    // Water falling into a stone basin: the pitch bends up as it lands.
    drop() {
      const pitch = DRIP_PITCHES[drips++ % DRIP_PITCHES.length];
      tone(pitch, pitch * 1.9, 0.07, { volume: 0.1 });
    },
    bite() {
      crunch(0.09, 1800, 0.5);
      crunch(0.12, 900, 0.5, 0.07);
      tone(170, 70, 0.25, { type: "triangle", volume: 0.4 });
    },
    // A cracked bell, with partials that do not agree.
    moon() {
      for (const [ratio, volume] of [[1, 0.25], [1.51, 0.14], [2.07, 0.1], [2.93, 0.06]]) {
        tone(98 * ratio, 97 * ratio, 1.8, { volume });
      }
    },
    moonEnding() {
      tone(440, 415, 0.16, { type: "triangle", volume: 0.14 });
      tone(415, 392, 0.2, { type: "triangle", volume: 0.14, delay: 0.24 });
    },
    // Wings, leaving.
    caught() {
      for (let i = 0; i < 6; i++) crunch(0.06, 700 - i * 70, 0.4, i * 0.09);
      tone(220, 82, 0.7, { type: "triangle", volume: 0.25 });
    },
    // A small pipe organ, in a minor key until the last chord.
    cleared() {
      [220, 261.6, 329.6, 415.3, 440].forEach((pitch, i) => {
        tone(pitch, pitch, 0.4, { type: "triangle", volume: 0.14, delay: i * 0.14 });
        tone(pitch / 2, pitch / 2, 0.4, { volume: 0.12, delay: i * 0.14 });
      });
    },
    extraLife() {
      tone(660, 660, 0.3, { volume: 0.14 });
      tone(990, 990, 0.5, { volume: 0.12, delay: 0.12 });
    },
    heartbeat(closeness) {
      const volume = 0.15 + closeness * 0.3;
      tone(62, 44, 0.12, { volume });
      tone(54, 40, 0.14, { volume: volume * 0.8, delay: 0.16 });
    },
  };

  const cues = [
    [EVENT.DROP, "drop"], [EVENT.BITE, "bite"], [EVENT.MOON, "moon"], [EVENT.MOON_ENDING, "moonEnding"],
    [EVENT.CAUGHT, "caught"], [EVENT.CLEARED, "cleared"], [EVENT.EXTRA_LIFE, "extraLife"],
  ];

  // A heart that beats faster as the nearest dangerous ghost comes closer.
  function danger(view, distance) {
    if (view.phase !== PHASE.PLAYING || distance > DANGER_TILES || context.currentTime < nextBeat) return;
    const closeness = 1 - distance / DANGER_TILES;
    sounds.heartbeat(closeness);
    nextBeat = context.currentTime + 1.1 - closeness * 0.6;
  }

  return {
    wake,
    hear(view, distance) {
      if (muted || !context) return;
      for (const [event, name] of cues) if (view.events & event) sounds[name]();
      danger(view, distance);
    },
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      save("muted", muted ? "1" : "0");
      if (muted) context?.suspend();
      else wake();
    },
  };
}

// Tiles to the nearest ghost that can hurt, for the heartbeat.
export function nearestDanger(view, cols) {
  let nearest = Infinity;
  for (const ghost of view.ghosts) {
    if (ghost.scared || ghost.state !== GHOST.ROAMING) continue;
    const dx = Math.abs((ghost.tile % cols) - (view.vampireTile % cols));
    const dy = Math.abs(Math.floor(ghost.tile / cols) - Math.floor(view.vampireTile / cols));
    nearest = Math.min(nearest, Math.min(dx, cols - dx) + dy);
  }
  return nearest;
}
