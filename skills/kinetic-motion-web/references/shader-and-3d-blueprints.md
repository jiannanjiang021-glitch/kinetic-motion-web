# 3D & GLSL Shader Blueprints

All blueprints below are production-verified in this repository (`src/components/` & `src/coke/`).

## 1. Studio PBR Clearcoat Setup (`Three.js` + `RoomEnvironment`)

Eliminates flat plastic 3D look with zero external HDRI downloads:

```ts
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
```

### Signature Material Trio
- **Obsidian Clearcoat**: `color: 0x0f1118, roughness: 0.2, metalness: 0.38, clearcoat: 1.0, clearcoatRoughness: 0.1`
- **Electric Accent Lacquer**: `color: accentHex, emissive: accentHex, emissiveIntensity: 0.18, roughness: 0.12, clearcoat: 1.0`
- **Liquid Chrome**: `color: 0xeef2f9, roughness: 0.07, metalness: 0.96, clearcoat: 0.7`
- **Translucent Crystal Ice**: `color: 0xeaf6ff, roughness: 0.08, transmission: 0.92, ior: 1.31, thickness: 1.35, clearcoat: 1.0`

---

## 2. Procedural 3D Product Can + 1,650 Condensation Droplets

Implemented in `src/coke/cokeTextures.ts`:
- **330ml Aluminum Silhouette**: `CylinderGeometry` main body + `LatheGeometry` top shoulder/crimped rim/recessed mouth + separate `tabGroup` pull-tab + `LatheGeometry` concave base + hidden inner `coreLiquid` cylinder for Apple-style Exploded View.
- **Condensation Bump + Roughness Maps**: Draw 1,650 radial-gradient domes onto two `1024×1024` offscreen canvases—bright domes on `bumpMap` (`bumpScale: 0.042`), dark glossy droplets (`#080808`) on a frosted mid-gray (`#5c5c5c`) `roughnessMap`.

---

## 3. True 9-Pass WebGL2 Navier-Stokes Ping-Pong FBO Fluid Solver

Implemented in `src/components/NavierStokesFluid.tsx`:
1. **Buffers**: Double FBO (`velocity`, `dye`, `pressure`) + Single FBO (`divergence`, `curl`), using `RGBA16F` + `HALF_FLOAT` when `EXT_color_buffer_float` is present, gracefully falling back to `RGBA8`.
2. **Per-Frame Pipeline**:
   - `Curl` → `Vorticity Confinement` → `Divergence` → `Clear Pressure (0.8)` → `16× Jacobi Pressure Solver` → `Gradient Subtract` → `Advect Velocity` → `Advect Dye` → `Specular Surface Shading Display`.
3. **Autonomous Life**: Seed an initial 6-point vortex ring on mount and inject gentle autonomous impulses every ~2.8s so screen recordings look alive immediately.

---

## 4. Museum / Commercial Image + Cursor Halftone Pixel Matrix Shader

Implemented in `src/components/ShaderArena.tsx` (Mode 1) and `src/coke/CokeFluidAndPosterLab.tsx` (Mode 1):
- Compute `coverUv(uv, canvasAspect, imgAspect)` to preserve exact aspect ratio without stretching.
- Create an architectural cursor lens mask (`boxDist = max(abs(dp.x) * 0.78, abs(dp.y))`).
- Inside the cursor lens: quantize UVs to `cells = mix(42.0, 108.0, u_density)`, sample luminance, draw crisp halftone squares or pop-art circles proportional to brightness, overlay faint drafting grid hairlines, and flicker accent-colored digital glint pixels on shadow cells.

---

## 5. Fluted Glass Refraction + RGB Chromatic Dispersion

```glsl
float flutes = mix(18.0, 56.0, u_density);
float phase = fract(uv.x * flutes) - 0.5;
float lens = sin(phase * 3.14159265) * 0.03 * u_distortion + ripple;
float ca = 0.014 * u_distortion;
// Sample R at +ca, G at 0, B at -ca, then add sharp ridge specular:
float ridge = pow(1.0 - abs(phase * 2.0), 6.0);
col += vec3(0.14) * ridge;
```

---

## 6. 3D Simplex Vertex-Displaced Liquid Metablob

Implemented in `src/components/LiquidMetablob.tsx`:
- `IcosahedronGeometry(1.18, 64)` displaced along normals with two-octave 3D Simplex noise (`uTime`, `uHover`, `uMouse`).
- Perturbed normals recomputed per vertex via tangent/bitangent finite differences so studio reflections bend realistically across animated spikes.
- Fragment shader supports instant finish swapping: `MERCURY` (silver + blue Fresnel), `PRISM` (iridescent cosine palette), and `OBSIDIAN` (dark glass + acid rim).
