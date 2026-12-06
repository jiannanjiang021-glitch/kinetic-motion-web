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
6. **60/120fps Anti-Jank Iron Laws (Mandatory on Multi-Canvas Pages)**:
   - **Always pause off-screen canvases**: Wrap every Three.js / WebGL2 / 2D Canvas animation loop with an `IntersectionObserver` (`observeVisibility(el, cb, '180px 0px')`) so only the visible act consumes GPU.
   - **Zero `setState` in `requestAnimationFrame` or `lenis.on('scroll')`**: Update progress bars, frame counters, and 3D-projected tooltips via direct DOM `ref.style` / `textContent` mutations—never re-render the React root on scroll.
   - **Avoid `MeshPhysicalMaterial({ transmission > 0 })` on multiple floating objects**: Three.js renders an extra full-scene pass per frame for transmission. Use high `envMapIntensity + clearcoat + transparent` single-pass crystal materials instead.
   - **Never reallocate Three.js geometries per frame**: For ropes/straps (e.g. Verlet Lanyard), use a pre-allocated `InstancedMesh` updated via `Matrix4` instead of calling `new TubeGeometry()` + `.dispose()` every frame.
   - **Cap Retina DPR & pre-decode scroll sequences**: Cap Three.js/WebGL DPR to `1.5` (and scroll-sequence Canvas DPR to `1.25` with `{ alpha: false }`), and pre-decode sequence frames via `createImageBitmap()`.

---

## 4. Procedural Web Audio Tactile Feedback

Zero MP3/WAV asset bloat—synthesize subtle physical feedback directly via `AudioContext`:
- **Mechanical Hover Tick**: Sine oscillator `680Hz → 300Hz` over `35ms`, gain `0.04`.
- **Gravity Detonation / Supernova Thump**: Triangle/Sine `240Hz → 38Hz` over `240ms`.
- **Beverage Can Pop + CO₂ Hiss**: `1400Hz → 220Hz` metallic click (`45ms`) + exponentially decaying bandpass-filtered white noise (`5200Hz → 2200Hz`, `700ms`).
- **Ice Cube Clink**: Short pure sine ping `1850Hz → 2070Hz` (`80ms`).
- **Pluckable String Resonance**: Sine `280Hz+` proportional to string deflection.

---

## 5. Commercial Delivery, Clean Demo Mode (`?demo=1`) & Mobile Fallbacks

1. **Clean Demo Recording Mode (`?demo=1`)**:
   - Check `new URLSearchParams(window.location.search).has('demo')` at app mount.
   - When active: hide Director HUD / FPS debug widgets, suppress custom cursor tooltips on idle, and expose a smooth `AUTO PLAY` / `AUTO SCROLL` driver so external recorders (e.g. `cua_ffmpeg_capture.py` at `1280×720` / `1920×1080` exact 16:9) capture clean edge-to-edge cinema with zero browser clutter.
2. **Mobile & Low-Power Graceful Degradation**:
   - Detect `window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4`.
   - On constrained/mobile devices: replace 9-pass FBO Navier-Stokes fluid and 30-mesh Three.js rigid-body physics with locally bundled 2K Muse photography + lightweight CSS/Framer Motion micro-interactions so phones stay cool at 60fps.
   - **No heavy `backdrop-blur` over live animated Canvas/Video**: Use high-opacity solid glass fills (`rgba(10, 12, 18, 0.88–0.92)`) for floating pills/headers over live GPU canvases to eliminate frame-by-frame compositor blur resampling and recording shimmer.
3. **B2B / Export Static Delivery Checklist (Track E)**:
   - Include clean bilingual toggle (`EN / 中文`) with `"Songti SC", "Noto Serif SC", serif` for CJK headlines, structured product spec matrix, trust/certification strip, and zero-backend inquiry CTA (`Email` / `WhatsApp` / webhook).
   - Verify `pnpm build` produces a relative-safe static `dist/` deployable in 1 click to Cloudflare Pages, Vercel, or client ZIP delivery.
