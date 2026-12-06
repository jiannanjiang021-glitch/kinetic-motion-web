import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Magnet, Sparkles, Layers, Activity, Terminal } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { LiquidMetablobCard } from './LiquidMetablob';

/* 1. 48-Vector Magnetic Needle Matrix */
function MagneticNeedleField() {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const cols = 8;
  const rows = 6;
  const needles = Array.from({ length: cols * rows });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true,
    });
  };

  return (
    <div
      ref={boxRef}
      onMouseMove={onMove}
      onMouseLeave={() => setPointer((p) => ({ ...p, active: false }))}
      data-cursor="MAGNET"
      className="lg:col-span-2 rounded-[26px] glass-panel p-6 flex flex-col justify-between min-h-[340px] relative overflow-hidden"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/65">
          <Magnet className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>48-VECTOR MAGNETIC FIELD</span>
        </div>
        <span className="font-mono-tech text-[10px] text-white/40">REALTIME ATAN2 ALIGNMENT</span>
      </div>

      <div className="grid grid-cols-8 grid-rows-6 gap-y-4 gap-x-2 flex-1 items-center justify-items-center py-2">
        {needles.map((_, idx) => {
          const cx = ((idx % cols) + 0.5) / cols;
          const cy = (Math.floor(idx / cols) + 0.5) / rows;
          const dx = pointer.x - cx;
          const dy = pointer.y - cy;
          const dist = Math.hypot(dx, dy);
          const angle = pointer.active ? (Math.atan2(dy, dx) * 180) / Math.PI : -45;
          const proximity = pointer.active ? Math.max(0, 1 - dist * 2.2) : 0;

          return (
            <div key={idx} className="w-8 h-8 flex items-center justify-center">
              <div
                className="h-[2px] rounded-full transition-[background-color,box-shadow] duration-150"
                style={{
                  width: `${18 + proximity * 14}px`,
                  transform: `rotate(${angle}deg)`,
                  backgroundColor:
                    proximity > 0.25 ? 'var(--accent-primary)' : `rgba(255,255,255,${0.25 + proximity * 0.7})`,
                  boxShadow: proximity > 0.35 ? '0 0 12px var(--accent-glow)' : 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-3 font-mono-tech text-[11px] text-white/45 flex justify-between">
        <span>SWEEP CURSOR TO POLARIZE MATRIX</span>
        <span>60FPS</span>
      </div>
    </div>
  );
}

/* 2. 3D Holographic Foil Prism Card */
function HolographicCard() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [16, -16]), { stiffness: 280, damping: 24 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-18, 18]), { stiffness: 280, damping: 24 });
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    mx.set(nx - 0.5);
    my.set(ny - 0.5);
    setSpot({ x: nx * 100, y: ny * 100 });
  };

  const onLeave = () => {
    mx.set(0);
    my.set(0);
    setSpot({ x: 50, y: 50 });
  };

  return (
    <div className="rounded-[26px] glass-panel p-6 flex flex-col justify-between min-h-[340px]" style={{ perspective: 1000 }}>
      <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/65">
        <span className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          3D HOLOGRAPHIC FOIL
        </span>
        <span className="text-white/40">SPRING TILT</span>
      </div>

      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        data-cursor="TILT"
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative my-4 flex-1 rounded-2xl border border-white/20 bg-gradient-to-br from-[#131722] via-[#0b0d14] to-[#161c2e] p-5 flex flex-col justify-between overflow-hidden shadow-2xl"
      >
        {/* Iridescent Specular Foil Sweep */}
        <div
          className="pointer-events-none absolute inset-0 opacity-75 mix-blend-color-dodge transition-opacity"
          style={{
            background: `radial-gradient(circle 180px at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.45), rgba(43,75,255,0.28) 38%, rgba(200,255,46,0.14) 65%, transparent 80%)`,
          }}
        />
        <div className="relative z-10 flex items-center justify-between font-mono-tech text-[10px] tracking-[0.2em] text-white/60">
          <span>ATELIER // PASS</span>
          <span>NO. 001</span>
        </div>
        <div className="relative z-10" style={{ transform: 'translateZ(26px)' }}>
          <div className="font-display text-2xl font-bold tracking-tight text-white">PRISM SPECULAR</div>
          <div className="font-mono-tech text-[11px] text-white/55 mt-1">
            DYNAMIC FOIL REFRACTION · FRAMER SPRING
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* 3. Pluckable Elastic Guitar String */
function ElasticStringLab() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const glowPathRef = useRef<SVGPathElement | null>(null);
  const stateRef = useRef({ cy: 90, vy: 0, targetY: 90, dragging: false });

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      if (!s.dragging) {
        const force = (90 - s.cy) * 0.19;
        s.vy = (s.vy + force) * 0.84;
        s.cy += s.vy;
      } else {
        s.cy += (s.targetY - s.cy) * 0.35;
      }
      const d = `M 16 90 Q 220 ${s.cy.toFixed(2)} 424 90`;
      pathRef.current?.setAttribute('d', d);
      glowPathRef.current?.setAttribute('d', d);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = ((e.clientY - rect.top) / rect.height) * 180;
    stateRef.current.dragging = true;
    stateRef.current.targetY = Math.max(18, Math.min(162, y));
  };

  const onLeave = () => {
    if (stateRef.current.dragging) {
      stateRef.current.dragging = false;
      stateRef.current.vy += (90 - stateRef.current.cy) * 0.16;
      soundEngine.pluck(280 + Math.abs(90 - stateRef.current.cy) * 3.5);
    }
  };

  return (
    <div className="rounded-[26px] glass-panel p-6 flex flex-col justify-between min-h-[300px]">
      <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/65">
        <span className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          ELASTIC BÉZIER STRING
        </span>
        <span className="text-white/40">SPRING PHYSICS</span>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 440 180"
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        data-cursor="PLUCK"
        className="w-full h-44 cursor-pointer overflow-visible"
      >
        <circle cx="16" cy="90" r="4" fill="#ffffff" />
        <circle cx="424" cy="90" r="4" fill="#ffffff" />
        <path
          ref={glowPathRef}
          d="M 16 90 Q 220 90 424 90"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.35"
          style={{ filter: 'blur(6px)' }}
        />
        <path
          ref={pathRef}
          d="M 16 90 Q 220 90 424 90"
          fill="none"
          stroke="#f3f2ee"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      <div className="font-mono-tech text-[11px] text-white/45">
        SLICE ACROSS LINE & RELEASE FOR HARMONIC RESONANCE
      </div>
    </div>
  );
}

/* 4. Shared layoutId Elastic Morph Deck */
const MORPH_TABS = [
  { id: 'spring', label: 'SPRING', kpi: 'stiffness: 420', note: 'Interruptible shared-element geometry morphing.' },
  { id: 'lenis', label: 'INERTIA', kpi: 'lerp: 0.085', note: 'Sub-pixel smooth wheel momentum synchronized with GSAP.' },
  { id: 'shader', label: 'GLSL 3.0', kpi: '16.6ms / frame', note: 'Zero-GC fragment shaders compiled directly on GPU.' },
];

function SharedMorphDeck() {
  const [active, setActive] = useState(0);
  const item = MORPH_TABS[active];

  return (
    <div className="rounded-[26px] glass-panel p-6 flex flex-col justify-between min-h-[300px]">
      <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/65">
        <span className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          SHARED LAYOUTID MORPH
        </span>
        <span className="text-white/40">FRAMER MOTION</span>
      </div>

      <div className="my-5 space-y-4">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10">
          {MORPH_TABS.map((tab, idx) => (
            <button
              key={tab.id}
              onClick={() => {
                soundEngine.tick(620 + idx * 90);
                setActive(idx);
              }}
              className={`relative py-2 rounded-lg font-mono-tech text-[11px] tracking-widest transition-colors ${
                active === idx ? 'text-black font-bold' : 'text-white/60 hover:text-white'
              }`}
            >
              {active === idx && (
                <motion.div
                  layoutId="morph-pill-sandbox"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>

        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-1.5"
        >
          <div className="font-mono-tech text-lg font-semibold text-[var(--accent-primary)]">{item.kpi}</div>
          <p className="text-xs text-white/65 leading-relaxed">{item.note}</p>
        </motion.div>
      </div>

      <div className="font-mono-tech text-[11px] text-white/45">CLICK TABS TO TRIGGER ELASTIC LAYOUT MORPH</div>
    </div>
  );
}

/* 5. Cipher Decrypt + Magnetic Gravity Button */
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//#+';

function CipherRow({ text, code }: { text: string; code: string }) {
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  const scramble = () => {
    soundEngine.tick(820, 0.025, 0.03);
    let iter = 0;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setDisplay(
        text
          .split('')
          .map((ch, idx) => {
            if (ch === ' ') return ' ';
            if (idx < iter) return text[idx];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join(''),
      );
      iter += 0.55;
      if (iter >= text.length && timerRef.current) {
        window.clearInterval(timerRef.current);
        setDisplay(text);
      }
    }, 22);
  };

  return (
    <div
      onMouseEnter={scramble}
      className="group flex items-center justify-between py-2.5 border-b border-white/10 last:border-b-0 cursor-pointer"
    >
      <span className="font-mono-tech text-xs md:text-sm tracking-[0.12em] text-white/85 group-hover:text-[var(--accent-primary)] transition-colors">
        {display}
      </span>
      <span className="font-mono-tech text-[10px] text-white/35 group-hover:text-white/75">{code}</span>
    </div>
  );
}

function MagneticChip({ label }: { label: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 16 });
  const sy = useSpring(y, { stiffness: 260, damping: 16 });

  const onMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.42);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.42);
  };

  return (
    <motion.button
      onMouseMove={onMove}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      onClick={() => soundEngine.tick(760, 0.04, 0.05)}
      style={{ x: sx, y: sy }}
      className="px-4 py-2 rounded-full bg-white/[0.06] border border-white/15 hover:bg-white hover:text-black font-mono-tech text-[11px] uppercase tracking-[0.14em] transition-colors"
    >
      {label}
    </motion.button>
  );
}

function CipherAndMagnetCard() {
  return (
    <div className="rounded-[26px] glass-panel p-6 flex flex-col justify-between min-h-[300px]">
      <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/65">
        <span className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          CIPHER DECRYPT + MAGNETS
        </span>
        <span className="text-white/40">HOVER ROWS</span>
      </div>

      <div className="my-3">
        <CipherRow text="ZERO TEMPLATE AESTHETIC" code="0x01" />
        <CipherRow text="SIXTY FPS DETERMINISTIC" code="0x02" />
        <CipherRow text="MAGNETIC PHYSICS READY" code="0x03" />
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        <MagneticChip label="Pull Me" />
        <MagneticChip label="Orbit" />
        <MagneticChip label="Snap" />
      </div>
    </div>
  );
}

export function InteractiveSandbox() {
  return (
    <section id="sandbox" className="relative w-full bg-[#06070a] text-[#f3f2ee] py-24 md:py-32 overflow-hidden">
      {/* Kinetic Dual Typography Marquee */}
      <div className="border-y hairline py-5 mb-20 select-none overflow-hidden bg-white/[0.015]">
        <div className="animate-marquee flex items-center gap-10 whitespace-nowrap">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-10">
              <span className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white/90">
                WEBGL2 SHADERS
              </span>
              <span className="font-editorial italic text-3xl md:text-5xl text-[var(--accent-primary)]">
                Physics
              </span>
              <span className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white/35">
                LENIS INERTIA
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)]" />
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.24em] text-[var(--accent-primary)]">
              ACT 04 // TACTILE MICRO-INTERACTION SANDBOX
            </div>
            <h2 className="font-display text-4xl md:text-6xl font-bold tracking-[-0.03em] leading-[0.98]">
              Every Pixel <span className="font-editorial italic font-normal text-white/85">Responds</span>
            </h2>
          </div>

          <p className="font-mono-tech text-xs text-white/55 max-w-sm leading-relaxed">
            INSPIRED BY REACT BITS, DESIGN SPELLS & MOTION PRIMITIVES. HOVER, PLUCK, TILT & CLICK EVERY MODULE BELOW.
          </p>
        </div>

        {/* 6-Module Interactive Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <MagneticNeedleField />
          <LiquidMetablobCard />
          <HolographicCard />
          <ElasticStringLab />
          <SharedMorphDeck />
          <CipherAndMagnetCard />
        </div>
      </div>
    </section>
  );
}
