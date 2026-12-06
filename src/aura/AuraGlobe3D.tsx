import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Globe2, MapPin } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';

interface CityNode {
  id: string;
  name: string;
  role: string;
  lat: number;
  lng: number;
  initials: string;
  badgeColor: string;
}

const CITIES: CityNode[] = [
  { id: 'zurich', name: 'Zurich', role: 'Swiss Typography Lab', lat: 47.37, lng: 8.54, initials: 'EL', badgeColor: '#e8c9a1' },
  { id: 'tokyo', name: 'Tokyo', role: 'Shader & Spatial Craft', lat: 35.67, lng: 139.65, initials: 'KT', badgeColor: '#7dd3fc' },
  { id: 'sf', name: 'San Francisco', role: 'AI Design Engineering', lat: 37.77, lng: -122.41, initials: 'MR', badgeColor: '#c4b5fd' },
  { id: 'london', name: 'London', role: 'Interactive Art Direction', lat: 51.5, lng: -0.12, initials: 'AS', badgeColor: '#fda4af' },
  { id: 'shanghai', name: 'Shanghai', role: 'Realtime 3D Studio', lat: 31.23, lng: 121.47, initials: 'LN', badgeColor: '#86efac' },
  { id: 'ny', name: 'New York', role: 'Editorial Motion Systems', lat: 40.71, lng: -74.0, initials: 'JD', badgeColor: '#fcd34d' },
];

const ARCS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 5],
  [5, 3],
  [3, 0],
  [4, 1],
  [4, 0],
];

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

// Lightweight analytical land-mass weighting so dotted globe clearly reads as real continents
function isApproxLand(lat: number, lng: number): boolean {
  const regions: [number, number, number, number][] = [
    // [latMin, latMax, lngMin, lngMax]
    [15, 68, -135, -62], // North America
    [-52, 12, -80, -36], // South America
    [36, 68, -10, 42], // Europe
    [-34, 34, -17, 50], // Africa
    [8, 68, 42, 145], // Asia
    [-40, -12, 112, 154], // Australia
  ];
  for (const [a, b, c, d] of regions) {
    if (lat >= a && lat <= b && lng >= c && lng <= d) {
      const edgeNoise = Math.sin(lat * 0.25) * Math.cos(lng * 0.18);
      if (edgeNoise > -0.58) return true;
    }
  }
  return false;
}

export function AuraGlobe3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('tokyo');
  const focusFnRef = useRef<((city: CityNode) => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0.2, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const R = 1.95;

    // Dark translucent core sphere with subtle Fresnel atmospheric rim shader
    const coreGeo = new THREE.SphereGeometry(R * 0.992, 64, 64);
    const coreMat = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float f = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.0);
          vec3 base = vec3(0.045, 0.05, 0.072);
          vec3 rim = vec3(0.91, 0.79, 0.63) * f * 0.75 + vec3(0.42, 0.68, 0.95) * f * 0.25;
          gl_FragColor = vec4(base + rim, 0.96);
        }
      `,
      transparent: true,
    });
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // Outer subtle atmospheric halo
    const atmoGeo = new THREE.SphereGeometry(R * 1.11, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(0.91, 0.79, 0.63, intensity * 0.42);
        }
      `,
    });
    globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // 2,800 Fibonacci dotted continent matrix
    const dotPositions: number[] = [];
    const dotColors: number[] = [];
    const N = 3400;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const radAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const x = Math.cos(theta) * radAtY;
      const z = Math.sin(theta) * radAtY;
      const lat = Math.asin(y) * (180 / Math.PI);
      const lng = Math.atan2(z, -x) * (180 / Math.PI);
      const land = isApproxLand(lat, lng);
      if (!land && i % 4 !== 0) continue;

      dotPositions.push(x * R, y * R, z * R);
      if (land) {
        dotColors.push(0.96, 0.93, 0.87);
      } else {
        dotColors.push(0.28, 0.31, 0.38);
      }
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    dotGeo.setAttribute('color', new THREE.Float32BufferAttribute(dotColors, 3));
    const dotMat = new THREE.PointsMaterial({
      size: 0.026,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
    });
    globeGroup.add(new THREE.Points(dotGeo, dotMat));

    // City markers + Glowing 3D Bezier flight arcs
    const cityVecs = CITIES.map((c) => latLngToVec3(c.lat, c.lng, R));
    const markerGeo = new THREE.SphereGeometry(0.036, 16, 16);
    CITIES.forEach((c, idx) => {
      const m = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: c.badgeColor }));
      m.position.copy(cityVecs[idx]);
      globeGroup.add(m);
    });

    interface FlyingArc {
      curve: THREE.QuadraticBezierCurve3;
      pulseMesh: THREE.Mesh;
      speed: number;
      offset: number;
    }

    const flyingArcs: FlyingArc[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.028, 12, 12);

    ARCS.forEach(([aIdx, bIdx], i) => {
      const start = cityVecs[aIdx];
      const end = cityVecs[bIdx];
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(R + dist * 0.28);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const pts = curve.getPoints(48);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0xe8c9a1 : 0x7dd3fc,
        transparent: true,
        opacity: 0.42,
      });
      globeGroup.add(new THREE.Line(lineGeo, lineMat));

      const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      globeGroup.add(pulseMesh);
      flyingArcs.push({ curve, pulseMesh, speed: 0.24 + (i % 3) * 0.07, offset: i * 0.19 });
    });

    // Interactive drag + smooth focus rotation
    let rotY = -2.1;
    let rotX = 0.28;
    let targetRotY: number | null = null;
    let targetRotX: number | null = null;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    focusFnRef.current = (city: CityNode) => {
      // Compute globe rotation that faces selected city toward camera (+Z)
      const lngRad = (city.lng + 90) * (Math.PI / 180);
      const latRad = city.lat * (Math.PI / 180);
      targetRotY = -lngRad;
      targetRotX = THREE.MathUtils.clamp(latRad * 0.65, -0.75, 0.75);
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      targetRotY = null;
      targetRotX = null;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.007;
      rotX = THREE.MathUtils.clamp(rotX + (e.clientY - lastY) * 0.006, -0.9, 0.9);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    container.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const worldPos = new THREE.Vector3();
    const projPos = new THREE.Vector3();
    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(container, (v) => {
      isVisible = v;
    });
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!isVisible) return;
      const t = clock.getElapsedTime();

      if (!dragging) {
        if (targetRotY !== null && targetRotX !== null) {
          rotY += (targetRotY - rotY) * 0.065;
          rotX += (targetRotX - rotX) * 0.065;
          if (Math.abs(targetRotY - rotY) < 0.005) {
            targetRotY = null;
            targetRotX = null;
          }
        } else {
          rotY += 0.0024;
        }
      }

      globeGroup.rotation.y = rotY;
      globeGroup.rotation.x = rotX;
      globeGroup.updateMatrixWorld();

      // Update glowing pulse travelers along 3D flight arcs
      for (const fa of flyingArcs) {
        const u = (t * fa.speed + fa.offset) % 1;
        fa.curve.getPoint(u, fa.pulseMesh.position);
      }

      // Zero-rerender direct DOM GPU transform for 3D-projected city avatar tooltips
      if (container) {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        for (let idx = 0; idx < CITIES.length; idx++) {
          const el = labelRefs.current[idx];
          if (!el) continue;
          worldPos.copy(cityVecs[idx]).applyMatrix4(globeGroup.matrixWorld);
          const visible = worldPos.z > 0.25;
          projPos.copy(worldPos).project(camera);
          const x = (projPos.x * 0.5 + 0.5) * cw;
          const y = (-projPos.y * 0.5 + 0.5) * ch;
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -135%)`;
          el.style.opacity = visible ? '1' : '0';
        }
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      container.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      coreMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      dotGeo.dispose();
      dotMat.dispose();
      markerGeo.dispose();
      pulseGeo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleCityClick = (city: CityNode) => {
    soundEngine.tick(680, 0.035, 0.04);
    setSelectedCity(city.id);
    focusFnRef.current?.(city);
  };

  return (
    <section
      id="aura-globe"
      className="relative w-full bg-[#0a0a0c] py-24 md:py-32 px-6 md:px-12 border-t border-white/[0.08]"
    >
      <div className="max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left editorial SaaS-grade storytelling + interactive city selector */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#e8c9a1]">
            <Globe2 className="w-3.5 h-3.5" />
            <span>03 // GLOBAL SPATIAL NETWORK</span>
          </div>

          <h2 className="font-editorial text-4xl md:text-6xl font-normal leading-[1.02] text-[#faf8f4]">
            Idea to flagship
            <br />
            in <span className="italic text-[#e8c9a1]">hours,</span> not days.
          </h2>

          <p className="text-sm text-white/58 leading-relaxed max-w-md">
            Inspired by Aceternity UI &amp; Stripe’s signature 3D Globe—drag freely across 3,400
            spatial coordinates or select a studio hub below to orbit live flight arcs.
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            {CITIES.map((c) => {
              const active = selectedCity === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => handleCityClick(c)}
                  className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all ${
                    active
                      ? 'bg-white/[0.09] border-[#e8c9a1]/50 text-white'
                      : 'bg-white/[0.025] border-white/[0.08] text-white/65 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center font-mono-tech text-[10px] font-bold text-[#0a0a0c] shrink-0"
                    style={{ backgroundColor: c.badgeColor }}
                  >
                    {c.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{c.name}</div>
                    <div className="text-[10px] text-white/45 truncate">{c.role}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 3D Interactive Globe with Live 3D-Projected Avatar Tooltips */}
        <div className="lg:col-span-7 relative h-[520px] md:h-[600px] rounded-[28px] bg-gradient-to-b from-[#111218] to-[#09090d] border border-white/[0.08] overflow-hidden">
          <div
            ref={mountRef}
            data-cursor="ORBIT"
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />

          {/* Live 3D-Projected City Avatar Tooltips (zero React re-renders!) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {CITIES.map((city, idx) => (
              <div
                key={city.id}
                ref={(el) => {
                  labelRefs.current[idx] = el;
                }}
                style={{ opacity: 0 }}
                className="absolute top-0 left-0 will-change-transform transition-opacity duration-200"
              >
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#111218]/90 border border-white/15 shadow-xl whitespace-nowrap">
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center font-mono-tech text-[8px] font-bold text-[#0a0a0c]"
                    style={{ backgroundColor: city.badgeColor }}
                  >
                    {city.initials}
                  </span>
                  <span className="text-[11px] font-medium text-white/95">{city.name}</span>
                  <MapPin className="w-2.5 h-2.5 text-[#e8c9a1]" />
                </div>
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute bottom-5 inset-x-6 flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/40">
            <span>DRAG TO ROTATE GLOBE · CLICK CITY TO FOCUS</span>
            <span>LIVE 3D ARC TELEMETRY</span>
          </div>
        </div>
      </div>
    </section>
  );
}
