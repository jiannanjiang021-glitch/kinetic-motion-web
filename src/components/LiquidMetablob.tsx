import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisp;

  // Classic compact 3D periodic noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float getDisp(vec3 p) {
    float freq = mix(1.45, 2.35, uHover);
    float amp = mix(0.24, 0.44, uHover);
    float n1 = snoise(p * freq + vec3(uTime * 0.55, uTime * 0.35, -uTime * 0.4));
    float n2 = snoise(p * freq * 2.1 - vec3(uTime * 0.8) + vec3(uMouse, 0.0) * 0.8);
    return (n1 * 0.72 + n2 * 0.28) * amp;
  }

  void main() {
    float d = getDisp(position);
    vDisp = d;

    // Approximate perturbed normal via tangent finite differences
    vec3 n = normalize(normal);
    vec3 tangent = normalize(abs(n.y) < 0.99 ? cross(vec3(0.0, 1.0, 0.0), n) : cross(vec3(1.0, 0.0, 0.0), n));
    vec3 bitangent = normalize(cross(n, tangent));
    float eps = 0.03;
    vec3 p0 = position + n * d;
    vec3 p1 = (position + tangent * eps) + n * getDisp(position + tangent * eps);
    vec3 p2 = (position + bitangent * eps) + n * getDisp(position + bitangent * eps);
    vec3 calcN = normalize(cross(p1 - p0, p2 - p0));

    vNormal = normalize(normalMatrix * calcN);
    vec4 mvPos = modelViewMatrix * vec4(p0, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAG = /* glsl */ `
  uniform float uTime;
  uniform int uFinish;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisp;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    vec3 r = reflect(-v, n);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.8);

    // High-contrast studio strip reflections
    float band1 = smoothstep(0.45, 0.92, sin(r.y * 5.2 + r.x * 2.5 + uTime * 0.4) * 0.5 + 0.5);
    float band2 = pow(max(0.0, dot(r, normalize(vec3(0.55, 0.75, 0.45)))), 18.0);
    float band3 = pow(max(0.0, dot(r, normalize(vec3(-0.7, -0.35, 0.55)))), 10.0);

    vec3 col;
    if (uFinish == 0) {
      // Liquid Mercury + Klein Blue Rim
      col = mix(vec3(0.05, 0.06, 0.09), vec3(0.94, 0.96, 1.0), band1 * 0.88);
      col += vec3(1.0) * band2 * 1.1;
      col += vec3(0.17, 0.30, 1.0) * (fresnel * 1.35 + band3 * 0.6);
    } else if (uFinish == 1) {
      // Iridescent Pearl Prism
      vec3 irid = 0.55 + 0.45 * cos(6.2831 * (fresnel * 1.1 + vDisp * 1.5 + vec3(0.0, 0.28, 0.62)));
      col = mix(vec3(0.08, 0.09, 0.14), irid, 0.72 + fresnel * 0.28);
      col += vec3(1.0) * band2 * 0.9;
    } else {
      // Obsidian Glass + Acid Rim
      col = mix(vec3(0.02, 0.025, 0.03), vec3(0.42, 0.46, 0.52), band1 * 0.45);
      col += vec3(0.78, 1.0, 0.18) * (fresnel * 1.45 + band3 * 0.45);
      col += vec3(1.0) * band2 * 0.85;
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

const FINISHES = ['MERCURY', 'PRISM', 'OBSIDIAN'] as const;

export function LiquidMetablobCard() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [finishIdx, setFinishIdx] = useState(0);
  const stateRef = useRef({ hover: 0, targetHover: 0, mx: 0, my: 0, finish: 0 });
  stateRef.current.finish = finishIdx;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50,
    );
    camera.position.z = 4.35;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const uniforms = {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uFinish: { value: 0 },
    };

    // Detail 28 gives silky spherical form at 5.5x less vertex-shader cost than detail 64
    const geo = new THREE.IcosahedronGeometry(1.18, 28);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(container, (v) => {
      isVisible = v;
    });
    const clock = new THREE.Clock();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!isVisible) return;
      const t = clock.getElapsedTime();
      const s = stateRef.current;
      s.hover += (s.targetHover - s.hover) * 0.08;
      uniforms.uTime.value = t;
      uniforms.uHover.value = s.hover;
      uniforms.uMouse.value.set(s.mx, s.my);
      uniforms.uFinish.value = s.finish;

      mesh.rotation.y = t * 0.28 + s.mx * 0.55;
      mesh.rotation.x = Math.sin(t * 0.22) * 0.25 + s.my * 0.45;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const cycleFinish = () => {
    soundEngine.tick(720, 0.04, 0.05);
    setFinishIdx((i) => (i + 1) % FINISHES.length);
  };

  return (
    <div
      onMouseEnter={() => { stateRef.current.targetHover = 1; }}
      onMouseLeave={() => { stateRef.current.targetHover = 0; stateRef.current.mx = 0; stateRef.current.my = 0; }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        stateRef.current.mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        stateRef.current.my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      }}
      onClick={cycleFinish}
      data-cursor="MORPH"
      className="rounded-[26px] glass-panel p-6 flex flex-col justify-between min-h-[340px] relative overflow-hidden cursor-pointer"
    >
      <div className="relative z-10 flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/65">
        <span className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          3D GLSL METABLOB
        </span>
        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-white/90">
          {FINISHES[finishIdx]}
        </span>
      </div>

      <div ref={mountRef} className="w-full h-56 my-1" />

      <div className="relative z-10 font-mono-tech text-[11px] text-white/45 flex justify-between">
        <span>HOVER TO AGITATE · CLICK TO SWAP FINISH</span>
        <span>3D SIMPLEX</span>
      </div>
    </div>
  );
}
