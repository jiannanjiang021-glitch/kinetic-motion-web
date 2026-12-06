import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ArrowDown, Zap, Orbit, Dna, Atom } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';
import type { ThemePreset } from './DirectorHud';

gsap.registerPlugin(ScrollTrigger);

type Formation = 'cluster' | 'ring' | 'helix';

interface Hero3DStageProps {
  theme: ThemePreset;
  onExplore: () => void;
}

interface PhysicsBody {
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  radius: number;
  clusterHome: THREE.Vector3;
  ringHome: THREE.Vector3;
  helixHome: THREE.Vector3;
}

const ACCENT_HEX: Record<ThemePreset, number> = {
  obsidian: 0x2b4bff,
  chrome: 0xd8dee9,
  acid: 0xc8ff2e,
};

const FORMATIONS: { id: Formation; label: string; icon: typeof Atom }[] = [
  { id: 'cluster', label: 'CLUSTER', icon: Atom },
  { id: 'ring', label: 'ORBIT RING', icon: Orbit },
  { id: 'helix', label: 'HELIX', icon: Dna },
];

function createCrossGeometryGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const armGeo = new THREE.CapsuleGeometry(0.32, 1.05, 10, 20);
  const armX = new THREE.Mesh(armGeo, material);
  armX.rotation.z = Math.PI / 2;
  const armY = new THREE.Mesh(armGeo, material);
  const armZ = new THREE.Mesh(armGeo, material);
  armZ.rotation.x = Math.PI / 2;
  group.add(armX, armY, armZ);
  return group;
}

export function Hero3DStage({ theme, onExplore }: Hero3DStageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const accentMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const lightAccentRef = useRef<THREE.PointLight | null>(null);
  const starMatRef = useRef<THREE.PointsMaterial | null>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const triggerImpulseRef = useRef<((strength?: number) => void) | null>(null);
  const formationRef = useRef<Formation>('cluster');

  const [formation, setFormation] = useState<Formation>('cluster');
  const [pulseCount, setPulseCount] = useState(0);

  const switchFormation = (next: Formation) => {
    formationRef.current = next;
    setFormation(next);
    soundEngine.tick(next === 'cluster' ? 560 : next === 'ring' ? 720 : 880, 0.045, 0.055);
    triggerImpulseRef.current?.(0.16);
  };

  useEffect(() => {
    const hex = ACCENT_HEX[theme];
    if (accentMatRef.current) {
      accentMatRef.current.color.setHex(hex);
      accentMatRef.current.emissive.setHex(hex);
      accentMatRef.current.emissiveIntensity = theme === 'chrome' ? 0.06 : 0.2;
    }
    if (lightAccentRef.current) {
      lightAccentRef.current.color.setHex(hex);
    }
    if (starMatRef.current) {
      starMatRef.current.color.setHex(theme === 'obsidian' ? 0x8ea8ff : hex);
    }
    if (haloMatRef.current) {
      haloMatRef.current.color.setHex(hex);
    }
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0, 12.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.26;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(7, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9fb8ff, 1.55);
    rimLight.position.set(-9, -4, -6);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(ACCENT_HEX[theme], 32, 28);
    accentLight.position.set(4.5, -2.5, 6);
    scene.add(accentLight);
    lightAccentRef.current = accentLight;

    // 1,400 3D spatial stardust particles for cinematic depth
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 4.2 + Math.random() * 14;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.72;
      starPos[i * 3 + 2] = r * Math.cos(ph) - 2.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: theme === 'obsidian' ? 0x8ea8ff : ACCENT_HEX[theme],
      size: 0.045,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    starMatRef.current = starMat;
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Architectural wireframe orbital rings behind cluster
    const haloGeo = new THREE.TorusGeometry(3.85, 0.008, 8, 128);
    const haloMat = new THREE.MeshBasicMaterial({
      color: ACCENT_HEX[theme],
      transparent: true,
      opacity: 0.28,
    });
    haloMatRef.current = haloMat;
    const halo1 = new THREE.Mesh(haloGeo, haloMat);
    halo1.rotation.x = Math.PI * 0.38;
    const halo2 = new THREE.Mesh(haloGeo, haloMat);
    halo2.scale.setScalar(1.24);
    halo2.rotation.y = Math.PI * 0.25;
    halo2.rotation.x = -Math.PI * 0.32;
    scene.add(halo1, halo2);

    // Luxury tactile PBR materials
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1118,
      roughness: 0.2,
      metalness: 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: ACCENT_HEX[theme],
      emissive: ACCENT_HEX[theme],
      emissiveIntensity: 0.2,
      roughness: 0.12,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    accentMatRef.current = accentMat;

    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef2f9,
      roughness: 0.07,
      metalness: 0.96,
      clearcoat: 0.7,
      clearcoatRoughness: 0.06,
    });

    const capsuleGeo = new THREE.CapsuleGeometry(0.42, 0.95, 10, 22);
    const torusGeo = new THREE.TorusGeometry(0.56, 0.21, 18, 42);
    const sphereGeo = new THREE.SphereGeometry(0.54, 28, 28);

    const cluster = new THREE.Group();
    scene.add(cluster);

    const bodies: PhysicsBody[] = [];
    const total = 30;

    for (let i = 0; i < total; i++) {
      const matPick = i % 3 === 0 ? accentMat : i % 3 === 1 ? obsidianMat : chromeMat;
      let mesh: THREE.Object3D;
      let radius = 0.72;

      if (i % 4 === 0 || i % 4 === 1) {
        mesh = createCrossGeometryGroup(matPick);
        const s = 0.72 + (i % 3) * 0.1;
        mesh.scale.setScalar(s);
        radius = 0.86 * s;
      } else if (i % 4 === 2) {
        mesh = new THREE.Mesh(torusGeo, matPick);
        const s = 0.86 + (i % 2) * 0.14;
        mesh.scale.setScalar(s);
        radius = 0.72 * s;
      } else {
        mesh = new THREE.Mesh(i % 2 === 0 ? capsuleGeo : sphereGeo, matPick);
        const s = 0.84 + (i % 3) * 0.11;
        mesh.scale.setScalar(s);
        radius = 0.66 * s;
      }

      // 1) Magnetic Cluster home
      const phi = Math.acos(1 - (2 * (i + 0.5)) / total);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spread = 2.6 + (i % 4) * 0.5;
      const pos = new THREE.Vector3(
        spread * Math.sin(phi) * Math.cos(theta),
        spread * Math.sin(phi) * Math.sin(theta) * 0.84,
        spread * Math.cos(phi) * 0.75,
      );

      // 2) Orbital Ring home
      const ringA = (i / total) * Math.PI * 2;
      const ringR = 3.55 + (i % 2 === 0 ? 0.35 : -0.35);
      const ringHome = new THREE.Vector3(
        Math.cos(ringA) * ringR,
        Math.sin(ringA) * ringR * 0.62,
        Math.sin(ringA * 2) * 0.9,
      );

      // 3) Double DNA Helix home
      const strand = i % 2 === 0 ? 1 : -1;
      const norm = i / (total - 1) - 0.5;
      const helixA = norm * Math.PI * 4.2 + (strand > 0 ? 0 : Math.PI);
      const helixHome = new THREE.Vector3(
        norm * 8.4,
        Math.sin(helixA) * 2.15,
        Math.cos(helixA) * 1.9,
      );

      mesh.position.copy(pos);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      cluster.add(mesh);

      bodies.push({
        mesh,
        pos,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.04,
          (Math.random() - 0.5) * 0.04,
          (Math.random() - 0.5) * 0.04,
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.015,
          (Math.random() - 0.5) * 0.015,
          (Math.random() - 0.5) * 0.015,
        ),
        radius,
        clusterHome: pos.clone().multiplyScalar(0.18),
        ringHome,
        helixHome,
      });
    }

    const mouseNdc = new THREE.Vector2(99, 99);
    const pointer3D = new THREE.Vector3(99, 99, 0);
    const smoothPointer3D = new THREE.Vector3(0, 0, 0);
    const raycaster = new THREE.Raycaster();
    const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let pointerActive = false;

    const onPointerMove = (e: MouseEvent) => {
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

    const triggerImpulse = (strength = 0.32) => {
      soundEngine.pulse();
      setPulseCount((c) => c + 1);
      for (const b of bodies) {
        const dir = b.pos.clone().normalize();
        if (dir.lengthSq() < 0.001) dir.set(Math.random() - 0.5, Math.random() - 0.5, 0.2).normalize();
        const power = strength + Math.random() * 0.22;
        b.vel.addScaledVector(dir, power);
        b.rotVel.add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.11,
            (Math.random() - 0.5) * 0.11,
            (Math.random() - 0.5) * 0.11,
          ),
        );
      }
    };
    triggerImpulseRef.current = triggerImpulse;

    window.addEventListener('mousemove', onPointerMove, { passive: true });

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

    const headlineLeft = section.querySelector<HTMLElement>('.hero-split-left');
    const headlineRight = section.querySelector<HTMLElement>('.hero-split-right');
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
      },
    });
    if (headlineLeft && headlineRight) {
      tl.to(headlineLeft, { xPercent: -26, opacity: 0.12, ease: 'none' }, 0).to(
        headlineRight,
        { xPercent: 26, opacity: 0.12, ease: 'none' },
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
    const homeTarget = new THREE.Vector3();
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
      const form = formationRef.current;

      if (pointerActive) {
        smoothPointer3D.lerp(pointer3D, 0.16);
      }

      const camTargetX = pointerActive ? mouseNdc.x * 0.85 : Math.sin(t * 0.35) * 0.38;
      const camTargetY = pointerActive ? mouseNdc.y * 0.55 : Math.cos(t * 0.25) * 0.28;
      camera.position.x += (camTargetX - camera.position.x) * 0.05;
      camera.position.y += (camTargetY - camera.position.y) * 0.05;
      camera.position.z = 12.8 - sp * 4.4;
      camera.lookAt(0, 0, 0);

      cluster.rotation.y = Math.sin(t * 0.22) * 0.18 + sp * 0.9;
      cluster.rotation.x = Math.cos(t * 0.17) * 0.08;

      starField.rotation.y = t * 0.045 + (pointerActive ? mouseNdc.x * 0.15 : 0);
      starField.rotation.x = t * 0.02 + (pointerActive ? mouseNdc.y * 0.1 : 0);

      halo1.rotation.z = t * 0.18;
      halo2.rotation.z = -t * 0.14;

      accentLight.position.x +=
        ((pointerActive ? smoothPointer3D.x * 0.95 : Math.sin(t) * 4.8) - accentLight.position.x) * 0.06;
      accentLight.position.y +=
        ((pointerActive ? smoothPointer3D.y * 0.95 : Math.cos(t * 0.8) * 3.2) - accentLight.position.y) * 0.06;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (form === 'cluster') {
          homeTarget.copy(b.clusterHome);
          homeTarget.y += Math.sin(t * 1.15 + i * 0.7) * 0.18;
          homeTarget.x += Math.cos(t * 0.85 + i * 0.5) * 0.16;
        } else if (form === 'ring') {
          const rotA = t * 0.55;
          const cosA = Math.cos(rotA);
          const sinA = Math.sin(rotA);
          homeTarget.set(
            b.ringHome.x * cosA - b.ringHome.z * sinA,
            b.ringHome.y + Math.sin(t * 1.6 + i * 0.4) * 0.22,
            b.ringHome.x * sinA + b.ringHome.z * cosA,
          );
        } else {
          const phase = t * 1.45;
          const strand = i % 2 === 0 ? 1 : -1;
          const norm = i / (total - 1) - 0.5;
          const a = norm * Math.PI * 4.2 + phase + (strand > 0 ? 0 : Math.PI);
          homeTarget.set(b.helixHome.x, Math.sin(a) * 2.1, Math.cos(a) * 1.9);
        }

        const stiffness = form === 'cluster' ? 0.012 : 0.026;
        diff.copy(homeTarget).sub(b.pos);
        b.vel.addScaledVector(diff, stiffness);

        if (pointerActive) {
          diff.copy(b.pos).sub(smoothPointer3D);
          const dist = diff.length();
          const influence = 3.45;
          if (dist < influence && dist > 0.001) {
            const force = Math.pow(1 - dist / influence, 2) * 0.135;
            b.vel.addScaledVector(diff.normalize(), force);
            b.rotVel.x += force * 0.16;
            b.rotVel.y -= force * 0.16;
          }
        }

        b.vel.multiplyScalar(form === 'cluster' ? 0.91 : 0.86);
        b.rotVel.multiplyScalar(0.96);

        b.pos.add(b.vel);
        b.mesh.position.copy(b.pos);
        b.mesh.rotation.x += b.rotVel.x + 0.0028;
        b.mesh.rotation.y += b.rotVel.y + 0.0036;
        b.mesh.rotation.z += b.rotVel.z;
      }

      if (form === 'cluster') {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            diff.copy(b.pos).sub(a.pos);
            const dist = diff.length();
            const minDist = a.radius + b.radius + 0.06;
            if (dist < minDist && dist > 0.0001) {
              const overlap = (minDist - dist) * 0.5;
              diff.divideScalar(dist);
              a.pos.addScaledVector(diff, -overlap);
              b.pos.addScaledVector(diff, overlap);
              a.vel.addScaledVector(diff, -overlap * 0.18);
              b.vel.addScaledVector(diff, overlap * 0.18);
            }
          }
        }
      }

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('resize', onResize);
      st.kill();
      tl.kill();
      starGeo.dispose();
      starMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      capsuleGeo.dispose();
      torusGeo.dispose();
      sphereGeo.dispose();
      obsidianMat.dispose();
      accentMat.dispose();
      chromeMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#06070a] flex flex-col justify-between pt-24 pb-8 px-6 md:px-10"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, var(--accent-glow) 0%, rgba(6,7,10,0) 60%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 film-grain opacity-45" />

      <div
        ref={mountRef}
        onClick={() => triggerImpulseRef.current?.(0.35)}
        data-cursor="DETONATE"
        className="absolute inset-0 z-10"
      />

      <div className="relative z-20 pointer-events-none flex flex-wrap items-start justify-between gap-4 pt-3">
        <div className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-white/55 space-y-1">
          <div>ACT 01 // 3D MORPHING RIGID-BODY STAGE</div>
          <div className="text-white/35">30 PBR MESHES · 1,400 STARDUST · LIVE MORPH</div>
        </div>

        {/* 3D Formation Morph Switcher */}
        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-full glass-panel">
          {FORMATIONS.map((f) => {
            const Icon = f.icon;
            const active = formation === f.id;
            return (
              <button
                key={f.id}
                onClick={() => switchFormation(f.id)}
                className={`relative px-3.5 py-1.5 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.14em] flex items-center gap-1.5 transition-colors ${
                  active ? 'text-black font-bold' : 'text-white/65 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hero-formation-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <Icon className="relative z-10 w-3 h-3" />
                <span className="relative z-10 whitespace-nowrap">{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative z-20 pointer-events-none my-auto py-8 select-none">
        <div className="flex flex-col items-center text-center">
          <div className="hero-split-left font-display font-extrabold text-[clamp(3.6rem,11.2vw,10.5rem)] leading-[0.86] tracking-[-0.045em] text-white mix-blend-difference">
            KINETIC
          </div>
          <div className="hero-split-right flex items-baseline gap-4 md:gap-7 -mt-2 md:-mt-4">
            <span className="font-editorial italic text-[clamp(3.6rem,11vw,10.2rem)] leading-[0.9] text-[#f3f2ee] mix-blend-difference">
              Atelier
            </span>
            <span className="hidden sm:inline-block font-mono-tech text-xs md:text-sm uppercase tracking-[0.26em] text-white/80 border border-white/25 rounded-full px-3.5 py-1 backdrop-blur-md">
              MAX OVERDRIVE
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-20 flex flex-wrap items-end justify-between gap-6 border-t hairline pt-5">
        <div className="flex items-center gap-6 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-white/60">
          <div>
            <span className="text-white/35 block text-[10px]">FORMATION</span>
            <span className="text-white uppercase">{formation}</span>
          </div>
          <div className="h-6 w-px bg-white/15" />
          <div>
            <span className="text-white/35 block text-[10px]">GRAVITY PULSES</span>
            <span className="text-white tabular-nums">{String(pulseCount).padStart(2, '0')} FIRED</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => triggerImpulseRef.current?.(0.38)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full glass-panel hover:bg-white hover:text-black text-xs font-mono-tech uppercase tracking-[0.16em] transition-all duration-200"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Detonate</span>
          </button>

          <button
            onClick={() => {
              soundEngine.tick(620);
              onExplore();
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black hover:bg-[var(--accent-primary)] hover:text-white text-xs font-mono-tech font-semibold uppercase tracking-[0.16em] transition-all duration-200"
          >
            <span>Enter Fluid & Shader Lab</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
