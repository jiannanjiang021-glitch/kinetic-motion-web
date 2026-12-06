import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight, ArrowRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface AuraHeroProps {
  onExplore: () => void;
  onJumpLanyard: () => void;
}

export function AuraHero({ onExplore, onJumpLanyard }: AuraHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const bg = bgRef.current;
    const content = contentRef.current;
    if (!section || !bg || !content) return;

    const ctx = gsap.context(() => {
      gsap.to(bg, {
        yPercent: 16,
        scale: 1.12,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.to(content, {
        yPercent: -14,
        opacity: 0.15,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="aura-hero"
      ref={sectionRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#0a0a0c] flex flex-col justify-between px-6 md:px-12 pt-28 pb-10"
    >
      {/* Full-bleed 2K cinematic alpine photography with slow parallax */}
      <div ref={bgRef} className="absolute inset-0 will-change-transform scale-[1.03]">
        <img
          src="/aura-hero.jpg"
          alt="Alpine twilight atmosphere"
          className="w-full h-full object-cover object-center opacity-88"
        />
        {/* Luxury atmospheric vignette for effortless typography legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,12,0.58) 0%, rgba(10,10,12,0.18) 38%, rgba(10,10,12,0.45) 75%, #0a0a0c 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 42%, rgba(232,201,161,0.14) 0%, rgba(10,10,12,0) 70%)',
          }}
        />
      </div>

      {/* Top breathing spacer */}
      <div className="relative z-10 h-4" />

      {/* Center ultra-restrained editorial typography (MotionSites aesthetic) */}
      <div
        ref={contentRef}
        className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center space-y-7 my-auto py-8"
      >
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/15 text-[11px] font-mono-tech uppercase tracking-[0.22em] text-[#f4ede2]/90">
          <span className="w-1.5 h-1.5 rounded-full bg-[#e8c9a1]" />
          <span>EDITION 02 · QUIET LUXURY MOTION</span>
        </div>

        <h1 className="font-editorial font-normal text-[clamp(3.2rem,8.4vw,7.4rem)] leading-[0.95] tracking-[-0.02em] text-[#faf8f4] drop-shadow-[0_14px_50px_rgba(0,0,0,0.45)]">
          Clarity in an
          <br />
          <span className="italic text-[#f2dfC4]">Endlessly Noisy</span> World.
        </h1>

        <p className="max-w-lg text-sm md:text-base text-white/72 font-normal leading-relaxed tracking-[0.01em]">
          Where tactile 3D physics, Swiss clockwork precision, and spatial craft converge—stripped of
          visual clutter so every motion feels effortless.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={onExplore}
            className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#faf8f4] text-[#0a0a0c] text-xs font-medium tracking-[0.04em] hover:bg-[#e8c9a1] transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
          >
            <span>Explore the Craft</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </button>

          <button
            onClick={onJumpLanyard}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/18 text-white/90 text-xs font-medium tracking-[0.04em] hover:bg-white/[0.15] transition-colors"
          >
            <span>Grab the 3D Pass</span>
            <ArrowDownRight className="w-3.5 h-3.5 text-[#e8c9a1]" />
          </button>
        </div>
      </div>

      {/* Bottom ultra-subtle editorial trust bar */}
      <div className="relative z-10 max-w-5xl w-full mx-auto pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono-tech uppercase tracking-[0.2em] text-white/40">
        <span>VERLET ROPE 3D</span>
        <span className="hidden sm:inline">·</span>
        <span>SWISS CLOCKWORK 1PX</span>
        <span className="hidden sm:inline">·</span>
        <span>SPATIAL 3D GLOBE</span>
        <span className="hidden sm:inline">·</span>
        <span>PRINT-GRADE TACTILE UI</span>
      </div>
    </section>
  );
}
