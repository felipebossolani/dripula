// A replay is a start and a list of inputs. Playing it runs the real simulation again.

const LONGEST_MS = 10000;
const SPEED_UP = 6;

export function createRecording(version, options) {
  return { version, options, inputs: [], ticks: 0 };
}

// Only the ticks where something was asked for are kept.
export function record(recording, input) {
  if (input) recording.inputs.push([recording.ticks, input]);
  recording.ticks += 1;
}

export function startReplay(recording, game, version) {
  if (recording.version !== version) throw new Error("replay from another version");
  game.start(recording.options);
  let tick = 0;
  let next = 0;

  function runTo(target) {
    const end = Math.min(target, recording.ticks);
    for (; tick < end; tick++) {
      const due = next < recording.inputs.length && recording.inputs[next][0] === tick;
      game.step(due ? recording.inputs[next++][1] : 0);
    }
    return tick >= recording.ticks;
  }

  const duration = Math.min(LONGEST_MS, (recording.ticks * (1000 / 60)) / SPEED_UP);
  return {
    // Shows the state `elapsed` milliseconds into the replay. True once it is over.
    show: (elapsed) => runTo(Math.ceil((elapsed / duration) * recording.ticks)),
    finish: () => runTo(recording.ticks),
  };
}
