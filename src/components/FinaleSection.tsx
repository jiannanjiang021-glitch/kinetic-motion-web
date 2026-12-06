import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUp, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';

interface FinaleSectionProps {
  onBackToTop: () => void;
}

export function FinaleSection({ onBackToTop }: FinaleSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chargingRef = useRef(false);
  const chargeLevelRef = useRef(0);
  const explodeRef = useRef<(() => void) | null>(null);

  const [chargePct, setChargePct] = useState(0);
  const [ignited, setIgnited] = useState(0);
  const [holding, setHolding] = useState(false);

  const bx = useMotionValue(0);
  const by = useMotionValue(0);
  const sbx = useSpring(bx, { stiffness: 160, damping: 14 });
  const sby = useSpring(by, { stiffness: 160, damping: 14 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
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

    interface Star {
      x: number;
      y: number;
      z: number;
      angle: number;
      dist: number;
      isAccent: boolean;
    }

    const stars: Star[] = Array.from({ length: 260 }, (_, idx) => {
      const x = (Math.random() - 0.5) * width * 1.4;
      const y = (Math.random() - 0.5) * height * 1.4;
      return {
        x,
        y,
        z: Math.random() * 640 + 60,
        angle: Math.atan2(y, x),
        dist: Math.hypot(x, y),
        isAccent: idx % 3 === 0,
      };
    });

    interface RingWave {
      r: number;
      alpha: number;
    }
    const shockwaves: RingWave[] = [];

    const mouse = { x: 0, y: 0 };
    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      mouse.y = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    let warpSpeed = 1.8;
    let flashAlpha = 0;

    explodeRef.current = () => {
      const power = Math.max(0.45, chargeLevelRef.current);
      warpSpeed = 18 + power * 28;
      flashAlpha = 0.25 + power * 0.45;
      shockwaves.push({ r: 28, alpha: 1.0 }, { r: 8, alpha: 0.75 });
      soundEngine.pulse();
      setIgnited((n) => n + 1);
      chargeLevelRef.current = 0;
      setChargePct(0);
    };

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(canvas, (v) => {
      isVisible = v;
    });
    let frameCount = 0;

    const render = () => {
      raf = requestAnimationFrame(render);
      if (!isVisible) return;
      frameCount++;
      if (chargingRef.current) {
        chargeLevelRef.current = Math.min(1, chargeLevelRef.current + 0.018);
        if (frameCount % 3 === 0) {
          setChargePct(Math.round(chargeLevelRef.current * 100));
        }
        if (frameCount % 6 === 0) {
          soundEngine.tick(260 + chargeLevelRef.current * 720, 0.03, 0.035);
        }
        if (chargeLevelRef.current >= 1) {
          chargingRef.current = false;
          setHolding(false);
          explodeRef.current?.();
        }
      } else if (chargeLevelRef.current > 0) {
        chargeLevelRef.current = Math.max(0, chargeLevelRef.current - 0.04);
        if (frameCount % 3 === 0) {
          setChargePct(Math.round(chargeLevelRef.current * 100));
        }
      }

      const charge = chargeLevelRef.current;
      warpSpeed += (1.8 - warpSpeed) * 0.045;
      flashAlpha *= 0.88;

      ctx.fillStyle = charge > 0.05 ? 'rgba(6, 7, 10, 0.20)' : 'rgba(6, 7, 10, 0.28)';
      ctx.fillRect(0, 0, width, height);

      const jitterX = charge > 0.1 ? (Math.random() - 0.5) * charge * 8 : 0;
      const jitterY = charge > 0.1 ? (Math.random() - 0.5) * charge * 8 : 0;
      const cx = width * 0.5 + mouse.x * 50 + jitterX;
      const cy = height * 0.5 + mouse.y * 42 + jitterY;

      // Singularity black hole accretion halo when charging
      if (charge > 0.02) {
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120 + charge * 220);
        grad.addColorStop(0, `rgba(43, 75, 255, ${charge * 0.45})`);
        grad.addColorStop(0.45, `rgba(140, 175, 255, ${charge * 0.18})`);
        grad.addColorStop(1, 'rgba(6, 7, 10, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 120 + charge * 220, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const s of stars) {
        if (charge > 0.05) {
          // Spiral collapse into singularity!
          s.angle += 0.03 + charge * 0.11;
          s.dist = Math.max(24, s.dist * (1 - 0.015 - charge * 0.03));
          const prevX = cx + Math.cos(s.angle - 0.12) * (s.dist + 16);
          const prevY = cy + Math.sin(s.angle - 0.12) * (s.dist + 16);
          const nx = cx + Math.cos(s.angle) * s.dist;
          const ny = cy + Math.sin(s.angle) * s.dist;
          s.x = nx - cx;
          s.y = ny - cy;
          ctx.strokeStyle = s.isAccent ? 'rgba(43, 75, 255, 0.92)' : 'rgba(243, 242, 238, 0.85)';
          ctx.lineWidth = 1.2 + charge * 1.4;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          if (s.dist <= 28) {
            s.dist = Math.max(width, height) * 0.72;
          }
          continue;
        }

        const prevZ = s.z;
        s.z -= warpSpeed;
        if (s.z <= 8) {
          s.x = (Math.random() - 0.5) * width * 1.4;
          s.y = (Math.random() - 0.5) * height * 1.4;
          s.z = 660;
          s.angle = Math.atan2(s.y, s.x);
          s.dist = Math.hypot(s.x, s.y);
          continue;
        }
        const k = 320 / s.z;
        const pk = 320 / prevZ;
        const x = cx + s.x * k;
        const y = cy + s.y * k;
        const px = cx + s.x * pk;
        const py = cy + s.y * pk;

        if (x < -40 || x > width + 40 || y < -40 || y > height + 40) continue;
        const alpha = Math.min(1, (1 - s.z / 680) * 1.25);

        ctx.strokeStyle = s.isAccent
          ? `rgba(43, 75, 255, ${alpha * 0.9})`
          : `rgba(243, 242, 238, ${alpha * 0.78})`;
        ctx.lineWidth = Math.max(0.9, (1 - s.z / 680) * 2.4);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      // Expanding Supernova Shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 22;
        sw.alpha *= 0.92;
        if (sw.alpha < 0.02) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(255, 255, 255, ${sw.alpha})`;
        ctx.lineWidth = 3 * sw.alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(220, 232, 255, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  const handleMagneticMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    bx.set((e.clientX - (r.left + r.width / 2)) * 0.36);
    by.set((e.clientY - (r.top + r.height / 2)) * 0.36);
  };

  const startCharge = () => {
    chargingRef.current = true;
    setHolding(true);
  };

  const releaseCharge = () => {
    if (!chargingRef.current) return;
    chargingRef.current = false;
    setHolding(false);
    explodeRef.current?.();
  };

  const circumference = 2 * Math.PI * 98;
  const dashOffset = circumference * (1 - chargePct / 100);

  return (
    <section
      id="finale"
      className="relative min-h-[94vh] w-full bg-[#06070a] overflow-hidden flex flex-col justify-between px-6 md:px-10 py-20 border-t hairline"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.22em] text-white/50">
        <span>ACT 05 // SINGULARITY SUPERNOVA FINALE</span>
        <span>SUPERNOVAS: {String(ignited).padStart(2, '0')}</span>
      </div>

      <div className="relative z-10 my-auto py-16 flex flex-col items-center text-center space-y-10">
        <div className="space-y-3 max-w-4xl">
          <div className="font-mono-tech text-xs uppercase tracking-[0.26em] text-[var(--accent-primary)]">
            HOLD BUTTON TO COLLAPSE SINGULARITY · RELEASE TO DETONATE
          </div>
          <h2 className="font-display text-[clamp(2.8rem,8.5vw,7.4rem)] font-extrabold leading-[0.9] tracking-[-0.04em] text-white">
            STOP THE <span className="font-editorial italic font-normal text-white/85">Scroll.</span>
          </h2>
        </div>

        {/* Hold-to-Charge Singularity Magnetic Orb */}
        <motion.button
          style={{ x: sbx, y: sby }}
          animate={holding ? { scale: 0.92 } : { scale: 1 }}
          onMouseMove={handleMagneticMove}
          onMouseLeave={() => {
            bx.set(0);
            by.set(0);
            if (chargingRef.current) releaseCharge();
          }}
          onMouseDown={startCharge}
          onMouseUp={releaseCharge}
          onTouchStart={startCharge}
          onTouchEnd={releaseCharge}
          data-cursor={holding ? `${chargePct}%` : 'HOLD'}
          className="group relative w-48 h-48 md:w-56 md:h-56 rounded-full border border-white/20 bg-white/[0.04] backdrop-blur-xl flex flex-col items-center justify-center gap-2 overflow-hidden select-none"
        >
          {/* SVG Charge Progress Ring */}
          <svg className="pointer-events-none absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 208 208">
            <circle
              cx="104"
              cy="104"
              r="98"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="2.5"
            />
            <circle
              cx="104"
              cy="104"
              r="98"
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 60ms linear' }}
            />
          </svg>

          <span className="absolute inset-0 bg-[var(--accent-primary)] translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full opacity-90" />
          <Sparkles className="relative z-10 w-5 h-5 text-white transition-transform duration-300 group-hover:scale-125" />
          <span className="relative z-10 font-display text-sm font-bold tracking-[0.16em] uppercase text-white">
            {holding ? `CHARGING ${chargePct}%` : 'HOLD TO DETONATE'}
          </span>
          <span className="relative z-10 font-mono-tech text-[10px] tracking-[0.18em] text-white/70 group-hover:text-white/95">
            SINGULARITY ENGINE
          </span>
        </motion.button>
      </div>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t hairline pt-6 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-white/50">
        <span>KINETIC // ATELIER · PURE REALTIME MOTION SHOWCASE</span>
        <button
          onClick={() => {
            soundEngine.tick(760);
            onBackToTop();
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-full glass-panel text-white hover:bg-white hover:text-black transition-colors"
        >
          <span>BACK TO TOP</span>
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
      </footer>
    </section>
  );
}
