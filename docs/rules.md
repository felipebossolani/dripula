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

## Movement

- Direction order for every tie: up, right, down, left.
- The last direction asked for is kept until it can be taken.
- The vampire may turn back at any moment.
