import { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUp, Ticket } from 'lucide-react';
import { soundEngine } from '../utils/sound';

interface TicketSpec {
  id: string;
  edition: string;
  title: string;
  subtitle: string;
  date: string;
  venue: string;
  seat: string;
  serial: string;
  gradient: string;
  accent: string;
}

const TICKETS: TicketSpec[] = [
  {
    id: 't1',
    edition: 'KEYNOTE PASS // 01',
    title: "AURA SYMPOSIUM '26",
    subtitle: 'Quiet Luxury & Spatial Web Craft',
    date: 'OCT 24 · 2026',
    venue: 'KUNSTHAUS · ZURICH',
    seat: 'ROW A · 01',
    serial: 'AU-26-0001',
    gradient: 'from-[#1c1816] via-[#121114] to-[#1e1a16]',
    accent: '#e8c9a1',
  },
  {
    id: 't2',
    edition: 'ATELIER ACCESS // 02',
    title: "SHADER BIENNALE '26",
    subtitle: 'GPU Fluid Dynamics & Optical Media',
    date: 'NOV 12 · 2026',
    venue: 'MORI TOWER · TOKYO',
    seat: 'GALLERY · 08',
    serial: 'AU-26-0042',
    gradient: 'from-[#111722] via-[#0d1018] to-[#161c2c]',
    accent: '#7dd3fc',
  },
  {
    id: 't3',
    edition: 'FOUNDERS TABLE // 03',
    title: "SYNTAX CRAFT '26",
    subtitle: 'Tactile Physics & Typography Systems',
    date: 'DEC 06 · 2026',
    venue: 'PRESIDIO · SAN FRANCISCO',
    seat: 'LOUNGE · 12',
    serial: 'AU-26-0099',
    gradient: 'from-[#191421] via-[#100e16] to-[#1f1729]',
    accent: '#c4b5fd',
  },
];

function TactileTicketCard({ ticket }: { ticket: TicketSpec }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [14, -14]), { stiffness: 280, damping: 24 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-16, 16]), { stiffness: 280, damping: 24 });
  const [spot, setSpot] = useState({ x: 50, y: 50, hovered: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    mx.set(nx - 0.5);
    my.set(ny - 0.5);
    setSpot({ x: nx * 100, y: ny * 100, hovered: true });
  };

  const onLeave = () => {
    mx.set(0);
    my.set(0);
    setSpot((s) => ({ ...s, hovered: false }));
  };

  return (
    <div style={{ perspective: 1100 }}>
      <motion.article
        onMouseEnter={() => soundEngine.tick(760, 0.03, 0.035)}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        data-cursor="TICKET"
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className={`relative rounded-[22px] bg-gradient-to-br ${ticket.gradient} border border-white/[0.14] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.55)] select-none`}
      >
        {/* Foil specular gleam following pointer */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 mix-blend-screen"
          style={{
            opacity: spot.hovered ? 0.85 : 0.18,
            background: `radial-gradient(circle 200px at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.22), transparent 72%)`,
          }}
        />

        {/* Upper ticket body */}
        <div className="relative z-10 p-6 pb-7 space-y-6">
          <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.2em]">
            <span style={{ color: ticket.accent }}>{ticket.edition}</span>
            <span className="px-2 py-0.5 rounded-full border border-white/15 text-white/60">VIP</span>
          </div>

          <div style={{ transform: 'translateZ(20px)' }}>
            <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#faf8f4]">
              {ticket.title}
            </h3>
            <p className="mt-1.5 text-xs text-white/55">{ticket.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 font-mono-tech text-[10px]">
            <div>
              <div className="text-white/35 tracking-[0.16em]">DATE</div>
              <div className="text-white/90 mt-0.5">{ticket.date}</div>
            </div>
            <div>
              <div className="text-white/35 tracking-[0.16em]">LOCATION</div>
              <div className="text-white/90 mt-0.5 truncate">{ticket.venue}</div>
            </div>
          </div>
        </div>

        {/* Authentic Die-Cut Perforated Tear Line */}
        <div className="relative flex items-center justify-between">
          <span className="w-4 h-7 rounded-r-full bg-[#0a0a0c] border-y border-r border-white/[0.12] -ml-[1px]" />
          <div className="flex-1 border-t border-dashed border-white/18 mx-2" />
          <span className="w-4 h-7 rounded-l-full bg-[#0a0a0c] border-y border-l border-white/[0.12] -mr-[1px]" />
        </div>

        {/* Lower stub with metallic barcode */}
        <div className="relative z-10 px-6 py-5 flex items-center justify-between gap-4">
          <div className="font-mono-tech">
            <div className="text-[10px] text-white/40 tracking-[0.16em]">{ticket.seat}</div>
            <div className="text-xs font-semibold tracking-[0.14em] mt-0.5" style={{ color: ticket.accent }}>
              {ticket.serial}
            </div>
          </div>

          {/* Crisp vector barcode */}
          <div className="flex items-end gap-[2.5px] h-8 opacity-80">
            {[3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3].map((w, i) => (
              <span
                key={i}
                className="h-full rounded-[0.5px]"
                style={{
                  width: `${w}px`,
                  backgroundColor: i % 5 === 0 ? ticket.accent : 'rgba(255,255,255,0.68)',
                }}
              />
            ))}
          </div>
        </div>
      </motion.article>
    </div>
  );
}

export function AuraTicketsAndFooter({ onBackToTop }: { onBackToTop: () => void }) {
  return (
    <>
      <section
        id="aura-tickets"
        className="relative w-full bg-[#0a0a0c] py-24 md:py-32 px-6 md:px-12 border-t border-white/[0.08]"
      >
        <div className="max-w-[1320px] mx-auto space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#e8c9a1]">
                <Ticket className="w-3.5 h-3.5" />
                <span>04 // PRINT-CRAFT TACTILE ARTIFACTS</span>
              </div>
              <h2 className="font-editorial text-4xl md:text-6xl font-normal leading-[1.02] text-[#faf8f4]">
                Objects you can <span className="italic text-[#e8c9a1]">almost</span> hold.
              </h2>
            </div>

            <p className="text-sm text-white/52 max-w-sm leading-relaxed">
              Inspired by Uiverse’s tactile exhibition passes—die-cut notches, specular foil sweep,
              and damped 3D spring perspective.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {TICKETS.map((t) => (
              <TactileTicketCard key={t.id} ticket={t} />
            ))}
          </div>
        </div>
      </section>

      {/* Ultra-serene minimalist luxury footer */}
      <footer className="relative w-full bg-[#0a0a0c] pt-20 pb-14 px-6 md:px-12 border-t border-white/[0.08]">
        <div className="max-w-[1320px] mx-auto flex flex-col items-center text-center space-y-8">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-[#e8c9a1]/80">
            AURA // EDITION 02
          </div>
          <h2 className="font-editorial text-[clamp(3rem,8vw,6.8rem)] leading-[0.95] text-[#faf8f4]">
            Less Noise. <span className="italic text-[#e8c9a1]">More Craft.</span>
          </h2>
          <button
            onClick={() => {
              soundEngine.tick(720);
              onBackToTop();
            }}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#faf8f4] text-[#0a0a0c] text-xs font-medium hover:bg-[#e8c9a1] transition-colors"
          >
            <span>Return to Horizon</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>

          <div className="w-full pt-12 mt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/38">
            <span>AURA STUDIO · QUIET LUXURY MOTION ARCHITECTURE</span>
            <span>60FPS · ZERO TEMPLATE AESTHETIC</span>
          </div>
        </div>
      </footer>
    </>
  );
}
