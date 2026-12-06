import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';

gsap.registerPlugin(ScrollTrigger);

interface ArtWork {
  id: string;
  index: string;
  title: string;
  category: string;
  metric: string;
  description: string;
  kind: 'orbit' | 'topo' | 'moire' | 'attractor';
}

const WORKS: ArtWork[] = [
  {
    id: 'w1',
    index: '01',
    title: 'ORBITAL TELEMETRY',
    category: 'THREE.JS / GRAVITY',
    metric: '120HZ INTERPOLATION',
    description: 'Harmonic orbital rings responding to viewport inertia with razor-sharp Swiss drafting geometry.',
    kind: 'orbit',
  },
  {
    id: 'w2',
    index: '02',
    title: 'KINETIC TOPOLOGY',
    category: 'PROCEDURAL / FIELD',
    metric: 'REALTIME CONTOUR',
    description: 'Dynamic elevation ribbons driven by phase-shifted trigonometric displacement fields.',
    kind: 'topo',
  },
  {
    id: 'w3',
    index: '03',
    title: 'MONOLITH MOIRÉ',
    category: 'OPTICAL / INTERFERENCE',
    metric: 'SUB-PIXEL PHASE',
    description: 'High-contrast optical grating interference inspired by brutalist exhibition posters.',
    kind: 'moire',
  },
  {
    id: 'w4',
    index: '04',
    title: 'STRANGE ATTRACTOR',
    category: 'PARTICLE / FLOW',
    metric: '420 LIVE VECTORS',
    description: 'Dual-pole harmonic particle weave generating silk-like motion trails at zero frame drop.',
    kind: 'attractor',
  },
];

function GenerativeArtCanvas({ kind, hovered }: { kind: ArtWork['kind']; hovered: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverRef = useRef(hovered);
  hoverRef.current = hovered;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 560;
    let height = 380;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(200, canvas.clientWidth);
      height = Math.max(160, canvas.clientHeight);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(canvas, (v) => {
      isVisible = v;
    });
    let t = 0;
    let boost = 1;

    const render = () => {
      raf = requestAnimationFrame(render);
      if (!isVisible) return;
      boost += ((hoverRef.current ? 2.2 : 1) - boost) * 0.08;
      t += 0.016 * boost;

      ctx.fillStyle = '#090b10';
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;

      if (kind === 'orbit') {
        for (let i = 0; i < 16; i++) {
          const rx = 50 + i * 13;
          const ry = 22 + i * 6.5;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 0.25 + i * 0.14);
          ctx.strokeStyle = i % 4 === 0 ? 'rgba(43, 75, 255, 0.9)' : 'rgba(243, 242, 238, 0.26)';
          ctx.lineWidth = i % 4 === 0 ? 1.8 : 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const angle = t * (0.7 + i * 0.07) + i;
          ctx.fillStyle = i % 3 === 0 ? '#2b4bff' : '#f3f2ee';
          ctx.beginPath();
          ctx.arc(Math.cos(angle) * rx, Math.sin(angle) * ry, i % 4 === 0 ? 3.5 : 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (kind === 'topo') {
        const lines = 22;
        for (let l = 0; l < lines; l++) {
          const baseY = (height / (lines + 2)) * (l + 1.5);
          ctx.beginPath();
          for (let x = 0; x <= width; x += 8) {
            const nx = x / width;
            const wave =
              Math.sin(nx * 7.5 + t + l * 0.35) * 16 +
              Math.cos(nx * 14 - t * 1.4 + l * 0.2) * 7 * Math.sin(nx * Math.PI);
            const y = baseY + wave;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = l % 5 === 0 ? '#2b4bff' : 'rgba(243, 242, 238, 0.35)';
          ctx.lineWidth = l % 5 === 0 ? 2 : 1;
          ctx.stroke();
        }
      } else if (kind === 'moire') {
        const offsetX = Math.sin(t * 0.9) * 34;
        const offsetY = Math.cos(t * 0.7) * 22;
        for (let r = 14; r < width * 0.72; r += 10) {
          ctx.strokeStyle = 'rgba(243, 242, 238, 0.32)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx - offsetX, cy - offsetY, r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = r % 30 === 4 ? 'rgba(43, 75, 255, 0.85)' : 'rgba(243, 242, 238, 0.28)';
          ctx.beginPath();
          ctx.arc(cx + offsetX, cy + offsetY, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Dual attractor harmonic silk strands
        for (let i = 0; i < 64; i++) {
          const p = i / 64;
          const a1 = t * 0.75 + p * Math.PI * 2;
          const a2 = -t * 0.55 + p * Math.PI * 4;
          const x1 = cx + Math.cos(a1) * (width * 0.33);
          const y1 = cy + Math.sin(a1 * 1.5) * (height * 0.32);
          const x2 = cx + Math.cos(a2) * (width * 0.16);
          const y2 = cy + Math.sin(a2) * (height * 0.36);

          ctx.strokeStyle = i % 6 === 0 ? 'rgba(43, 75, 255, 0.85)' : 'rgba(243, 242, 238, 0.22)';
          ctx.lineWidth = i % 6 === 0 ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(cx, cy + Math.sin(t + i) * 30, x2, y2);
          ctx.stroke();
        }
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
    };
  }, [kind]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}

function GalleryCard({ work }: { work: ArtWork }) {
  const [hovered, setHovered] = useState(false);
  const [glare, setGlare] = useState({ x: 50, y: 50 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setGlare({ x, y });
  };

  return (
    <article
      onMouseEnter={() => {
        setHovered(true);
        soundEngine.tick(720, 0.03, 0.035);
      }}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={onMove}
      data-cursor="INSPECT"
      className="gallery-card group relative w-[82vw] sm:w-[62vw] lg:w-[44vw] shrink-0 rounded-[26px] bg-white border border-black/10 p-5 md:p-6 shadow-[0_24px_70px_rgba(9,10,15,0.08)] transition-shadow duration-300 hover:shadow-[0_32px_90px_rgba(43,75,255,0.18)]"
    >
      {/* Top index bar */}
      <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.16em] text-black/50 mb-4">
        <span>EXHIBIT {work.index}</span>
        <span className="px-2.5 py-0.5 rounded-full bg-black/[0.05] text-black/75">{work.category}</span>
      </div>

      {/* Live Canvas Stage + Glare Hover + Pixel Matrix Reveal */}
      <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#090b10]">
        <GenerativeArtCanvas kind={work.kind} hovered={hovered} />

        {/* Dynamic Glare Hover */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(circle 220px at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.28), transparent 70%)`,
          }}
        />

        {/* Crisp Pixel Grid Transition Overlay on Hover */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-8 grid-rows-5">
          {Array.from({ length: 40 }).map((_, idx) => (
            <div
              key={idx}
              className="border-[0.5px] border-white/[0.04] transition-all duration-300"
              style={{
                backgroundColor: hovered && (idx * 7) % 11 === 0 ? 'rgba(43,75,255,0.18)' : 'transparent',
                transitionDelay: `${(idx % 8) * 18}ms`,
              }}
            />
          ))}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[10px] font-mono-tech uppercase tracking-[0.18em] text-white/90">
            {work.metric}
          </span>
          <span className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center transform transition-transform duration-300 group-hover:rotate-45">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Editorial Footer */}
      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl md:text-3xl font-bold tracking-[-0.03em] text-[#090a0f]">
            {work.title}
          </h3>
          <p className="mt-1.5 text-sm text-black/60 max-w-md leading-relaxed">{work.description}</p>
        </div>
      </div>
    </article>
  );
}

export function HorizontalGallery() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      const getScrollAmount = () => -(track.scrollWidth - window.innerWidth + 80);

      const skewTo = gsap.quickTo('.gallery-card', 'skewX', {
        duration: 0.45,
        ease: 'power3.out',
      });

      gsap.to(track, {
        x: getScrollAmount,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.max(900, track.scrollWidth - window.innerWidth + 300)}`,
          pin: true,
          anticipatePin: 1,
          scrub: 0.85,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const vel = gsap.utils.clamp(-8, 8, self.getVelocity() / -360);
            skewTo(vel);
          },
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="gallery"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#f3f2ee] text-[#090a0f] overflow-hidden flex flex-col justify-center py-20"
    >
      {/* Editorial Top Header */}
      <div className="px-6 md:px-10 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.24em] text-[#2b4bff] font-semibold">
            ACT 03 // VELOCITY-SKEW HORIZONTAL CINEMA
          </div>
          <h2 className="font-display text-4xl md:text-6xl font-extrabold tracking-[-0.035em] leading-[0.95]">
            Kinetic <span className="font-editorial italic font-normal">Reels</span> & Systems
          </h2>
        </div>

        <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-black/55 max-w-xs md:text-right">
          HIGH-CONTRAST INVERSION · PINNED GSAP SCROLLTRIGGER · LIVE GENERATIVE EXHIBITS
        </div>
      </div>

      {/* Horizontal pinned rail */}
      <div ref={trackRef} className="flex items-center gap-7 md:gap-10 px-6 md:px-10 will-change-transform">
        {WORKS.map((w) => (
          <GalleryCard key={w.id} work={w} />
        ))}
      </div>
    </section>
  );
}
