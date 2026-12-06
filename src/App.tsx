import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { DirectorHud, type ThemePreset } from './components/DirectorHud';
import { Hero3DStage } from './components/Hero3DStage';
import { ShaderArena } from './components/ShaderArena';
import { HorizontalGallery } from './components/HorizontalGallery';
import { InteractiveSandbox } from './components/InteractiveSandbox';
import { FinaleSection } from './components/FinaleSection';
import { CokeExperience } from './coke/CokeExperience';
import { AuraExperience } from './aura/AuraExperience';
import { ScrollCinemaPage } from './cinema/ScrollCinemaPage';

gsap.registerPlugin(ScrollTrigger);

export type ExperienceRoute = 'lab' | 'coke' | 'aura' | 'cinema';

function getInitialRoute(): ExperienceRoute {
  if (typeof window === 'undefined') return 'lab';
  const p = window.location.pathname.toLowerCase();
  const q = new URLSearchParams(window.location.search).get('demo');
  if (p.includes('cinema') || p.includes('sequence') || q === 'cinema') return 'cinema';
  if (p.includes('aura') || p.includes('edition2') || q === 'aura') return 'aura';
  if (p.includes('coca-cola') || p.includes('coke') || q === 'coke') return 'coke';
  return 'lab';
}

function KineticLabExperience({ onSwitchRoute }: { onSwitchRoute: (r: ExperienceRoute) => void }) {
  const [theme, setTheme] = useState<ThemePreset>('obsidian');
  const [ghostTrail, setGhostTrail] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    document.title = 'KINETIC // ATELIER — Realtime 3D & Shader Motion Lab';
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (e: { progress: number }) => {
      ScrollTrigger.update();
      setScrollProgress(e.progress || 0);
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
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

  return (
    <div className="relative min-h-screen bg-[#06070a] text-[#f3f2ee]">
      <Preloader onComplete={() => ScrollTrigger.refresh()} />
      <CustomCursor ghostTrail={ghostTrail} theme={theme} />
      <DirectorHud
        theme={theme}
        setTheme={setTheme}
        ghostTrail={ghostTrail}
        setGhostTrail={setGhostTrail}
        scrollProgress={scrollProgress}
        onJumpTo={jumpTo}
        onSwitchToCoke={() => onSwitchRoute('coke')}
        onSwitchToAura={() => onSwitchRoute('aura')}
      />

      <main>
        <Hero3DStage theme={theme} onExplore={() => jumpTo('shaders')} />
        <ShaderArena theme={theme} />
        <HorizontalGallery />
        <InteractiveSandbox />
        <FinaleSection onBackToTop={() => jumpTo('hero')} />
      </main>
    </div>
  );
}

export function App() {
  const [route, setRoute] = useState<ExperienceRoute>(getInitialRoute);

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const switchRoute = (next: ExperienceRoute) => {
    ScrollTrigger.getAll().forEach((st) => st.kill());
    window.scrollTo(0, 0);
    const targetUrl =
      next === 'cinema'
        ? '/cinema'
        : next === 'aura'
          ? '/aura'
          : next === 'coke'
            ? '/coca-cola'
            : '/';
    window.history.pushState({}, '', targetUrl);
    setRoute(next);
  };

  if (route === 'cinema') {
    return <ScrollCinemaPage onSwitchRoute={switchRoute} />;
  }

  if (route === 'aura') {
    return <AuraExperience onSwitchRoute={switchRoute} />;
  }

  if (route === 'coke') {
    return <CokeExperience onSwitchToLab={() => switchRoute('aura')} />;
  }

  return <KineticLabExperience onSwitchRoute={switchRoute} />;
}

export default App;
