import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Sparkles, Grid3X3, Droplets, Sliders, Image as ImageIcon } from 'lucide-react';
import { FLAVOR_SPECS, type CokeFlavor } from './cokeTextures';
import { cokeSound } from './cokeSound';
import { observeVisibility } from '../utils/visibility';

interface CokeFluidAndPosterLabProps {
  flavor: CokeFlavor;
}

type PosterShaderMode = 0 | 1 | 2;
type PosterAsset = '/coke-splash.jpg' | '/coke-ice.jpg';

const VS_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const POSTER_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_clickPos;
uniform float u_clickTime;
uniform int u_mode;
uniform float u_intensity;
uniform float u_density;
uniform vec3 u_accent;
uniform sampler2D u_tex;
uniform float u_texAspect;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec2 coverUv(vec2 uv, float canvasAspect, float imgAspect) {
  vec2 res = uv;
  if (canvasAspect > imgAspect) {
    float s = canvasAspect / imgAspect;
    res.y = (uv.y - 0.5) / s + 0.5;
  } else {
    float s = imgAspect / canvasAspect;
    res.x = (uv.x - 0.5) / s + 0.5;
  }
  return vec2(res.x, 1.0 - res.y);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);
  vec2 cPos = (u_clickPos - 0.5) * vec2(aspect, 1.0);

  float age = u_time - u_clickTime;
  float cDist = length(p - cPos);
  float wave = sin((cDist - age * 1.1) * 34.0) * exp(-cDist * 3.2) * exp(-max(0.0, age) * 2.5);
  if (age < 0.0 || age > 3.5) wave = 0.0;

  vec3 col = vec3(0.03, 0.015, 0.018);

  if (u_mode == 0) {
    // MODE 0: FLUTED ICE GLASS REFRACTION + CHROMATIC DISPERSION
    float flutes = mix(16.0, 52.0, u_density);
    float phase = fract(uv.x * flutes) - 0.5;
    float md = length(p - m);
    float ripple = sin(md * 26.0 - u_time * 4.5) * exp(-md * 3.0) * 0.04 * u_intensity;
    float lens = sin(phase * 3.14159265) * 0.028 * u_intensity + ripple + wave * 0.055;
    float ca = 0.011 * u_intensity;

    vec2 uvR = coverUv(uv + vec2(lens + ca, ripple * 0.4), aspect, u_texAspect);
    vec2 uvG = coverUv(uv + vec2(lens, ripple * 0.4), aspect, u_texAspect);
    vec2 uvB = coverUv(uv + vec2(lens - ca, ripple * 0.4), aspect, u_texAspect);

    float r = texture(u_tex, clamp(uvR, 0.002, 0.998)).r;
    float g = texture(u_tex, clamp(uvG, 0.002, 0.998)).g;
    float b = texture(u_tex, clamp(uvB, 0.002, 0.998)).b;
    col = vec3(r, g, b);

    float ridge = pow(1.0 - abs(phase * 2.0), 7.0);
    col += vec3(0.16, 0.14, 0.14) * ridge;
    col *= 0.88 + 0.12 * cos(phase * 6.28318);
  } else if (u_mode == 1) {
    // MODE 1: POP-ART HALFTONE PIXEL MATRIX (Cursor window fractures image into crimson/ivory halftone dots!)
    vec2 dp = p - m;
    float boxDist = max(abs(dp.x) * 0.8, abs(dp.y));
    float lensR = 0.28 + u_intensity * 0.16;
    float mask = smoothstep(lensR + 0.04, lensR - 0.03, boxDist);

    float cells = mix(42.0, 102.0, u_density);
    vec2 cellId = floor(p * cells);
    vec2 cellCenterP = (cellId + 0.5) / cells;
    vec2 cellLocal = fract(p * cells) - 0.5;
    vec2 quantUv = cellCenterP / vec2(aspect, 1.0) + 0.5;

    vec2 baseUv = uv + normalize(p - cPos + 1e-4) * wave * 0.03;
    vec2 tUv = coverUv(mix(baseUv, quantUv, step(0.18, mask)), aspect, u_texAspect);
    col = texture(u_tex, clamp(tUv, 0.002, 0.998)).rgb;

    if (mask > 0.02) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float radius = mix(0.08, 0.48, smoothstep(0.06, 0.85, lum));
      float dotMask = step(length(cellLocal), radius);
      vec3 popBg = vec3(0.05, 0.015, 0.02);
      vec3 popDot = mix(u_accent, vec3(1.0, 0.94, 0.86), smoothstep(0.45, 0.9, lum));
      vec3 matCol = mix(popBg, popDot, dotMask);
      float glint = step(0.94, hash(cellId + floor(u_time * 6.0))) * lum;
      matCol += vec3(1.0, 0.82, 0.35) * glint * 0.8;
      col = mix(col, matCol, mask);
    }
  } else {
    // MODE 2: LIQUID CARBONATION RIPPLE REFRACTION
    vec2 dp = p - m;
    float md = length(dp);
    float swirl = exp(-md * 3.4) * 0.12 * u_intensity;
    vec2 disp = vec2(-dp.y, dp.x) * swirl + normalize(dp + 1e-4) * sin(md * 32.0 - u_time * 6.0) * exp(-md * 3.0) * 0.025 * u_intensity;
    disp += normalize(p - cPos + 1e-4) * wave * 0.065;

    float ca = (length(disp) * 0.55 + 0.004) * u_intensity;
    vec2 uvR = coverUv(uv + disp + vec2(ca, 0.0), aspect, u_texAspect);
    vec2 uvG = coverUv(uv + disp, aspect, u_texAspect);
    vec2 uvB = coverUv(uv + disp - vec2(ca, 0.0), aspect, u_texAspect);

    col = vec3(
      texture(u_tex, clamp(uvR, 0.002, 0.998)).r,
      texture(u_tex, clamp(uvG, 0.002, 0.998)).g,
      texture(u_tex, clamp(uvB, 0.002, 0.998)).b
    );
    col += u_accent * exp(-md * 4.5) * 0.18;
  }

  col += (hash(uv * u_res + fract(u_time)) - 0.5) * 0.025;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const POSTER_MODES: { id: PosterShaderMode; label: string; icon: typeof Sparkles }[] = [
  { id: 0, label: 'Fluted Ice Glass', icon: Sparkles },
  { id: 1, label: 'Pop Halftone Matrix', icon: Grid3X3 },
  { id: 2, label: 'Liquid Ripple', icon: Droplets },
];

// Interactive caramel carbonation fluid + bubbles chamber (2D GPU-like particle + silk flow canvas for guaranteed vibrant 60fps)
function CaramelFluidChamber({ flavor }: { flavor: CokeFlavor }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const blastRef = useRef<(() => void) | null>(null);
  const flavorRef = useRef(flavor);
  flavorRef.current = flavor;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 800;
    let height = 500;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, canvas.clientWidth);
      height = Math.max(260, canvas.clientHeight);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    interface Ribbon {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      color: string;
    }
    interface Bubble {
      x: number;
      y: number;
      vy: number;
      vx: number;
      r: number;
      alpha: number;
    }

    const ribbons: Ribbon[] = [];
    const bubbles: Bubble[] = Array.from({ length: 140 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(0.7 + Math.random() * 2.2),
      vx: (Math.random() - 0.5) * 0.4,
      r: 1.2 + Math.random() * 4.5,
      alpha: 0.25 + Math.random() * 0.65,
    }));

    const paletteFor = (f: CokeFlavor) =>
      f === 'classic'
        ? ['#e61a27', '#ff6a1a', '#f59e0b', '#990a14', '#ffe4c4']
        : f === 'zero'
          ? ['#ff2432', '#e2e8f0', '#991b1b', '#f8fafc']
          : ['#c084fc', '#38bdf8', '#f472b6', '#f8fafc'];

    const spawnSwirl = (x: number, y: number, vx: number, vy: number, count = 4) => {
      const pal = paletteFor(flavorRef.current);
      for (let i = 0; i < count; i++) {
        ribbons.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 26,
          vx: vx * 0.22 + (Math.random() - 0.5) * 2.2,
          vy: vy * 0.22 + (Math.random() - 0.5) * 2.2,
          r: 28 + Math.random() * 58,
          life: 1,
          color: pal[Math.floor(Math.random() * pal.length)],
        });
      }
      if (ribbons.length > 150) ribbons.splice(0, ribbons.length - 150);
    };

    const blast = () => {
      cokeSound.popAndFizz();
      for (let i = 0; i < 18; i++) {
        const a = (Math.PI * 2 * i) / 18;
        spawnSwirl(width * 0.5, height * 0.5, Math.cos(a) * 32, Math.sin(a) * 32, 2);
      }
      for (let i = 0; i < 45; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 6;
        bubbles.push({
          x: width * 0.5,
          y: height * 0.5,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 2,
          r: 2 + Math.random() * 5.5,
          alpha: 0.95,
        });
      }
      if (bubbles.length > 260) bubbles.splice(0, bubbles.length - 260);
    };
    blastRef.current = blast;

    // Seed ambient swirl
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      spawnSwirl(width * 0.5 + Math.cos(a) * 140, height * 0.5 + Math.sin(a) * 90, -Math.sin(a) * 18, Math.cos(a) * 18, 2);
    }

    let lastX = width * 0.5;
    let lastY = height * 0.5;
    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const dx = x - lastX;
      const dy = y - lastY;
      lastX = x;
      lastY = y;
      spawnSwirl(x, y, dx, dy, 2);
      for (const b of bubbles) {
        const dist = Math.hypot(b.x - x, b.y - y);
        if (dist < 110 && dist > 1) {
          b.vx += ((b.x - x) / dist) * 0.9 + dx * 0.04;
          b.vy += ((b.y - y) / dist) * 0.9 + dy * 0.04;
        }
      }
    };

    const onDown = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      cokeSound.iceClink(Math.floor(Math.random() * 3));
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        spawnSwirl(x, y, Math.cos(a) * 24, Math.sin(a) * 24, 1);
      }
    };

    canvas.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('mousedown', onDown, { passive: true });

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(canvas, (v) => {
      isVisible = v;
    });
    let t = 0;
    const render = () => {
      raf = requestAnimationFrame(render);
      if (!isVisible) return;
      t += 0.016;
      ctx.fillStyle = 'rgba(11, 5, 6, 0.16)';
      ctx.fillRect(0, 0, width, height);

      // Gentle autonomous living caramel currents
      if (Math.random() < 0.22) {
        const ax = width * (0.2 + Math.random() * 0.6);
        const ay = height * (0.25 + Math.random() * 0.5);
        spawnSwirl(ax, ay, Math.cos(t * 1.4) * 14, Math.sin(t * 1.1) * 12, 1);
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = ribbons.length - 1; i >= 0; i--) {
        const rb = ribbons[i];
        rb.x += rb.vx + Math.sin(t * 2 + rb.y * 0.015) * 0.9;
        rb.y += rb.vy + Math.cos(t * 1.6 + rb.x * 0.015) * 0.7 - 0.35;
        rb.vx *= 0.96;
        rb.vy *= 0.96;
        rb.r += 0.85;
        rb.life -= 0.012;
        if (rb.life <= 0) {
          ribbons.splice(i, 1);
          continue;
        }
        const g = ctx.createRadialGradient(rb.x, rb.y, 0, rb.x, rb.y, rb.r);
        g.addColorStop(0, `${rb.color}${Math.round(rb.life * 44).toString(16).padStart(2, '0')}`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(rb.x, rb.y, rb.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Crisp specular effervescent carbonation bubbles
      for (const b of bubbles) {
        b.x += b.vx + Math.sin(t * 3 + b.y * 0.04) * 0.35;
        b.y += b.vy;
        b.vx *= 0.96;
        b.vy += (-1.2 - b.vy) * 0.02;
        if (b.y < -12) {
          b.y = height + 12;
          b.x = Math.random() * width;
        }
        ctx.strokeStyle = `rgba(255, 224, 185, ${b.alpha * 0.85})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha})`;
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(0.6, b.r * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mousedown', onDown);
    };
  }, []);

  const spec = FLAVOR_SPECS[flavor];

  return (
    <section id="coke-fluid" className="relative w-full bg-[#090506] py-24 px-5 md:px-10 border-t hairline">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.24em]" style={{ color: spec.accentHex }}>
              ACT 03 // INSIDE THE CARBONATION CHAMBER
            </div>
            <h2 className="font-display text-4xl md:text-6xl font-bold tracking-[-0.03em] text-white">
              Caramel <span className="font-editorial italic font-normal text-white/80">Effervescence</span>
            </h2>
          </div>

          <button
            onClick={() => blastRef.current?.()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-white font-mono-tech text-xs font-semibold uppercase tracking-[0.16em] transition-transform hover:scale-105"
            style={{ backgroundColor: spec.accentHex }}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>FIZZ BURST</span>
          </button>
        </div>

        <div className="relative h-[56vh] min-h-[400px] max-h-[600px] rounded-[28px] overflow-hidden border border-white/12 shadow-[0_30px_100px_rgba(0,0,0,0.75)]">
          <canvas ref={canvasRef} data-cursor="STIR" className="w-full h-full block" />
          <div className="pointer-events-none absolute bottom-7 left-7 right-7 flex items-end justify-between">
            <div>
              <div className="font-display text-3xl md:text-5xl font-extrabold tracking-tight text-white/90">
                STIR THE FIZZ
              </div>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-white/60 mt-1">
                SWEEP POINTER TO VORTEX CARAMEL CURRENTS · CLICK TO RELEASE CO₂
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CokeFluidAndPosterLab({ flavor }: CokeFluidAndPosterLabProps) {
  const [shaderMode, setShaderMode] = useState<PosterShaderMode>(0);
  const [asset, setAsset] = useState<PosterAsset>('/coke-splash.jpg');
  const [intensity, setIntensity] = useState(0.75);
  const [density, setDensity] = useState(0.5);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ shaderMode, intensity, density, flavor });
  stateRef.current = { shaderMode, intensity, density, flavor };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VS_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, POSTER_FS);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 8, 10, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let texAspect = 1.777;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      texAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    };
    img.src = asset;

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uClickPos = gl.getUniformLocation(prog, 'u_clickPos');
    const uClickTime = gl.getUniformLocation(prog, 'u_clickTime');
    const uMode = gl.getUniformLocation(prog, 'u_mode');
    const uIntensity = gl.getUniformLocation(prog, 'u_intensity');
    const uDensity = gl.getUniformLocation(prog, 'u_density');
    const uAccent = gl.getUniformLocation(prog, 'u_accent');
    const uTex = gl.getUniformLocation(prog, 'u_tex');
    const uTexAspect = gl.getUniformLocation(prog, 'u_texAspect');

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const click = { x: 0.5, y: 0.5, time: -10 };
    const startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(2, Math.floor(canvas.clientWidth * dpr));
      canvas.height = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = 1 - (e.clientY - r.top) / Math.max(1, r.height);
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        pointer.tx = nx;
        pointer.ty = ny;
      }
    };

    const onDown = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      click.x = (e.clientX - r.left) / Math.max(1, r.width);
      click.y = 1 - (e.clientY - r.top) / Math.max(1, r.height);
      click.time = (performance.now() - startTime) * 0.001;
      cokeSound.iceClink(1);
    };

    canvas.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('mousedown', onDown, { passive: true });

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(canvas, (v) => {
      isVisible = v;
    });
    const render = () => {
      raf = requestAnimationFrame(render);
      if (!isVisible) return;
      const nowSec = (performance.now() - startTime) * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      const st = stateRef.current;
      const acc =
        st.flavor === 'classic'
          ? [0.9, 0.1, 0.15]
          : st.flavor === 'zero'
            ? [1.0, 0.15, 0.2]
            : [0.75, 0.52, 0.98];

      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uTex, 0);
      gl.uniform1f(uTexAspect, texAspect);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, nowSec);
      gl.uniform2f(uMouse, pointer.x, pointer.y);
      gl.uniform2f(uClickPos, click.x, click.y);
      gl.uniform1f(uClickTime, click.time);
      gl.uniform1i(uMode, st.shaderMode);
      gl.uniform1f(uIntensity, st.intensity);
      gl.uniform1f(uDensity, st.density);
      gl.uniform3f(uAccent, acc[0], acc[1], acc[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    raf = requestAnimationFrame(render);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mousedown', onDown);
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [asset]);

  const spec = FLAVOR_SPECS[flavor];

  return (
    <>
      <CaramelFluidChamber flavor={flavor} />

      <section id="coke-posters" className="relative w-full bg-[#0d0809] py-24 px-5 md:px-10 border-t hairline">
        <div className="max-w-[1440px] mx-auto space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b hairline pb-8">
            <div className="space-y-2">
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.24em]" style={{ color: spec.accentHex }}>
                ACT 04 // MUSE 2K COMMERCIAL PHOTOGRAPHY × LIVE GLSL SHADERS
              </div>
              <h2 className="font-display text-4xl md:text-6xl font-bold tracking-[-0.03em] text-white">
                Chilled <span className="font-editorial italic font-normal text-white/80">Optical</span> Posters
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Swap Muse 2K photo */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                {[
                  { src: '/coke-splash.jpg' as PosterAsset, label: 'SPLASH 2K' },
                  { src: '/coke-ice.jpg' as PosterAsset, label: 'ICE MACRO 2K' },
                ].map((p) => (
                  <button
                    key={p.src}
                    onClick={() => {
                      cokeSound.iceClink(0);
                      setAsset(p.src);
                    }}
                    className={`px-3 py-2 rounded-lg font-mono-tech text-[10px] uppercase tracking-[0.14em] flex items-center gap-1.5 transition-colors ${
                      asset === p.src ? 'bg-white text-black font-bold' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" />
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Swap Shader Filter */}
              <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                {POSTER_MODES.map((m) => {
                  const Icon = m.icon;
                  const active = shaderMode === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        cokeSound.iceClink(m.id);
                        setShaderMode(m.id);
                      }}
                      className={`relative px-3.5 py-2 rounded-lg font-mono-tech text-[11px] uppercase tracking-[0.12em] flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        active ? 'text-white font-semibold' : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="coke-poster-shader-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                          className="absolute inset-0 rounded-lg"
                          style={{ backgroundColor: spec.accentHex }}
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" />
                      <span className="relative z-10">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="relative h-[64vh] min-h-[440px] max-h-[700px] rounded-[28px] overflow-hidden border border-white/12 shadow-[0_30px_110px_rgba(0,0,0,0.8)]">
            <canvas
              ref={canvasRef}
              data-cursor={shaderMode === 1 ? 'POP DOT' : 'REFRACT'}
              className="w-full h-full block"
            />

            <div className="pointer-events-none absolute inset-x-0 bottom-7 px-7 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="font-display text-3xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.75)]">
                  {shaderMode === 0 ? 'ICE GLASS PRISM' : shaderMode === 1 ? 'POP HALFTONE' : 'CARBONATED RIPPLE'}
                </div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-white/75 mt-1">
                  MUSE 2048PX COMMERCIAL SHOT + LIVE WEBGL2 REFRACTION
                </div>
              </div>

              <div className="pointer-events-auto w-full md:w-68 rounded-2xl bg-black/72 backdrop-blur-xl border border-white/15 p-4 space-y-3">
                <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.18em] text-white/60">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3 h-3" style={{ color: spec.accentHex }} />
                    OPTICAL CONTROLS
                  </span>
                  <span className="text-white">60FPS</span>
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono-tech text-[10px] text-white/70">
                    <span>REFRACTION</span>
                    <span>{intensity.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1.45}
                    step={0.01}
                    value={intensity}
                    onChange={(e) => setIntensity(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono-tech text-[10px] text-white/70">
                    <span>{shaderMode === 1 ? 'DOT GRID' : 'FLUTE DENSITY'}</span>
                    <span>{Math.round(density * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.01}
                    value={density}
                    onChange={(e) => setDensity(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
