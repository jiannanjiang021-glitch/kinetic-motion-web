# Track D: Scroll-Scrubbed AI Cinema Pipeline (2026 Apple AirPods-Grade Method)

Use this pipeline when **photorealistic CG cinematography** (splashing drinks, exploding-and-assembling gourmet food, luxury watch movement disassembly, surreal sculpture blooms) delivers far higher visual impact than real-time procedural Three.js meshes.

---

## 1. End-to-End 4-Step Workflow

1. **Generate a Clean 2K Hero Keyframe (`muse_generate`, `kind="image"`)**:
   - Specify clean studio backdrop hex (dark `#080506` for beverages/watches, warm cream `#f4efe6` or gallery stone `#ece8e0` for food/sculptures), `16:9 widescreen, zero text, no logos, no watermarks`.
2. **Animate a Seamless 10s Video (`muse_generate`, `kind="video"`, `reference_asset_id=...`)**:
   - **CRITICAL STORY-ARC RULE**: Always explicitly specify the **Final Settled State** for the last 3 seconds!
   - For assembly/product shots (e.g., burgers, hardware), never let the video end mid-explosion with floating pieces unless intentional—direct the camera to **assemble every part cleanly into ONE complete, intact hero object resting on the surface with zero floating debris left**.
3. **Extract 120 Lightweight Frames via Bundled CLI**:
   ```bash
   ./skills/kinetic-motion-web/scripts/video_to_sequence.sh \
     <input.mp4> public/sequence/<reel> 120 1152 78
   ```
   - Automatically selects `libwebp` when compiled into `ffmpeg`, or falls back cleanly to fast high-quality JPEG (`q:v=5`) and writes `manifest.json` (`frameCount`, `ext`, `totalSizeKB`).
4. **Mandatory 5-Frame Story QA Before Wiring**:
   - Stitch a 5-frame strip (`frame_0001`, `0030`, `0060`, `0090`, `0120`) and visually verify:
     - Frame 0001 is clean & arresting;
     - Mid-sequence (0030–0060) hits peak kinetic motion;
     - Final frame (0120) lands cleanly on a complete, composed hero shot.

---

## 2. Verified 60fps Zero-Jank Playback Architecture

Reference implementation: `src/cinema/ScrollCinemaPage.tsx` & `src/cinema/reelsConfig.ts`.

- **GPU-Resident `ImageBitmap` Pre-Decoding**: Fetch frames in waves of 10 and decode via `createImageBitmap(blob)` so wheel scrubbing never stalls the main thread on JPEG/WebP decoding (close bitmaps cleanly on unmount).
- **Zero React Re-Renders on Scroll**: Update the top progress laser, frame counter (`FRAME 042 / 120`), and percentage via direct DOM `ref.style` / `textContent`. Only call `setState` when crossing one of the 4 story-beat boundaries.
- **Canvas Tuning**: Use `canvas.getContext('2d', { alpha: false })`, cap DPR at `Math.min(window.devicePixelRatio, 1.25)` to match 1152px source frames, and avoid heavy `backdrop-blur-2xl` over the full-screen canvas.
- **Automatic Cache-Busting**: Fetch `manifest.json` with `{ cache: 'no-store' }` and append `?v=${data.totalSizeKB}` to every frame URL so replacing a reel immediately reflects on browser refresh.
- **Adaptive Light / Dark Themes**: Support `lightTheme: boolean` per reel so dark reels (Cola, Watch) use obsidian vignettes + ivory serif type, while bright reels (Burger, Sculpture) use warm paper vignettes + charcoal ink.
- **Built-in `AUTO PLAY` Toggle**: Advances `targetFrameRef` automatically for effortless hands-free screen recording.

---

## 3. Battle-Tested Prompt Templates (4 Categories)

| Category | Keyframe Direction | Video Choreography Prompt Formula |
| :--- | :--- | :--- |
| **Chilled Beverage** (`coke`) | Ice-cold glass bottle, floating crystal ice, caramel splash, crimson/amber rim light on `#080506` | Silky orbital push-in, zero-gravity bottle rotation, ice drifting outward, caramel liquid ribbons & rising micro-bubbles |
| **Gourmet Food Assembly** (`burger`) | Separated gourmet double smash Wagyu cheeseburger + fries on warm cream `#f4efe6` | Ingredients drop cleanly along center axis layer-by-layer onto matte white plate into ONE complete intact stacked burger; final 3s settled macro with zero floating pieces |
| **Luxury Watch Explode** (`watch`) | Dark titanium & 18k rose gold skeleton tourbillon wristwatch on `#0a0b0e` | Silky orbital zoom-in, sapphire crystal floats upward, spinning rose-gold gears & bridges expand into precision floating exploded view |
| **Surreal Art Bloom** (`sculpture`) | Matte alabaster porcelain head sculpture on gallery off-white `#ece8e0` | Smooth glide-in as porcelain surreally blooms into flowing white silk ceramic petals & golden Fibonacci spiral shell waves |
