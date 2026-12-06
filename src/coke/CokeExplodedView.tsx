import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Layers } from 'lucide-react';
import {
  buildProceduralCokeCan,
  createCanLabelTexture,
  createCondensationMaps,
  createIceCubeMesh,
  FLAVOR_SPECS,
  type CokeCanParts,
  type CokeFlavor,
} from './cokeTextures';
import { observeVisibility } from '../utils/visibility';

gsap.registerPlugin(ScrollTrigger);

interface CokeExplodedViewProps {
  flavor: CokeFlavor;
}

const CALLOUTS = [
  {
    code: '01 // PULL-TAB MECHANISM',
    title: 'Precision Acoustic Pop',
    detail: 'Aerospace-grade scored aluminum tab engineered for the signature crisp decompression hiss.',
    side: 'left',
    threshold: 0.15,
  },
  {
    code: '02 // 3.5°C FROST SHELL',
    title: 'Condensation Micro-Layer',
    detail: 'Sub-millimeter thermal barrier coated in 1,650 dynamic refraction droplets.',
    side: 'right',
    threshold: 0.35,
  },
  {
    code: '03 // 4.2 VOL CARBONATION',
    title: 'Hyper-Effervescent Core',
    detail: 'Pressurized caramel micro-bubbles suspended in glowing amber equilibrium.',
    side: 'left',
    threshold: 0.55,
  },
  {
    code: '04 // INFINITE RECYCLABILITY',
    title: 'Monoblock Alloy Base',
    detail: 'Dome-engineered concave base withstanding 90 PSI internal sparkling pressure.',
    side: 'right',
    threshold: 0.72,
  },
];

export function CokeExplodedView({ flavor }: CokeExplodedViewProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canRef = useRef<CokeCanParts | null>(null);
  const progressRef = useRef(0.15);
  const [explodePct, setExplodePct] = useState(15);
  const [manualOverride, setManualOverride] = useState(false);
  const manualRef = useRef(false);
  manualRef.current = manualOverride;

  useEffect(() => {
    const can = canRef.current;
    if (!can) return;
    const oldMap = can.bodyMaterial.map;
    can.bodyMaterial.map = createCanLabelTexture(flavor);
    can.bodyMaterial.needsUpdate = true;
    oldMap?.dispose();
  }, [flavor]);

  useEffect(() => {
    const container = mountRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0.25, 11.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(6, 8, 8);
    scene.add(key);

    const redRim = new THREE.PointLight(0xe61a27, 40, 24);
    redRim.position.set(-4, -1, 4);
    scene.add(redRim);

    const amberCoreLight = new THREE.PointLight(0xff9b26, 26, 18);
    amberCoreLight.position.set(3, 1, 4);
    scene.add(amberCoreLight);

    const condensation = createCondensationMaps();
    const can = buildProceduralCokeCan(flavor, condensation);
    can.coreLiquid.visible = true;
    can.bodyMaterial.transparent = true;
    scene.add(can.root);
    canRef.current = can;

    // Fast single-pass crystalline ice halo material (4x faster than transmission double-render)
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xe4f4ff,
      emissive: 0x16293d,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      envMapIntensity: 2.1,
      transparent: true,
      opacity: 0.72,
    });
    const ringIce: { mesh: THREE.Mesh; angle: number; yOff: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const mesh = createIceCubeMesh(iceMat, 0.28 + (i % 3) * 0.06);
      scene.add(mesh);
      ringIce.push({ mesh, angle: (i / 10) * Math.PI * 2, yOff: ((i % 3) - 1) * 0.85 });
    }

    // Wireframe architectural measurement rings
    const ringGeo = new THREE.TorusGeometry(2.3, 0.008, 8, 96);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe61a27, transparent: true, opacity: 0.35 });
    const measureRing = new THREE.Mesh(ringGeo, ringMat);
    measureRing.rotation.x = Math.PI / 2;
    scene.add(measureRing);

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=1200',
      pin: true,
      anticipatePin: 1,
      scrub: 0.65,
      onUpdate: (self) => {
        if (!manualRef.current) {
          progressRef.current = self.progress;
          setExplodePct(Math.round(self.progress * 100));
        }
      },
    });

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
    const stopVis = observeVisibility(section, (v) => {
      isVisible = v;
    });
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!isVisible) return;
      const t = clock.getElapsedTime();
      const p = progressRef.current;

      // Rotate entire assembly smoothly with progress
      can.root.rotation.y = t * 0.42 + p * Math.PI * 2.2;
      can.root.rotation.z = -0.18 + p * 0.28;
      can.root.rotation.x = 0.14 * Math.sin(p * Math.PI);

      // Exploded anatomy separation
      can.tabGroup.position.y = p * 1.95;
      can.tabGroup.rotation.x = p * 0.45;
      can.topLidGroup.position.y = p * 1.15;
      can.bottomBase.position.y = -p * 1.05;

      // Shell lifts slightly and turns semi-translucent to unveil glowing caramel CO2 core
      can.bodyMesh.position.x = p * 1.45;
      can.bodyMaterial.opacity = 1 - p * 0.32;
      can.coreLiquid.scale.set(0.86 + p * 0.14, 0.92 + p * 0.1, 0.86 + p * 0.14);
      can.coreLiquid.position.x = -p * 0.85;

      // Radial crystal ice halo expansion
      const haloR = 1.45 + p * 2.1;
      for (let i = 0; i < ringIce.length; i++) {
        const item = ringIce[i];
        const a = item.angle + t * 0.45 + p * 1.6;
        item.mesh.position.set(
          Math.cos(a) * haloR,
          item.yOff * (0.4 + p * 1.2) + Math.sin(t + i) * 0.12,
          Math.sin(a) * haloR * 0.65,
        );
        item.mesh.rotation.x = t * 0.6 + i;
        item.mesh.rotation.y = t * 0.5;
        item.mesh.scale.setScalar((0.26 + (i % 3) * 0.06) * (0.4 + p * 0.95));
      }

      measureRing.scale.setScalar(0.8 + p * 0.65);
      measureRing.rotation.z = t * 0.3;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      st.kill();
      can.dispose();
      condensation.bumpMap.dispose();
      condensation.roughnessMap.dispose();
      iceMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const spec = FLAVOR_SPECS[flavor];

  return (
    <section
      id="coke-anatomy"
      ref={sectionRef}
      className="relative min-h-screen w-full bg-[#0d0809] overflow-hidden flex flex-col justify-between py-20 px-6 md:px-10 border-t hairline"
    >
      {/* Background subtle blueprint grid */}
      <div className="pointer-events-none absolute inset-0 film-grain opacity-30" />

      {/* Top Header */}
      <div className="relative z-20 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.24em]" style={{ color: spec.accentHex }}>
            ACT 02 // APPLE-STYLE 3D SCROLL EXPLODED VIEW
          </div>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-[-0.03em] text-white">
            Engineered for <span className="font-editorial italic font-normal text-white/80">Crispness</span>
          </h2>
        </div>

        {/* Manual scrub slider so presenter can scrub exploded view freely while recording */}
        <div className="glass-panel rounded-2xl px-4 py-3 w-full sm:w-72 space-y-1.5">
          <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.16em] text-white/65">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3 h-3" style={{ color: spec.accentHex }} />
              EXPLODE PROGRESS
            </span>
            <span className="text-white tabular-nums">{explodePct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={explodePct}
            onChange={(e) => {
              const val = Number(e.target.value);
              setManualOverride(true);
              setExplodePct(val);
              progressRef.current = val / 100;
            }}
            className="studio-slider w-full"
          />
        </div>
      </div>

      {/* Center 3D Stage + Floating Architectural Callouts */}
      <div className="relative flex-1 my-4 flex items-center justify-center">
        <div ref={mountRef} className="absolute inset-0 z-10" />

        <div className="relative z-20 pointer-events-none w-full max-w-[1360px] grid grid-cols-1 md:grid-cols-2 gap-y-6 md:gap-x-[38vw]">
          {CALLOUTS.map((c) => {
            const active = explodePct / 100 >= c.threshold;
            return (
              <div
                key={c.code}
                className={`p-4 rounded-2xl glass-panel transition-all duration-500 ${
                  c.side === 'right' ? 'md:text-right' : ''
                } ${active ? 'opacity-100 translate-y-0' : 'opacity-25 translate-y-4'}`}
              >
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em]" style={{ color: spec.accentHex }}>
                  {c.code}
                </div>
                <div className="font-display text-lg font-bold text-white mt-1">{c.title}</div>
                <p className="text-xs text-white/60 mt-1 leading-relaxed">{c.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative z-20 flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/45 border-t hairline pt-4">
        <span>SCROLL OR DRAG SLIDER TO DISASSEMBLE 330ML MONOBLOCK</span>
        <span>THREE.JS LATHE + TRANSMISSION ICE</span>
      </div>
    </section>
  );
}
