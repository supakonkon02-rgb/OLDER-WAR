import * as THREE from 'three';
import { EnemyArchetype, HeroDefinition } from '../types/game';
import { ENEMY_DEFINITIONS } from '../data/gameData';

export interface ArticulatedActor {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  weaponMesh?: THREE.Object3D;
  targetRing?: THREE.Mesh;
  guardShield?: THREE.Mesh;
}

function makeContactShadow(shadowTex: THREE.Texture, radius = 0.85): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

export function buildHeroModel(
  hero: HeroDefinition,
  shadowTex: THREE.Texture,
  weaponTier = 0,
): ArticulatedActor {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, 0.9));

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd49c73, roughness: 0.72, metalness: 0.05 });
  const clothMat = new THREE.MeshStandardMaterial({ color: hero.primaryColor, roughness: 0.68, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: hero.accentColor, roughness: 0.3, metalness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85, metalness: 0.05 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.9 });

  // Torso (composite chestplate + sash + shoulder guards)
  const torso = new THREE.Group();
  torso.position.y = 1.05;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.74, 0.38), clothMat);
  chest.castShadow = true;
  torso.add(chest);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.42), trimMat);
  belt.position.y = -0.28;
  torso.add(belt);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.76, 0.41), trimMat);
  sash.rotation.z = 0.25;
  torso.add(sash);

  // Head + Traditional Headband / Mongkhon / Crown pin
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 0.62;
  head.castShadow = true;
  torso.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.45), hairMat);
  hair.position.y = 0.78;
  torso.add(hair);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), trimMat);
  headband.rotation.x = Math.PI / 2;
  headband.position.y = 0.71;
  torso.add(headband);

  if (hero.id === 'archeress') {
    const bun = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), trimMat);
    bun.position.set(0, 0.96, -0.04);
    torso.add(bun);
  }

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.68, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.26), pantsMat);
  lLegMesh.position.y = -0.33;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.68, 0);
  const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.26), pantsMat);
  rLegMesh.position.y = -0.33;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 0.26, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), skinMat);
  lArmMesh.position.y = -0.25;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.28), trimMat);
  leftArm.add(lPauldron);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 0.26, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), skinMat);
  rArmMesh.position.y = -0.25;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.28), trimMat);
  rightArm.add(rPauldron);
  torso.add(rightArm);

  // Weapon assembly
  const weaponGroup = new THREE.Group();
  const bladeColor = weaponTier >= 2 ? 0xfbbf24 : weaponTier === 1 ? 0x38bdf8 : 0xd1d5db;
  const bladeMat = new THREE.MeshStandardMaterial({
    color: bladeColor,
    roughness: 0.2,
    metalness: 0.9,
  });

  if (hero.weaponType === 'sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), trimMat);
    hilt.rotation.x = Math.PI / 2;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), trimMat);
    guard.position.z = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 1.08), bladeMat);
    blade.position.z = 0.68;
    blade.castShadow = true;
    weaponGroup.add(hilt, guard, blade);
    weaponGroup.position.set(0, -0.5, 0.12);
    rightArm.add(weaponGroup);
  } else if (hero.weaponType === 'gauntlet') {
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xe7d8b9, roughness: 0.85 });
    const fistR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), wrapMat);
    fistR.position.set(0, -0.52, 0.04);
    const fistL = fistR.clone();
    rightArm.add(fistR);
    leftArm.add(fistL);
    weaponGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), trimMat));
    weaponGroup.position.set(0, -0.42, 0);
    rightArm.add(weaponGroup);
  } else {
    // Bow on left hand
    const bowArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.04, 8, 18, Math.PI),
      trimMat,
    );
    bowArc.rotation.z = -Math.PI / 2;
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), bladeMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.z = 0.25;
    weaponGroup.add(bowArc, arrow);
    weaponGroup.position.set(0, -0.42, 0.22);
    leftArm.add(weaponGroup);
  }

  // Guard Shield Visual Aura (hidden until Guarding)
  const shieldGeo = new THREE.CylinderGeometry(1.05, 1.05, 1.8, 16, 1, true);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const guardShield = new THREE.Mesh(shieldGeo, shieldMat);
  guardShield.position.y = 1.05;
  guardShield.visible = false;

  group.add(torso, leftLeg, rightLeg, guardShield);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torso,
    weaponMesh: weaponGroup,
    guardShield,
  };
}

export function buildEnemyModel(
  archetype: EnemyArchetype,
  shadowTex: THREE.Texture,
): ArticulatedActor {
  const def = ENEMY_DEFINITIONS[archetype];
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, 0.85 * def.scale));

  const bodyMat = new THREE.MeshStandardMaterial({ color: def.bodyColor, roughness: 0.72, metalness: 0.12 });
  const armorMat = new THREE.MeshStandardMaterial({
    color: def.armorColor,
    roughness: 0.32,
    metalness: def.isBoss ? 0.85 : 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc58c65, roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });

  const torso = new THREE.Group();
  torso.position.y = 1.05;

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.76, 0.42), bodyMat);
  chest.castShadow = true;
  torso.add(chest);

  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.46), armorMat);
  breastplate.position.y = 0.1;
  torso.add(breastplate);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
  head.position.y = 0.62;
  head.castShadow = true;
  torso.add(head);

  // Distinct historical helmet / crown silhouette
  if (def.isBoss) {
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.2, 8), armorMat);
    crownBase.position.y = 0.86;
    const crownSpire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), armorMat);
    crownSpire.position.y = 1.16;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.15, 0.08), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.7 }));
    cape.position.set(0, -0.1, -0.26);
    torso.add(crownBase, crownSpire, cape);
  } else if (archetype === 'war_general' || archetype === 'armored_guard') {
    const helm = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.34, 8), armorMat);
    helm.position.y = 0.92;
    torso.add(helm);
  } else {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.16, 8), armorMat);
    cap.position.y = 0.82;
    torso.add(cap);
  }

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.68, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.26), darkMat);
  lLegMesh.position.y = -0.33;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.68, 0);
  const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.26), darkMat);
  rLegMesh.position.y = -0.33;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 0.26, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.22), skinMat);
  lArmMesh.position.y = -0.24;
  leftArm.add(lArmMesh);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 0.26, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.22), skinMat);
  rArmMesh.position.y = -0.24;
  rightArm.add(rArmMesh);
  torso.add(rightArm);

  // Weapon & Shield
  const weaponMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  if (archetype === 'crossbowman') {
    const xbow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.55), armorMat);
    xbow.position.set(0, -0.45, 0.25);
    rightArm.add(xbow);
  } else {
    const weapon = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, def.isBoss ? 1.45 : 1.05),
      weaponMat,
    );
    weapon.position.set(0, -0.45, 0.55);
    weapon.castShadow = true;
    rightArm.add(weapon);

    if (archetype === 'armored_guard' || archetype === 'war_general' || def.isBoss) {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 8), armorMat);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(-0.1, -0.35, 0.22);
      leftArm.add(shield);
    }
  }

  // Target selection ring on ground
  const ringGeo = new THREE.RingGeometry(0.78, 0.96, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const targetRing = new THREE.Mesh(ringGeo, ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.05;
  targetRing.visible = false;

  group.add(torso, leftLeg, rightLeg, targetRing);
  group.scale.setScalar(def.scale);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torso,
    targetRing,
  };
}

export function buildVillagerNPC(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, 0.75));

  const robeMat = new THREE.MeshStandardMaterial({ color: 0xb48a5a, roughness: 0.85 });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd49c73, roughness: 0.75 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd9b97e, roughness: 0.9 });

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.65, 8), robeMat);
  legs.position.y = 0.325;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.34), sashMat);
  body.position.y = 0.98;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
  head.position.y = 1.54;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.22, 10), hatMat);
  hat.position.y = 1.78;

  // Floating Quest Beacon above NPC
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
  );
  beacon.position.y = 2.35;
  beacon.name = 'npcBeacon';

  group.add(legs, body, head, hat, beacon);
  return group;
}

export function buildAyutthayaHouse(): THREE.Group {
  const group = new THREE.Group();
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.88 });
  const woodWarm = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.68 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.8 });

  // Stilts
  const stiltGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.2, 6);
  [
    [-1.4, -1.1],
    [1.4, -1.1],
    [-1.4, 1.1],
    [1.4, 1.1],
  ].forEach(([x, z]) => {
    const s = new THREE.Mesh(stiltGeo, woodDark);
    s.position.set(x, 0.6, z);
    s.castShadow = true;
    group.add(s);
  });

  // Floor & Cabin
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 2.8), woodDark);
  floor.position.y = 1.2;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.7, 2.2), woodWarm);
  cabin.position.y = 2.15;
  cabin.castShadow = true;

  // Traditional Thai Gable Roof
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 1.9), roofMat);
  roofL.position.set(0, 3.55, 0.68);
  roofL.rotation.x = Math.PI / 4.2;
  roofL.castShadow = true;

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 1.9), roofMat);
  roofR.position.set(0, 3.55, -0.68);
  roofR.rotation.x = -Math.PI / 4.2;
  roofR.castShadow = true;

  // Cho Fah (roof spire finials)
  const chofah1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 5), goldMat);
  chofah1.position.set(-1.68, 4.3, 0);
  const chofah2 = chofah1.clone();
  chofah2.position.set(1.68, 4.3, 0);

  group.add(floor, cabin, roofL, roofR, chofah1, chofah2);
  return group;
}

export function buildChedi(): THREE.Group {
  const group = new THREE.Group();
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x9a5b3c, roughness: 0.86 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.82 });

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 3.4), brickMat);
  base1.position.y = 0.4;
  base1.castShadow = true;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 2.5), brickMat);
  base2.position.y = 1.2;
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.15, 1.8, 12), goldMat);
  bell.position.y = 2.5;
  bell.castShadow = true;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 10), goldMat);
  spire.position.y = 4.6;

  group.add(base1, base2, bell, spire);
  return group;
}

export function buildTree(variant = 0): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.92 });
  const leafColors = [0x2e6f40, 0x3a7d44, 0x22543d];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColors[variant % leafColors.length],
    roughness: 0.82,
    flatShading: true,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.2, 7), trunkMat);
  trunk.position.y = 1.1;
  trunk.castShadow = true;

  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), leafMat);
  crown1.position.set(0, 2.6, 0);
  crown1.castShadow = true;

  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), leafMat);
  crown2.position.set(0.45, 3.25, 0.25);

  const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafMat);
  crown3.position.set(-0.45, 3.1, -0.2);

  group.add(trunk, crown1, crown2, crown3);
  return group;
}

export function buildRock(scale = 1, hasCrystal = false): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: hasCrystal ? 0x4b4859 : 0x6b6862,
    roughness: 0.92,
    flatShading: true,
  });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat);
  main.position.y = 0.55;
  main.scale.set(1.2, 0.85, 1.0);
  main.castShadow = true;
  main.receiveShadow = true;

  const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat);
  side.position.set(0.65, 0.35, 0.35);
  group.add(main, side);

  if (hasCrystal) {
    const cryMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.4,
    });
    const cry1 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 5), cryMat);
    cry1.position.set(0.1, 1.15, 0.2);
    cry1.rotation.z = -0.25;
    const cry2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 5), cryMat);
    cry2.position.set(-0.25, 0.95, -0.15);
    cry2.rotation.z = 0.3;
    group.add(cry1, cry2);
  }

  group.scale.setScalar(scale);
  return group;
}

export function buildWatchtower(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e3422, roughness: 0.88 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });

  const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 4.4, 6);
  [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ].forEach(([x, z]) => {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(x, 2.2, z);
    post.castShadow = true;
    group.add(post);
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 2.1), woodMat);
  deck.position.y = 3.2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 4), bannerMat);
  roof.position.y = 5.0;
  roof.rotation.y = Math.PI / 4;
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.65), bannerMat);
  flag.position.set(0, 5.7, 0.25);

  group.add(deck, roof, flag);
  return group;
}

export function buildCastleWallSegment(): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b4453, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.7 });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.6, 1.4), stoneMat);
  wall.position.y = 2.3;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  for (let i = -2; i <= 2; i++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 1.5), stoneMat);
    merlon.position.set(i * 1.1, 4.95, 0);
    group.add(merlon);
  }

  const crest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.16), trimMat);
  crest.position.set(0, 2.6, 0.76);
  group.add(crest);
  return group;
}

export function buildLootDrop(kind: 'gold' | 'item', colorHex: string): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'gold') {
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.9,
    });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16), coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.55;
    group.add(coin);
  } else {
    const boxMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.65,
    });
    const chest = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), boxMat);
    chest.position.y = 0.6;
    group.add(chest);
  }
  return group;
}

export function buildCloud(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    flatShading: true,
    transparent: true,
    opacity: 0.9,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1.3],
    [1.1, -0.15, 0.2, 0.95],
    [-1.05, -0.2, -0.1, 0.9],
    [0.4, 0.45, -0.2, 0.85],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
    m.position.set(x, y, z);
    group.add(m);
  });
  return group;
}
