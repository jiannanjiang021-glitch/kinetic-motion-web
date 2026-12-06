export type CinemaReelId = 'coke' | 'burger' | 'watch' | 'sculpture';

export interface StoryBeat {
  start: number;
  end: number;
  kicker: string;
  title: string;
  italic: string;
  body: string;
  align: 'left' | 'center' | 'right';
}

export interface ReelSpec {
  id: CinemaReelId;
  shortLabel: string;
  brand: string;
  subLabel: string;
  folder: string;
  lightTheme: boolean;
  bgHex: string;
  accentHex: string;
  italicHex: string;
  beats: StoryBeat[];
  footerKicker: string;
  footerTitle: string;
  footerItalic: string;
  specs: { code: string; title: string; detail: string }[];
}

export const CINEMA_REELS: Record<CinemaReelId, ReelSpec> = {
  coke: {
    id: 'coke',
    shortLabel: '01 COLA',
    brand: 'Coca·Cola',
    subLabel: '3.5°C ZERO GRAVITY',
    folder: '/sequence/coke',
    lightTheme: false,
    bgHex: '#080506',
    accentHex: '#e61a27',
    italicHex: '#f5d0b5',
    beats: [
      {
        start: 0.0,
        end: 0.21,
        kicker: 'ACT 01 // 3.5°C ZERO GRAVITY',
        title: 'Pure Cinema,',
        italic: 'Controlled by Scroll.',
        body: 'Every millimeter of your scroll wheel scrubs 120 studio-rendered cinema frames at silky 60fps.',
        align: 'center',
      },
      {
        start: 0.24,
        end: 0.46,
        kicker: 'ACT 02 // THERMAL FRACTURE',
        title: 'Crystal Ice',
        italic: 'In Freefall.',
        body: 'Sub-zero refraction ice suspended mid-orbit around glistening dark amber glass.',
        align: 'left',
      },
      {
        start: 0.5,
        end: 0.72,
        kicker: 'ACT 03 // FLUID DYNAMICS',
        title: 'Liquid Ribbons',
        italic: 'Of Caramel.',
        body: 'High-speed macro cinematography turned into a weightless interactive canvas experience.',
        align: 'right',
      },
      {
        start: 0.76,
        end: 0.99,
        kicker: 'ACT 04 // ICONIC REFRESHMENT',
        title: 'AI Cinema ×',
        italic: 'Scroll Choreography.',
        body: 'Meta Muse 10s cinema shot pre-decoded into GPU ImageBitmaps for instant scrubbing.',
        align: 'center',
      },
    ],
    footerKicker: 'BEVERAGE FLAGSHIP EDITION',
    footerTitle: 'Ice-Cold Craft.',
    footerItalic: 'Zero Drop Frames.',
    specs: [
      { code: '3.5°C', title: 'Optimal Serve Chill', detail: 'Crisp condensation droplets and amber glass micro-refractions.' },
      { code: '4.2 VOL', title: 'Peak Carbonation', detail: 'High-speed micro-bubble plumes suspended in caramel flow.' },
      { code: '60 FPS', title: 'GPU Bitmap Scrub', detail: 'Zero React re-renders per scroll frame with Lenis inertia.' },
    ],
  },
  burger: {
    id: 'burger',
    shortLabel: '02 BURGER',
    brand: 'ALL★STAR',
    subLabel: 'SMASH CRAFT KITCHEN',
    folder: '/sequence/burger',
    lightTheme: true,
    bgHex: '#f4efe6',
    accentHex: '#e84c1d',
    italicHex: '#c9380d',
    beats: [
      {
        start: 0.0,
        end: 0.21,
        kicker: 'ACT 01 // THE DOUBLE SMASH',
        title: 'Built to Crave,',
        italic: 'Layer by Layer.',
        body: 'Double dry-aged Wagyu smash patties, toasted brioche, and molten aged cheddar in mid-air.',
        align: 'center',
      },
      {
        start: 0.24,
        end: 0.46,
        kicker: 'ACT 02 // GOLDEN MELT',
        title: 'Molten Cheddar',
        italic: 'Zero Gravity.',
        body: 'High-speed culinary cinematography explodes every crispy texture right under your cursor.',
        align: 'left',
      },
      {
        start: 0.5,
        end: 0.72,
        kicker: 'ACT 03 // FULL COMBO DROP',
        title: 'Crispy Fries &',
        italic: 'Secret Glaze.',
        body: 'Scroll smoothly to watch golden fries, crisp lettuce, and smoky house sauce assemble in flight.',
        align: 'right',
      },
      {
        start: 0.76,
        end: 0.99,
        kicker: 'ACT 04 // SERVED HOT',
        title: 'All-Star',
        italic: 'Signature Stack.',
        body: 'Editorial food storytelling that makes traditional restaurant websites feel ten years old.',
        align: 'center',
      },
    ],
    footerKicker: 'ALL★STAR SIGNATURE MENU',
    footerTitle: 'Fresh Off the',
    footerItalic: 'Cast-Iron Grill.',
    specs: [
      { code: '01 · $16', title: 'The Double Wagyu Stack', detail: 'Double seared Wagyu patties, smoked cheddar, caramelized shallots, brioche.' },
      { code: '02 · $7', title: 'Timeout Truffle Fries', detail: 'Triple-cooked golden russet fries tossed in rosemary sea salt.' },
      { code: '03 · $9', title: 'Overtime Malt Shake', detail: 'Madagascar vanilla bean spun with toasted caramel crunch.' },
    ],
  },
  watch: {
    id: 'watch',
    shortLabel: '03 CHRONO',
    brand: 'AETHER',
    subLabel: 'GENÈVE HAUTE HORLOGERIE',
    folder: '/sequence/watch',
    lightTheme: false,
    bgHex: '#0a0b0e',
    accentHex: '#dfb886',
    italicHex: '#f1d7b2',
    beats: [
      {
        start: 0.0,
        end: 0.21,
        kicker: 'CALIBRE AU-26 // GENÈVE',
        title: 'Sculpted Time,',
        italic: 'In Brushed Titanium.',
        body: 'Grade-5 dark titanium architecture housing a hand-beveled openworked flying tourbillon.',
        align: 'center',
      },
      {
        start: 0.24,
        end: 0.46,
        kicker: 'ACT 02 // SAPPHIRE ELEVATION',
        title: '312 Micro-Parts',
        italic: 'Suspended in Light.',
        body: 'Scroll to lift the anti-reflective sapphire crystal and inspect 18k rose-gold gear trains.',
        align: 'left',
      },
      {
        start: 0.5,
        end: 0.72,
        kicker: 'ACT 03 // ESCAPEMENT HEART',
        title: '28,800 Vibrations',
        italic: 'Per Hour.',
        body: 'Precision balance wheel and ruby jewels rotating with horological calm.',
        align: 'right',
      },
      {
        start: 0.76,
        end: 0.99,
        kicker: 'ACT 04 // LIMITED TO 50 PIECES',
        title: 'Haute Horlogerie',
        italic: 'Meets Web Cinema.',
        body: 'Luxury timepiece product storytelling without sacrificing 60fps browser fluidity.',
        align: 'center',
      },
    ],
    footerKicker: 'TECHNICAL SPECIFICATIONS // AU-26',
    footerTitle: 'Swiss Precision.',
    footerItalic: 'Zero Compromise.',
    specs: [
      { code: '41 MM', title: 'Grade-5 Titanium Case', detail: 'Micro-blasted satin chamfers with domed sapphire exhibition back.' },
      { code: '72 HRS', title: 'Twin-Barrel Reserve', detail: 'Constant-force escapement calibrated across six chronometer positions.' },
      { code: '18K GOLD', title: 'Openworked Bridges', detail: 'Hand-chamfered rose gold gears visible through full scroll orbit.' },
    ],
  },
  sculpture: {
    id: 'sculpture',
    shortLabel: '04 SCULPT',
    brand: 'MORPH',
    subLabel: 'CONTEMPORARY DIGITAL ART',
    folder: '/sequence/sculpture',
    lightTheme: true,
    bgHex: '#ece8e0',
    accentHex: '#9a7b4f',
    italicHex: '#6e5534',
    beats: [
      {
        start: 0.0,
        end: 0.21,
        kicker: 'EXHIBITION 04 // ALABASTER FORM',
        title: 'Creating Form',
        italic: 'That Connects.',
        body: 'A serene neoclassical porcelain study waiting for a single scroll gesture to awaken.',
        align: 'left',
      },
      {
        start: 0.24,
        end: 0.46,
        kicker: 'ACT 02 // SURREAL BLOOM',
        title: 'Silk Ceramic',
        italic: 'Unfurling in Air.',
        body: 'Solid stone yields into weightless pleated ribbons and sculptural petals mid-flight.',
        align: 'center',
      },
      {
        start: 0.5,
        end: 0.72,
        kicker: 'ACT 03 // ORGANIC SPIRAL',
        title: 'Fibonacci Waves',
        italic: 'In Motion.',
        body: 'Architectural folds twisting into an impossible nautilus geometry at 60 frames per second.',
        align: 'right',
      },
      {
        start: 0.76,
        end: 0.99,
        kicker: 'ACT 04 // PERSONAL BRAND SHOWCASE',
        title: 'Ideas & Taste,',
        italic: 'Unbound.',
        body: 'Built for creative directors, founders, and artists who refuse template portfolios.',
        align: 'center',
      },
    ],
    footerKicker: 'CURATORIAL MONOGRAPH // EDITION 2026',
    footerTitle: 'Pure Expression.',
    footerItalic: 'Infinite Morph.',
    specs: [
      { code: 'MATTE', title: 'Alabaster Porcelain', detail: 'Diffused gallery lighting calibrated for serene high-key contrast.' },
      { code: 'SURREAL', title: 'Fluid Ribbon Bloom', detail: 'Impossible CG transitions driven effortlessly by mouse scroll.' },
      { code: '120 FRM', title: 'Instant Memory Scrub', detail: 'Pre-decoded bitmap pipeline for museum-grade responsiveness.' },
    ],
  },
};

export const REEL_ORDER: CinemaReelId[] = ['coke', 'burger', 'watch', 'sculpture'];
