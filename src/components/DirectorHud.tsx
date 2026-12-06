import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Sparkles, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { soundEngine } from '../utils/sound';

export type ThemePreset = 'obsidian' | 'chrome' | 'acid';

interface DirectorHudProps {
  theme: ThemePreset;
  setTheme: (t: ThemePreset) => void;
  ghostTrail: boolean;
  setGhostTrail: (v: boolean) => void;
  onJumpTo: (id: string) => void;
  onSwitchToCoke?: () => void;
  onSwitchToAura?: () => void;
}

const PRESETS: { id: ThemePreset; label: string; dot: string }[] = [
  { id: 'obsidian', label: 'KLEIN', dot: '#2b4bff' },
  { id: 'chrome', label: 'CHROME', dot: '#e2e6ef' },
  { id: 'acid', label: 'ACID', dot: '#c8ff2e' },
];

export function DirectorHud({
  theme,
  setTheme,
  ghostTrail,
  setGhostTrail,
  onJumpTo,
  onSwitchToCoke,
  onSwitchToAura,
}: DirectorHudProps) {
  const [fps, setFps] = useState(60);
  const [soundOn, setSoundOn] = useState(false);
  const [hudOpen, setHudOpen] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const onScrollProgress = (e: Event) => {
      const p = (e as CustomEvent<number>).detail || 0;
      const pct = Math.round(p * 100);
      if (barRef.current) barRef.current.style.width = `${pct}%`;
      if (pctRef.current) pctRef.current.textContent = `${String(pct).padStart(2, '0')}%`;
    };
    window.addEventListener('kinetic-scroll', onScrollProgress);
    return () => window.removeEventListener('kinetic-scroll', onScrollProgress);
  }, []);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      frames++;
      if (now - last >= 500) {
        setFps(Math.min(120, Math.round((frames * 1000) / (now - last))));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    soundEngine.enabled = next;
    setSoundOn(next);
    if (next) soundEngine.tick(760, 0.05, 0.06);
  };

  return (
    <>
      {/* Top 2px laser scroll progress bar */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[65] bg-white/[0.06] pointer-events-none">
        <div
          ref={barRef}
          className="h-full bg-[var(--accent-primary)] shadow-[0_0_12px_var(--accent-glow)]"
          style={{ width: '0%' }}
        />
      </div>

      {/* Main minimal floating navigation */}
      <header className="fixed top-4 left-0 right-0 z-[60] px-5 md:px-8 flex items-center justify-between pointer-events-none">
        <button
          onClick={() => onJumpTo('hero')}
          className="pointer-events-auto group flex items-center gap-3 px-4 py-2 rounded-full glass-panel hover:border-white/25 transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] shadow-[0_0_10px_var(--accent-glow)] animate-pulse" />
          <span className="font-display text-xs font-bold tracking-[0.18em] text-white">
            KINETIC<span className="text-white/40 font-normal"> // </span>ATELIER
          </span>
        </button>

        {/* Center section jump pills */}
        <nav className="hidden lg:flex pointer-events-auto items-center gap-1 px-2 py-1.5 rounded-full glass-panel font-mono-tech text-[11px] uppercase tracking-[0.14em] text-white/65">
          {[
            { id: 'hero', label: '01 3D Physics' },
            { id: 'shaders', label: '02 GLSL Shaders' },
            { id: 'gallery', label: '03 Kinetic Reels' },
            { id: 'sandbox', label: '04 Micro-Lab' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                soundEngine.tick(620);
                onJumpTo(item.id);
              }}
              className="px-3.5 py-1.5 rounded-full whitespace-nowrap hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right live telemetry + Director Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-full glass-panel font-mono-tech text-[11px] text-white/75 tabular-nums">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{fps} FPS</span>
            <span className="text-white/25">|</span>
            <span ref={pctRef}>00%</span>
          </div>

          <button
            onClick={toggleSound}
            title="Toggle Web Audio micro-SFX"
            className={`p-2.5 rounded-full glass-panel transition-colors ${
              soundOn ? 'border-[var(--accent-primary)] text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => {
              soundEngine.tick(700);
              setHudOpen((v) => !v);
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full glass-panel text-[11px] font-mono-tech uppercase tracking-[0.14em] text-white/85 hover:border-white/30 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden md:inline">LAB HUD</span>
          </button>
        </div>
      </header>

      {/* Expandable Director Control Panel */}
      {hudOpen && (
        <div className="fixed top-[68px] right-5 md:right-8 z-[62] w-72 rounded-2xl glass-panel p-4 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/50">
              DIRECTOR CONTROLS
            </span>
            <span className="font-mono-tech text-[10px] text-emerald-400">LIVE 60FPS</span>
          </div>

          {/* Theme Palette */}
          <div className="space-y-2">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.15em] text-white/60">
              ACCENT SPECTRUM
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    soundEngine.tick(640);
                    setTheme(p.id);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-mono-tech tracking-wider border transition-all ${
                    theme === p.id
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full border border-black/20"
                    style={{ backgroundColor: p.dot }}
                  />
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ghost fluid cursor trail toggle */}
          <button
            onClick={() => {
              soundEngine.tick(720);
              setGhostTrail(!ghostTrail);
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/25 transition-colors"
          >
            <span className="flex items-center gap-2 text-xs text-white/85">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Ghost Fluid Cursor
            </span>
            <span
              className={`font-mono-tech text-[10px] px-2 py-0.5 rounded-full ${
                ghostTrail ? 'bg-[var(--accent-primary)] text-black font-bold' : 'bg-white/10 text-white/50'
              }`}
            >
              {ghostTrail ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            onClick={() => {
              setHudOpen(false);
              onJumpTo('finale');
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white text-black font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 transition-opacity"
          >
            <span>JUMP TO FINALE</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>

          {onSwitchToAura && (
            <button
              onClick={() => {
                setHudOpen(false);
                onSwitchToAura();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#e8c9a1] text-[#0a0a0c] font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] hover:brightness-105 transition-all"
            >
              <span>OPEN AURA EDITION 02</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}

          {onSwitchToCoke && (
            <button
              onClick={() => {
                setHudOpen(false);
                onSwitchToCoke();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#e61a27] text-white font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] hover:brightness-110 transition-all"
            >
              <span>OPEN COCA·COLA 3D</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
