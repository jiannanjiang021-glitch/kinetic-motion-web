import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw, Hand, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';

// Creates an ultra-crisp VIP architectural pass card texture (front & back)
function createPassTexture(side: 'front' | 'back'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1480;
  const ctx = canvas.getContext('2d')!;

  // Rich brushed matte obsidian ceramic base
  const bg = ctx.createLinearGradient(0, 0, 1024, 1480);
  bg.addColorStop(0, '#16171d');
  bg.addColorStop(0.5, '#0c0d11');
  bg.addColorStop(1, '#141318');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1480);

  // Delicate champagne ambient glow
  const glow = ctx.createRadialGradient(512, 340, 20, 512, 340, 580);
  glow.addColorStop(0, 'rgba(232, 201, 161, 0.22)');
  glow.addColorStop(0.55, 'rgba(232, 201, 161, 0.05)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 1480);

  // Subtle architectural border hairline
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 940, 1396);

  // Slot hole graphic at top
  ctx.fillStyle = '#060709';
  ctx.beginPath();
  ctx.roundRect(412, 86, 200, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,201,161,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (side === 'front') {
    // Minimal geometric emblem
    ctx.save();
    ctx.translate(512, 470);
    ctx.strokeStyle = '#e8c9a1';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 170, 62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#faf8f4';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(232,201,161,0.85)';
    ctx.font = '500 28px "JetBrains Mono", monospace';
    ctx.fillText('ALL-ACCESS  //  EDITION 02', 94, 830);

    ctx.fillStyle = '#faf8f4';
    ctx.font = 'italic 400 132px "Instrument Serif", Georgia, serif';
    ctx.fillText('Aura Studio', 90, 965);

    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.font = '400 32px "Space Grotesk", sans-serif';
    ctx.fillText('Creative Direction & Spatial Engineering', 94, 1042);

    // Bottom horizontal hairline + metadata
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(94, 1180);
    ctx.lineTo(930, 1180);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText('MEMBER ID', 94, 1245);
    ctx.fillText('ZURICH · TOKYO', 680, 1245);

    ctx.fillStyle = '#faf8f4';
    ctx.font = '600 42px "JetBrains Mono", monospace';
    ctx.fillText('AU-0026-X', 94, 1308);

    // Minimal barcode lines
    ctx.fillStyle = 'rgba(232,201,161,0.75)';
    for (let i = 0; i < 28; i++) {
      const w = i % 3 === 0 ? 7 : i % 2 === 0 ? 3 : 5;
      ctx.fillRect(680 + i * 9, 1272, w, 46);
    }
  } else {
    // Back side: sleek metallic gold chip + signature manifesto
    ctx.fillStyle = 'rgba(232,201,161,0.78)';
    ctx.beginPath();
    ctx.roundRect(422, 340, 180, 136, 22);
    ctx.fill();
    ctx.strokeStyle = '#0c0d11';
    ctx.lineWidth = 4;
    ctx.strokeRect(465, 340, 94, 136);
    ctx.beginPath();
    ctx.moveTo(422, 408);
    ctx.lineTo(602, 408);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#faf8f4';
    ctx.font = 'italic 400 72px "Instrument Serif", Georgia, serif';
    ctx.fillText('“Less noise, more craft.”', 512, 740);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '500 26px "JetBrains Mono", monospace';
    ctx.fillText('VERLET ROPE PHYSICS · THREE.JS PBR', 512, 850);
    ctx.fillText('DRAG · THROW · ROTATE FREELY', 512, 900);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function AuraLanyard3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const swingFnRef = useRef<(() => void) | null>(null);
  const flipFnRef = useRef<(() => void) | null>(null);
  const [grabbed, setGrabbed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      32,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50,
    );
    camera.position.set(0, -0.35, 9.2);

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
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xfff6eb, 2.3);
    key.position.set(4, 6, 7);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xdbeafe, 1.25);
    rim.position.set(-5, -2, -4);
    scene.add(rim);

    // 12-node Verlet physics rope anchored at top center (0, 3.6, 0)
    const nodeCount = 12;
    const segLen = 0.25;
    const anchor = new THREE.Vector3(0, 3.35, 0);

    interface RopeNode {
      pos: THREE.Vector3;
      prev: THREE.Vector3;
    }

    const nodes: RopeNode[] = Array.from({ length: nodeCount }, (_, i) => {
      const p = new THREE.Vector3(i * 0.03, anchor.y - i * segLen, 0);
      return { pos: p.clone(), prev: p.clone() };
    });

    // Zero-GC instanced woven silk strap segments (eliminates 60fps TubeGeometry reallocations!)
    const strapMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1b22,
      roughness: 0.58,
      metalness: 0.16,
      clearcoat: 0.18,
    });
    const segGeo = new THREE.CylinderGeometry(0.068, 0.068, 1, 10, 1);
    const strapInstanced = new THREE.InstancedMesh(segGeo, strapMat, nodeCount - 1);
    scene.add(strapInstanced);

    // Build 3D VIP Pass Card assembly (metallic clasp + rounded frosted ceramic card)
    const cardGroup = new THREE.Group();

    const metalMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8c9a1,
      metalness: 0.94,
      roughness: 0.16,
      clearcoat: 0.6,
    });
    const claspRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 12, 24), metalMat);
    claspRing.position.set(0, 1.38, 0);
    const claspClip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.1), metalMat);
    claspClip.position.set(0, 1.21, 0);
    cardGroup.add(claspRing, claspClip);

    const frontTex = createPassTexture('front');
    const backTex = createPassTexture('back');
    const sideMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8c9a1,
      metalness: 0.85,
      roughness: 0.22,
    });
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      roughness: 0.24,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.24,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const cardGeo = new THREE.BoxGeometry(1.76, 2.52, 0.055);
    const cardMesh = new THREE.Mesh(cardGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
    cardMesh.position.set(0, -0.04, 0);
    cardGroup.add(cardMesh);

    scene.add(cardGroup);

    // Dragging & Throw physics
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();
    let isDragging = false;
    let cardYaw = 0.22;
    let cardYawVel = 0.015;
    let cardPitch = 0;

    const getNdc = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      mouseNdc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseNdc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };

    const onDown = (e: PointerEvent) => {
      getNdc(e);
      raycaster.setFromCamera(mouseNdc, camera);
      const hits = raycaster.intersectObject(cardGroup, true);
      if (hits.length > 0) {
        isDragging = true;
        setGrabbed(true);
        soundEngine.tick(720, 0.03, 0.045);
        container.setPointerCapture(e.pointerId);
      }
    };

    const onMove = (e: PointerEvent) => {
      getNdc(e);
      if (!isDragging) return;
      raycaster.setFromCamera(mouseNdc, camera);
      if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        const tip = nodes[nodeCount - 1];
        const prevX = tip.pos.x;
        tip.pos.set(
          THREE.MathUtils.clamp(hitPoint.x, -3.2, 3.2),
          THREE.MathUtils.clamp(hitPoint.y + 1.15, -1.6, 2.8),
          0.35,
        );
        cardYawVel += (tip.pos.x - prevX) * 0.28;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      setGrabbed(false);
      if (container.hasPointerCapture(e.pointerId)) {
        container.releasePointerCapture(e.pointerId);
      }
    };

    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerup', onUp);
    container.addEventListener('pointercancel', onUp);

    swingFnRef.current = () => {
      soundEngine.tick(640, 0.04, 0.05);
      const tip = nodes[nodeCount - 1];
      tip.prev.x -= 0.65 * (Math.random() > 0.5 ? 1 : -1);
      tip.prev.z -= 0.25;
      cardYawVel += 0.22;
    };

    flipFnRef.current = () => {
      soundEngine.tick(820, 0.04, 0.05);
      cardYawVel += 0.34;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Gentle initial swing so it immediately feels alive
    nodes[nodeCount - 1].prev.x -= 0.32;

    let raf = 0;
    let isVisible = true;
    const stopVis = observeVisibility(container, (v) => {
      isVisible = v;
    });
    const gravity = new THREE.Vector3(0, -0.022, 0);
    const diff = new THREE.Vector3();
    const midPt = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!isVisible) return;
      // 1. Verlet integration
      for (let i = 1; i < nodeCount; i++) {
        if (isDragging && i === nodeCount - 1) continue;
        const n = nodes[i];
        const vx = (n.pos.x - n.prev.x) * 0.986;
        const vy = (n.pos.y - n.prev.y) * 0.986;
        const vz = (n.pos.z - n.prev.z) * 0.975;
        n.prev.copy(n.pos);
        n.pos.x += vx;
        n.pos.y += vy + gravity.y;
        n.pos.z += vz * 0.96 - n.pos.z * 0.015;
      }

      // 2. Distance constraints (10 iterations for crisp non-stretchy silk strap)
      for (let iter = 0; iter < 10; iter++) {
        nodes[0].pos.copy(anchor);
        for (let i = 0; i < nodeCount - 1; i++) {
          const a = nodes[i].pos;
          const b = nodes[i + 1].pos;
          diff.subVectors(b, a);
          const dist = diff.length() || 0.0001;
          const corr = (dist - segLen) / dist;
          if (i === 0) {
            b.addScaledVector(diff, -corr);
          } else if (isDragging && i + 1 === nodeCount - 1) {
            a.addScaledVector(diff, corr);
          } else {
            a.addScaledVector(diff, corr * 0.5);
            b.addScaledVector(diff, -corr * 0.5);
          }
        }
      }

      // 3. Zero-allocation update of instanced woven strap segments
      for (let i = 0; i < nodeCount - 1; i++) {
        const a = nodes[i].pos;
        const b = nodes[i + 1].pos;
        midPt.addVectors(a, b).multiplyScalar(0.5);
        diff.subVectors(b, a);
        const len = diff.length() || 0.0001;
        quat.setFromUnitVectors(upVec, diff.divideScalar(len));
        scaleVec.set(1.55, len * 1.12, 0.36);
        mat4.compose(midPt, quat, scaleVec);
        strapInstanced.setMatrixAt(i, mat4);
      }
      strapInstanced.instanceMatrix.needsUpdate = true;

      // 4. Attach VIP Pass card to bottom node with natural inertia tilt & spin
      const tip = nodes[nodeCount - 1];
      const prevNode = nodes[nodeCount - 2];
      const swingAngleZ = Math.atan2(tip.pos.x - prevNode.pos.x, prevNode.pos.y - tip.pos.y);

      cardGroup.position.set(tip.pos.x, tip.pos.y - 1.32, tip.pos.z);
      cardGroup.rotation.z += (swingAngleZ * 0.92 - cardGroup.rotation.z) * 0.22;

      const velX = tip.pos.x - tip.prev.x;
      cardYawVel += velX * 0.14;
      // Gentle restoring torque toward front or back face
      const nearestFace = Math.round(cardYaw / Math.PI) * Math.PI;
      cardYawVel += (nearestFace - cardYaw) * 0.006;
      cardYawVel *= 0.955;
      cardYaw += cardYawVel;

      cardPitch += ((tip.pos.z - prevNode.pos.z) * 1.4 - cardPitch) * 0.15;
      cardGroup.rotation.y = cardYaw;
      cardGroup.rotation.x = cardPitch;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      stopVis();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointerdown', onDown);
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onUp);
      segGeo.dispose();
      strapMat.dispose();
      cardGeo.dispose();
      frontTex.dispose();
      backTex.dispose();
      frontMat.dispose();
      backMat.dispose();
      sideMat.dispose();
      metalMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="aura-lanyard"
      className="relative w-full bg-[#0a0a0c] py-24 md:py-32 px-6 md:px-12 border-t border-white/[0.08]"
    >
      <div className="max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left generous editorial copy */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#e8c9a1]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>01 // TACTILE 3D LANYARD</span>
          </div>

          <h2 className="font-editorial text-4xl md:text-6xl font-normal leading-[1.02] text-[#faf8f4]">
            Physical Weight,
            <br />
            <span className="italic text-[#e8c9a1]">Never</span> Canned Loops.
          </h2>

          <p className="text-sm md:text-base text-white/60 leading-relaxed max-w-md">
            Inspired by React Bits’ signature Lanyard—simulated via a 12-segment Verlet rope solver
            coupled to a brushed ceramic PBR pass. Grab the badge, whip it across the viewport, and
            feel real angular momentum.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => swingFnRef.current?.()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#faf8f4] text-[#0a0a0c] text-xs font-medium hover:bg-[#e8c9a1] transition-colors"
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Swing Pass</span>
            </button>
            <button
              onClick={() => flipFnRef.current?.()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-white/85 text-xs font-medium hover:bg-white/[0.12] transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5 text-[#e8c9a1]" />
              <span>Flip 360°</span>
            </button>
          </div>
        </div>

        {/* Right seamless interactive 3D rope stage */}
        <div className="lg:col-span-7 relative h-[560px] md:h-[620px] rounded-[28px] bg-gradient-to-b from-[#13141a] via-[#0c0d11] to-[#0a0a0c] border border-white/[0.09] overflow-hidden shadow-[0_32px_100px_rgba(0,0,0,0.65)]">
          {/* Subtle studio top spotlight */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-56"
            style={{
              background:
                'radial-gradient(ellipse 65% 80% at 50% 0%, rgba(232,201,161,0.16) 0%, transparent 75%)',
            }}
          />
          <div
            ref={mountRef}
            data-cursor={grabbed ? 'HOLDING' : 'DRAG IT'}
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />
          <div className="pointer-events-none absolute bottom-5 inset-x-6 flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/40">
            <span>{grabbed ? 'RELEASE TO THROW' : 'CLICK & DRAG PASS DIRECTLY'}</span>
            <span>12-NODE VERLET SOLVER</span>
          </div>
        </div>
      </div>
    </section>
  );
}
