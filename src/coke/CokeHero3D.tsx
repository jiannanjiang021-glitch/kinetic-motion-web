import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ArrowDown, Sparkles, Flame } from 'lucide-react';
import {
  buildProceduralCokeCan,
  createCanLabelTexture,
  createCondensationMaps,
  createIceCubeMesh,
  FLAVOR_SPECS,
  type CokeCanParts,
  type CokeFlavor,
} from './cokeTextures';
import { cokeSound } from './cokeSound';
import { observeVisibility } from '../utils/visibility';

gsap.registerPlugin(ScrollTrigger);

interface CokeHero3DProps {
  flavor: CokeFlavor;
  setFlavor: (f: CokeFlavor) => void;
  onExplore: () => void;
}

interface IceBody {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  home: THREE.Vector3;
}

const FLAVORS: CokeFlavor[] = ['classic', 'zero', 'y3000'];

export function CokeHero3D({ flavor, setFlavor, onExplore }: CokeHero3DProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canRef = useRef<CokeCanParts | null>(null);
  const accentLightRef = useRef<THREE.PointLight | null>(null);
  const spinBoostRef = useRef(0);
  const shakeFnRef = useRef<(() => void) | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  // Dynamic 360-degree spin swap when switching flavor
  useEffect(() => {
    const can = canRef.current;
    if (!can) return;
    const oldMap = can.bodyMaterial.map;
    const newMap = createCanLabelTexture(flavor);
    can.bodyMaterial.map = newMap;
    can.bodyMaterial.metalness = flavor === 'zero' ? 0.52 : flavor === 'y3000' ? 0.88 : 0.64;
    can.bodyMaterial.needsUpdate = true;
    oldMap?.dispose();

    spinBoostRef.current = 0.42;
    if (accentLightRef.current) {
      accentLightRef.current.color.setHex(FLAVOR_SPECS[flavor].accentNum);
    }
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
    camera.position.set(0, 0.15, 9.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // High-contrast studio beverage lighting
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(5, 8, 7);
    scene.add(keyLight);

    const rimWarm = new THREE.DirectionalLight(0xffa45b, 1.45);
    rimWarm.position.set(-7, -3, -5);
    scene.add(rimWarm);

    const accentLight = new THREE.PointLight(FLAVOR_SPECS[flavor].accentNum, 36, 22);
    accentLight.position.set(-3.5, 1.5, 4.5);
    scene.add(accentLight);
    accentLightRef.current = accentLight;

    // Build main 330ml chilled can
    const condensation = createCondensationMaps();
    const can = buildProceduralCokeCan(flavor, condensation);
    can.root.rotation.z = -0.14;
    scene.add(can.root);
    canRef.current = can;

    // Fast single-pass crystalline ice PBR material (avoids transmission double-scene render target!)
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      emissive: 0x16293d,
      emissiveIntensity: 0.25,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.2,
      transparent: true,
      opacity: 0.72,
    });

    const iceBodies: IceBody[] = [];
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.25;
      const radius = 2.45 + (i % 3) * 0.72;
      const home = new THREE.Vector3(
        Math.cos(angle) * radius * 1.18,
        ((i % 5) - 2) * 0.78,
        Math.sin(angle) * radius * 0.65 - 0.3,
      );
      const scale = 0.32 + (i % 4) * 0.095;
      const mesh = createIceCubeMesh(iceMat, scale);
      mesh.position.copy(home);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(mesh);
      iceBodies.push({
        mesh,
        pos: home.clone(),
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.014,
          (Math.random() - 0.5) * 0.014,
          (Math.random() - 0.5) * 0.014,
        ),
        home,
      });
    }

    // 900 rising effervescent carbonation micro-bubbles
    const bubbleCount = 900;
    const bPos = new Float32Array(bubbleCount * 3);
    const bSpeed = new Float32Array(bubbleCount);
    for (let i = 0; i < bubbleCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 14;
      bPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      bPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
      bSpeed[i] = 0.008 + Math.random() * 0.022;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    const bMat = new THREE.PointsMaterial({
      color: 0xffd7a8,
      size: 0.055,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bubbles = new THREE.Points(bGeo, bMat);
    scene.add(bubbles);

    // Mouse 3D ray projection
    const mouseNdc = new THREE.Vector2(99, 99);
    const pointer3D = new THREE.Vector3(99, 99, 0);
    const smoothPointer3D = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let pointerActive = false;
    let lastClinkTime = 0;

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (e.clientY > rect.bottom + 120) {
        pointerActive = false;
        return;
      }
      pointerActive = true;
      mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      raycaster.ray.intersectPlane(planeZ, pointer3D);
    };

    let shakeEnergy = 0;
    const triggerShake = () => {
      cokeSound.popAndFizz();
      shakeEnergy = 1.0;
      spinBoostRef.current = 0.34;
      setShakeCount((c) => c + 1);
      for (const ib of iceBodies) {
        const dir = ib.pos.clone().normalize();
        ib.vel.addScaledVector(dir, 0.24 + Math.random() * 0.2);
        ib.rotVel.add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.14,
            (Math.random() - 0.5) * 0.14,
            (Math.random() - 0.5) * 0.14,
          ),
        );
      }
    };
    shakeFnRef.current = triggerShake;

    window.addEventListener('mousemove', onMove, { passive: true });

    // Scroll-driven headline split + camera dive
    const scrollState = { progress: 0 };
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        scrollState.progress = self.progress;
      },
    });

    const leftText = section.querySelector<HTMLElement>('.coke-split-l');
    const rightText = section.querySelector<HTMLElement>('.coke-split-r');
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
      },
    });
    if (leftText && rightText) {
      tl.to(leftText, { xPercent: -24, opacity: 0.12, ease: 'none' }, 0).to(
        rightText,
        { xPercent: 24, opacity: 0.12, ease: 'none' },
        0,
      );
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const diff = new THREE.Vector3();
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
      const sp = scrollState.progress;

      if (pointerActive) smoothPointer3D.lerp(pointer3D, 0.16);
      shakeEnergy *= 0.91;
      spinBoostRef.current *= 0.93;

      // Dynamic camera orbit
      const camX = pointerActive ? mouseNdc.x * 0.7 : Math.sin(t * 0.35) * 0.32;
      const camY = (pointerActive ? mouseNdc.y * 0.45 : Math.cos(t * 0.28) * 0.2) + 0.15;
      camera.position.x += (camX - camera.position.x) * 0.05;
      camera.position.y += (camY - camera.position.y) * 0.05;
      camera.position.z = 9.6 - sp * 3.1;
      camera.lookAt(0, 0, 0);

      // Zero-gravity chilled can motion + shake jitter
      can.root.position.y = Math.sin(t * 1.45) * 0.18 + (Math.random() - 0.5) * shakeEnergy * 0.22;
      can.root.position.x = (Math.random() - 0.5) * shakeEnergy * 0.22;
      can.root.rotation.y += 0.0065 + spinBoostRef.current + sp * 0.04;
      const targetTiltX = pointerActive ? mouseNdc.y * 0.22 : Math.sin(t * 0.6) * 0.06;
      const targetTiltZ = -0.14 - (pointerActive ? mouseNdc.x * 0.18 : 0) - sp * 0.35;
      can.root.rotation.x += (targetTiltX - can.root.rotation.x) * 0.06;
      can.root.rotation.z += (targetTiltZ - can.root.rotation.z) * 0.06;

      // Floating ice cube physics + pointer collisions
      for (let i = 0; i < iceBodies.length; i++) {
        const ib = iceBodies[i];
        const targetX = ib.home.x + Math.cos(t * 0.7 + i) * 0.22;
        const targetY = ib.home.y + Math.sin(t * 0.9 + i * 0.8) * 0.25;
        const targetZ = ib.home.z + Math.sin(t * 0.5 + i) * 0.18;

        ib.vel.x += (targetX - ib.pos.x) * 0.015;
        ib.vel.y += (targetY - ib.pos.y) * 0.015;
        ib.vel.z += (targetZ - ib.pos.z) * 0.015;

        if (pointerActive) {
          diff.copy(ib.pos).sub(smoothPointer3D);
          const dist = diff.length();
          if (dist < 2.25 && dist > 0.001) {
            const f = Math.pow(1 - dist / 2.25, 2) * 0.11;
            ib.vel.addScaledVector(diff.normalize(), f);
            ib.rotVel.x += f * 0.2;
            ib.rotVel.y += f * 0.2;
            const nowMs = performance.now();
            if (f > 0.035 && nowMs - lastClinkTime > 160) {
              lastClinkTime = nowMs;
              cokeSound.iceClink((i % 5) - 2);
            }
          }
        }

        ib.vel.multiplyScalar(0.9);
        ib.rotVel.multiplyScalar(0.965);
        ib.pos.add(ib.vel);
        ib.mesh.position.copy(ib.pos);
        ib.mesh.rotation.x += ib.rotVel.x + 0.004;
        ib.mesh.rotation.y += ib.rotVel.y + 0.005;
      }

      // Rising fizz bubbles (accelerate during shake!)
      const posAttr = bGeo.getAttribute('position') as THREE.BufferAttribute;
      const speedMult = 1 + shakeEnergy * 5.5;
      for (let i = 0; i < bubbleCount; i++) {
        let y = posAttr.getY(i) + bSpeed[i] * speedMult;
        const x = posAttr.getX(i) + Math.sin(t * 2 + i) * 0.003;
        if (y > 4.6) y = -4.6;
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
      st.kill();
      tl.kill();
      can.dispose();
      condensation.bumpMap.dispose();
      condensation.roughnessMap.dispose();
      iceMat.dispose();
      bGeo.dispose();
      bMat.dispose();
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
      id="coke-hero"
      ref={sectionRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#090506] flex flex-col justify-between pt-24 pb-8 px-6 md:px-10"
    >
      {/* Dynamic flavor atmospheric spotlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${spec.bgTint} 0%, rgba(9,5,6,0) 60%)`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 film-grain opacity-35" />

      {/* Fullscreen interactive Three.js 3D chilled can + ice cubes stage */}
      <div
        ref={mountRef}
        onClick={() => shakeFnRef.current?.()}
        data-cursor="SHAKE"
        className="absolute inset-0 z-10"
      />

      {/* Top editorial bar + 3-Flavor Instant 360° Morph Switcher */}
      <div className="relative z-20 pointer-events-none flex flex-wrap items-start justify-between gap-4 pt-3">
        <div className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-white/60 space-y-1">
          <div style={{ color: spec.accentHex }}>ACT 01 // ZERO-GRAVITY 3.5°C CHILL</div>
          <div className="text-white/40">{spec.tagline}</div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-full glass-panel">
          {FLAVORS.map((f) => {
            const active = flavor === f;
            const fs = FLAVOR_SPECS[f];
            return (
              <button
                key={f}
                onClick={() => {
                  cokeSound.iceClink(f === 'classic' ? 0 : f === 'zero' ? 1 : 2);
                  setFlavor(f);
                }}
                className={`relative px-3.5 py-1.5 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.14em] flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active ? 'text-black font-bold' : 'text-white/70 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="coke-flavor-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <span
                  className="relative z-10 w-2 h-2 rounded-full border border-black/20"
                  style={{ backgroundColor: fs.accentHex }}
                />
                <span className="relative z-10">{fs.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center monumental editorial title behind/around the 3D can */}
      <div className="relative z-20 pointer-events-none my-auto py-6 select-none">
        <div className="flex flex-col items-center text-center">
          <div className="coke-split-l font-display font-extrabold text-[clamp(3.6rem,11.6vw,10.8rem)] leading-[0.84] tracking-[-0.045em] text-white/95 drop-shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
            TASTE
          </div>
          <div className="coke-split-r flex items-baseline gap-4 md:gap-7 -mt-2 md:-mt-4">
            <span
              className="font-editorial italic text-[clamp(3.8rem,11.5vw,10.5rem)] leading-[0.88] drop-shadow-[0_12px_40px_rgba(0,0,0,0.65)]"
              style={{ color: spec.accentHex }}
            >
              the Fizz
            </span>
            <span className="hidden sm:inline-block font-mono-tech text-xs uppercase tracking-[0.26em] text-white/80 border border-white/25 rounded-full px-3.5 py-1 bg-black/35 backdrop-blur-md">
              3.5°C REALTIME
            </span>
          </div>
        </div>
      </div>

      {/* Bottom telemetry & direct actions */}
      <div className="relative z-20 flex flex-wrap items-end justify-between gap-6 border-t hairline pt-5">
        <div className="flex items-center gap-6 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-white/60">
          <div>
            <span className="text-white/35 block text-[10px]">CONDENSATION</span>
            <span className="text-white">1,650 DROPLETS</span>
          </div>
          <div className="h-6 w-px bg-white/15" />
          <div>
            <span className="text-white/35 block text-[10px]">SHAKES TRIGGERED</span>
            <span className="text-white tabular-nums">{String(shakeCount).padStart(2, '0')}X</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => shakeFnRef.current?.()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full glass-panel hover:bg-white hover:text-black text-xs font-mono-tech uppercase tracking-[0.16em] transition-all duration-200"
          >
            <Flame className="w-3.5 h-3.5" style={{ color: spec.accentHex }} />
            <span>Shake Can</span>
          </button>

          <button
            onClick={() => {
              cokeSound.iceClink(1);
              onExplore();
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-mono-tech font-semibold uppercase tracking-[0.16em] transition-all duration-200 hover:brightness-115"
            style={{ backgroundColor: spec.accentHex }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explode Anatomy</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
