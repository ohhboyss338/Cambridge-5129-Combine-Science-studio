import * as THREE from 'three';
import type { Bio3DModelId } from '../types.ts';

function tagPart(obj: THREE.Object3D, partId: string, explodeDir: [number, number, number] = [0, 0, 0]) {
  obj.userData.partId = partId;
  obj.userData.basePos = obj.position.clone();
  obj.userData.explodeVec = new THREE.Vector3(...explodeDir);
  obj.traverse((child) => {
    child.userData.partId = partId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createOrganicTexture(baseHex: string, spotHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 65; i++) {
      const x = ((i * 73) % 256);
      const y = ((i * 137) % 256);
      const r = 4 + (i % 9);
      ctx.fillStyle = spotHex;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeMitochondrion(partId: string, pos: [number, number, number], rot: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.36, 12, 20),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.05 }),
  );
  outer.rotation.z = Math.PI / 2;
  g.add(outer);

  const cristaMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
  for (let i = -2; i <= 2; i++) {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16), cristaMat);
    ridge.rotation.y = Math.PI / 2;
    ridge.position.x = i * 0.085;
    g.add(ridge);
  }
  g.position.set(...pos);
  g.rotation.set(...rot);
  tagPart(g, partId, [pos[0] * 0.35, pos[1] * 0.35 + 0.15, pos[2] * 0.35]);
  return g;
}

function makeChloroplast(partId: string, pos: [number, number, number], rot: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0x16a34a,
      roughness: 0.3,
      clearcoat: 0.5,
      transparent: true,
      opacity: 0.85,
    }),
  );
  shell.scale.set(1.4, 0.55, 0.85);
  g.add(shell);

  const discMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.6 });
  for (let s = -1; s <= 1; s++) {
    for (let d = 0; d < 3; d++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), discMat);
      disc.position.set(s * 0.15, (d - 1) * 0.045, 0);
      g.add(disc);
    }
  }
  g.position.set(...pos);
  g.rotation.set(...rot);
  tagPart(g, partId, [pos[0] * 0.4, 0.25, pos[2] * 0.4]);
  return g;
}

export function buildBioModel(modelId: Bio3DModelId, isSoftwareGl: boolean): THREE.Group {
  const root = new THREE.Group();

  if (modelId === 'animal_cell') {
    // Cutaway plasma membrane hemisphere
    const membraneMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.4,
      side: THREE.DoubleSide,
    });
    const membraneShell = new THREE.Mesh(
      new THREE.SphereGeometry(1.85, 36, 24, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
      membraneMat,
    );
    membraneShell.scale.set(1.08, 0.92, 1.0);
    tagPart(membraneShell, 'cell_membrane', [0, -0.45, 0]);
    root.add(membraneShell);

    // Cytoplasm cutaway base disc
    const cytoTex = createOrganicTexture('#e0f2fe', '#7dd3fc');
    const cytoplasm = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.72, 0.22, 40),
      new THREE.MeshStandardMaterial({ map: cytoTex, roughness: 0.5, metalness: 0.02 }),
    );
    cytoplasm.scale.set(1.06, 1, 0.98);
    cytoplasm.position.y = -0.15;
    tagPart(cytoplasm, 'cytoplasm', [0, -0.15, 0]);
    root.add(cytoplasm);

    // Nucleus & Nucleolus
    const nucGroup = new THREE.Group();
    const nucShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 32, 24, 0, Math.PI * 1.5),
      new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.42, side: THREE.DoubleSide }),
    );
    const nucleolus = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.65 }),
    );
    nucGroup.add(nucShell, nucleolus);
    nucGroup.position.set(0, 0.25, 0);
    tagPart(nucGroup, 'nucleus', [0, 0.75, 0]);
    root.add(nucGroup);

    // Mitochondria (3)
    root.add(makeMitochondrion('mitochondria', [1.15, 0.05, 0.65], [0.2, 0.6, 0.1]));
    root.add(makeMitochondrion('mitochondria', [-1.05, 0.08, -0.55], [-0.1, -0.4, 0.2]));
    root.add(makeMitochondrion('mitochondria', [0.35, 0.02, -1.1], [0.1, 1.2, -0.1]));

    // Endoplasmic Reticulum / Ribosome accents around nucleus
    const erMat = new THREE.MeshStandardMaterial({ color: 0x818cf8, roughness: 0.55 });
    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.78 + i * 0.1, 0.032, 10, 24, Math.PI * 0.8),
        erMat,
      );
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = i * 0.7;
      arc.position.y = 0.05;
      tagPart(arc, 'cytoplasm', [0, 0.2, 0]);
      root.add(arc);
    }
  } else if (modelId === 'plant_cell') {
    // Rigid Cellulose Cell Wall (beveled hollow prism base)
    const shape = new THREE.Shape();
    const w = 1.7;
    const h = 1.25;
    const r = 0.28;
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h);
    shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h);
    shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r);
    shape.quadraticCurveTo(-w, -h, -w + r, -h);

    const hole = new THREE.Path();
    const iw = 1.48;
    const ih = 1.04;
    hole.moveTo(-iw, -ih);
    hole.lineTo(iw, -ih);
    hole.lineTo(iw, ih);
    hole.lineTo(-iw, ih);
    hole.closePath();
    shape.holes.push(hole);

    const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
    wallGeo.center();
    const wall = new THREE.Mesh(
      wallGeo,
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, metalness: 0.02 }),
    );
    wall.rotation.x = Math.PI / 2;
    tagPart(wall, 'cell_wall', [0, -0.5, 0]);
    root.add(wall);

    // Cell membrane inner lining
    const memGeo = new THREE.BoxGeometry(2.92, 0.88, 2.04);
    const membrane = new THREE.Mesh(
      memGeo,
      new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.35, transparent: true, opacity: 0.32 }),
    );
    tagPart(membrane, 'cell_membrane', [0, -0.25, 0]);
    root.add(membrane);

    // Cytoplasm slab
    const cyto = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.35, 1.98),
      new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.55 }),
    );
    cyto.position.y = -0.22;
    tagPart(cyto, 'cytoplasm', [0, -0.1, 0]);
    root.add(cyto);

    // Large Central Sap Vacuole
    const vacGeo = new THREE.SphereGeometry(0.82, 28, 20);
    const vacuole = new THREE.Mesh(
      vacGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        clearcoat: 1.0,
        transmission: isSoftwareGl ? 0 : 0.45,
        transparent: true,
        opacity: 0.78,
      }),
    );
    vacuole.scale.set(1.25, 0.65, 0.92);
    vacuole.position.set(-0.18, 0.14, 0.05);
    tagPart(vacuole, 'sap_vacuole', [0, 0.65, 0]);
    root.add(vacuole);

    // Peripheral Nucleus
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.4 }),
    );
    nucleus.position.set(1.0, 0.25, -0.4);
    tagPart(nucleus, 'nucleus', [0.5, 0.55, -0.3]);
    root.add(nucleus);

    // Chloroplasts (4)
    root.add(makeChloroplast('chloroplast', [-1.05, 0.32, 0.55], [0, 0.4, 0.1]));
    root.add(makeChloroplast('chloroplast', [-1.0, 0.3, -0.58], [0, -0.3, 0]));
    root.add(makeChloroplast('chloroplast', [0.45, 0.34, 0.68], [0.1, 0.2, 0]));
    root.add(makeChloroplast('chloroplast', [1.05, 0.28, 0.52], [0, -0.6, 0]));

    // Mitochondria (2)
    root.add(makeMitochondrion('mitochondria', [-0.6, 0.18, -0.65], [0, 0.3, 0]));
    root.add(makeMitochondrion('mitochondria', [0.85, 0.16, -0.65], [0, -0.5, 0]));
  } else if (modelId === 'leaf') {
    // 1. Waxy Cuticle + Upper Epidermis
    const cuticle = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.12, 2.2),
      new THREE.MeshPhysicalMaterial({ color: 0xfef08a, roughness: 0.15, clearcoat: 0.9, transparent: true, opacity: 0.75 }),
    );
    cuticle.position.y = 1.35;
    tagPart(cuticle, 'cuticle', [0, 0.9, 0]);
    root.add(cuticle);

    const upperEpi = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.22, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xbbf7d0, roughness: 0.5 }),
    );
    upperEpi.position.y = 1.16;
    tagPart(upperEpi, 'cuticle', [0, 0.65, 0]);
    root.add(upperEpi);

    // 2. Palisade Mesophyll Column Cells (grid)
    const palisadeGroup = new THREE.Group();
    const palMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });
    const chloroMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.35 });
    for (let x = -1.35; x <= 1.35; x += 0.45) {
      for (let z = -0.8; z <= 0.8; z += 0.53) {
        const cell = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.48, 8, 14), palMat);
        cell.position.set(x, 0.66, z);
        palisadeGroup.add(cell);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), chloroMat);
        dot.position.set(x + 0.08, 0.75, z + 0.08);
        palisadeGroup.add(dot);
      }
    }
    tagPart(palisadeGroup, 'palisade', [0, 0.3, 0]);
    root.add(palisadeGroup);

    // 3. Spongy Mesophyll Cells with Air Spaces
    const spongyGroup = new THREE.Group();
    const spongyMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.55 });
    const spongyPositions: [number, number, number][] = [
      [-1.25, -0.1, 0.75], [-0.75, -0.35, 0.4], [-1.1, -0.5, -0.55],
      [0.85, -0.05, 0.75], [1.2, -0.38, 0.15], [0.9, -0.45, -0.65],
      [-0.55, -0.55, -0.2], [0.55, -0.52, 0.35],
    ];
    for (const p of spongyPositions) {
      const sCell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), spongyMat);
      sCell.position.set(...p);
      spongyGroup.add(sCell);
    }
    tagPart(spongyGroup, 'spongy', [0, -0.25, 0]);
    root.add(spongyGroup);

    // 4. Vascular Bundle (Xylem & Phloem)
    const vascGroup = new THREE.Group();
    const xylemMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const phloemMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 });
    for (let i = -1; i <= 1; i++) {
      const xTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.25, 16), xylemMat);
      xTube.rotation.x = Math.PI / 2;
      xTube.position.set(i * 0.22, 0.1, 0);
      vascGroup.add(xTube);
    }
    for (let i = -1; i <= 1; i++) {
      const pTube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.25, 16), phloemMat);
      pTube.rotation.x = Math.PI / 2;
      pTube.position.set(i * 0.18, -0.18, 0);
      vascGroup.add(pTube);
    }
    tagPart(vascGroup, 'vascular', [0, 0, 0.55]);
    root.add(vascGroup);

    // 5. Lower Epidermis & Guard Cells / Stoma
    const lowerGroup = new THREE.Group();
    const leftEpi = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.5 }));
    leftEpi.position.set(-1.02, -1.05, 0);
    const rightEpi = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.5 }));
    rightEpi.position.set(1.02, -1.05, 0);
    const guardMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4 });
    const guardL = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 12, 20, Math.PI), guardMat);
    guardL.rotation.x = Math.PI / 2;
    guardL.rotation.z = Math.PI / 2;
    guardL.position.set(-0.08, -1.05, 0);
    const guardR = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 12, 20, Math.PI), guardMat);
    guardR.rotation.x = Math.PI / 2;
    guardR.rotation.z = -Math.PI / 2;
    guardR.position.set(0.08, -1.05, 0);
    lowerGroup.add(leftEpi, rightEpi, guardL, guardR);
    tagPart(lowerGroup, 'stomata', [0, -0.75, 0]);
    root.add(lowerGroup);
  } else if (modelId === 'heart') {
    const muscleTex = createOrganicTexture('#dc2626', '#991b1b');
    // Left Ventricle (thick muscular wall)
    const lv = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 28, 22),
      new THREE.MeshStandardMaterial({ map: muscleTex, roughness: 0.45 }),
    );
    lv.scale.set(0.75, 1.25, 0.85);
    lv.position.set(0.45, -0.45, 0);
    tagPart(lv, 'left_ventricle', [0.45, -0.3, 0]);
    root.add(lv);

    // Right Ventricle (thinner)
    const rv = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 28, 22),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 }),
    );
    rv.scale.set(0.72, 1.15, 0.78);
    rv.position.set(-0.45, -0.42, 0.05);
    tagPart(rv, 'right_ventricle', [-0.45, -0.3, 0]);
    root.add(rv);

    // Muscular Septum
    const septum = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 1.45, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 }),
    );
    septum.position.set(0, -0.38, 0.05);
    tagPart(septum, 'septum', [0, -0.25, 0.4]);
    root.add(septum);

    // Left & Right Atria
    const atriaGroup = new THREE.Group();
    const la = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 }));
    la.position.set(0.5, 0.58, 0);
    const ra = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 18), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }));
    ra.position.set(-0.5, 0.58, 0.05);
    atriaGroup.add(la, ra);
    tagPart(atriaGroup, 'atria', [0, 0.45, 0]);
    root.add(atriaGroup);

    // Valves (AV & Semilunar rings)
    const valveGroup = new THREE.Group();
    const valveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    for (const xPos of [-0.44, 0.44]) {
      const av = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 10, 20), valveMat);
      av.rotation.x = Math.PI / 2;
      av.position.set(xPos, 0.14, 0.25);
      valveGroup.add(av);
    }
    tagPart(valveGroup, 'valves', [0, 0.1, 0.5]);
    root.add(valveGroup);

    // Aorta arch, Vena Cava & Coronary Arteries
    const vesselGroup = new THREE.Group();
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.25, 0.4, 0),
      new THREE.Vector3(0.22, 1.28, 0),
      new THREE.Vector3(-0.15, 1.48, -0.1),
      new THREE.Vector3(-0.35, 1.1, -0.25),
    ]);
    const aorta = new THREE.Mesh(
      new THREE.TubeGeometry(aortaCurve, 28, 0.18, 14, false),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }),
    );
    const venaCava = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1.15, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }),
    );
    venaCava.position.set(-0.62, 1.05, -0.1);

    const corCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.35, 0.48),
      new THREE.Vector3(0.4, -0.05, 0.68),
      new THREE.Vector3(0.55, -0.55, 0.58),
    ]);
    const coronary = new THREE.Mesh(
      new THREE.TubeGeometry(corCurve, 20, 0.045, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xf87171, roughness: 0.35 }),
    );
    vesselGroup.add(aorta, venaCava, coronary);
    tagPart(vesselGroup, 'aorta_coronary', [0, 0.7, 0]);
    root.add(vesselGroup);
  } else if (modelId === 'alveoli') {
    // Bronchiole stem
    const bronchiole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 1.3, 20),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 }),
    );
    bronchiole.position.set(0, 1.05, 0);
    tagPart(bronchiole, 'bronchiole', [0, 0.7, 0]);
    root.add(bronchiole);

    // Alveoli sacs cluster (one cutaway sac in front)
    const sacGroup = new THREE.Group();
    const sacMat = new THREE.MeshPhysicalMaterial({ color: 0xfda4af, roughness: 0.38, clearcoat: 0.3, side: THREE.DoubleSide });
    const sacOffsets: [number, number, number, number][] = [
      [0, 0.15, 0.35, 0.58],
      [-0.68, -0.05, 0.15, 0.52],
      [0.68, -0.05, 0.15, 0.52],
      [-0.38, -0.62, 0.25, 0.48],
      [0.4, -0.62, 0.22, 0.48],
      [0, -0.2, -0.45, 0.55],
    ];
    sacOffsets.forEach(([x, y, z, r], idx) => {
      const geo =
        idx === 0
          ? new THREE.SphereGeometry(r, 26, 20, 0, Math.PI * 1.65)
          : new THREE.SphereGeometry(r, 22, 18);
      const sac = new THREE.Mesh(geo, sacMat);
      sac.position.set(x, y, z);
      sacGroup.add(sac);
    });
    tagPart(sacGroup, 'alveolar_wall', [0, -0.1, 0.25]);
    root.add(sacGroup);

    // Wrapping Capillary Network (deoxygenated blue -> oxygenated red)
    const capGroup = new THREE.Group();
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.38 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });

    const cap1 = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.25, 0.55, 0.3),
          new THREE.Vector3(-0.9, -0.1, 0.68),
          new THREE.Vector3(-0.2, -0.75, 0.72),
        ]),
        24,
        0.075,
        12,
        false,
      ),
      blueMat,
    );
    const cap2 = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.2, -0.75, 0.72),
          new THREE.Vector3(0.55, -0.65, 0.68),
          new THREE.Vector3(1.15, 0.2, 0.45),
        ]),
        24,
        0.075,
        12,
        false,
      ),
      redMat,
    );
    capGroup.add(cap1, cap2);
    tagPart(capGroup, 'capillary_network', [-0.45, -0.2, 0.45]);
    root.add(capGroup);

    // Gas Diffusion Molecule Spheres (O2 & CO2)
    const diffGroup = new THREE.Group();
    const o2Mat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    const co2Mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35 });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), i % 2 === 0 ? o2Mat : co2Mat);
      m.position.set(0.45 + (i % 3) * 0.2, -0.3 + Math.floor(i / 3) * 0.25, 0.55);
      diffGroup.add(m);
    }
    tagPart(diffGroup, 'gas_diffusion', [0.5, 0, 0.4]);
    root.add(diffGroup);
  } else if (modelId === 'digestive_system') {
    // Mouth & Oesophagus
    const oesophagusGroup = new THREE.Group();
    const mouth = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }),
    );
    mouth.scale.set(1.2, 0.75, 0.9);
    mouth.position.set(0, 1.82, 0.15);
    const oesophagus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 1.1, 16),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.5 }),
    );
    oesophagus.position.set(0.05, 1.22, 0.05);
    oesophagusGroup.add(mouth, oesophagus);
    tagPart(oesophagusGroup, 'mouth_oesophagus', [0, 0.55, 0]);
    root.add(oesophagusGroup);

    // Stomach (J-shaped tube)
    const stomachCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 0.75, 0.08),
      new THREE.Vector3(0.45, 0.6, 0.18),
      new THREE.Vector3(0.42, 0.28, 0.2),
      new THREE.Vector3(0.08, 0.18, 0.16),
    ]);
    const stomach = new THREE.Mesh(
      new THREE.TubeGeometry(stomachCurve, 24, 0.22, 16, false),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42 }),
    );
    tagPart(stomach, 'stomach', [0.45, 0.15, 0.2]);
    root.add(stomach);

    // Liver
    const liver = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 22, 18),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.35 }),
    );
    liver.scale.set(1.25, 0.72, 0.85);
    liver.position.set(-0.46, 0.68, 0.16);
    tagPart(liver, 'liver', [-0.55, 0.25, 0.2]);
    root.add(liver);

    // Pancreas
    const pancreas = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.52, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 }),
    );
    pancreas.rotation.z = Math.PI / 2.2;
    pancreas.position.set(0.15, 0.16, 0.05);
    tagPart(pancreas, 'pancreas', [0.2, 0, -0.35]);
    root.add(pancreas);

    // Small Intestine (coiled tube)
    const siPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const x = Math.sin(t * Math.PI * 6) * 0.38;
      const y = -0.12 - t * 0.85;
      const z = Math.cos(t * Math.PI * 6) * 0.18 + 0.18;
      siPts.push(new THREE.Vector3(x, y, z));
    }
    const smallInt = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(siPts), 64, 0.1, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.45 }),
    );
    tagPart(smallInt, 'small_intestine', [0, -0.2, 0.45]);
    root.add(smallInt);

    // Large Intestine (outer colon frame + rectum)
    const colonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.58, -0.95, 0.18),
      new THREE.Vector3(-0.62, -0.15, 0.18),
      new THREE.Vector3(0.0, -0.05, 0.2),
      new THREE.Vector3(0.62, -0.15, 0.18),
      new THREE.Vector3(0.58, -0.95, 0.18),
      new THREE.Vector3(0.0, -1.25, 0.14),
      new THREE.Vector3(0.0, -1.55, 0.12),
    ]);
    const largeInt = new THREE.Mesh(
      new THREE.TubeGeometry(colonCurve, 44, 0.16, 14, false),
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.6 }),
    );
    tagPart(largeInt, 'large_intestine', [-0.45, -0.35, 0]);
    root.add(largeInt);
  } else if (modelId === 'neuron') {
    // Cell Body (Soma) & Nucleus
    const somaGroup = new THREE.Group();
    const soma = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.46, 2),
      new THREE.MeshStandardMaterial({ color: 0x818cf8, roughness: 0.42 }),
    );
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35 }),
    );
    nucleus.position.z = 0.2;
    somaGroup.add(soma, nucleus);
    somaGroup.position.set(-1.35, 0, 0);
    tagPart(somaGroup, 'cell_body', [-0.45, 0.2, 0]);
    root.add(somaGroup);

    // Branching Dendrites
    const dendriteGroup = new THREE.Group();
    const dendMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
    const angles = [2.1, 2.5, 2.9, -2.1, -2.5, -2.9];
    for (const ang of angles) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.72, 10), dendMat);
      branch.position.set(-1.35 + Math.cos(ang) * 0.55, Math.sin(ang) * 0.55, 0);
      branch.rotation.z = ang - Math.PI / 2;
      dendriteGroup.add(branch);
    }
    tagPart(dendriteGroup, 'dendrites', [-0.7, 0.3, 0]);
    root.add(dendriteGroup);

    // Long Axon
    const axon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 3.0, 16),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 }),
    );
    axon.rotation.z = Math.PI / 2;
    axon.position.set(0.25, 0, 0);
    tagPart(axon, 'axon', [0, -0.35, 0]);
    root.add(axon);

    // Segmented Myelin Sheath
    const myelinGroup = new THREE.Group();
    const myelinMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.25, clearcoat: 0.5 });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.38, 10, 18), myelinMat);
      seg.rotation.z = Math.PI / 2;
      seg.position.set(-0.6 + i * 0.62, 0, 0);
      myelinGroup.add(seg);
    }
    tagPart(myelinGroup, 'myelin_sheath', [0, 0.45, 0]);
    root.add(myelinGroup);

    // Axon Terminals
    const termGroup = new THREE.Group();
    const termMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    for (const dy of [-0.45, -0.15, 0.15, 0.45]) {
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.65, 0, 0),
        new THREE.Vector3(1.9, dy * 0.6, 0.08),
        new THREE.Vector3(2.15, dy, 0),
      ]);
      const twig = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.035, 8, false), termMat);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), termMat);
      knob.position.set(2.15, dy, 0);
      termGroup.add(twig, knob);
    }
    tagPart(termGroup, 'axon_terminals', [0.65, 0.2, 0]);
    root.add(termGroup);
  }

  return root;
}
