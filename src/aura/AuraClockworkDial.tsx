import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Waves, Compass } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';

type DialMode = 'chrono' | 'harmonic' | 'orbital';

const DIAL_MODES: { id: DialMode; label: string; icon: typeof Clock }[] = [
  { id: 'chrono', label: 'Chronograph', icon: Clock },
  { id: 'harmonic', label: 'Harmonic', icon: Waves },
  { id: 'orbital', label: 'Orbital', icon: Compass },
];

export function AuraClockworkDial() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<DialMode>('chrono');
  const modeRef = useRef<DialMode>('chrono');
  modeRef.current = mode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 640;
    let height = 520;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, canvas.clientWidth);
      height = Math.max(300, canvas.clientHeight);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const pointer = { angle: -Math.PI / 2, smoothAngle: -Math.PI / 2, active: false, dist: 999 };

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left - width * 0.5;
      const y = e.clientY - r.top - height * 0.5;
      pointer.angle = Math.atan2(y, x);
      pointer.dist = Math.hypot(x, y);
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    canvas.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('mouseleave', onLeave, { passive: true });

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(canvas, (v) => {
      isVisible = v;
    });
    let frame = 0;
    const start = performance.now();

    const shortestAngleDiff = (a: number, b: number) => {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    };

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (!isVisible) return;
      frame++;
      const t = (now - start) * 0.001;
      const m = modeRef.current;

      // Smooth pointer tracking
      const dAng = shortestAngleDiff(pointer.angle, pointer.smoothAngle);
      pointer.smoothAngle += dAng * 0.14;

      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseR = Math.min(width, height) * 0.37;

      // Subtle watch-case concentric guide rings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      for (const mult of [0.56, 0.78, 1.0, 1.15]) {
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * mult, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3 ultra-fine 1.5px spectral progress arcs (Anime.js v4 clockwork aesthetic)
      const arcs = [
        { r: baseR * 0.78, speed: 0.42, span: 2.35, color: 'rgba(232, 201, 161, 0.88)', width: 1.8 },
        { r: baseR * 0.69, speed: -0.28, span: 1.75, color: 'rgba(125, 211, 252, 0.65)', width: 1.4 },
        { r: baseR * 0.61, speed: 0.68, span: 1.25, color: 'rgba(196, 181, 253, 0.55)', width: 1.2 },
      ];
      for (const arc of arcs) {
        const a0 = t * arc.speed + (pointer.active ? pointer.smoothAngle * 0.35 : 0);
        const grad = ctx.createLinearGradient(
          cx + Math.cos(a0) * arc.r,
          cy + Math.sin(a0) * arc.r,
          cx + Math.cos(a0 + arc.span) * arc.r,
          cy + Math.sin(a0 + arc.span) * arc.r,
        );
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.65, arc.color);
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grad;
        ctx.lineWidth = arc.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, arc.r, a0, a0 + arc.span);
        ctx.stroke();
      }

      // 180 precision 1px radial ticks with live magnetic & harmonic displacement
      const tickCount = 180;
      // Escapement ticking hand (crisp damped micro-step every 1/4s in chrono mode)
      const rawSteps = t * 4;
      const stepFrac = rawSteps - Math.floor(rawSteps);
      const springStep = Math.floor(rawSteps) + (1 - Math.exp(-stepFrac * 9) * Math.cos(stepFrac * 18));
      const sweepAngle =
        m === 'chrono'
          ? (springStep / 240) * Math.PI * 2 - Math.PI / 2
          : m === 'harmonic'
            ? t * 0.65 - Math.PI / 2
            : Math.sin(t * 0.8) * Math.PI - Math.PI / 2;

      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 15 === 0;
        const isMid = i % 5 === 0;

        let len = isMajor ? 22 : isMid ? 13 : 6;
        let alpha = isMajor ? 0.65 : isMid ? 0.3 : 0.14;
        let highlight = 0;

        // Pointer magnetic crown resonance
        if (pointer.active) {
          const pd = Math.abs(shortestAngleDiff(a, pointer.smoothAngle));
          if (pd < 0.34) {
            const p = Math.pow(1 - pd / 0.34, 2);
            len += p * 20;
            highlight = Math.max(highlight, p);
          }
        }

        // Mode-specific mathematical elegance
        if (m === 'harmonic') {
          const wave = Math.sin(a * 6 - t * 3.2) * 0.5 + 0.5;
          len += wave * 15;
          alpha += wave * 0.25;
        } else if (m === 'orbital') {
          const dSweep = Math.abs(shortestAngleDiff(a, sweepAngle));
          const pulse = Math.exp(-dSweep * 4.5);
          len += pulse * 24;
          highlight = Math.max(highlight, pulse);
        } else {
          const dSweep = Math.abs(shortestAngleDiff(a, sweepAngle));
          if (dSweep < 0.22) {
            highlight = Math.max(highlight, (1 - dSweep / 0.22) * 0.85);
          }
        }

        const rInner = baseR * 0.92;
        const rOuter = rInner + len;

        ctx.strokeStyle =
          highlight > 0.15
            ? `rgba(232, 201, 161, ${Math.min(1, 0.35 + highlight * 0.65)})`
            : `rgba(248, 246, 242, ${alpha})`;
        ctx.lineWidth = isMajor || highlight > 0.45 ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
        ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
        ctx.stroke();
      }

      // Razor-sharp chronograph needle
      const handAngle = pointer.active ? pointer.smoothAngle : sweepAngle;
      ctx.strokeStyle = '#e8c9a1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(handAngle) * 26, cy - Math.sin(handAngle) * 26);
      ctx.lineTo(cx + Math.cos(handAngle) * (baseR * 0.9), cy + Math.sin(handAngle) * (baseR * 0.9));
      ctx.stroke();

      // Jewel pivot center
      ctx.fillStyle = '#0b0c10';
      ctx.strokeStyle = '#e8c9a1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Center delicate micro-telemetry
      const degVal = (((handAngle * 180) / Math.PI + 450) % 360).toFixed(1).padStart(5, '0');
      if (frame % 6 === 0 && readoutRef.current) {
        readoutRef.current.textContent = `${degVal}° · ${m === 'chrono' ? '4.0 Hz BEAT' : '60.0 FPS'}`;
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <section
      id="aura-clockwork"
      className="relative w-full bg-[#0b0c10] py-24 md:py-32 px-6 md:px-12 border-t border-white/[0.08]"
    >
      <div className="max-w-[1320px] mx-auto space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#e8c9a1]">
              02 // 1PX SWISS CHRONOGRAPH ENGINE
            </div>
            <h2 className="font-editorial text-4xl md:text-6xl font-normal leading-[1.02] text-[#faf8f4]">
              Runs like <span className="italic text-[#e8c9a1]">clockwork.</span>
            </h2>
            <p className="text-sm text-white/55 leading-relaxed">
              Inspired by Anime.js v4’s horological precision—180 sub-pixel ticks, spring-damped
              escapement steps, and real-time pointer crown resonance.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 p-1.5 rounded-full bg-white/[0.04] border border-white/10">
            {DIAL_MODES.map((dm) => {
              const Icon = dm.icon;
              const active = mode === dm.id;
              return (
                <button
                  key={dm.id}
                  onClick={() => {
                    soundEngine.tick(700);
                    setMode(dm.id);
                  }}
                  className={`relative px-4 py-2 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active ? 'text-[#0a0a0c]' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="clockwork-mode-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#faf8f4]"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">{dm.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimal Watchmaker Canvas Stage */}
        <div className="relative h-[480px] md:h-[560px] rounded-[28px] bg-[#0e0f14] border border-white/[0.08] overflow-hidden flex items-center justify-center">
          <canvas ref={canvasRef} data-cursor="CALIBRATE" className="w-full h-full block" />

          <div className="pointer-events-none absolute top-6 left-7 font-mono-tech text-[11px] tracking-[0.2em] text-white/45">
            CALIBRE AU-02 · SUB-PIXEL VECTOR
          </div>
          <div
            ref={readoutRef}
            className="pointer-events-none absolute top-6 right-7 font-mono-tech text-[11px] tracking-[0.2em] text-[#e8c9a1] tabular-nums"
          >
            000.0° · 4.0 Hz BEAT
          </div>
          <div className="pointer-events-none absolute bottom-6 inset-x-7 flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/38">
            <span>ORBIT CURSOR AROUND DIAL TO RESONATE TICKS</span>
            <span>SPRING DAMPING 0.84</span>
          </div>
        </div>
      </div>
    </section>
  );
}
