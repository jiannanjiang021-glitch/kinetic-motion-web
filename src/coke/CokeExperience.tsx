import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, ArrowLeftRight } from 'lucide-react';
import { CustomCursor } from '../components/CustomCursor';
import { CokeHero3D } from './CokeHero3D';
import { CokeExplodedView } from './CokeExplodedView';
import { CokeFluidAndPosterLab } from './CokeFluidAndPosterLab';
import { CokeFinalePop } from './CokeFinalePop';
import { FLAVOR_SPECS, type CokeFlavor } from './cokeTextures';
import { cokeSound } from './cokeSound';

gsap.registerPlugin(ScrollTrigger);

interface CokeExperienceProps {
  onSwitchToLab: () => void;
}

export function CokeExperience({ onSwitchToLab }: CokeExperienceProps) {
  const [flavor, setFlavor] = useState<CokeFlavor>('classic');
  const [soundOn, setSoundOn] = useState(true);
  const [preloaderOpen, setPreloaderOpen] = useState(true);
  const lenisRef = useRef<Lenis | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.title = 'COCA·COLA // 3.5°C Realtime 3D Experience';
    const timer = window.setTimeout(() => {
      setPreloaderOpen(false);
      ScrollTrigger.refresh();
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (e: { progress: number }) => {
      ScrollTrigger.update();
      if (barRef.current) {
        barRef.current.style.width = `${Math.round((e.progress || 0) * 100)}%`;
      }
    });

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
      lenisRef.current.scrollTo(el, { duration: 1.15, force: true });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    cokeSound.enabled = next;
    setSoundOn(next);
    if (next) cokeSound.iceClink(1);
  };

  const spec = FLAVOR_SPECS[flavor];

  return (
    <div className="relative min-h-screen bg-[#090506] text-[#f5f3ef]">
      {/* Quick Can-Pop Shutter Preloader */}
      <AnimatePresence>
        {preloaderOpen && (
          <motion.div
            onClick={() => {
              cokeSound.popAndFizz();
              setPreloaderOpen(false);
            }}
            className="fixed inset-0 z-[100] bg-[#090506] flex flex-col items-center justify-center gap-5 cursor-pointer"
            initial={{ opacity: 1 }}
            exit={{ y: '-100%', transition: { duration: 0.65, ease: [0.76, 0, 0.24, 1] } }}
          >
            <div className="w-24 h-24 rounded-full border-2 border-white/25 flex items-center justify-center relative">
              <span
                className="w-16 h-16 rounded-full animate-ping opacity-35 absolute"
                style={{ backgroundColor: spec.accentHex }}
              />
              <span className="font-editorial italic text-2xl text-white">3.5°C</span>
            </div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.26em] text-white/60">
              CHILLING REALTIME 3D ALUMINUM CAN...
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CustomCursor ghostTrail={true} theme={flavor === 'y3000' ? 'chrome' : 'obsidian'} />

      {/* Top Crimson Laser Scroll Bar */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[65] bg-white/[0.06] pointer-events-none">
        <div
          ref={barRef}
          className="h-full"
          style={{
            width: '0%',
            backgroundColor: spec.accentHex,
            boxShadow: `0 0 12px ${spec.accentHex}`,
          }}
        />
      </div>

      {/* Floating Editorial Navbar */}
      <header className="fixed top-4 left-0 right-0 z-[60] px-5 md:px-8 flex items-center justify-between pointer-events-none">
        <button
          onClick={() => jumpTo('coke-hero')}
          className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-full glass-panel hover:border-white/30 transition-colors"
        >
          <span
            className="w-2.5 h-2.5 rounded-full animate-pulse"
            style={{ backgroundColor: spec.accentHex }}
          />
          <span className="font-editorial italic text-lg leading-none text-white">Coca·Cola</span>
          <span className="font-mono-tech text-[10px] tracking-[0.18em] text-white/45">3.5°C</span>
        </button>

        <nav className="hidden lg:flex pointer-events-auto items-center gap-1 px-2 py-1.5 rounded-full glass-panel font-mono-tech text-[11px] uppercase tracking-[0.14em] text-white/70">
          {[
            { id: 'coke-hero', label: '01 Chilled 3D' },
            { id: 'coke-anatomy', label: '02 Explode View' },
            { id: 'coke-fluid', label: '03 Fizz Fluid' },
            { id: 'coke-posters', label: '04 Optical 2K' },
            { id: 'coke-finale', label: '05 Shake & Pop' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                cokeSound.iceClink(0);
                jumpTo(item.id);
              }}
              className="px-3.5 py-1.5 rounded-full whitespace-nowrap hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={toggleSound}
            title="Toggle Can Pop / Ice Clink SFX"
            className="p-2.5 rounded-full glass-panel text-white/80 hover:text-white transition-colors"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onSwitchToLab}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full glass-panel font-mono-tech text-[10px] uppercase tracking-[0.14em] text-white/80 hover:bg-white hover:text-black transition-colors"
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span className="hidden sm:inline">KINETIC LAB</span>
          </button>
        </div>
      </header>

      <main>
        <CokeHero3D flavor={flavor} setFlavor={setFlavor} onExplore={() => jumpTo('coke-anatomy')} />
        <CokeExplodedView flavor={flavor} />
        <CokeFluidAndPosterLab flavor={flavor} />
        <CokeFinalePop flavor={flavor} onBackToTop={() => jumpTo('coke-hero')} />
      </main>
    </div>
  );
}
