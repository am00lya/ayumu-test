# Are you smarter than a chimpanzee?

**Play it: https://ayumu-test.vercel.app**

The memory test a chimpanzee named Ayumu took in a 2007 study. Numbers flash
on a black screen, then hide behind white squares. Tap the squares in order,
smallest first. You and Ayumu each get three strikes, and the game ends when
either of you runs out.

After each board, a simulated Ayumu plays the same one. When the run ends, a
chart puts your boards next to the study's results for Ayumu and for nine
students.

## What is real and what is simulated

- Every level is a condition the paper tested: 4 to 9 numbers that hide when
  you touch the first one, and 5 numbers picked from 1 to 9 that flash for
  0.65, 0.43 or 0.21 seconds.
- How often the simulated Ayumu gets a board right comes from the paper: Table
  S1 for the boards that hide on touch, Figure 2 for the timed ones. The paper
  prints no numbers for Figure 2, so those are read off the graph and are good
  to about 2 points.
- Which square he misses, and how fast he taps after his first touch, are
  guesses. The paper does not report them.

## Run it

```bash
npm install
npm run dev
```

## Where things are

- `content/words.ts` has every sentence on the site.
- `lib/engine.ts` has the levels.
- `lib/ayumu.ts` has the simulated Ayumu and the paper's numbers.
- `hooks/useGame.ts` runs a game and times the flash.
- `components/` has the screen, the pop-up, the results and the chart.
- `app/globals.css` has the look. It follows the rules in
  `no-ai-slop-rules.md` from my personal site.

## Sources

- Inoue, S. and Matsuzawa, T. (2007). Working memory of numerals in
  chimpanzees. Current Biology. https://doi.org/10.1016/j.cub.2007.10.027
- Silberberg, A. and Kearns, D. (2009). Memory for the order of briefly
  presented numerals in humans as a function of practice. Animal Cognition.
  https://doi.org/10.1007/s10071-008-0206-8
- Cook, P. and Wilson, M. (2010). Do young chimpanzees have extraordinary
  working memory? Psychonomic Bulletin & Review.
  https://doi.org/10.3758/PBR.17.4.599
- Vsauce, Mind Field, "The Cognitive Tradeoff Hypothesis".
  https://www.youtube.com/watch?v=ktkjUjcZid0
