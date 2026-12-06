# Architecture, Recipes & Hard-Won Pitfalls

## 1. The Verified Motion Stack

```json
{
  "dependencies": {
    "framer-motion": "^12.4.7",
    "gsap": "^3.12.7",
    "lenis": "^1.2.3",
    "lucide-react": "^0.477.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "three": "^0.174.0"
  }
}
```

### Why Raw `three` Inside React `useEffect` (Instead of Forcing R3F)?
- Zero React 19 peer-dependency friction.
- Zero React reconciliation overhead during 60fps rigid-body collision loops and uniform updates.
- Direct access to `PMREMGenerator`, `RoomEnvironment`, `ACESFilmicToneMapping`, and clean `.dispose()` teardown.

---

## 2. Lenis + GSAP ScrollTrigger Synchronization

Always wire `Lenis` into `gsap.ticker` and disable `lagSmoothing`:

```ts
const lenis = new Lenis({
  duration: 1.25,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', (e: { progress: number }) => {
  ScrollTrigger.update();
  setScrollProgress(e.progress || 0);
});

const tick = (time: number) => lenis.raf(time * 1000);
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);
```

When programmatically jumping across a `pin: true` section:

```ts
const jumpTo = (id: string) => {
  ScrollTrigger.refresh();
  const el = document.getElementById(id);
  if (!el) return;
  lenisRef.current?.scrollTo(el, { duration: 1.15, force: true });
};
```

---

## 3. Critical Pitfalls & Verified Fixes

1. **NEVER use `overflow-x: hidden` on `html` or `body`**:
   - It creates a scroll container that breaks `position: sticky`, GSAP `ScrollTrigger` `pin: true`, and `Lenis` scroll coordinates.
   - **Fix**: Always use `overflow-x: clip` on `body`.
2. **pnpm v11 `esbuild` build script error**:
   - pnpm v11 ignores `pnpm.onlyBuiltDependencies` inside `package.json`.
   - **Fix**: Add `pnpm-workspace.yaml` at repo root:
     ```yaml
     allowBuilds:
       esbuild: true
     ```
3. **`mix-blend-difference` color clash on vibrant shaders**:
   - White text with `mix-blend-difference` turns muddy yellow over Klein Blue (`#2b4bff`) fluid.
   - **Fix**: Use crisp white `text-white drop-shadow-[0_10px_32px_rgba(0,0,0,0.45)]` over dark/colored shaders, and `#090a0f` dark ink over paper-toned shaders.
4. **Navbar wrapping on 1024–1200px viewports**:
   - Always apply `whitespace-nowrap` on pill navigation buttons and mode switchers.
5. **High-contrast visual QA with CDP screenshots**:
   - On macOS Chromium with WebGL + scrolled pages, `Page.captureScreenshot` without `captureBeyondViewport: true` clips to `window.innerHeight`. Pass `captureBeyondViewport: true` with exact element `clip` bounds to inspect deep sections accurately.

---

## 4. Procedural Web Audio Tactile Feedback

Zero MP3/WAV asset bloat—synthesize subtle physical feedback directly via `AudioContext`:
- **Mechanical Hover Tick**: Sine oscillator `680Hz → 300Hz` over `35ms`, gain `0.04`.
- **Gravity Detonation / Supernova Thump**: Triangle/Sine `240Hz → 38Hz` over `240ms`.
- **Beverage Can Pop + CO₂ Hiss**: `1400Hz → 220Hz` metallic click (`45ms`) + exponentially decaying bandpass-filtered white noise (`5200Hz → 2200Hz`, `700ms`).
- **Ice Cube Clink**: Short pure sine ping `1850Hz → 2070Hz` (`80ms`).
- **Pluckable String Resonance**: Sine `280Hz+` proportional to string deflection.
