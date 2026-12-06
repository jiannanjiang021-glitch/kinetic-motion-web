import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/sound';

interface CustomCursorProps {
  ghostTrail: boolean;
  theme: 'obsidian' | 'chrome' | 'acid';
}

interface TrailPoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  length: number;
}

const THEME_RGB: Record<CustomCursorProps['theme'], [number, number, number]> = {
  obsidian: [43, 75, 255],
  chrome: [220, 226, 240],
  acid: [200, 255, 46],
};

export function CustomCursor({ ghostTrail, theme }: CustomCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [cursorLabel, setCursorLabel] = useState<string>('');
  const [isPointerHover, setIsPointerHover] = useState(false);

  const ghostRef = useRef(ghostTrail);
  ghostRef.current = ghostTrail;
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    document.documentElement.classList.add('has-custom-cursor');

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const mouse = { x: width * 0.5, y: height * 0.5, lastX: width * 0.5, lastY: height * 0.5 };
    const ring = { x: width * 0.5, y: height * 0.5 };
    const trails: TrailPoint[] = [];
    const sparks: Spark[] = [];

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      const dx = mouse.x - mouse.lastX;
      const dy = mouse.y - mouse.lastY;
      const speed = Math.hypot(dx, dy);

      if (ghostRef.current && speed > 1.2) {
        const steps = Math.min(4, Math.ceil(speed / 10));
        for (let i = 0; i < steps; i++) {
          const ratio = i / steps;
          trails.push({
            x: mouse.lastX + dx * ratio + (Math.random() - 0.5) * 4,
            y: mouse.lastY + dy * ratio + (Math.random() - 0.5) * 4,
            vx: dx * 0.08 + (Math.random() - 0.5) * 0.6,
            vy: dy * 0.08 + (Math.random() - 0.5) * 0.6,
            life: 1,
            size: Math.min(44, 16 + speed * 0.55),
          });
        }
        if (trails.length > 90) trails.splice(0, trails.length - 90);
      }

      mouse.lastX = mouse.x;
      mouse.lastY = mouse.y;

      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest<HTMLElement>('[data-cursor]');
      if (cursorEl) {
        setCursorLabel(cursorEl.dataset.cursor || '');
        setIsPointerHover(true);
      } else {
        const interactive = target?.closest('button, a, input, [role="button"]');
        setCursorLabel('');
        setIsPointerHover(Boolean(interactive));
      }
    };

    const onDown = (e: MouseEvent) => {
      soundEngine.tick(520, 0.04, 0.045);
      const count = 12;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const velocity = 2.4 + Math.random() * 4.2;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: 1,
          length: 7 + Math.random() * 9,
        });
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const [r, g, b] = THEME_RGB[themeRef.current];

      // Ghost fluid smoke trail
      if (trails.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = trails.length - 1; i >= 0; i--) {
          const p = trails[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.life -= 0.026;
          p.size += 0.55;
          if (p.life <= 0) {
            trails.splice(i, 1);
            continue;
          }
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${p.life * 0.26})`);
          grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${p.life * 0.09})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Click sparks
      if (sparks.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          const prevX = s.x;
          const prevY = s.y;
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.91;
          s.vy *= 0.91;
          s.life -= 0.045;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = `rgba(255, 255, 255, ${s.life * 0.85})`;
          ctx.lineWidth = 1.6 * s.life;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(s.x + s.vx * 1.4, s.y + s.vy * 1.4);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Spring-lagged cursor ring
      ring.x += (mouse.x - ring.x) * 0.16;
      ring.y += (mouse.y - ring.y) * 0.16;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) translate(-50%, -50%)`;
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-[70] pointer-events-none"
        aria-hidden="true"
      />
      {/* Smart ring */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 z-[80] pointer-events-none rounded-full transition-[width,height,background-color,border-color] duration-200 flex items-center justify-center mix-blend-difference ${
          cursorLabel
            ? 'w-[78px] h-[78px] bg-white text-black border border-white'
            : isPointerHover
              ? 'w-12 h-12 bg-white/15 border border-white/80'
              : 'w-9 h-9 bg-transparent border border-white/50'
        }`}
        aria-hidden="true"
      >
        {cursorLabel && (
          <span className="font-mono-tech text-[10px] font-semibold tracking-[0.14em] uppercase text-black">
            {cursorLabel}
          </span>
        )}
      </div>
      {/* Precision center dot */}
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 z-[81] pointer-events-none w-1.5 h-1.5 rounded-full bg-white mix-blend-difference transition-opacity duration-150 ${
          cursorLabel ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      />
    </>
  );
}
