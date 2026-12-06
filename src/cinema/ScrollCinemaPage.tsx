import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowUp, Play, Pause, Film } from 'lucide-react';
import type { ExperienceRoute } from '../App';

gsap.registerPlugin(ScrollTrigger);

interface ScrollCinemaPageProps {
  onSwitchRoute: (r: ExperienceRoute) => void;
}

interface StoryBeat {
  start: number;
  end: number;
  kicker: string;
  title: string;
  italic: string;
  body: string;
  align: 'left' | 'center' | 'right';
}

const STORY_BEATS: StoryBeat[] = [
  {
    start: 0.0,
    end: 0.21,
    kicker: 'ACT 01 // 3.5°C ZERO GRAVITY',
    title: 'Pure Cinema,',
    italic: 'Controlled by Scroll.',
    body: 'Every millimeter of your scroll wheel scrubs 120 studio-rendered cinema frames at silky 120fps.',
    align: 'center',
  },
  {
    start: 0.24,
    end: 0.46,
    kicker: 'ACT 02 // THERMAL FRACTURE',
    title: 'Crystal Ice',
    italic: 'In Freefall.',
    body: 'Sub-zero refraction ice suspended mid-orbit around glistening dark amber glass.',
    align: 'left',
  },
  {
    start: 0.50,
    end: 0.72,
    kicker: 'ACT 03 // FLUID DYNAMICS',
    title: 'Liquid Ribbons',
    italic: 'Of Caramel.',
    body: 'High-speed macro cinematography turned into a weightless interactive canvas experience.',
    align: 'right',
  },
  {
    start: 0.76,
    end: 0.99,
    kicker: 'ACT 04 // THE 2026 PIPELINE',
    title: 'AI Cinema ×',
    italic: 'Scroll Choreography.',
    body: 'Generated via Meta Muse Video, extracted to image sequence via FFmpeg, driven by Lenis + GSAP.',
    align: 'center',
  },
];

function frameUrl(idx: number, ext: string): string {
  return `/sequence/coke/frame_${String(idx + 1).padStart(4, '0')}.${ext}`;
}

function getBeatIndex(p: number): number {
  for (let i = 0; i < STORY_BEATS.length; i++) {
    if (p >= STORY_BEATS[i].start && p <= STORY_BEATS[i].end) return i;
  }
  return -1;
}

export function ScrollCinemaPage({ onSwitchRoute }: ScrollCinemaPageProps) {
  const scrollStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Direct DOM refs so 60-120fps scrubbing triggers ZERO React re-renders!
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const frameTextRef = useRef<HTMLDivElement | null>(null);
  const cacheTextRef = useRef<HTMLDivElement | null>(null);
  const pctTextRef = useRef<HTMLDivElement | null>(null);
  const scrollPromptRef = useRef<HTMLDivElement | null>(null);

  const [loadPct, setLoadPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [beatIdx, setBeatIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const autoPlayRef = useRef(false);
  autoPlayRef.current = autoPlay;

  useEffect(() => {
    document.title = 'COCA·COLA // Scroll-Scrubbed AI Cinema';
  }, []);

  useEffect(() => {
    let cancelled = false;
    const bitmaps: (ImageBitmap | HTMLImageElement | null)[] = [];
    const targetFrameRef = { current: 0 };
    const smoothFrameRef = { current: 0 };
    let totalFrames = 120;
    let lastBeat = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false }) || null;

    const drawSource = (src: ImageBitmap | HTMLImageElement) => {
      if (!canvas || !ctx) return;
      const cw = canvas.width;
      const ch = canvas.height;
      const iw = 'naturalWidth' in src ? src.naturalWidth : src.width;
      const ih = 'naturalHeight' in src ? src.naturalHeight : src.height;
      if (!iw || !ih) return;

      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;
      ctx.drawImage(src, dx, dy, dw, dh);
    };

    const resizeCanvas = () => {
      if (!canvas) return;
      // Cap DPR at 1.25 to match 1152px source frames — slashes GPU fill rate by ~60% on Retina displays!
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      const idx = Math.min(bitmaps.length - 1, Math.max(0, Math.round(smoothFrameRef.current)));
      const src = bitmaps[idx];
      if (src) drawSource(src);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', () => ScrollTrigger.update());
    const gsapTick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(gsapTick);
    gsap.ticker.lagSmoothing(0);

    let st: ScrollTrigger | null = null;
    let raf = 0;

    const updateProgressDom = (p: number) => {
      const pct = Math.round(p * 100);
      if (topBarRef.current) topBarRef.current.style.width = `${pct}%`;
      if (pctTextRef.current) pctTextRef.current.textContent = `PROGRESS ${String(pct).padStart(2, '0')}%`;
      if (scrollPromptRef.current) {
        scrollPromptRef.current.style.opacity = p < 0.08 ? '1' : '0';
      }
      const nextBeat = getBeatIndex(p);
      if (nextBeat !== lastBeat) {
        lastBeat = nextBeat;
        setBeatIdx(nextBeat);
      }
    };

    const initSequence = async () => {
      let ext = 'jpg';
      try {
        const res = await fetch('/sequence/coke/manifest.json');
        if (res.ok) {
          const data = await res.json();
          if (data.frameCount > 0) totalFrames = data.frameCount;
          if (data.ext) ext = data.ext;
        }
      } catch {
        // Fallback 120 jpg
      }
      if (cancelled) return;

      for (let i = 0; i < totalFrames; i++) bitmaps.push(null);

      let loaded = 0;
      const canBitmap = typeof createImageBitmap === 'function';

      // Controlled concurrent pre-decode into GPU-ready ImageBitmaps (zero main-thread decode jank while scrubbing!)
      const loadOne = async (i: number) => {
        try {
          if (canBitmap) {
            const resp = await fetch(frameUrl(i, ext));
            const blob = await resp.blob();
            const bmp = await createImageBitmap(blob);
            if (cancelled) {
              bmp.close();
              return;
            }
            bitmaps[i] = bmp;
            if (i === 0) drawSource(bmp);
          } else {
            await new Promise<void>((resolve) => {
              const img = new Image();
              img.decoding = 'async';
              img.src = frameUrl(i, ext);
              img.onload = () => {
                if (!cancelled) {
                  bitmaps[i] = img;
                  if (i === 0) drawSource(img);
                }
                resolve();
              };
              img.onerror = () => resolve();
            });
          }
        } catch {
          // Skip failed frame gracefully
        }
        if (cancelled) return;
        loaded++;
        const pct = Math.min(100, Math.round((loaded / totalFrames) * 100));
        if (loaded <= 22 || loaded % 6 === 0 || loaded === totalFrames) {
          setLoadPct(pct);
          if (cacheTextRef.current) {
            cacheTextRef.current.textContent = `GPU BITMAP BUFFER · ${pct}% CACHED`;
          }
        }
        if (loaded >= Math.min(18, totalFrames)) {
          setReady(true);
        }
      };

      // Load in clean waves of 10 so network + GPU upload never stalls UI
      (async () => {
        for (let i = 0; i < totalFrames; i += 10) {
          if (cancelled) break;
          const batch: Promise<void>[] = [];
          for (let j = i; j < Math.min(i + 10, totalFrames); j++) {
            batch.push(loadOne(j));
          }
          await Promise.all(batch);
        }
      })();

      if (scrollStageRef.current) {
        st = ScrollTrigger.create({
          trigger: scrollStageRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            if (!autoPlayRef.current) {
              targetFrameRef.current = self.progress * (totalFrames - 1);
              updateProgressDom(self.progress);
            }
          },
        });
      }

      let lastDrawn = -1;
      const loop = () => {
        if (autoPlayRef.current && totalFrames > 1) {
          targetFrameRef.current = (targetFrameRef.current + 0.35) % (totalFrames - 1);
          updateProgressDom(targetFrameRef.current / (totalFrames - 1));
        }

        smoothFrameRef.current += (targetFrameRef.current - smoothFrameRef.current) * 0.22;
        const idx = Math.min(totalFrames - 1, Math.max(0, Math.round(smoothFrameRef.current)));
        if (idx !== lastDrawn && bitmaps[idx]) {
          drawSource(bitmaps[idx]!);
          lastDrawn = idx;
          if (frameTextRef.current) {
            frameTextRef.current.textContent = `FRAME ${String(idx + 1).padStart(3, '0')} / ${String(totalFrames).padStart(3, '0')}`;
          }
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    };

    initSequence();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      st?.kill();
      gsap.ticker.remove(gsapTick);
      lenis.destroy();
      lenisRef.current = null;
      window.removeEventListener('resize', resizeCanvas);
      for (const b of bitmaps) {
        if (b && 'close' in b) b.close();
      }
    };
  }, []);

  const activeBeat = beatIdx >= 0 ? STORY_BEATS[beatIdx] : null;

  return (
    <div className="relative min-h-screen bg-[#080506] text-[#faf8f4]">
      <AnimatePresence>
        {!ready && (
          <motion.div
            className="fixed inset-0 z-[100] bg-[#080506] flex flex-col items-center justify-center gap-5"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45 } }}
          >
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-[#e61a27]">
              PRE-DECODING GPU CINEMA FRAMES
            </div>
            <div className="font-editorial italic text-6xl text-[#faf8f4] tabular-nums">
              {String(loadPct).padStart(2, '0')}%
            </div>
            <div className="w-56 h-[2px] bg-white/10 overflow-hidden rounded-full">
              <div
                className="h-full bg-[#e61a27] transition-[width] duration-100"
                style={{ width: `${loadPct}%` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top thin scroll-progress laser (DOM-updated at 0 React cost) */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-[70] bg-white/10 pointer-events-none">
        <div
          ref={topBarRef}
          className="h-full bg-[#e61a27] shadow-[0_0_12px_#e61a27]"
          style={{ width: '0%' }}
        />
      </div>

      {/* Lightweight opaque-tinted pill navbar (removed heavy backdrop-blur-2xl over full-screen canvas) */}
      <header className="fixed top-5 inset-x-0 z-[60] px-5 md:px-10 flex justify-center pointer-events-none">
        <div className="pointer-events-auto w-full max-w-[1160px] flex items-center justify-between px-4 py-2 rounded-full bg-[#0d0708]/88 border border-white/[0.14] shadow-2xl">
          <div className="flex items-center gap-2.5 pl-1.5">
            <Film className="w-4 h-4 text-[#e61a27]" />
            <span className="font-editorial italic text-xl leading-none">Coca·Cola</span>
            <span className="hidden sm:inline font-mono-tech text-[10px] tracking-[0.2em] text-white/45">
              SCROLL CINEMA
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-[10px] tracking-[0.16em] text-white/70">
            <button
              onClick={() => setAutoPlay((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-colors ${
                autoPlay
                  ? 'bg-[#e61a27] border-[#e61a27] text-white'
                  : 'bg-white/[0.06] border-white/15 text-white/85 hover:bg-white/[0.12]'
              }`}
            >
              {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoPlay ? 'PAUSE REEL' : 'AUTO PLAY'}</span>
            </button>

            <button
              onClick={() => onSwitchRoute('aura')}
              className="hidden sm:inline-flex px-3 py-1.5 rounded-full hover:bg-white/[0.08] text-white/70 hover:text-white transition-colors"
            >
              AURA 02
            </button>
            <button
              onClick={() => onSwitchRoute('coke')}
              className="hidden md:inline-flex px-3 py-1.5 rounded-full hover:bg-white/[0.08] text-white/70 hover:text-white transition-colors"
            >
              COKE 3D
            </button>
            <button
              onClick={() => onSwitchRoute('lab')}
              className="px-3 py-1.5 rounded-full bg-[#faf8f4] text-[#080506] font-semibold hover:bg-[#e8c9a1] transition-colors"
            >
              LAB 01
            </button>
          </div>
        </div>
      </header>

      <div ref={scrollStageRef} className="relative h-[500vh] w-full">
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#080506]">
          <canvas ref={canvasRef} className="w-full h-full block" />

          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,5,6,0.48) 0%, rgba(8,5,6,0.06) 28%, rgba(8,5,6,0.12) 72%, rgba(8,5,6,0.82) 100%)',
            }}
          />

          <div className="pointer-events-none absolute inset-0 flex items-center px-6 md:px-16">
            <AnimatePresence mode="wait">
              {activeBeat && (
                <motion.div
                  key={activeBeat.kicker}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className={`w-full max-w-[1280px] mx-auto flex flex-col ${
                    activeBeat.align === 'center'
                      ? 'items-center text-center'
                      : activeBeat.align === 'right'
                        ? 'items-end text-right'
                        : 'items-start text-left'
                  }`}
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/65 border border-white/15 font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#ff6b72] mb-5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#e61a27]" />
                    <span>{activeBeat.kicker}</span>
                  </div>

                  <h1 className="font-editorial font-normal text-[clamp(3rem,8vw,7rem)] leading-[0.94] tracking-[-0.02em] text-[#faf8f4] drop-shadow-[0_14px_45px_rgba(0,0,0,0.75)]">
                    {activeBeat.title}
                    <br />
                    <span className="italic text-[#f5d0b5]">{activeBeat.italic}</span>
                  </h1>

                  <p className="mt-5 max-w-md text-sm md:text-base text-white/75 leading-relaxed drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
                    {activeBeat.body}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="pointer-events-none absolute bottom-7 inset-x-6 md:inset-x-12 flex items-end justify-between font-mono-tech text-[11px] uppercase tracking-[0.2em] text-white/60">
            <div className="space-y-1">
              <div ref={frameTextRef} className="text-white/90 tabular-nums">
                FRAME 001 / 120
              </div>
              <div ref={cacheTextRef} className="text-[10px] text-white/45">
                GPU BITMAP BUFFER · 0% CACHED
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div
                ref={scrollPromptRef}
                className="flex items-center gap-2 text-white/80 transition-opacity duration-300"
              >
                <span>SCROLL TO SCRUB CINEMA</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#e61a27]" />
              </div>
              <div ref={pctTextRef} className="text-right text-[10px] text-white/55 tabular-nums">
                PROGRESS 00%
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="relative bg-[#080506] border-t border-white/10 py-28 px-6 md:px-12">
        <div className="max-w-[1160px] mx-auto flex flex-col items-center text-center space-y-8">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[#e61a27]">
            THE 2026 SCROLL-SCRUBBED CINEMA PIPELINE
          </div>
          <h2 className="font-editorial text-4xl md:text-6xl text-[#faf8f4] leading-tight">
            Cinema Fidelity. <span className="italic text-[#f5d0b5]">120fps Web Fluidity.</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full pt-4 text-left">
            {[
              { n: '01', t: 'Meta Muse Video', d: 'Generate a seamless 5–10s orbital product film from a 2K studio hero keyframe.' },
              { n: '02', t: 'FFmpeg GPU Sequence', d: 'Extract 120 frames pre-decoded into GPU ImageBitmaps for zero-jank scrubbing.' },
              { n: '03', t: 'Lenis + GSAP Canvas', d: 'Zero React re-renders per scroll frame with sub-frame inertia damping.' },
            ].map((card) => (
              <div key={card.n} className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="font-mono-tech text-xs text-[#e61a27]">{card.n}</div>
                <div className="font-display text-lg font-semibold text-white">{card.t}</div>
                <p className="text-xs text-white/60 leading-relaxed">{card.d}</p>
              </div>
            ))}
          </div>

          <button
            onClick={() => lenisRef.current?.scrollTo(0, { duration: 1.6 })}
            className="mt-4 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#faf8f4] text-[#080506] text-xs font-medium hover:bg-[#e61a27] hover:text-white transition-colors"
          >
            <span>Rewind Sequence</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
