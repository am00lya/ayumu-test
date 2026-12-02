"use client";

import { useEffect, type CSSProperties } from "react";
import { STUDY } from "@/lib/stats";

interface IntroOverlayProps {
  mode: "intro" | "about";
  onClose: () => void;
}

export function IntroOverlay({ mode, onClose }: IntroOverlayProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (mode === "intro") {
    // Shown on every load: a brief description, dismissed by clicking anywhere.
    return (
      <div
        className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        onPointerDown={onClose}
        role="dialog"
        aria-label="What this site is"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 40% at 50% 18%, rgba(255,255,255,0.08), transparent 70%)",
            animation: "fade-in 1.2s var(--ease-out) both",
          }}
        />
        <div
          className="lab-card rim-lit animate-pop-in relative w-full max-w-md rounded-2xl p-6"
          style={{ "--rim": "rgba(255,255,255,0.3)" } as CSSProperties}
        >
          <span aria-hidden className="absolute right-4 top-3 text-[13px] text-lab-faint">
            ✕
          </span>
          <div
            className="blur-up text-[11px] tracking-[0.3em] text-ayumu"
            style={{ "--i": 0 } as CSSProperties}
          >
            WORKING MEMORY TEST
          </div>
          <h1
            className="digit grad-text blur-up mt-1 text-3xl"
            style={{ textWrap: "balance", "--i": 1 } as CSSProperties}
          >
            AYUMU TEST
          </h1>
          <p
            className="blur-up mt-3 text-[13px] leading-relaxed text-lab-dim"
            style={{ textWrap: "pretty", "--i": 2 } as CSSProperties}
          >
            The memory test young chimpanzees keep beating humans at — from
            Vsauce&apos;s Mind Field. Numbers flash on the board, then hide
            behind white squares; tap them in ascending order, starting from 1.
          </p>
          <p
            className="blur-up mt-2 text-[13px] leading-relaxed text-lab-dim"
            style={{ textWrap: "pretty", "--i": 3 } as CSSProperties}
          >
            After every board, <span className="text-ayumu">Ayumu</span> — a
            simulation of the real chimp, ~80% accurate even at a 210&nbsp;ms
            flash — runs the <span className="text-lab-fg">exact same board</span>{" "}
            against you.
          </p>
          <p
            className="blur-up mt-5 text-center text-[10px] tracking-[0.3em] text-lab-faint"
            style={{ "--i": 4 } as CSSProperties}
          >
            <span className="shimmer" data-text="TAP ANYWHERE TO START">
              TAP ANYWHERE TO START
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onPointerDown={onClose}
      role="dialog"
      aria-label="The science behind this test"
    >
      <div
        className="lab-card rim-lit animate-pop-in max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-2xl p-6"
        style={{ "--rim": "rgba(255,178,36,0.35)" } as CSSProperties}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="blur-up" style={{ "--i": 0 } as CSSProperties}>
          <div className="text-[11px] tracking-[0.3em] text-ayumu">THE SCIENCE</div>
          <h1
            className="digit grad-text mt-1 text-3xl"
            style={{ textWrap: "balance" }}
          >
            THE COGNITIVE TRADEOFF
          </h1>
          <p className="mt-1 text-[13px] text-lab-dim">Why a chimp beats you at this.</p>
        </div>

        <div className="mt-5 space-y-3 text-[13px] leading-relaxed text-lab-dim">
          <p
            className="blur-up"
            style={{ "--i": 1, textWrap: "pretty" } as CSSProperties}
          >
            At Kyoto University&apos;s Primate Research Institute, Tetsuro
            Matsuzawa&apos;s young chimpanzees — famously Ayumu — beat adult
            humans at this task. On 5 digits, Ayumu held ~80% accuracy even when
            the numbers showed for just 210 ms; human accuracy roughly halved as
            the flash got that short.
          </p>
          <p
            className="blur-up"
            style={{ "--i": 2, textWrap: "pretty" } as CSSProperties}
          >
            The cognitive tradeoff hypothesis: our common ancestor had this
            rapid, photographic working memory, and humans traded it away as our
            brains repurposed that machinery for language and symbolic thought.
            You can&apos;t hold the whole board — you&apos;re too busy naming it.
          </p>
          <div
            className="blur-up space-y-1.5 rounded-xl border border-lab-line bg-white/[0.02] p-3 text-[12px]"
            style={{ "--i": 3 } as CSSProperties}
          >
            <div className="text-[10px] tracking-[0.25em] text-lab-faint">SOURCES</div>
            <a
              href={STUDY.doiUrl}
              target="_blank"
              rel="noreferrer"
              className="block underline decoration-lab-faint underline-offset-4 transition-colors duration-150 hover:text-lab-fg"
            >
              Inoue &amp; Matsuzawa (2007), Current Biology
            </a>
            <a
              href="https://www.youtube.com/watch?v=ktkjUjcZid0"
              target="_blank"
              rel="noreferrer"
              className="block underline decoration-lab-faint underline-offset-4 transition-colors duration-150 hover:text-lab-fg"
            >
              Vsauce — Mind Field S3E1, &ldquo;The Cognitive Tradeoff Hypothesis&rdquo;
            </a>
            <p className="pt-1 text-lab-faint" style={{ textWrap: "pretty" }}>
              Ayumu here is a simulation calibrated to the paper&apos;s accuracy
              and speed data — not recordings of real trials. The exposure times
              are the study&apos;s: 650 / 430 / 210 ms.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="blur-up mt-6 w-full rounded-xl bg-lab-fg py-3.5 text-[13px] font-bold tracking-[0.25em] text-black transition-[transform,filter] duration-150 hover:brightness-90 active:scale-[0.97]"
          style={{ "--i": 4 } as CSSProperties}
        >
          BACK TO THE BOARD
        </button>
      </div>
    </div>
  );
}
