# Mira and the Clockwork Lighthouse

A point-and-click adventure for the make.fun bounty
**"Make the best point and click game"** ($100, 50 places, AI judges compare
games pairwise by screenshots + source outline).

## The game

Dusk is falling on the harbour. Mira, the lighthouse keeper, has to light the
lamp before the ships come in — but the lamp is dry, the oil is locked in a sea
chest, and the key is hidden somewhere only a telescope can spot.

**The puzzle chain (four steps):**

1. Click the **brass telescope** — it reveals a glint under the third step: a brass key.
2. Click the **locked sea chest** with the key — inside is an oil can, still full.
3. Click the **oil lamp** — Mira fills it with oil.
4. Click the **oil lamp** again — the flame catches, the beam sweeps the sea, and the lighthouse is lit. Win screen with your time and a restart button.

Everything is drawn in code on a canvas (painted dusk coast, setting sun, sea,
striped lighthouse, Mira herself) — no images, no libraries, no network
requests. Tiny WebAudio bleeps are generated in code; there are no audio files.

## Controls

- **Mouse:** click a hotspot to examine or use it. Hover a hotspot to highlight
  it and see its label. Click an inventory slot to select that item.
- **Keyboard:** `Tab` / `Shift+Tab` cycles hotspots, `Enter` / `Space` uses the
  focused one, `1` / `2` picks an inventory item, `R` restarts after a win.
- Clicking Mira herself gives a hint line. A checklist in the inventory strip
  tracks the four steps.

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files (`game/index.html` + ES modules under `game/src/`), playable
offline in any desktop browser. No build step, no dependencies.

## Screenshots

Deterministic scenes via `?shot=` (with `&seed=1`):

| File | Scene |
| --- | --- |
| `screenshots/1-start.jpg` | Opening: Mira, the three hotspots, the opening dialogue, empty inventory |
| `screenshots/2-play.jpg` | Mid-puzzle: key and oil can in the inventory, chest open |
| `screenshots/3-puzzle.jpg` | Lamp filled, about to be lit |
| `screenshots/4-end.jpg` | Win: the beam sweeping the sea |

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` via the vendored make.fun
library (`vendor/makefun-game.ts`, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
