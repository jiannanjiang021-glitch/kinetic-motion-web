import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowUp, Play, Pause, Film } from 'lucide-react';
import type { ExperienceRoute } from '../App';
import { CINEMA_REELS, REEL_ORDER, type CinemaReelId } from './reelsConfig';

gsap.registerPlugin(ScrollTrigger);

interface ScrollCinemaPageProps {
  onSwitchRoute: (r: ExperienceRoute) => void;
}

function getInitialReel(): CinemaReelId {
  if (typeof window === 'undefined') return 'coke';
  const r = new URLSearchParams(window.location.search).get('reel');
  if (r === 'burger' || r === 'watch' || r === 'sculpture' || r === 'coke') return r;
  return 'coke';
}

function frameUrl(folder: string, idx: number, ext: string, ver: string): string {
  return `${folder}/frame_${String(idx + 1).padStart(4, '0')}.${ext}?v=${ver}`;
}

export function ScrollCinemaPage({ onSwitchRoute }: ScrollCinemaPageProps) {
  const [reelId, setReelId] = useState<CinemaReelId>(getInitialReel);
  const reel = CINEMA_REELS[reelId];

  const scrollStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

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

  const selectReel = (next: CinemaReelId) => {
    if (next === reelId) return;
    setAutoPlay(false);
    setReady(false);
    setLoadPct(0);
    setBeatIdx(0);
    window.history.replaceState({}, '', `/cinema?reel=${next}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setReelId(next);
  };

  useEffect(() => {
    document.title = `${reel.brand} // Scroll-Scrubbed AI Cinema`;
  }, [reel.brand]);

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

    const getBeat = (p: number) => {
      for (let i = 0; i < reel.beats.length; i++) {
        if (p >= reel.beats[i].start && p <= reel.beats[i].end) return i;
      }
      return -1;
    };

    const updateProgressDom = (p: number) => {
      const pct = Math.round(p * 100);
      if (topBarRef.current) topBarRef.current.style.width = `${pct}%`;
      if (pctTextRef.current) pctTextRef.current.textContent = `PROGRESS ${String(pct).padStart(2, '0')}%`;
      if (scrollPromptRef.current) {
        scrollPromptRef.current.style.opacity = p < 0.08 ? '1' : '0';
      }
      const nextBeat = getBeat(p);
      if (nextBeat !== lastBeat) {
        lastBeat = nextBeat;
        setBeatIdx(nextBeat);
      }
    };

    updateProgressDom(0);

    const initSequence = async () => {
      let ext = 'jpg';
      let ver = '1';
      try {
        const res = await fetch(`${reel.folder}/manifest.json`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.frameCount > 0) totalFrames = data.frameCount;
          if (data.ext) ext = data.ext;
          if (data.totalSizeKB) ver = String(data.totalSizeKB);
        }
      } catch {
        // Fallback 120 jpg
      }
      if (cancelled) return;

      for (let i = 0; i < totalFrames; i++) bitmaps.push(null);

      let loaded = 0;
      const canBitmap = typeof createImageBitmap === 'function';

      const loadOne = async (i: number) => {
        try {
          if (canBitmap) {
            const resp = await fetch(frameUrl(reel.folder, i, ext, ver));
            if (!resp.ok) throw new Error('missing');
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
              img.src = frameUrl(reel.folder, i, ext, ver);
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
          // Skip failed frame
        }
        if (cancelled) return;
        loaded++;
        const pct = Math.min(100, Math.round((loaded / totalFrames) * 100));
        if (loaded <= 20 || loaded % 6 === 0 || loaded === totalFrames) {
          setLoadPct(pct);
          if (cacheTextRef.current) {
            cacheTextRef.current.textContent = `GPU BITMAP BUFFER · ${pct}% CACHED`;
          }
        }
        if (loaded >= Math.min(16, totalFrames)) {
          setReady(true);
        }
      };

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
          targetFrameRef.current = (targetFrameRef.current + 0.36) % (totalFrames - 1);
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
  }, [reel]);

  const activeBeat = beatIdx >= 0 ? reel.beats[beatIdx] : null;
  const isLight = reel.lightTheme;

  return (
    <div
      className="relative min-h-screen transition-colors duration-500"
      style={{
        backgroundColor: reel.bgHex,
        color: isLight ? '#121110' : '#faf8f4',
      }}
    >
      {/* Preloader */}
      <AnimatePresence>
        {!ready && (
          <motion.div
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5"
            style={{ backgroundColor: reel.bgHex }}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
          >
            <div
              className="font-mono-tech text-[11px] uppercase tracking-[0.28em]"
              style={{ color: reel.accentHex }}
            >
              LOADING {reel.brand} CINEMA REEL
            </div>
            <div className="font-editorial italic text-6xl tabular-nums">
              {String(loadPct).padStart(2, '0')}%
            </div>
            <div
              className={`w-56 h-[2px] overflow-hidden rounded-full ${
                isLight ? 'bg-black/10' : 'bg-white/10'
              }`}
            >
              <div
                className="h-full transition-[width] duration-100"
                style={{ width: `${loadPct}%`, backgroundColor: reel.accentHex }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top thin scroll-progress laser */}
      <div
        className={`fixed top-0 inset-x-0 h-[2.5px] z-[70] pointer-events-none ${
          isLight ? 'bg-black/10' : 'bg-white/10'
        }`}
      >
        <div
          ref={topBarRef}
          className="h-full"
          style={{
            width: '0%',
            backgroundColor: reel.accentHex,
            boxShadow: `0 0 12px ${reel.accentHex}`,
          }}
        />
      </div>

      {/* Top Multi-Reel Switcher Pill Navbar */}
      <header className="fixed top-4 inset-x-0 z-[60] px-4 md:px-8 flex justify-center pointer-events-none">
        <div
          className={`pointer-events-auto w-full max-w-[1240px] flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-full border shadow-2xl ${
            isLight
              ? 'bg-[#f8f5ef]/92 border-black/12 text-[#121110]'
              : 'bg-[#0d090a]/88 border-white/14 text-[#faf8f4]'
          }`}
        >
          <div className="flex items-center gap-2.5 pl-1">
            <Film className="w-4 h-4" style={{ color: reel.accentHex }} />
            <span className="font-editorial italic text-xl leading-none">{reel.brand}</span>
          </div>

          {/* 4-Reel Instant Switcher */}
          <nav className="flex items-center gap-1 p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.06]">
            {REEL_ORDER.map((id) => {
              const item = CINEMA_REELS[id];
              const active = id === reelId;
              return (
                <button
                  key={id}
                  onClick={() => selectReel(id)}
                  className={`relative px-3 py-1.5 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors ${
                    active
                      ? 'text-white font-semibold'
                      : isLight
                        ? 'text-black/60 hover:text-black'
                        : 'text-white/65 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cinema-reel-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: item.accentHex }}
                    />
                  )}
                  <span className="relative z-10">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 font-mono-tech text-[10px] tracking-[0.14em]">
            <button
              onClick={() => setAutoPlay((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-colors"
              style={
                autoPlay
                  ? { backgroundColor: reel.accentHex, borderColor: reel.accentHex, color: '#fff' }
                  : {
                      borderColor: isLight ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.18)',
                    }
              }
            >
              {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoPlay ? 'PAUSE' : 'AUTO'}</span>
            </button>

            <button
              onClick={() => onSwitchRoute('aura')}
              className={`hidden lg:inline-flex px-3 py-1.5 rounded-full transition-colors ${
                isLight ? 'hover:bg-black/8 text-black/65' : 'hover:bg-white/10 text-white/70'
              }`}
            >
              AURA 02
            </button>
            <button
              onClick={() => onSwitchRoute('lab')}
              className={`hidden lg:inline-flex px-3 py-1.5 rounded-full font-semibold transition-colors ${
                isLight ? 'bg-[#121110] text-white' : 'bg-[#faf8f4] text-[#080506]'
              }`}
            >
              LAB 01
            </button>
          </div>
        </div>
      </header>

      {/* 500vh Scroll-Scrubbed Sticky Cinema Stage */}
      <div ref={scrollStageRef} className="relative h-[500vh] w-full">
        <div
          className="sticky top-0 h-screen w-full overflow-hidden"
          style={{ backgroundColor: reel.bgHex }}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Adaptive Atmospheric Vignette (Light editorial vs Dark cinema) */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isLight
                ? `linear-gradient(180deg, rgba(244,239,230,0.42) 0%, rgba(244,239,230,0.02) 25%, rgba(244,239,230,0.06) 75%, ${reel.bgHex} 100%)`
                : `linear-gradient(180deg, rgba(8,5,6,0.48) 0%, rgba(8,5,6,0.05) 28%, rgba(8,5,6,0.12) 72%, ${reel.bgHex} 100%)`,
            }}
          />

          {/* Timed Editorial Story Beats */}
          <div className="pointer-events-none absolute inset-0 flex items-center px-6 md:px-16">
            <AnimatePresence mode="wait">
              {activeBeat && (
                <motion.div
                  key={`${reel.id}-${activeBeat.kicker}`}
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
                  <div
                    className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full border font-mono-tech text-[10px] uppercase tracking-[0.22em] mb-5 ${
                      isLight
                        ? 'bg-[#faf7f2]/88 border-black/12 text-[#121110]'
                        : 'bg-black/65 border-white/15 text-white/90'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: reel.accentHex }}
                    />
                    <span>{activeBeat.kicker}</span>
                  </div>

                  <h1
                    className={`font-editorial font-normal text-[clamp(3rem,8vw,7rem)] leading-[0.94] tracking-[-0.02em] ${
                      isLight
                        ? 'text-[#121110] drop-shadow-[0_6px_28px_rgba(255,255,255,0.85)]'
                        : 'text-[#faf8f4] drop-shadow-[0_14px_45px_rgba(0,0,0,0.78)]'
                    }`}
                  >
                    {activeBeat.title}
                    <br />
                    <span className="italic" style={{ color: reel.italicHex }}>
                      {activeBeat.italic}
                    </span>
                  </h1>

                  <p
                    className={`mt-5 max-w-md text-sm md:text-base leading-relaxed ${
                      isLight
                        ? 'text-black/75 bg-[#f4efe6]/70 px-4 py-2 rounded-2xl'
                        : 'text-white/78 drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]'
                    }`}
                  >
                    {activeBeat.body}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Cinema Timecode */}
          <div
            className={`pointer-events-none absolute bottom-7 inset-x-6 md:inset-x-12 flex items-end justify-between font-mono-tech text-[11px] uppercase tracking-[0.2em] ${
              isLight ? 'text-black/65' : 'text-white/60'
            }`}
          >
            <div className="space-y-1">
              <div
                ref={frameTextRef}
                className={`tabular-nums font-semibold ${isLight ? 'text-black' : 'text-white/90'}`}
              >
                FRAME 001 / 120
              </div>
              <div ref={cacheTextRef} className="text-[10px] opacity-70">
                GPU BITMAP BUFFER · 0% CACHED
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div
                ref={scrollPromptRef}
                className={`flex items-center gap-2 transition-opacity duration-300 ${
                  isLight ? 'text-black/85' : 'text-white/80'
                }`}
              >
                <span>SCROLL TO SCRUB {reel.brand}</span>
                <ArrowDown className="w-3.5 h-3.5" style={{ color: reel.accentHex }} />
              </div>
              <div ref={pctTextRef} className="text-right text-[10px] opacity-75 tabular-nums">
                PROGRESS 00%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tailored Post-Cinema Editorial Spec / Menu Footer */}
      <section
        className={`relative border-t py-28 px-6 md:px-12 ${
          isLight ? 'border-black/10' : 'border-white/10'
        }`}
        style={{ backgroundColor: reel.bgHex }}
      >
        <div className="max-w-[1160px] mx-auto flex flex-col items-center text-center space-y-8">
          <div
            className="font-mono-tech text-[11px] uppercase tracking-[0.26em]"
            style={{ color: reel.accentHex }}
          >
            {reel.footerKicker}
          </div>
          <h2 className="font-editorial text-4xl md:text-6xl leading-tight">
            {reel.footerTitle}{' '}
            <span className="italic" style={{ color: reel.italicHex }}>
              {reel.footerItalic}
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full pt-4 text-left">
            {reel.specs.map((card) => (
              <div
                key={card.code}
                className={`p-6 rounded-2xl border space-y-2 ${
                  isLight
                    ? 'bg-white/80 border-black/10 shadow-sm'
                    : 'bg-white/[0.03] border-white/10'
                }`}
              >
                <div className="font-mono-tech text-xs font-semibold" style={{ color: reel.accentHex }}>
                  {card.code}
                </div>
                <div className="font-display text-lg font-semibold">{card.title}</div>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-black/65' : 'text-white/60'}`}>
                  {card.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Quick next-reel switchers at bottom */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={() => lenisRef.current?.scrollTo(0, { duration: 1.5 })}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-medium text-white transition-transform hover:scale-105"
              style={{ backgroundColor: reel.accentHex }}
            >
              <span>Rewind {reel.brand}</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>

            {REEL_ORDER.filter((id) => id !== reelId).map((otherId) => (
              <button
                key={otherId}
                onClick={() => selectReel(otherId)}
                className={`px-4 py-3 rounded-full text-xs font-mono-tech uppercase tracking-[0.14em] border transition-colors ${
                  isLight
                    ? 'border-black/15 hover:bg-black hover:text-white'
                    : 'border-white/15 hover:bg-white hover:text-black'
                }`}
              >
                Next: {CINEMA_REELS[otherId].brand} →
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
