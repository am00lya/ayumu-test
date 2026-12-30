import { seconds, type Rung } from "@/lib/engine";

// Every sentence on the site is in this file, so the words can be changed in
// one place. The about and results text was drafted with Cadence-9B, the local
// model behind /draft on my personal site, from short notes of checked facts. Every
// line it added that wasn't in the notes was cut. The facts come from the
// papers listed in `about.sources`.

export const title = "Are you smarter than a chimpanzee?";

export const description =
  "This is the memory test a chimp called Ayumu took in a 2007 study. Play it, then watch a simulated Ayumu play the same board.";

export const nav = {
  about: "about",
  soundOn: "sound on",
  soundOff: "sound off",
};

/** The pop-up that opens with the page. */
export const intro = {
  paragraphs: [
    "A 2007 study found a memory test where a chimpanzee beat humans, which raises the question of what really makes human intelligence special. The chimpanzee, named Ayumu, had to quickly memorize where five numbers were and tap them in order, and his accuracy stayed consistent no matter how briefly he saw them, while human accuracy declined.",
    "This page is that same test. You tap the numbers in order, from smallest to largest, and after each board a simulated Ayumu will play the same board. At the end, you can see how your intelligence compares!",
  ],
  button: "Play",
};

/** The pop-up behind "about". */
export const about = {
  heading: "The cognitive tradeoff hypothesis",
  paragraphs: [
    "What lets a chimpanzee do better than 9 university students on a memory test?",
    "The study was conducted by Sana Inoue and Tetsuro Matsuzawa at Kyoto University\u2019s Primate Research Institute. When the numbers were displayed for 0.65 seconds, Ayumu got around 80 percent of the boards right. The students also got around 80 percent right. When the numbers were on screen for 0.21 seconds, Ayumu still managed to get around 80 percent of the boards right. The students were below 40 percent correct.",
    "Matsuzawa\u2019s explanation is the cognitive tradeoff hypothesis. Our common ancestor had this quick visual memory, and humans gave some of it up as language took over. It\u2019s still debated. Ayumu had years of practice. The students had one session. People who practiced a lot have since matched him.",
    "Every level here is one the paper tested, and how often the simulated Ayumu gets a board right comes from the paper. The square he misses is a guess, as is how fast he taps.",
  ],
  sourcesLead: "The papers:",
  sources: [
    { label: "Inoue and Matsuzawa 2007", href: "https://doi.org/10.1016/j.cub.2007.10.027" },
    { label: "Silberberg and Kearns 2009", href: "https://doi.org/10.1007/s10071-008-0206-8" },
    { label: "Cook and Wilson 2010", href: "https://doi.org/10.3758/PBR.17.4.599" },
  ],
  videoLead: "Michael Stevens tries the test in",
  video: {
    label: "Mind Field",
    href: "https://www.youtube.com/watch?v=ktkjUjcZid0",
  },
};

/** "5 numbers shown for 0.43 seconds" or "6 numbers that hide when you tap 1" */
export function level(rung: Rung): string {
  return rung.mode.kind === "timed"
    ? `${rung.digits} numbers shown for ${seconds(rung.mode.exposureMs)} seconds`
    : `${rung.digits} numbers that hide when you tap 1`;
}

/** The line under the screen. */
export const say = {
  // the timed boards say so up front, since the numbers are gone before anyone
  // could read it
  ready(rung: Rung): string {
    return rung.mode.kind === "timed"
      ? `Tap the circle to start. The numbers will be hidden after ${seconds(rung.mode.exposureMs)} seconds.`
      : "Tap the circle to start.";
  },
  voided: "That board didn\u2019t count. The tab was hidden.",
  look: "Memorize the board. Then tap the numbers in order. They will be hidden once you click the first one.",
  recall: "Tap the numbers in order, smallest first.",
  right: "You got it.",
  wrong(tapped: number, needed: number): string {
    return `That was ${tapped}. You needed ${needed}.`;
  },
  replay: "Now a simulated Ayumu plays the same board.",
  verdict(you: boolean, ayumu: boolean): string {
    if (you && ayumu) return "You both got it.";
    if (you) return "You got it. Ayumu missed.";
    if (ayumu) return "You missed. Ayumu got it.";
    return "Neither of you got it.";
  },
  next: "Next board",
  finish: "See how you did",
  you: "You",
  ayumu: "Ayumu",
  strikes(left: number): string {
    return `${left} ${left === 1 ? "strike" : "strikes"} left`;
  },
  ends: "First to 0 loses.",
  screenLabel: "simulated Ayumu",
  start: "Start",
};

/** Once you or Ayumu is out of strikes. */
export const results = {
  heading(you: number, ayumu: number): string {
    if (you > ayumu) return "You\u2019re smarter than a chimpanzee!";
    if (you < ayumu) return "The chimpanzee won this time.";
    return "You tied with a chimpanzee.";
  },
  reached(rung: Rung): string {
    return `You got to ${level(rung)}.`;
  },
  boards(you: number, ayumu: number, total: number): string {
    const n = total === 1 ? "1 board" : `${total} boards`;
    return `You cleared ${you} of ${n}. The simulated Ayumu cleared ${ayumu} of the same ${total === 1 ? "one" : total}.`;
  },
  newBest: "That is your best so far.",
  idea: [
    "Ayumu stayed around 80%, regardless of how short the flash was. The students started level with Ayumu, but dropped below 40%.",
    "One theory is the cognitive tradeoff hypothesis: human beings traded off some visual memory in favor of language.",
    "But that\u2019s debated because Ayumu had been practicing for years and the students just had one session.",
  ],
  more: "About the study",
  again: "Play again",
  chart: {
    label:
      "Share of boards right against how long the numbers showed, for Ayumu, nine students, and you",
    ayumu: "Ayumu",
    people: "nine students",
    none: "You didn\u2019t reach the timed boards, so there are no dots yet.",
    captionLead: "Lines read off Figure 2 of",
    captionPaper: "Inoue and Matsuzawa (2007)",
    captionTail: ", good to about 2 points. Dots and counts are your boards from this run.",
    captionTailNoDots: ", good to about 2 points.",
  },
};
