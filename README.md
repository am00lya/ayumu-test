# Ayumu Test — Cognitive Tradeoff Hypothesis Visualizer

**Play it: https://ayumu-test.vercel.app**

A web recreation of the chimpanzee working-memory experiment from Kyoto
University's Primate Research Institute, made famous by Vsauce's Mind Field
S3E1, "The Cognitive Tradeoff Hypothesis."

Numbers flash at random spots on a black board, then hide behind white
squares — at first when you tap **1**, later on their own after as little as
**210 ms** (the actual exposure used in the study). Tap the squares in
ascending order. One wrong tap ends the trial; three misses end the run.

After every board, **Ayumu** — a simulation calibrated to the real chimp's
published ~80% accuracy and sweep speed, deterministic per board — runs the
*exact same board* as a ghost replay, and the run ends with a chart of your
accuracy-vs-exposure curve plotted against the study's human and chimpanzee
curves.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## How it's built

- **Next.js (App Router) + Tailwind v4**, fully client-side — no backend.
- `lib/engine.ts` — the difficulty ladder: 3 digits hide-on-tap up through the
  study's 650/430/210 ms conditions to 9 digits, then beyond.
- `lib/board.ts` + `lib/rng.ts` — seeded board generation (mulberry32), so each
  trial's board and its Ayumu run derive from one seed.
- `lib/ayumu.ts` — the monkey model: accuracy per digit count/exposure from
  Inoue & Matsuzawa (2007) (extrapolated outside the studied range),
  mid-sequence adjacent-transposition errors, ~250 ms inter-tap sweeps.
- `hooks/useGame.ts` — trial state machine; exposure is timed with
  `requestAnimationFrame` so the mask lands on the first frame past the
  deadline, and hiding the tab mid-trial voids the trial.
- Sounds are synthesized with the Web Audio API (no assets); progress, bests,
  and run history persist in `localStorage`.

## Sources

- Inoue, S. & Matsuzawa, T. (2007). *Working memory of numerals in
  chimpanzees.* Current Biology.
  https://doi.org/10.1016/j.cub.2007.10.027
- Vsauce — Mind Field S3E1, "The Cognitive Tradeoff Hypothesis":
  https://www.youtube.com/watch?v=ktkjUjcZid0

Ayumu in this game is a simulation tuned to the published data, not recordings
of real trials.
