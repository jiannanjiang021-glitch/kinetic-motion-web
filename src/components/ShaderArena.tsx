import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Sliders, Waves, Grid3X3, Sparkles, Droplets, Flame, RotateCcw } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';
import { NavierStokesFluid, type FluidHandle } from './NavierStokesFluid';
import type { ThemePreset } from './DirectorHud';

type ShaderMode = 0 | 1 | 2 | 3;

interface ShaderArenaProps {
  theme: ThemePreset;
}

const MODES: {
  id: ShaderMode;
  code: string;
  name: string;
  subtitle: string;
  icon: typeof Waves;
  overlayTitle: string;
}[] = [
  {
    id: 0,
    code: 'GPU_FBO_01',
    name: 'Navier-Stokes Fluid',
    subtitle: 'True 2D GPU Navier-Stokes Ping-Pong FBO solver with curl vorticity',
    icon: Waves,
    overlayTitle: 'NAVIER–STOKES',
  },
  {
    id: 1,
    code: 'GLSL_02',
    name: 'Musée Sculpture Matrix',
    subtitle: 'Classical marble sculpture + real-time cursor Halftone/ASCII pixel matrix',
    icon: Grid3X3,
    overlayTitle: 'MUSÉE MATRIX',
  },
  {
    id: 2,
    code: 'GLSL_03',
    name: 'Fluted Glass',
    subtitle: 'Anisotropic vertical glass refraction + RGB prism dispersion',
    icon: Sparkles,
    overlayTitle: 'PRISM GLASS',
  },
  {
    id: 3,
    code: 'GLSL_04',
    name: 'Liquid Chrome',
    subtitle: 'Procedural mercury studio reflection + shockwave ripples',
    icon: Droplets,
    overlayTitle: 'MERCURY SPECULAR',
  },
];

const THEME_ACCENT_VEC: Record<ThemePreset, [number, number, number]> = {
  obsidian: [0.168, 0.294, 1.0],
  chrome: [0.85, 0.88, 0.95],
  acid: [0.784, 1.0, 0.18],
};

const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_mouseVel;
uniform float u_clickTime;
uniform vec2 u_clickPos;
uniform int u_mode;
uniform float u_distortion;
uniform float u_speed;
uniform float u_density;
uniform vec3 u_accent;
uniform sampler2D u_tex;
uniform float u_hasTex;
uniform float u_texAspect;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float mapSculpture(vec3 p, float t, vec2 m) {
  p.xz *= rot2(t * 0.35 + (m.x - 0.5) * 1.4);
  p.xy *= rot2(sin(t * 0.25) * 0.2 + (m.y - 0.5) * 0.7);
  vec3 q = p;
  q.xz *= rot2(p.y * 0.9);
  float torus = length(vec2(length(q.xz) - 0.85, q.y)) - 0.34;
  float core = length(p - vec3(0.0, 0.35, 0.0)) - 0.56;
  float orb1 = length(p - vec3(sin(t * 0.8) * 0.72, cos(t * 0.6) * 0.55, 0.25)) - 0.36;
  float orb2 = length(p - vec3(-cos(t * 0.7) * 0.68, -0.45, -0.25)) - 0.32;
  float d = smin(torus, core, 0.42);
  d = smin(d, orb1, 0.36);
  d = smin(d, orb2, 0.36);
  return d;
}

vec3 calcNormal(vec3 p, float t, vec2 m) {
  vec2 e = vec2(0.0025, 0.0);
  return normalize(vec3(
    mapSculpture(p + e.xyy, t, m) - mapSculpture(p - e.xyy, t, m),
    mapSculpture(p + e.yxy, t, m) - mapSculpture(p - e.yxy, t, m),
    mapSculpture(p + e.yyx, t, m) - mapSculpture(p - e.yyx, t, m)
  ));
}

vec2 coverUv(vec2 uv, float canvasAspect, float imgAspect) {
  vec2 res = uv;
  if (canvasAspect > imgAspect) {
    float scale = canvasAspect / imgAspect;
    res.y = (uv.y - 0.5) / scale + 0.5;
  } else {
    float scale = imgAspect / canvasAspect;
    res.x = (uv.x - 0.5) / scale + 0.5;
  }
  return vec2(res.x, 1.0 - res.y);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);
  vec2 cPos = (u_clickPos - 0.5) * vec2(aspect, 1.0);
  float t = u_time * u_speed;

  float age = u_time - u_clickTime;
  float cDist = length(p - cPos);
  float wave = sin((cDist - age * 1.15) * 32.0) * exp(-cDist * 3.0) * exp(-max(0.0, age) * 2.6);
  if (age < 0.0 || age > 3.5) wave = 0.0;

  vec3 col = vec3(0.024, 0.028, 0.042);

  if (u_mode == 1) {
    // MODE 1: MUSÉE HALFTONE SCULPTURE (Real classical bust texture + cursor pixel matrix)
    vec2 mouseDelta = p - m;
    float mDist = length(mouseDelta);
    // Crisp architectural rectangular + radial matrix lens following pointer
    float boxDist = max(abs(mouseDelta.x) * 0.78, abs(mouseDelta.y));
    float lensRadius = 0.28 + u_distortion * 0.16;
    float matrixMask = smoothstep(lensRadius + 0.04, lensRadius - 0.03, boxDist);

    float cells = mix(42.0, 108.0, u_density);
    vec2 cellId = floor(p * cells);
    vec2 cellCenterP = (cellId + 0.5) / cells;
    vec2 cellLocal = fract(p * cells) - 0.5;

    // Subtle pointer ripple displacement
    vec2 rippleDisp = normalize(p - cPos + 1e-4) * wave * 0.03;
    vec2 baseUv = uv + rippleDisp - u_mouseVel * exp(-mDist * 4.0) * 0.035;
    vec2 quantUv = cellCenterP / vec2(aspect, 1.0) + 0.5;

    vec3 paper = vec3(0.90, 0.892, 0.86);
    vec3 ink = vec3(0.04, 0.044, 0.058);

    if (u_hasTex > 0.5) {
      vec2 sampleUv = mix(baseUv, quantUv, step(0.2, matrixMask));
      vec2 tUv = coverUv(sampleUv, aspect, u_texAspect);
      // Chromatic aberration near cursor rim
      float ca = matrixMask * 0.004 * u_distortion;
      float r = texture(u_tex, clamp(tUv + vec2(ca, 0.0), 0.002, 0.998)).r;
      float g = texture(u_tex, clamp(tUv, 0.002, 0.998)).g;
      float b = texture(u_tex, clamp(tUv - vec2(ca, 0.0), 0.002, 0.998)).b;
      col = vec3(r, g, b);
    } else {
      // Fallback raymarched sculpture while texture loads
      vec2 sampleP = mix(p, cellCenterP, step(0.2, matrixMask));
      vec3 ro = vec3(0.0, 0.0, 3.15);
      vec3 rd = normalize(vec3(sampleP * 1.15, -1.65));
      float distT = 0.0;
      bool hit = false;
      for (int i = 0; i < 44; i++) {
        vec3 pos = ro + rd * distT;
        float d = mapSculpture(pos, t, u_mouse);
        if (d < 0.002) { hit = true; break; }
        if (distT > 6.5) break;
        distT += d;
      }
      if (hit) {
        vec3 pos = ro + rd * distT;
        vec3 n = calcNormal(pos, t, u_mouse);
        vec3 lightDir = normalize(vec3(0.75, 0.85, 0.9));
        float diff = max(dot(n, lightDir), 0.0);
        float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), 28.0);
        float lum = clamp(diff * 0.82 + spec * 0.55 + 0.08, 0.0, 1.0);
        col = mix(ink, vec3(0.95), pow(lum, 1.15));
      } else {
        col = paper - length(p) * 0.05;
      }
    }

    if (matrixMask > 0.02) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      // Dramatic halftone pixel square matrix
      float sqSize = mix(0.47, 0.04, smoothstep(0.08, 0.88, lum));
      float inSquare = step(max(abs(cellLocal.x), abs(cellLocal.y)), sqSize);
      vec3 matrixCol = mix(paper * 0.95, ink, inSquare);
      // Hairline drafting grid
      float gridLine = step(0.465, max(abs(cellLocal.x), abs(cellLocal.y)));
      matrixCol = mix(matrixCol, vec3(0.70, 0.695, 0.66), gridLine * 0.4);
      // Dynamic accent digital glints on dark sculptural shadows
      float glint = step(0.935, hash(cellId + floor(t * 5.0))) * (1.0 - lum);
      matrixCol = mix(matrixCol, u_accent, glint * 0.9);
      col = mix(col, matrixCol, matrixMask);
    }
  } else if (u_mode == 2) {
    // MODE 2: FLUTED GLASS (Vertical lens refraction + RGB dispersion)
    float flutes = mix(18.0, 56.0, u_density);
    float flutePhase = fract(uv.x * flutes) - 0.5;
    float md = length(p - m);
    float ripple = sin(md * 26.0 - t * 4.2) * exp(-md * 3.0) * 0.048 * u_distortion;
    float lensOffset = sin(flutePhase * 3.14159265) * 0.034 * u_distortion + ripple + wave * 0.06;

    float ca = 0.015 * u_distortion;
    vec2 pR = p + vec2(lensOffset + ca, ripple * 0.6);
    vec2 pG = p + vec2(lensOffset, ripple * 0.6);
    vec2 pB = p + vec2(lensOffset - ca, ripple * 0.6);

    float bR = fbm(pR * 2.2 + vec2(t * 0.25, -t * 0.15));
    float bG = fbm(pG * 2.2 + vec2(t * 0.25, -t * 0.15) + 0.12);
    float bB = fbm(pB * 2.2 + vec2(t * 0.25, -t * 0.15) + 0.24);

    float bandR = exp(-pow((pR.y + sin(pR.x * 2.1 + t) * 0.28), 2.0) * 14.0);
    float bandG = exp(-pow((pG.y + sin(pG.x * 2.1 + t) * 0.28), 2.0) * 14.0);
    float bandB = exp(-pow((pB.y + sin(pB.x * 2.1 + t) * 0.28), 2.0) * 14.0);

    vec3 glassR = mix(vec3(0.03, 0.035, 0.06), u_accent * 1.15 + vec3(0.25), smoothstep(0.32, 0.8, bR)) + vec3(1.0, 0.88, 0.95) * bandR * 0.85;
    vec3 glassG = mix(vec3(0.03, 0.035, 0.06), u_accent * 1.15 + vec3(0.25), smoothstep(0.32, 0.8, bG)) + vec3(0.92, 0.98, 1.0) * bandG * 0.85;
    vec3 glassB = mix(vec3(0.03, 0.035, 0.06), u_accent * 1.15 + vec3(0.25), smoothstep(0.32, 0.8, bB)) + vec3(0.85, 0.92, 1.0) * bandB * 0.85;

    col = vec3(glassR.r, glassG.g, glassB.b);
    float ridge = pow(1.0 - abs(flutePhase * 2.0), 6.0);
    col += vec3(0.14) * ridge;
    col *= 0.84 + 0.16 * cos(flutePhase * 6.28318);
  } else {
    // MODE 3: LIQUID CHROME
    float scale = 2.0 + u_density * 2.0;
    vec2 dp = p - m;
    float md = length(dp);
    vec2 warped = p * scale + vec2(t * 0.18, -t * 0.14);
    warped -= dp * exp(-md * 3.0) * 0.78 * u_distortion;
    warped += normalize(p - cPos + 1e-4) * wave * 0.24;

    float eps = 0.015;
    float h0 = fbm(warped + fbm(warped * 1.4 - t * 0.2) * u_distortion);
    float hx = fbm(warped + vec2(eps, 0.0) + fbm((warped + vec2(eps, 0.0)) * 1.4 - t * 0.2) * u_distortion);
    float hy = fbm(warped + vec2(0.0, eps) + fbm((warped + vec2(0.0, eps)) * 1.4 - t * 0.2) * u_distortion);

    vec3 n = normalize(vec3((h0 - hx) * 16.0, (h0 - hy) * 16.0, 1.0));
    vec3 view = vec3(0.0, 0.0, 1.0);
    vec3 refl = reflect(-view, n);

    float strip1 = smoothstep(0.62, 0.96, sin(refl.x * 5.0 + refl.y * 2.2 + t * 0.5) * 0.5 + 0.5);
    float strip2 = pow(max(0.0, dot(refl, normalize(vec3(-0.6, 0.75, 0.5)))), 14.0);
    float fresnel = pow(1.0 - max(dot(n, view), 0.0), 3.0);

    vec3 darkMetal = vec3(0.04, 0.045, 0.06);
    vec3 silver = vec3(0.92, 0.94, 0.98);
    col = mix(darkMetal, silver, strip1 * 0.85);
    col += silver * strip2 * 0.95;
    col += u_accent * fresnel * 0.85;
  }

  float grain = (hash(uv * u_res + fract(u_time)) - 0.5) * 0.028;
  col += grain;

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function ShaderArena({ theme }: ShaderArenaProps) {
  const [mode, setMode] = useState<ShaderMode>(0);
  const [distortion, setDistortion] = useState(0.76);
  const [speed, setSpeed] = useState(0.85);
  const [density, setDensity] = useState(0.54);

  const fluidRef = useRef<FluidHandle | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    mode,
    distortion,
    speed,
    density,
    accent: THEME_ACCENT_VEC[theme],
  });

  stateRef.current = {
    mode,
    distortion,
    speed,
    density,
    accent: THEME_ACCENT_VEC[theme],
  };

  useEffect(() => {
    if (mode === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s));
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    // Load Muse classical sculpture texture (gracefully falls back to SDF if unavailable)
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([230, 228, 220, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let hasTex = 0.0;
    let texAspect = 1.777;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      hasTex = 1.0;
      texAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    };
    img.src = '/sculpture.jpg';

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uMouseVel = gl.getUniformLocation(prog, 'u_mouseVel');
    const uClickTime = gl.getUniformLocation(prog, 'u_clickTime');
    const uClickPos = gl.getUniformLocation(prog, 'u_clickPos');
    const uMode = gl.getUniformLocation(prog, 'u_mode');
    const uDistortion = gl.getUniformLocation(prog, 'u_distortion');
    const uSpeed = gl.getUniformLocation(prog, 'u_speed');
    const uDensity = gl.getUniformLocation(prog, 'u_density');
    const uAccent = gl.getUniformLocation(prog, 'u_accent');
    const uTex = gl.getUniformLocation(prog, 'u_tex');
    const uHasTex = gl.getUniformLocation(prog, 'u_hasTex');
    const uTexAspect = gl.getUniformLocation(prog, 'u_texAspect');

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0 };
    const click = { x: 0.5, y: 0.5, time: -10 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        pointer.vx = (nx - pointer.tx) * 2.8;
        pointer.vy = (ny - pointer.ty) * 2.8;
        pointer.tx = nx;
        pointer.ty = ny;
      }
    };

    const startTime = performance.now();
    const onDown = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        click.x = nx;
        click.y = ny;
        click.time = (performance.now() - startTime) * 0.001;
        soundEngine.pulse();
      }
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
      pointer.vx *= 0.9;
      pointer.vy *= 0.9;

      const s = stateRef.current;
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uTex, 0);
      gl.uniform1f(uHasTex, hasTex);
      gl.uniform1f(uTexAspect, texAspect);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, nowSec);
      gl.uniform2f(uMouse, pointer.x, pointer.y);
      gl.uniform2f(uMouseVel, pointer.vx, pointer.vy);
      gl.uniform1f(uClickTime, click.time);
      gl.uniform2f(uClickPos, click.x, click.y);
      gl.uniform1i(uMode, s.mode);
      gl.uniform1f(uDistortion, s.distortion);
      gl.uniform1f(uSpeed, s.speed);
      gl.uniform1f(uDensity, s.density);
      gl.uniform3f(uAccent, s.accent[0], s.accent[1], s.accent[2]);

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
  }, [mode === 0]);

  const current = MODES[mode];

  return (
    <section id="shaders" className="relative w-full bg-[#06070a] py-24 md:py-32 px-5 md:px-10">
      <div className="max-w-[1440px] mx-auto space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b hairline pb-8">
          <div className="space-y-3">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.24em] text-[var(--accent-primary)]">
              ACT 02 // REALTIME GPU FLUID & SHADER ENGINE
            </div>
            <h2 className="font-display text-4xl md:text-6xl font-bold tracking-[-0.03em] leading-[0.98]">
              GPU <span className="font-editorial italic font-normal text-white/85">Visual</span> Alchemy
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white/[0.04] border border-white/10">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    soundEngine.tick(680 + m.id * 70);
                    setMode(m.id);
                  }}
                  className={`relative px-4 py-2.5 rounded-xl text-xs font-mono-tech uppercase tracking-[0.12em] flex items-center gap-2 whitespace-nowrap transition-colors ${
                    active ? 'text-black font-semibold' : 'text-white/65 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="shader-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative w-full h-[66vh] min-h-[480px] max-h-[740px] rounded-[28px] overflow-hidden border border-white/12 shadow-[0_30px_120px_rgba(0,0,0,0.75)]">
          {mode === 0 ? (
            <NavierStokesFluid
              ref={fluidRef}
              theme={theme}
              vorticity={distortion}
              dissipation={1.2 - speed * 0.45}
              splatRadius={density}
            />
          ) : (
            <canvas
              ref={canvasRef}
              data-cursor={mode === 1 ? 'MATRIX' : 'RIPPLE'}
              className="w-full h-full block"
            />
          )}

          {/* Top telemetry & quick blast triggers */}
          <div className="pointer-events-none absolute top-6 left-6 right-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/95">
                {current.code} · 60FPS GLSL 300 ES
              </span>
              <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 font-mono-tech text-[10px] text-white/75">
                {current.subtitle}
              </span>
            </div>

            {mode === 0 && (
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  onClick={() => fluidRef.current?.blast()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-black hover:bg-[var(--accent-primary)] hover:text-white font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors"
                >
                  <Flame className="w-3 h-3" />
                  <span>VORTEX BLAST</span>
                </button>
                <button
                  onClick={() => fluidRef.current?.clear()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white/80 hover:text-white font-mono-tech text-[10px] uppercase tracking-[0.16em]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>CLEAR</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom monumental label & live sliders */}
          <div className="pointer-events-none absolute inset-x-0 bottom-8 md:bottom-10 px-6 md:px-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="select-none">
              <div
                className={`font-display text-[clamp(2.2rem,6vw,5.4rem)] font-extrabold leading-[0.9] tracking-[-0.04em] ${
                  mode === 1
                    ? 'text-[#090a0f]/90'
                    : 'text-white drop-shadow-[0_10px_32px_rgba(0,0,0,0.45)]'
                }`}
              >
                {current.overlayTitle}
              </div>
              <div
                className={`mt-2 font-mono-tech text-[11px] uppercase tracking-[0.2em] ${
                  mode === 1 ? 'text-[#090a0f]/65' : 'text-white/75'
                }`}
              >
                {mode === 0
                  ? 'SWEEP POINTER TO PAINT VORTICES · CLICK TO DETONATE FLUID'
                  : 'DRAG POINTER ACROSS CANVAS · CLICK FOR SHOCKWAVE'}
              </div>
            </div>

            <div className="pointer-events-auto w-full md:w-72 rounded-2xl bg-black/72 backdrop-blur-xl border border-white/15 p-4 space-y-3">
              <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.18em] text-white/60">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3 h-3 text-[var(--accent-primary)]" />
                  UNIFORM PARAMETERS
                </span>
                <span className="text-white/90">LIVE</span>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono-tech text-[10px] text-white/70">
                  <span>{mode === 0 ? 'VORTICITY CURL' : 'DISTORTION'}</span>
                  <span className="tabular-nums">{distortion.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.45}
                  step={0.01}
                  value={distortion}
                  onChange={(e) => setDistortion(parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono-tech text-[10px] text-white/70">
                  <span>{mode === 0 ? 'TRAIL PERSISTENCE' : 'FLOW VELOCITY'}</span>
                  <span className="tabular-nums">{speed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={2.2}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono-tech text-[10px] text-white/70">
                  <span>
                    {mode === 0
                      ? 'SPLAT RADIUS'
                      : mode === 1
                        ? 'MATRIX GRID'
                        : mode === 2
                          ? 'FLUTE DENSITY'
                          : 'FIELD SCALE'}
                  </span>
                  <span className="tabular-nums">{Math.round(density * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1.0}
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
  );
}
