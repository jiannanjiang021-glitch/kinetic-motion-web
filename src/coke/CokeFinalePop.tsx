import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUp, Flame } from 'lucide-react';
import { FLAVOR_SPECS, type CokeFlavor } from './cokeTextures';
import { cokeSound } from './cokeSound';
import { observeVisibility } from '../utils/visibility';

interface CokeFinalePopProps {
  flavor: CokeFlavor;
  onBackToTop: () => void;
}

export function CokeFinalePop({ flavor, onBackToTop }: CokeFinalePopProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chargingRef = useRef(false);
  const pressureRef = useRef(0);
  const popFnRef = useRef<(() => void) | null>(null);

  const [pressurePct, setPressurePct] = useState(0);
  const [holding, setHolding] = useState(false);
  const [popCount, setPopCount] = useState(0);

  const bx = useMotionValue(0);
  const by = useMotionValue(0);
  const sbx = useSpring(bx, { stiffness: 180, damping: 14 });
  const sby = useSpring(by, { stiffness: 180, damping: 14 });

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

    interface Droplet {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      color: string;
      isFoam: boolean;
    }

    const droplets: Droplet[] = [];
    const bgBubbles = Array.from({ length: 120 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(0.8 + Math.random() * 2.2),
      r: 1.4 + Math.random() * 4,
    }));

    let flash = 0;

    popFnRef.current = () => {
      const p = Math.max(0.45, pressureRef.current);
      cokeSound.supernovaPop();
      flash = 0.28 + p * 0.4;
      setPopCount((c) => c + 1);
      const colors = ['#e61a27', '#ff7b1a', '#fbbf24', '#fff7ed', '#ffffff'];
      const count = Math.round(140 + p * 180);
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
        const speed = (6 + Math.random() * 19) * (0.65 + p * 0.8);
        droplets.push({
          x: width * 0.5 + (Math.random() - 0.5) * 40,
          y: height * 0.54 + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4,
          r: 2.5 + Math.random() * 9,
          life: 1,
          color: colors[Math.floor(Math.random() * colors.length)],
          isFoam: Math.random() > 0.45,
        });
      }
      pressureRef.current = 0;
      setPressurePct(0);
    };

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(canvas, (v) => {
      isVisible = v;
    });
    let frame = 0;
    const render = () => {
      raf = requestAnimationFrame(render);
      if (!isVisible) return;
      frame++;
      if (chargingRef.current) {
        pressureRef.current = Math.min(1, pressureRef.current + 0.02);
        if (frame % 3 === 0) setPressurePct(Math.round(pressureRef.current * 100));
        if (frame % 5 === 0) cokeSound.shakeTick(pressureRef.current);
        if (pressureRef.current >= 1) {
          chargingRef.current = false;
          setHolding(false);
          popFnRef.current?.();
        }
      } else if (pressureRef.current > 0) {
        pressureRef.current = Math.max(0, pressureRef.current - 0.04);
        if (frame % 3 === 0) setPressurePct(Math.round(pressureRef.current * 100));
      }

      const pr = pressureRef.current;
      flash *= 0.88;

      ctx.fillStyle = 'rgba(9, 5, 6, 0.24)';
      ctx.fillRect(0, 0, width, height);

      // Rising ambient carbonation (boils faster as you shake!)
      const mult = 1 + pr * 7;
      for (const b of bgBubbles) {
        b.y += b.vy * mult;
        b.x += (Math.random() - 0.5) * pr * 5;
        if (b.y < -12) {
          b.y = height + 12;
          b.x = Math.random() * width;
        }
        ctx.strokeStyle = `rgba(255, 212, 165, ${0.35 + pr * 0.5})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * (1 + pr * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Erupting foam & caramel fountain particles with gravity
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.34; // crisp gravity arc
        d.vx *= 0.985;
        d.life -= 0.014;
        if (d.life <= 0) {
          droplets.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = d.life;
        if (d.isFoam) {
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * d.life, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      if (flash > 0.01) {
        ctx.fillStyle = `rgba(255, 232, 210, ${flash})`;
        ctx.fillRect(0, 0, width, height);
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const spec = FLAVOR_SPECS[flavor];
  const circumference = 2 * Math.PI * 98;
  const dashOffset = circumference * (1 - pressurePct / 100);

  const startShake = () => {
    chargingRef.current = true;
    setHolding(true);
  };
  const releaseShake = () => {
    if (!chargingRef.current) return;
    chargingRef.current = false;
    setHolding(false);
    popFnRef.current?.();
  };

  return (
    <section
      id="coke-finale"
      className="relative min-h-[92vh] w-full bg-[#090506] overflow-hidden flex flex-col justify-between px-6 md:px-10 py-20 border-t hairline"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.22em] text-white/55">
        <span>ACT 05 // SHAKE &amp; POP PRESSURE FINALE</span>
        <span>CANS POPPED: {String(popCount).padStart(2, '0')}</span>
      </div>

      <div className="relative z-10 my-auto py-14 flex flex-col items-center text-center space-y-10">
        <div className="space-y-3 max-w-4xl">
          <div className="font-mono-tech text-xs uppercase tracking-[0.26em]" style={{ color: spec.accentHex }}>
            HOLD BOTTLE CAP TO BUILD 90 PSI PRESSURE · RELEASE TO POP
          </div>
          <h2 className="font-display text-[clamp(2.8rem,8.5vw,7.4rem)] font-extrabold leading-[0.88] tracking-[-0.04em] text-white">
            OPEN <span className="font-editorial italic font-normal" style={{ color: spec.accentHex }}>Happiness.</span>
          </h2>
        </div>

        {/* Bottle-cap magnetic pressure orb */}
        <motion.button
          style={{ x: sbx, y: sby }}
          animate={
            holding
              ? { scale: 0.94, rotate: [-3, 3, -3, 3, 0] }
              : { scale: 1, rotate: 0 }
          }
          transition={holding ? { repeat: Infinity, duration: 0.14 } : { duration: 0.2 }}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            bx.set((e.clientX - (r.left + r.width / 2)) * 0.35);
            by.set((e.clientY - (r.top + r.height / 2)) * 0.35);
          }}
          onMouseLeave={() => {
            bx.set(0);
            by.set(0);
            if (chargingRef.current) releaseShake();
          }}
          onMouseDown={startShake}
          onMouseUp={releaseShake}
          onTouchStart={startShake}
          onTouchEnd={releaseShake}
          data-cursor={holding ? `${pressurePct} PSI` : 'SHAKE'}
          className="group relative w-48 h-48 md:w-56 md:h-56 rounded-full border-2 border-dashed border-white/30 bg-[#1a090b]/80 backdrop-blur-xl flex flex-col items-center justify-center gap-2 overflow-hidden select-none shadow-[0_0_80px_rgba(230,26,39,0.28)]"
        >
          <svg className="pointer-events-none absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 208 208">
            <circle cx="104" cy="104" r="98" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
            <circle
              cx="104"
              cy="104"
              r="98"
              fill="none"
              stroke={spec.accentHex}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>

          <span
            className="absolute inset-0 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full opacity-95"
            style={{ backgroundColor: spec.accentHex }}
          />
          <Flame className="relative z-10 w-6 h-6 text-white" />
          <span className="relative z-10 font-display text-sm font-bold tracking-[0.16em] uppercase text-white">
            {holding ? `PRESSURE ${pressurePct}%` : 'HOLD TO SHAKE'}
          </span>
          <span className="relative z-10 font-mono-tech text-[10px] tracking-[0.18em] text-white/75">
            RELEASE TO POP
          </span>
        </motion.button>
      </div>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t hairline pt-6 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-white/50">
        <span>COCA·COLA // 3.5°C REALTIME 3D CONCEPT SHOWCASE</span>
        <button
          onClick={() => {
            cokeSound.iceClink(2);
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
