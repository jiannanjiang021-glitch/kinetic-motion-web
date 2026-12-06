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
    end: 0.98,
    kicker: 'ACT 04 // THE 2026 PIPELINE',
    title: 'AI Cinema ×',
    italic: 'Scroll Choreography.',
    body: 'Generated via Meta Muse Video, extracted to WebP sequence via FFmpeg, driven by Lenis + GSAP.',
    align: 'center',
  },
];

function frameUrl(idx: number, ext: string): string {
  return `/sequence/coke/frame_${String(idx + 1).padStart(4, '0')}.${ext}`;
}

export function ScrollCinemaPage({ onSwitchRoute }: ScrollCinemaPageProps) {
  const scrollStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [frameCount, setFrameCount] = useState(120);
  const [loadedCount, setLoadedCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(1);
  const [autoPlay, setAutoPlay] = useState(false);

  const autoPlayRef = useRef(false);
  autoPlayRef.current = autoPlay;

  useEffect(() => {
    document.title = 'COCA·COLA // Scroll-Scrubbed AI Cinema';
  }, []);

  // Load manifest + preload all WebP sequence frames into memory for zero-jank 120fps scrubbing
  useEffect(() => {
    let cancelled = false;
    const images: HTMLImageElement[] = [];
    const targetFrameRef = { current: 0 };
    const smoothFrameRef = { current: 0 };
    let totalFrames = 120;

    const drawFrame = (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas || !img.complete || img.naturalWidth === 0) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      // Perfect full-bleed object-cover projection
      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, dx, dy, dw, dh);
    };

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      const idx = Math.min(images.length - 1, Math.max(0, Math.round(smoothFrameRef.current)));
      if (images[idx]) drawFrame(images[idx]);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Lenis smooth inertia scroll
    const lenis = new Lenis({
      duration: 1.35,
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
        // Use fallback 120 jpg
      }
      if (cancelled) return;
      setFrameCount(totalFrames);

      let loaded = 0;
      for (let i = 0; i < totalFrames; i++) {
        const img = new Image();
        img.decoding = 'async';
        img.src = frameUrl(i, ext);
        img.onload = () => {
          if (cancelled) return;
          loaded++;
          setLoadedCount(loaded);
          if (i === 0) drawFrame(img);
          if (loaded >= Math.min(18, totalFrames)) {
            setReady(true);
          }
        };
        img.onerror = () => {
          if (cancelled) return;
          loaded++;
          setLoadedCount(loaded);
        };
        images.push(img);
      }

      if (scrollStageRef.current) {
        st = ScrollTrigger.create({
          trigger: scrollStageRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            if (!autoPlayRef.current) {
              targetFrameRef.current = self.progress * (totalFrames - 1);
              setProgress(self.progress);
            }
          },
        });
      }

      let lastDrawn = -1;
      const loop = () => {
        if (autoPlayRef.current && totalFrames > 1) {
          targetFrameRef.current = (targetFrameRef.current + 0.42) % (totalFrames - 1);
          setProgress(targetFrameRef.current / (totalFrames - 1));
        }

        // Silky sub-frame interpolation damping
        smoothFrameRef.current += (targetFrameRef.current - smoothFrameRef.current) * 0.16;
        const idx = Math.min(totalFrames - 1, Math.max(0, Math.round(smoothFrameRef.current)));
        if (idx !== lastDrawn && images[idx]?.complete && images[idx].naturalWidth > 0) {
          drawFrame(images[idx]);
          lastDrawn = idx;
          setCurrentFrame(idx + 1);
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
    };
  }, []);

  const loadPct = Math.min(100, Math.round((loadedCount / Math.max(1, frameCount)) * 100));
  const activeBeat = STORY_BEATS.find((b) => progress >= b.start && progress <= b.end) || null;

  return (
    <div className="relative min-h-screen bg-[#080506] text-[#faf8f4]">
      {/* Initial preloader until first 18 frames are warm in memory */}
      <AnimatePresence>
        {!ready && (
          <motion.div
            className="fixed inset-0 z-[100] bg-[#080506] flex flex-col items-center justify-center gap-5"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.55 } }}
          >
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-[#e61a27]">
              PRELOADING CINEMA SEQUENCE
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

      {/* Top thin scroll-progress laser */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-[70] bg-white/10 pointer-events-none">
        <div
          className="h-full bg-[#e61a27] shadow-[0_0_12px_#e61a27]"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      {/* Ultra-slim floating glass navbar */}
      <header className="fixed top-5 inset-x-0 z-[60] px-5 md:px-10 flex justify-center pointer-events-none">
        <div className="pointer-events-auto w-full max-w-[1160px] flex items-center justify-between px-4 py-2 rounded-full bg-[#0d0708]/68 backdrop-blur-2xl border border-white/[0.12] shadow-2xl">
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

      {/* 520vh Scroll-Scrubbed Sticky Cinema Stage */}
      <div ref={scrollStageRef} className="relative h-[520vh] w-full">
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#080506]">
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Luxury atmospheric edge vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,5,6,0.52) 0%, rgba(8,5,6,0.06) 28%, rgba(8,5,6,0.12) 72%, rgba(8,5,6,0.82) 100%)',
            }}
          />

          {/* Timed Editorial Story Beats Choreographed to Scroll Progress */}
          <div className="pointer-events-none absolute inset-0 flex items-center px-6 md:px-16">
            <AnimatePresence mode="wait">
              {activeBeat && (
                <motion.div
                  key={activeBeat.kicker}
                  initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -18, filter: 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className={`w-full max-w-[1280px] mx-auto flex flex-col ${
                    activeBeat.align === 'center'
                      ? 'items-center text-center'
                      : activeBeat.align === 'right'
                        ? 'items-end text-right'
                        : 'items-start text-left'
                  }`}
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#ff6b72] mb-5">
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

          {/* Bottom Cinema Timecode & Scroll Prompt */}
          <div className="pointer-events-none absolute bottom-7 inset-x-6 md:inset-x-12 flex items-end justify-between font-mono-tech text-[11px] uppercase tracking-[0.2em] text-white/60">
            <div className="space-y-1">
              <div className="text-white/90 tabular-nums">
                FRAME {String(currentFrame).padStart(3, '0')} / {String(frameCount).padStart(3, '0')}
              </div>
              <div className="text-[10px] text-white/45">
                WEBP SEQUENCE BUFFER · {loadPct}% CACHED
              </div>
            </div>

            {progress < 0.08 ? (
              <div className="flex items-center gap-2 text-white/80 animate-bounce">
                <span>SCROLL TO SCRUB CINEMA</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#e61a27]" />
              </div>
            ) : (
              <div className="text-right text-[10px] text-white/55 tabular-nums">
                PROGRESS {String(Math.round(progress * 100)).padStart(2, '0')}%
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clean Editorial Post-Cinema Specification Footer */}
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
              { n: '01', t: 'Meta Muse Video', d: 'Generate a seamless 5–8s orbital product film from a 2K studio hero keyframe.' },
              { n: '02', t: 'FFmpeg WebP Sequence', d: 'Extract 120 crisp WebP frames (~4 MB total) for instant memory-resident scrubbing.' },
              { n: '03', t: 'Lenis + GSAP Canvas', d: 'Bind scroll progress with sub-frame inertia damping and timed serif story beats.' },
            ].map((card) => (
              <div key={card.n} className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="font-mono-tech text-xs text-[#e61a27]">{card.n}</div>
                <div className="font-display text-lg font-semibold text-white">{card.t}</div>
                <p className="text-xs text-white/60 leading-relaxed">{card.d}</p>
              </div>
            ))}
          </div>

          <button
            onClick={() => lenisRef.current?.scrollTo(0, { duration: 1.8 })}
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
