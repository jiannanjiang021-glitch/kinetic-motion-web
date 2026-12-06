import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 780;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Fast easeOutExpo curve
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 120);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[100] pointer-events-none flex flex-col justify-between"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, delay: 0.35 } }}
        >
          {/* 4-column architectural shutter */}
          <div className="absolute inset-0 grid grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <motion.div
                key={idx}
                className="bg-[#06070a] border-r border-white/[0.05] last:border-r-0 h-full"
                initial={{ y: '0%' }}
                exit={{
                  y: '-100%',
                  transition: {
                    duration: 0.65,
                    delay: idx * 0.055,
                    ease: [0.76, 0, 0.24, 1],
                  },
                }}
              />
            ))}
          </div>

          <motion.div
            className="relative z-10 flex items-center justify-between px-8 py-7 font-mono-tech text-[11px] uppercase tracking-[0.24em] text-white/50"
            exit={{ opacity: 0, y: -12, transition: { duration: 0.22 } }}
          >
            <span>KINETIC // ATELIER</span>
            <span>WEBGL2 + THREE.JS ENGINE</span>
          </motion.div>

          <motion.div
            className="relative z-10 px-8 pb-10 flex items-end justify-between"
            exit={{ opacity: 0, y: 20, transition: { duration: 0.25 } }}
          >
            <div className="space-y-2">
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-white/40">
                INITIALIZING REALTIME PHYSICS
              </div>
              <div className="w-56 h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="font-display text-[clamp(4rem,12vw,10rem)] font-bold leading-none tracking-tighter text-[#f3f2ee] tabular-nums">
              {String(progress).padStart(2, '0')}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
