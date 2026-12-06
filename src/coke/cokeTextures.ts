import * as THREE from 'three';

export type CokeFlavor = 'classic' | 'zero' | 'y3000';

export interface FlavorSpec {
  id: CokeFlavor;
  name: string;
  tagline: string;
  accentHex: string;
  accentNum: number;
  bgTint: string;
  canBase: string;
  ribbonColor: string;
  textColor: string;
  subText: string;
  fluidColors: [number, number, number][];
}

export const FLAVOR_SPECS: Record<CokeFlavor, FlavorSpec> = {
  classic: {
    id: 'classic',
    name: 'ORIGINAL TASTE',
    tagline: 'ICE-COLD 3.5°C CLASSIC CARAMEL FORMULA',
    accentHex: '#e61a27',
    accentNum: 0xe61a27,
    bgTint: 'rgba(230, 26, 39, 0.36)',
    canBase: '#cc0f1c',
    ribbonColor: '#f8fafc',
    textColor: '#ffffff',
    subText: 'ORIGINAL TASTE · 330 ML',
    fluidColors: [
      [0.92, 0.12, 0.16],
      [0.85, 0.42, 0.08],
      [1.0, 0.72, 0.28],
      [0.98, 0.96, 0.94],
      [0.52, 0.06, 0.08],
    ],
  },
  zero: {
    id: 'zero',
    name: 'ZERO SUGAR',
    tagline: 'MATTE OBSIDIAN ALUMINUM · ZERO CALORIES',
    accentHex: '#ff2432',
    accentNum: 0xff2432,
    bgTint: 'rgba(255, 36, 50, 0.28)',
    canBase: '#0e1015',
    ribbonColor: '#e61a27',
    textColor: '#f8fafc',
    subText: 'ZERO SUGAR · ZERO CALORIES',
    fluidColors: [
      [0.95, 0.1, 0.18],
      [0.72, 0.76, 0.84],
      [0.96, 0.98, 1.0],
      [0.42, 0.05, 0.09],
    ],
  },
  y3000: {
    id: 'y3000',
    name: 'Y3000 CHROME',
    tagline: 'CO-CREATED WITH AI · LIQUID PRISM EDITION',
    accentHex: '#c084fc',
    accentNum: 0xc084fc,
    bgTint: 'rgba(168, 85, 247, 0.34)',
    canBase: '#d8dee9',
    ribbonColor: '#7c3aed',
    textColor: '#0b0c12',
    subText: 'FUTURE FLAVOR · LIMITED EDITION',
    fluidColors: [
      [0.75, 0.42, 1.0],
      [0.24, 0.85, 0.98],
      [0.98, 0.38, 0.74],
      [0.96, 0.98, 1.0],
    ],
  },
};

// High-resolution procedural can label texture with iconic dynamic ribbon wave
export function createCanLabelTexture(flavor: CokeFlavor): THREE.CanvasTexture {
  const spec = FLAVOR_SPECS[flavor];
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  if (flavor === 'y3000') {
    const grad = ctx.createLinearGradient(0, 0, 2048, 1024);
    grad.addColorStop(0, '#eef2ff');
    grad.addColorStop(0.28, '#c7d2fe');
    grad.addColorStop(0.55, '#f5d0fe');
    grad.addColorStop(0.8, '#bae6fd');
    grad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 1024);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    if (flavor === 'classic') {
      grad.addColorStop(0, '#a80915');
      grad.addColorStop(0.18, '#dc1322');
      grad.addColorStop(0.5, '#e61a27');
      grad.addColorStop(0.82, '#c80f1d');
      grad.addColorStop(1, '#8c0711');
    } else {
      grad.addColorStop(0, '#07080c');
      grad.addColorStop(0.2, '#13151d');
      grad.addColorStop(0.5, '#171a23');
      grad.addColorStop(0.8, '#0f1118');
      grad.addColorStop(1, '#06070a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 1024);
  }

  // Subtle brushed aluminum horizontal grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 1024; y += 3) {
    ctx.fillRect(0, y, 2048, 1);
  }

  // Iconic sweeping dynamic wave ribbon wrapping 360 degrees
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.bezierCurveTo(420, 450, 740, 760, 1024, 620);
  ctx.bezierCurveTo(1320, 460, 1680, 740, 2048, 620);
  ctx.lineTo(2048, 692);
  ctx.bezierCurveTo(1660, 800, 1340, 520, 1024, 675);
  ctx.bezierCurveTo(720, 820, 400, 515, 0, 675);
  ctx.closePath();
  ctx.fillStyle = spec.ribbonColor;
  ctx.globalAlpha = flavor === 'y3000' ? 0.85 : 0.95;
  ctx.fill();
  ctx.restore();

  // Secondary delicate highlight ribbon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 695);
  ctx.bezierCurveTo(420, 540, 760, 830, 1024, 695);
  ctx.bezierCurveTo(1320, 545, 1680, 810, 2048, 695);
  ctx.strokeStyle = flavor === 'classic' ? 'rgba(255,255,255,0.38)' : 'rgba(230,26,39,0.55)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();

  // Front & back typography stamps (centered at x=512 and x=1536 so both sides look iconic)
  for (const cx of [512, 1536]) {
    ctx.save();
    ctx.translate(cx, 415);
    ctx.rotate(-0.08);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Editorial script-inspired bold display mark
    ctx.font = 'italic 700 176px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = spec.textColor;
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 18;
    ctx.fillText('Coca·Cola', 0, 0);

    // Architectural subtitle pill
    ctx.shadowBlur = 0;
    ctx.font = '600 30px "JetBrains Mono", monospace';
    ctx.fillStyle = flavor === 'y3000' ? 'rgba(11,12,18,0.75)' : 'rgba(255,255,255,0.84)';
    ctx.fillText(spec.subText, 0, 128);

    // Top micro spec badge
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillStyle = flavor === 'y3000' ? 'rgba(11,12,18,0.5)' : 'rgba(255,255,255,0.52)';
    ctx.fillText('EST. 1886  ·  SERVE AT 3.5°C', 0, -148);
    ctx.restore();
  }

  // Bottom metallic band
  ctx.fillStyle = flavor === 'zero' ? '#e61a27' : 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 956, 2048, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Procedural 1,800 condensation water droplets bump + roughness map for chilled 3.5°C realism
export function createCondensationMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#080808';
  bCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  // Frosted chill base roughness (~0.36), glossy droplets (~0.04)
  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random generator
  let seed = 1886;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = rand() > 0.88 ? 4.5 + rand() * 8.5 : 1.4 + rand() * 3.4;
    const stretch = r > 5 ? 1.25 + rand() * 0.45 : 1.05;

    // Bump dome
    bCtx.save();
    bCtx.translate(x, y);
    bCtx.scale(1, stretch);
    const g = bCtx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.62, '#b0b0b0');
    g.addColorStop(1, 'rgba(8,8,8,0)');
    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(0, 0, r, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();

    // Glossy specular droplet on roughness map (darker = smoother/glossier)
    rCtx.save();
    rCtx.translate(x, y);
    rCtx.scale(1, stretch);
    const rg = rCtx.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
    rg.addColorStop(0, '#080808');
    rg.addColorStop(0.7, '#181818');
    rg.addColorStop(1, 'rgba(92,92,92,0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { bumpMap, roughnessMap };
}

export interface CokeCanParts {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  topLidGroup: THREE.Group;
  tabGroup: THREE.Group;
  bottomBase: THREE.Mesh;
  coreLiquid: THREE.Mesh;
  bodyMaterial: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

// Precision-lathed 330ml aluminum beverage can with separate parts for exploded-view animation
export function buildProceduralCokeCan(
  flavor: CokeFlavor,
  condensation: { bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture },
): CokeCanParts {
  const root = new THREE.Group();

  const labelTex = createCanLabelTexture(flavor);

  // Main cylindrical body (exact 330ml proportions)
  const bodyGeo = new THREE.CylinderGeometry(1.02, 1.02, 3.15, 72, 1, true);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    bumpMap: condensation.bumpMap,
    bumpScale: 0.042,
    roughnessMap: condensation.roughnessMap,
    roughness: 0.45,
    metalness: 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  root.add(bodyMesh);

  // Brushed aluminum material for lid, shoulder, base, and pull-tab
  const aluMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6eaf2,
    metalness: 0.96,
    roughness: 0.16,
    clearcoat: 0.4,
    clearcoatRoughness: 0.12,
  });

  // Top shoulder + crimped rim + recessed lid
  const topLidGroup = new THREE.Group();
  const topProfile = [
    new THREE.Vector2(1.02, 1.575),
    new THREE.Vector2(0.99, 1.72),
    new THREE.Vector2(0.86, 1.92),
    new THREE.Vector2(0.89, 1.98),
    new THREE.Vector2(0.83, 2.02),
    new THREE.Vector2(0.79, 1.94),
    new THREE.Vector2(0.01, 1.93),
  ];
  const topGeo = new THREE.LatheGeometry(topProfile, 64);
  const topMesh = new THREE.Mesh(topGeo, aluMat);
  topLidGroup.add(topMesh);

  // Dark recessed scoring mouth oval
  const mouthGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24);
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, metalness: 0.85, roughness: 0.3 });
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.position.set(0, 1.935, 0.34);
  mouth.scale.set(0.85, 1, 1.25);
  topLidGroup.add(mouth);
  root.add(topLidGroup);

  // Separate metallic Pull-Tab (animates upward in exploded view!)
  const tabGroup = new THREE.Group();
  const tabRingGeo = new THREE.TorusGeometry(0.18, 0.036, 12, 28);
  const tabRing = new THREE.Mesh(tabRingGeo, aluMat);
  tabRing.rotation.x = Math.PI / 2;
  tabRing.position.set(0, 1.99, -0.14);
  const rivetGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16);
  const rivet = new THREE.Mesh(rivetGeo, aluMat);
  rivet.position.set(0, 1.97, 0.04);
  const tabFrontGeo = new THREE.BoxGeometry(0.26, 0.032, 0.32);
  const tabFront = new THREE.Mesh(tabFrontGeo, aluMat);
  tabFront.position.set(0, 1.99, 0.12);
  tabGroup.add(tabRing, rivet, tabFront);
  root.add(tabGroup);

  // Bottom tapered chrome base
  const bottomProfile = [
    new THREE.Vector2(0.01, -1.86),
    new THREE.Vector2(0.78, -1.89),
    new THREE.Vector2(0.86, -1.94),
    new THREE.Vector2(1.02, -1.575),
  ];
  const bottomGeo = new THREE.LatheGeometry(bottomProfile, 64);
  const bottomBase = new THREE.Mesh(bottomGeo, aluMat);
  root.add(bottomBase);

  // Glowing caramelized liquid core (revealed during Apple-style exploded view!)
  const coreGeo = new THREE.CylinderGeometry(0.84, 0.84, 2.7, 48);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c0e08,
    emissive: 0xc92016,
    emissiveIntensity: 0.52,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });
  const coreLiquid = new THREE.Mesh(coreGeo, coreMat);
  coreLiquid.visible = false;
  root.add(coreLiquid);

  return {
    root,
    bodyMesh,
    topLidGroup,
    tabGroup,
    bottomBase,
    coreLiquid,
    bodyMaterial: bodyMat,
    dispose: () => {
      labelTex.dispose();
      bodyGeo.dispose();
      bodyMat.dispose();
      topGeo.dispose();
      mouthGeo.dispose();
      mouthMat.dispose();
      tabRingGeo.dispose();
      rivetGeo.dispose();
      tabFrontGeo.dispose();
      bottomGeo.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      aluMat.dispose();
    },
  };
}

// Realistic translucent crystal ice cube geometry
export function createIceCubeMesh(material: THREE.Material, scale = 0.42): THREE.Mesh {
  const geo = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Softly chamfer & organically warp ice cube edges
    const len = v.length();
    const round = 0.78 / Math.max(0.75, len);
    v.multiplyScalar(0.55 + round * 0.45);
    v.x += Math.sin(v.y * 5.0 + v.z * 3.0) * 0.045;
    v.y += Math.cos(v.x * 4.5 + v.z * 4.0) * 0.045;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.setScalar(scale);
  return mesh;
}
