---
name: kinetic-motion-web
description: >-
  Design and build Awwwards / Lusion / Apple-grade ultra-kinetic 3D & WebGL2 showcase websites
  (creative studios, AI Vibecoding demos, or luxury 3D product landing pages like Coca-Cola 3.5°C).
  Combines Three.js PBR physics & exploded views, true 9-pass GPU Navier-Stokes fluid FBO solvers,
  WebGL2 GLSL optical shaders (Halftone/ASCII pixel matrix over Meta Muse 2K imagery, fluted glass
  RGB dispersion, liquid chrome), Lenis smooth scroll + GSAP ScrollTrigger choreography, Framer Motion
  spring micro-interactions, and procedural Web Audio tactile SFX.
---

# Kinetic Motion Web — Awwwards / Lusion / Apple-Grade 3D & Shader Website Skill

Use this skill whenever the user wants a **jaw-dropping, scroll-stopping, zero-template interactive motion website**—either a **creative developer / AI Vibecoding showcase** or a **luxury 3D product launch site** (beverage, hardware, fragrance, sneaker, automotive, etc.).

## Core Aesthetic Iron Laws (Never Break These)

1. **Restrained High-Contrast Palette (Zero Cheap Gradients)**:
   - Dark obsidian ground (`#06070a` or product-tinted `#090506`) paired with **architectural warm paper white** (`#f3f2ee`) contrast flips between acts.
   - **Maximum ONE signature electric accent** (e.g., Klein Blue `#2b4bff`, Coca-Cola Red `#e61a27`, or Titanium Chrome `#e2e6ef`) used for spotlights, specular rims, and active states—never rainbow neon slop or generic purple-blue AI SaaS cards.
2. **Editorial Typography Pairing**:
   - Monumental geometric display (`Syne` or `Space Grotesk` at `clamp(3.6rem, 11vw, 10.5rem)`, tight tracking `-0.045em`) paired with **italic serif contrast** (`Instrument Serif`) and **micro technical telemetry** (`JetBrains Mono`, `10–11px`, uppercase, `0.2em` tracking).
3. **Every Pixel Responds at 60fps**:
   - No static hero banners. Every section must feature live GPU/canvas physics, pointer displacement, spring micro-interactions, or scroll-linked 3D choreography.
4. **Zero Broken External Models/Images**:
   - Prefer procedural Three.js PBR geometry (`LatheGeometry`, `CapsuleGeometry`, `RoomEnvironment` studio reflections, procedural Canvas 2D textures & bump/roughness maps) + locally saved 2K photography generated via `muse4ai` (saved in `public/`).

---

## Standard 5-Act Cinematic Blueprint

Choose **Track A (Creative 3D Motion Lab)** or **Track B (Luxury 3D Product Launch)** and map each act cleanly:

| Act | Track A — Creative Motion Lab (`KINETIC // ATELIER`) | Track B — 3D Product Launch (`COCA·COLA 3.5°C`) | Core Tech |
| :--- | :--- | :--- | :--- |
| **ACT 00** | 0.8s 4-column shutter preloader (`00 → 100`) | Chilled 3.5°C pop-can shutter preloader with Web Audio hiss | Framer Motion + Web Audio |
| **ACT 01 (Hero)** | 30 PBR rigid bodies + 3 live morph formations (`CLUSTER` / `ORBIT RING` / `HELIX`) + 1,400 stardust + click detonation | Precision-lathed 3D product (330ml can w/ 1,650 condensation droplets) + 14 translucent ice cubes (`transmission + IOR 1.31`) + 900 bubbles + 360° instant flavor swap | Three.js + `RoomEnvironment` + GSAP Split |
| **ACT 02** | **4-in-1 GPU Engine**: 9-pass Navier-Stokes FBO Fluid · Muse 2K Sculpture Halftone Matrix · Fluted Glass RGB · Liquid Chrome + live Uniform sliders | **Apple-Style 3D Exploded View**: GSAP ScrollTrigger pinned disassembly (pull-tab, lid, semi-translucent shell, glowing core, ice halo) + manual scrub slider + 4 callouts | WebGL2 FBO / GLSL 300 ES / GSAP Pin |
| **ACT 03** | **High-Contrast White Horizontal Cinema**: `#f3f2ee` pinned horizontal gallery + Velocity Skew + live generative Canvas exhibits + Glare Hover + Pixel Grid | **Caramel Carbonation Fluid Chamber**: interactive liquid currents + specular rising bubbles + `FIZZ BURST` button | GSAP `quickTo` Skew + Canvas 2D/WebGL |
| **ACT 04** | **Tactile Micro-Lab Bento**: 48-Vector Magnetic Needles · 3D GLSL Simplex Liquid Metablob · 3D Holographic Foil Card · Pluckable Elastic String · `layoutId` Morph · Cipher Decrypt | **Muse 2K Optical Poster Lab**: 2K commercial photography fed into live WebGL2 Fluted Ice Glass, Pop-Art Halftone Dot Matrix, and Liquid Ripple shaders | Three.js ShaderMaterial + Framer Motion |
| **ACT 05 (Finale)** | **Hold-to-Charge Singularity**: hold magnetic orb → 260 stars spiral collapse into black hole → release for double shockwave supernova | **Hold-to-Shake 90 PSI Finale**: hold bottle-cap orb → shake jitter + rising pressure SFX → release for `"POP!!"` foam & droplet eruption | Canvas Physics + Web Audio Synth |

---

## Step-by-Step Execution Workflow

### Step 1: Scaffold with Verified Stack
- **Stack**: Vite 6 + React 19 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`), `three`, `gsap`, `lenis`, `framer-motion`, `lucide-react`.
- **Package Manager**: Use `pnpm`. For pnpm v11+, create `pnpm-workspace.yaml` with:
  ```yaml
  allowBuilds:
    esbuild: true
  ```
- **Critical CSS Rule**: Always put `overflow-x: clip` (NEVER `overflow-x: hidden`) on `body` so GSAP `ScrollTrigger` `pin: true` and `Lenis` scroll coordinates never desync.

### Step 2: Generate Bespoke 2K Hero/Poster Imagery (Optional Power-Up)
- When `muse4ai` MCP is available, call `muse_status` first, then launch `muse_generate` (`wait_seconds: 0`) in parallel while coding the 3D/WebGL architecture:
  - Prompt for **clean isolated museum lighting, zero text, zero logos, zero watermarks, 16:9 widescreen**.
  - Download finished outputs to `public/*.jpg` and feed them as `sampler2D u_tex` into WebGL2 Halftone Matrix or Fluted Glass shaders.

### Step 3: Build Global Kinetic Infrastructure
Read [architecture-and-recipes.md](./references/architecture-and-recipes.md) before coding:
- Sync `Lenis` (`duration: 1.25`, `smoothWheel: true`) with `gsap.ticker` and `ScrollTrigger.update()`.
- On navbar `jumpTo(id)`, call `ScrollTrigger.refresh()` before `lenis.scrollTo(el, { duration: 1.15, force: true })`.
- Add a global **Custom Cursor** (`data-cursor="LABEL"` smart difference ring + Ghost Fluid canvas trail + Click Spark burst) and **Procedural Web Audio SFX** (zero audio asset files needed).
- Add a collapsible **Director HUD** (live FPS counter, palette/flavor switcher, SFX toggle, Ghost Trail toggle).

### Step 4: Implement 3D & GLSL Centerpieces
Read [shader-and-3d-blueprints.md](./references/shader-and-3d-blueprints.md) for verified production shaders and Three.js patterns:
- Use `PMREMGenerator` + `RoomEnvironment` for instant HDRI studio reflections with zero network latency.
- Use `EXT_color_buffer_float` with automatic `RGBA8` fallback for WebGL2 Ping-Pong FBO Navier-Stokes fluid.
- Dispose all geometries, materials, textures, and `ScrollTrigger` instances cleanly on unmount.

### Step 5: Verify Build & Live Visual QA
1. Run `pnpm build` (`tsc -b && vite build`) and confirm zero errors.
2. Start `pnpm dev` and inspect live in a real browser (`ego-browser` or Chrome):
   - Verify all `<canvas>` elements report non-zero dimensions and 60fps animation.
   - Visually inspect screenshots of every act (Hero, Shader modes, Pinned scroll section, Bento/Posters, Finale) to catch contrast collisions (e.g., avoid `mix-blend-difference` turning white text yellow over blue fluid) or scroll-pin glitches.

---

## Reference Library
- [Architecture, Pitfalls & Recipes](./references/architecture-and-recipes.md)
- [3D & GLSL Shader Blueprints](./references/shader-and-3d-blueprints.md)
- [Curated Inspiration Sites & Open-Source Repos](./references/inspiration-directory.md)
