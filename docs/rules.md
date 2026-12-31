# Rules

How Dripula works, and what was learned from the references. Where a reference and
these rules disagree, these rules win. Gameplay numbers live in `src/tuning.blood`.

## References

Read for understanding only. No code, mazes, sprites, sounds or tables were copied.

**[The Pac-Man Dossier](https://www.gamedeveloper.com/design/the-pac-man-dossier)**
(loaded; about a third was read in full and the rest as a summary):

- Ghosts alternate between hunting and retreating to a home corner. The pauses give
  the player room to breathe.
- A ghost picks an exit when it reaches a tile, never the one behind it, and takes the
  exit closest to its target. Ties use a fixed order, so play is repeatable.
- Ghosts turn back only when the system changes mode, which tells the player that
  something changed.
- Four simple targets are enough for four personalities.
- The player corners a little better than the ghosts. Ghosts blink before they stop
  being vulnerable, and that time gets shorter on later levels.

**[Pac-Man maze generation](https://shaunlebron.github.io/pacman-mazegen/)** (loaded in full):

- What makes such a maze work: one-tile corridors, no dead ends, left-right symmetry,
  a fixed crypt, a known start and one or two side tunnels.
- Its author packs wall pieces and lets their edges become corridors. Dripula instead
  carves corridors on a grid, removes every dead end, then mirrors the result.

## The trail

- Every tile holds an integer scent from 0 to 255 that fades over time.
- Reaching a new tile adds scent. The amount grows with hunger. Crossing a tile again
  adds to what is there; wiggling around one tile does not.
- Hunger rises every tick and drops with every drop eaten. It never kills.

## The Sniffer

- At each tile it takes the exit with the strongest scent, never the one behind it.
- It eats half of the scent it steps on, and at least a fixed amount, so any trail runs out.
- With no scent around, it walks between four posts, one per corner.

## The other ghosts

- **Ambusher:** aims four tiles ahead of the vampire.
- **Warden:** stands in the largest group of touching drops, and attacks when the vampire
  comes near it.
- **Coward:** hunts from afar and runs to its corner when close.

Ghosts alternate between scatter (each to its corner, the Sniffer on patrol) and chase.
They turn back only when that mode changes or a blood moon rises.

## Blood moon

- Four per maze. Ghosts flee, slow down and can be bitten: 200, 400, 800, 1600 points.
- A bitten ghost runs back to the crypt, waits, and comes out again, no longer afraid.
- Moons get shorter with difficulty. For the last two seconds the ghosts turn pale, and a ring
  around the vampire always shows the time left.
- The scatter and chase clock stops during a moon.

## Lives and score

- Drop 10, moon 50. Three lives, and one extra at 10,000 points.
- Being caught costs a life, clears the trail and sends everyone back. Eaten drops stay eaten.

## Movement

- Direction order for every tie: up, right, down, left.
- The last direction asked for is kept until it can be taken.
- The vampire may turn back at any moment.

## Castles

- `generate_maze(seed, night)` builds every castle in both modes. The only thing a mode decides is
  the seed, difficulty, palette and name of each night (`src/nights.blood`).
- The left half is a grid of 5 x 13 rooms. A few are filled with stone, the rest are joined at
  random until all connect, dead ends get a second exit, some extra loops open, and the half is
  mirrored.
- `src/validate.blood` checks each result: symmetric, one-tile corridors, no dead ends, all drops
  reachable, one or two secret passages, four moons, and a start far from the crypt. A castle that
  fails is replaced by the next variation of the same seed, and after the last one by a fixed maze.

**Daily Castle:** the seed is the UTC date as a number (20261231). It never ends, and difficulty
grows until night 20.

**Campaign:** 20 nights, four per wing. Clearing one unlocks the next.

## Replay

- A run is stored as rules version, mode, seed, first night, and the ticks where a direction was
  asked for. The replay feeds those to a second copy of the same simulation.
- Besides the scent, each tile remembers everything bled on it that night. That second layer never
  fades, ghosts ignore it, and the replay and the shared image paint with it.
- Change the rules and `RULES_VERSION` in `src/exports.blood` has to change too.
