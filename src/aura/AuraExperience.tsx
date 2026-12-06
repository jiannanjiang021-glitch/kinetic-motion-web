import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Volume2, VolumeX } from 'lucide-react';
import { AuraHero } from './AuraHero';
import { AuraLanyard3D } from './AuraLanyard3D';
import { AuraClockworkDial } from './AuraClockworkDial';
import { AuraGlobe3D } from './AuraGlobe3D';
import { AuraTicketsAndFooter } from './AuraTicketsAndFooter';
import { soundEngine } from '../utils/sound';

gsap.registerPlugin(ScrollTrigger);

interface AuraExperienceProps {
  onSwitchRoute: (target: 'lab' | 'coke' | 'aura' | 'cinema') => void;
}

// Ultra-soft champagne mist splash cursor (React Bits Splash Cursor reimagined for quiet luxury)
function AuraMistCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    interface Puff {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      warm: boolean;
    }
    const puffs: Puff[] = [];
    let lx = w * 0.5;
    let ly = h * 0.5;

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      const spd = Math.hypot(dx, dy);
      lx = e.clientX;
      ly = e.clientY;
      if (spd < 1.5) return;
      puffs.push({
        x: e.clientX,
        y: e.clientY,
        vx: dx * 0.08,
        vy: dy * 0.08,
        r: Math.min(82, 28 + spd * 0.7),
        life: 1,
        warm: Math.random() > 0.35,
      });
      if (puffs.length > 55) puffs.splice(0, puffs.length - 55);
    };

    window.addEventListener('mousemove', onMove, { passive: true });

    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.r += 0.9;
        p.life -= 0.022;
        if (p.life <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        if (p.warm) {
          g.addColorStop(0, `rgba(232, 201, 161, ${p.life * 0.14})`);
          g.addColorStop(1, 'rgba(232, 201, 161, 0)');
        } else {
          g.addColorStop(0, `rgba(186, 214, 255, ${p.life * 0.11})`);
          g.addColorStop(1, 'rgba(186, 214, 255, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-[55] pointer-events-none" aria-hidden="true" />;
}

export function AuraExperience({ onSwitchRoute }: AuraExperienceProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    document.title = 'AURA // Studio — Quiet Luxury Motion Edition 02';
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.3,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', () => ScrollTrigger.update());
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const jumpTo = (id: string) => {
    ScrollTrigger.refresh();
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.2, force: true });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    soundEngine.enabled = next;
    setSoundOn(next);
    if (next) soundEngine.tick(760);
  };

  return (
    <div className="relative min-h-screen bg-[#0a0a0c] text-[#faf8f4]">
      <AuraMistCursor />

      {/* Ultra-slim floating glass pill navbar (MotionSites editorial style) */}
      <header className="fixed top-5 inset-x-0 z-[60] px-5 md:px-10 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-full max-w-[1160px] flex items-center justify-between px-4 py-2 rounded-full bg-[#0e0f13]/65 backdrop-blur-2xl border border-white/[0.12] shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <button
            onClick={() => jumpTo('aura-hero')}
            className="flex items-center gap-2.5 pl-1.5 text-[#faf8f4]"
          >
            <span className="w-2 h-2 rounded-full bg-[#e8c9a1]" />
            <span className="font-editorial italic text-xl leading-none">Aura</span>
          </button>

          <nav className="hidden md:flex items-center gap-1 text-xs text-white/65">
            {[
              { id: 'aura-lanyard', label: '3D Pass' },
              { id: 'aura-clockwork', label: 'Clockwork' },
              { id: 'aura-globe', label: '3D Globe' },
              { id: 'aura-tickets', label: 'Artifacts' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  soundEngine.tick(680);
                  jumpTo(item.id);
                }}
                className="px-3.5 py-1.5 rounded-full whitespace-nowrap hover:text-white hover:bg-white/[0.07] transition-colors"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleSound}
              title="Toggle subtle micro-SFX"
              className="p-2 rounded-full text-white/65 hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => onSwitchRoute('cinema')}
              className="hidden sm:inline-flex px-3 py-1.5 rounded-full text-[11px] font-mono-tech text-[#e8c9a1] hover:bg-white/[0.08] transition-colors whitespace-nowrap"
            >
              CINEMA
            </button>
            <button
              onClick={() => onSwitchRoute('lab')}
              className="hidden sm:inline-flex px-3 py-1.5 rounded-full text-[11px] font-mono-tech text-white/65 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap"
            >
              LAB 01
            </button>
            <button
              onClick={() => onSwitchRoute('coke')}
              className="px-3.5 py-1.5 rounded-full bg-[#faf8f4] text-[#0a0a0c] text-[11px] font-medium hover:bg-[#e8c9a1] transition-colors whitespace-nowrap"
            >
              Coca·Cola 3D
            </button>
          </div>
        </div>
      </header>

      <main>
        <AuraHero
          onExplore={() => jumpTo('aura-clockwork')}
          onJumpLanyard={() => jumpTo('aura-lanyard')}
        />
        <AuraLanyard3D />
        <AuraClockworkDial />
        <AuraGlobe3D />
        <AuraTicketsAndFooter onBackToTop={() => jumpTo('aura-hero')} />
      </main>
    </div>
  );
}
