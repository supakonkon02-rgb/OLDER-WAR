import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActiveEnemy,
  GameSettings,
  HeroDefinition,
  LootDropInstance,
  MiniMapEntity,
  ScreenMarker,
  ZoneConfig,
} from '../types/game';
import { ITEMS } from '../data/gameData';
import {
  ArticulatedActor,
  buildAyutthayaHouse,
  buildCastleWallSegment,
  buildChedi,
  buildCloud,
  buildEnemyModel,
  buildHeroModel,
  buildLootDrop,
  buildRock,
  buildTree,
  buildVillagerNPC,
  buildWatchtower,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './proceduralTextures';
import { soundEngine } from '../audio/soundEngine';

interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

interface ParticleItem {
  mesh: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface EngineCallbacks {
  onSelectEnemy: (enemyUid: string) => void;
  onInteractNpc: () => void;
  onCollectLoot: (lootUid: string) => void;
  onEnterPortal: () => void;
  onPlayerMoveStep?: () => void;
  onMarkersUpdate: (markers: ScreenMarker[], minimap: MiniMapEntity[]) => void;
  onTimeOfDayUpdate: (isNight: boolean, progress: number) => void;
  onWebGLError: (message: string) => void;
}

// Reusable math objects (zero-GC inside render loop)
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _colA = new THREE.Color();
const _colB = new THREE.Color();

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  // Lighting & Sky
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private sunMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private clouds: { group: THREE.Group; speed: number }[] = [];
  private nightPointLights: THREE.PointLight[] = [];

  // Dynamic Scene Containers
  private envGroup = new THREE.Group();
  private actorGroup = new THREE.Group();
  private particleGroup = new THREE.Group();

  // Animated environment elements
  private waterMesh: THREE.Mesh | null = null;
  private waterfallMesh: THREE.Mesh | null = null;
  private portalGroup: THREE.Group | null = null;
  private portalActive = false;

  // Player & Actors
  private playerActor: ArticulatedActor | null = null;
  private playerPos = new THREE.Vector3(-5.5, 0, 0);
  private playerTargetPos = new THREE.Vector3(-5.5, 0, 0);
  private playerFacing = Math.PI / 2; // Facing +X toward enemies
  private playerAnimState: 'idle' | 'walk' | 'attack' | 'hit' = 'idle';
  private playerAnimTimer = 0;
  private playerAttackTarget = new THREE.Vector3();
  private playerWalkSoundTimer = 0;

  private enemyActors = new Map<
    string,
    {
      actor: ArticulatedActor;
      data: ActiveEnemy;
      homePos: THREE.Vector3;
      animState: 'idle' | 'attack' | 'hit';
      animTimer: number;
    }
  >();

  private npcGroup: THREE.Group | null = null;
  private npcData: { name: string; rescued: boolean; x: number; z: number } | null = null;
  private lootMeshes = new Map<string, { group: THREE.Group; data: LootDropInstance }>();

  private obstacles: ObstacleCircle[] = [];
  private clickableTargets: THREE.Object3D[] = [];
  private particles: ParticleItem[] = [];

  // Camera & Day/Night State
  private currentZone: ZoneConfig | null = null;
  private targetedEnemyUid: string | null = null;
  private dayNightTime = 0.25; // 0..1 (0.25 = bright morning, 0.75 = night)
  private dayNightMode: GameSettings['dayNightMode'] = 'auto';
  private lastTimeReport = 0;
  private markerEmitTimer = 0;
  private cameraShake = 0;
  private currentCamPos = new THREE.Vector3(-11, 5.2, 7.2);
  private currentCamLook = new THREE.Vector3(0, 1.2, 0);

  // Raycaster
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private groundRayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.initRenderer();
    this.initScene();
    this.bindEvents();
    this.startLoop();
  }

  private initRenderer() {
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) {
        this.isSoftwareGl = true;
      } else {
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }

      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      );
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = Math.max(320, this.container.clientWidth || window.innerWidth);
      const height = Math.max(240, this.container.clientHeight || window.innerHeight);
      this.renderer.setSize(width, height);
      this.container.appendChild(this.renderer.domElement);

      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.callbacks.onWebGLError('การเชื่อมต่อกราฟิก WebGL ขัดข้องชั่วคราว กำลังกู้คืน...');
      });
    } catch {
      this.callbacks.onWebGLError('เบราว์เซอร์ไม่รองรับ WebGL หรือไม่สามารถเริ่มระบบกราฟิกได้');
    }
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87b8d8);
    this.scene.fog = new THREE.FogExp2(0x87b8d8, 0.018);

    const width = Math.max(320, this.container.clientWidth || window.innerWidth);
    const height = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 160);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamLook);

    // Procedural Studio Environment reflections for metallic weapons & gold
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // Balanced 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd3f5, 0x4b3c2c, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(16, 26, 14);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xb8d4ff, 0.55);
    this.rimLight.position.set(-14, 12, -16);
    this.scene.add(this.rimLight);

    // Sun & Moon celestial orbs
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe484, fog: false }),
    );
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false }),
    );
    this.scene.add(this.sunMesh, this.moonMesh);

    // Drifting clouds
    for (let i = 0; i < 9; i++) {
      const c = buildCloud();
      c.position.set(-36 + i * 11, 15 + (i % 3) * 2.4, -18 - (i % 4) * 5);
      c.scale.setScalar(1.2 + (i % 3) * 0.35);
      this.scene.add(c);
      this.clouds.push({ group: c, speed: 0.45 + (i % 3) * 0.2 });
    }

    this.scene.add(this.envGroup, this.actorGroup, this.particleGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(320, this.container.clientWidth || window.innerWidth);
    const height = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.disposed) return;
    soundEngine.unlock();
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableTargets, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.interactType) {
        obj = obj.parent;
      }
      if (obj) {
        const { interactType, uid } = obj.userData;
        if (interactType === 'enemy' && uid) {
          this.callbacks.onSelectEnemy(uid);
          return;
        }
        if (interactType === 'npc') {
          this.callbacks.onInteractNpc();
          return;
        }
        if (interactType === 'loot' && uid) {
          this.callbacks.onCollectLoot(uid);
          return;
        }
        if (interactType === 'portal' && this.portalActive) {
          this.callbacks.onEnterPortal();
          return;
        }
      }
    }

    // Raycast ground plane to allow click-to-walk on the battlefield lane
    if (this.playerAnimState !== 'attack') {
      const hitPt = _v3;
      if (this.raycaster.ray.intersectPlane(this.groundRayPlane, hitPt)) {
        if (Math.abs(hitPt.z) <= 4.8 && hitPt.x >= -10.5 && hitPt.x <= 14.5) {
          this.movePlayerTo(hitPt.x, hitPt.z);
        }
      }
    }
  };

  public applySettings(settings: GameSettings) {
    this.dayNightMode = settings.dayNightMode;
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && settings.graphicsQuality === 'high';
  }

  public groundHeightAt(x: number, z: number): number {
    if (this.currentZone?.hasRiver && x > 1.2 && x < 5.6 && Math.abs(z) < 2.2) {
      return 0.28; // Wooden bridge deck height
    }
    return 0;
  }

  public movePlayerTo(targetX: number, targetZ: number) {
    // Clamp within playable tactical arena
    let x = THREE.MathUtils.clamp(targetX, -9.8, 14.0);
    let z = THREE.MathUtils.clamp(targetZ, -4.2, 4.2);

    // Collision detection against obstacles
    const playerRadius = 0.75;
    for (const obs of this.obstacles) {
      const dx = x - obs.x;
      const dz = z - obs.z;
      const dist = Math.hypot(dx, dz);
      const minD = obs.radius + playerRadius;
      if (dist < minD && dist > 0.001) {
        x = obs.x + (dx / dist) * minD;
        z = obs.z + (dz / dist) * minD;
      }
    }

    this.playerTargetPos.set(x, this.groundHeightAt(x, z), z);
    this.playerAnimState = 'walk';
    this.callbacks.onPlayerMoveStep?.();
  }

  public stepPlayerForward(deltaX = 1.6) {
    const newX = Math.min(2.5, this.playerPos.x + deltaX);
    const newZ = this.playerPos.z + (Math.random() > 0.5 ? 0.65 : -0.65);
    this.movePlayerTo(newX, THREE.MathUtils.clamp(newZ, -2.8, 2.8));
  }

  public loadZoneScene(
    zone: ZoneConfig,
    hero: HeroDefinition,
    weaponTier: number,
    enemies: ActiveEnemy[],
    npcRescued: boolean,
    lootDrops: LootDropInstance[],
  ) {
    this.currentZone = zone;
    this.clearDynamicGroups();

    // Build ground terrain extending to horizon
    const groundMat = new THREE.MeshStandardMaterial({
      color: zone.groundColorHex,
      map: this.textures.groundTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.envGroup.add(ground);

    // Ancient stone tactical path across center lane (offset Y +0.02 to avoid Z-fighting)
    const pathMat = new THREE.MeshStandardMaterial({
      map: this.textures.stoneTex,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pathMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 5.2), pathMat);
    pathMesh.rotation.x = -Math.PI / 2;
    pathMesh.position.set(1, 0.025, 0);
    pathMesh.receiveShadow = true;
    this.envGroup.add(pathMesh);

    // Natural distant mountain ridge perimeter
    const mtnMat = new THREE.MeshStandardMaterial({
      color: zone.isCave ? 0x2d2a38 : 0x435361,
      roughness: 0.95,
      flatShading: true,
    });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(5.5 + (i % 4) * 2.2, 11 + (i % 3) * 4.5, 6),
        mtnMat,
      );
      m.position.set(-34 + i * 5.2, 4.5, -24 - (i % 3) * 4);
      this.envGroup.add(m);
    }

    // River + Bridge
    if (zone.hasRiver) {
      const waterMat = new THREE.MeshStandardMaterial({
        map: this.textures.waterTex,
        color: 0x38bdf8,
        roughness: 0.18,
        metalness: 0.35,
        transparent: true,
        opacity: 0.88,
      });
      this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 80), waterMat);
      this.waterMesh.rotation.x = -Math.PI / 2;
      this.waterMesh.position.set(3.4, 0.05, 0);
      this.envGroup.add(this.waterMesh);

      // Wooden Bridge over river
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 4.2), woodMat);
      bridge.position.set(3.4, 0.16, 0);
      bridge.receiveShadow = true;
      bridge.castShadow = true;
      this.envGroup.add(bridge);
    }

    // Waterfall + Mist
    if (zone.hasWaterfall) {
      const cliff = buildRock(4.2, false);
      cliff.position.set(7.5, 0, -14.5);
      this.envGroup.add(cliff);

      const wfMat = new THREE.MeshStandardMaterial({
        map: this.textures.waterfallTex,
        color: 0xbae6fd,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.85,
        roughness: 0.2,
      });
      this.waterfallMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 10.5), wfMat);
      this.waterfallMesh.position.set(7.5, 4.6, -11.4);
      this.envGroup.add(this.waterfallMesh);
    }

    // Zone-specific Props & Obstacles (Collision-registered)
    if (zone.hasVillageProps) {
      const house1 = buildAyutthayaHouse();
      house1.position.set(-7.5, 0, -8.5);
      this.envGroup.add(house1);
      this.obstacles.push({ x: -7.5, z: -8.5, radius: 2.2 });

      const house2 = buildAyutthayaHouse();
      house2.position.set(4.0, 0, -9.2);
      this.envGroup.add(house2);
      this.obstacles.push({ x: 4.0, z: -9.2, radius: 2.2 });

      const chedi = buildChedi();
      chedi.position.set(-1.5, 0, -11.5);
      this.envGroup.add(chedi);
    }

    if (zone.hasBattleProps) {
      for (let i = 0; i < 4; i++) {
        const tower = buildWatchtower();
        const tx = -4 + i * 6.5;
        const tz = i % 2 === 0 ? -8.5 : 8.5;
        tower.position.set(tx, 0, tz);
        this.envGroup.add(tower);
        this.obstacles.push({ x: tx, z: tz, radius: 1.4 });
      }
    }

    if (zone.hasCastleProps) {
      for (let i = -3; i <= 3; i++) {
        const wall = buildCastleWallSegment();
        wall.position.set(i * 5.6, 0, -10.5);
        this.envGroup.add(wall);
      }
      const towerL = buildWatchtower();
      towerL.position.set(14.2, 0, -5.8);
      const towerR = buildWatchtower();
      towerR.position.set(14.2, 0, 5.8);
      this.envGroup.add(towerL, towerR);
    }

    // Trees & Rocks perimeter
    const treeCount = zone.isCave ? 0 : zone.id === 'forest' ? 24 : 14;
    for (let i = 0; i < treeCount; i++) {
      const tx = -18 + (i % 8) * 5.4 + ((i * 7) % 3) * 0.6;
      const side = i % 2 === 0 ? -1 : 1;
      const tz = side * (6.2 + (i % 4) * 2.5);
      const tree = buildTree(i);
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(0.85 + (i % 3) * 0.22);
      this.envGroup.add(tree);
      if (Math.abs(tz) < 7.5) {
        this.obstacles.push({ x: tx, z: tz, radius: 1.0 });
      }
    }

    const rockCount = zone.isCave ? 18 : 10;
    for (let i = 0; i < rockCount; i++) {
      const rx = -14 + i * 2.9;
      const side = i % 2 === 0 ? -1 : 1;
      const rz = side * (5.2 + (i % 3) * 2.1);
      const rock = buildRock(0.9 + (i % 3) * 0.35, Boolean(zone.isCave));
      rock.position.set(rx, 0, rz);
      this.envGroup.add(rock);
      if (Math.abs(rz) < 6.0) {
        this.obstacles.push({ x: rx, z: rz, radius: 1.0 });
      }
    }

    if (zone.isCave) {
      // Cave ceiling stone archways & glowing crystal point lights
      for (let i = -2; i <= 2; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(9.5, 1.5, 6, 12, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0x2d2938, roughness: 0.95, flatShading: true }),
        );
        arch.position.set(i * 7, 0, 0);
        arch.rotation.y = Math.PI / 2;
        this.envGroup.add(arch);
      }
    }

    // Night torches / braziers along the lane
    const torchPositions = [-7, 0, 7, 13];
    torchPositions.forEach((tx, idx) => {
      const tz = idx % 2 === 0 ? -3.8 : 3.8;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.14, 1.6, 6),
        new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.9 }),
      );
      post.position.set(tx, 0.8, tz);
      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      flame.position.set(tx, 1.75, tz);
      this.envGroup.add(post, flame);

      const pLight = new THREE.PointLight(0xff9933, 0, 14, 1.8);
      pLight.position.set(tx, 2.2, tz);
      this.envGroup.add(pLight);
      this.nightPointLights.push(pLight);
    });

    // Zone Exit Portal (Gate to Next Zone)
    this.buildPortalGate();

    // Spawn Player Hero
    this.playerPos.set(-5.8, 0, 0);
    this.playerTargetPos.copy(this.playerPos);
    this.playerFacing = Math.PI / 2;
    this.playerActor = buildHeroModel(hero, this.textures.contactShadowTex, weaponTier);
    this.playerActor.group.position.copy(this.playerPos);
    this.playerActor.group.rotation.y = this.playerFacing;
    this.actorGroup.add(this.playerActor.group);

    // Spawn Enemies (1-4 max)
    this.syncEnemies(enemies);

    // Spawn NPC if zone has one
    if (zone.hasNpcToRescue) {
      this.npcGroup = buildVillagerNPC(this.textures.contactShadowTex);
      const nx = -8.4;
      const nz = -2.8;
      this.npcGroup.position.set(nx, 0, nz);
      this.npcGroup.rotation.y = Math.PI / 3;
      this.npcGroup.userData = { interactType: 'npc', uid: 'zone_npc' };
      const beacon = this.npcGroup.getObjectByName('npcBeacon');
      if (beacon) beacon.visible = !npcRescued;
      this.actorGroup.add(this.npcGroup);
      this.clickableTargets.push(this.npcGroup);
      this.npcData = { name: zone.hasNpcToRescue.name, rescued: npcRescued, x: nx, z: nz };
    } else {
      this.npcGroup = null;
      this.npcData = null;
    }

    // Spawn Loot Drops
    this.syncLootDrops(lootDrops);

    // Snap camera immediately on zone load
    this.currentCamPos.set(this.playerPos.x - 5.8, 4.7, 7.0);
    this.currentCamLook.set(this.playerPos.x + 5.0, 1.25, 0);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamLook);

    this.updateDayNightLighting(0);
  }

  private buildPortalGate() {
    const group = new THREE.Group();
    group.position.set(14.2, 0, 0);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x785532, roughness: 0.7 });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0xb45309,
      emissiveIntensity: 0.3,
      roughness: 0.25,
      metalness: 0.85,
    });

    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), pillarMat);
    pL.position.set(0, 1.6, -1.6);
    const pR = pL.clone();
    pR.position.set(0, 1.6, 1.6);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 3.8), pillarMat);
    topBeam.position.set(0, 3.3, 0);

    const portalCore = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.2, 20),
      ringMat,
    );
    portalCore.rotation.y = Math.PI / 2;
    portalCore.position.set(0, 1.75, 0);
    portalCore.name = 'portalRing';

    group.add(pL, pR, topBeam, portalCore);
    group.userData = { interactType: 'portal', uid: 'next_zone_portal' };
    this.envGroup.add(group);
    this.clickableTargets.push(group);
    this.portalGroup = group;
    this.portalActive = false;
  }

  public setPortalActive(active: boolean) {
    this.portalActive = active;
    if (this.portalGroup) {
      const ring = this.portalGroup.getObjectByName('portalRing') as THREE.Mesh | undefined;
      if (ring && ring.material instanceof THREE.MeshStandardMaterial) {
        ring.material.emissive.setHex(active ? 0xfbbf24 : 0x334155);
        ring.material.emissiveIntensity = active ? 1.4 : 0.1;
      }
    }
  }

  public setNpcRescued(rescued: boolean) {
    if (this.npcData) this.npcData.rescued = rescued;
    if (this.npcGroup) {
      const beacon = this.npcGroup.getObjectByName('npcBeacon');
      if (beacon) beacon.visible = !rescued;
    }
  }

  public rebuildPlayerWeapon(hero: HeroDefinition, weaponTier: number) {
    if (!this.playerActor) return;
    const oldPos = this.playerPos.clone();
    const oldRot = this.playerActor.group.rotation.y;
    this.actorGroup.remove(this.playerActor.group);
    this.playerActor = buildHeroModel(hero, this.textures.contactShadowTex, weaponTier);
    this.playerActor.group.position.copy(oldPos);
    this.playerActor.group.rotation.y = oldRot;
    this.actorGroup.add(this.playerActor.group);
  }

  public setPlayerGuarding(guarding: boolean) {
    if (this.playerActor?.guardShield) {
      this.playerActor.guardShield.visible = guarding;
    }
  }

  public syncEnemies(enemies: ActiveEnemy[]) {
    // Remove missing or dead enemies
    for (const [uid, entry] of this.enemyActors.entries()) {
      const found = enemies.find((e) => e.uid === uid && e.alive);
      if (!found) {
        this.actorGroup.remove(entry.actor.group);
        this.clickableTargets = this.clickableTargets.filter((t) => t !== entry.actor.group);
        this.enemyActors.delete(uid);
      } else {
        entry.data = found;
      }
    }

    // Add newly spawned enemies
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (!this.enemyActors.has(enemy.uid)) {
        const actor = buildEnemyModel(enemy.archetype, this.textures.contactShadowTex);
        const homePos = new THREE.Vector3(enemy.worldX, this.groundHeightAt(enemy.worldX, enemy.worldZ), enemy.worldZ);
        actor.group.position.copy(homePos);
        actor.group.rotation.y = -Math.PI / 2; // Face player (-X)
        actor.group.userData = { interactType: 'enemy', uid: enemy.uid };
        this.actorGroup.add(actor.group);
        this.clickableTargets.push(actor.group);
        this.enemyActors.set(enemy.uid, {
          actor,
          data: enemy,
          homePos,
          animState: 'idle',
          animTimer: 0,
        });
      }
    }
  }

  public setTargetedEnemy(uid: string | null) {
    this.targetedEnemyUid = uid;
    for (const [eUid, entry] of this.enemyActors.entries()) {
      if (entry.actor.targetRing) {
        entry.actor.targetRing.visible = eUid === uid;
      }
    }
  }

  public syncLootDrops(drops: LootDropInstance[]) {
    for (const [uid, entry] of this.lootMeshes.entries()) {
      const found = drops.find((d) => d.uid === uid && !d.collected);
      if (!found) {
        this.actorGroup.remove(entry.group);
        this.clickableTargets = this.clickableTargets.filter((t) => t !== entry.group);
        this.lootMeshes.delete(uid);
      }
    }
    for (const drop of drops) {
      if (drop.collected) continue;
      if (!this.lootMeshes.has(drop.uid)) {
        const colorHex =
          drop.kind === 'gold'
            ? '#fbbf24'
            : (drop.itemId && ITEMS[drop.itemId]?.colorHex) || '#38bdf8';
        const group = buildLootDrop(drop.kind, colorHex);
        group.position.set(drop.worldX, this.groundHeightAt(drop.worldX, drop.worldZ), drop.worldZ);
        group.userData = { interactType: 'loot', uid: drop.uid };
        this.actorGroup.add(group);
        this.clickableTargets.push(group);
        this.lootMeshes.set(drop.uid, { group, data: drop });
      }
    }
  }

  public playPlayerAttackAnim(targetX: number, targetZ: number, colorHex: string, isAoe = false) {
    this.playerAnimState = 'attack';
    this.playerAnimTimer = 0.55;
    this.playerAttackTarget.set(targetX, 0, targetZ);
    this.cameraShake = isAoe ? 0.28 : 0.14;
    this.spawnParticles(
      _v3.set(targetX, 1.25, targetZ),
      new THREE.Color(colorHex).getHex(),
      isAoe ? 26 : 16,
      4.5,
    );
  }

  public playEnemyAttackAnim(enemyUid: string) {
    const entry = this.enemyActors.get(enemyUid);
    if (entry) {
      entry.animState = 'attack';
      entry.animTimer = 0.5;
    }
    this.cameraShake = 0.16;
    this.spawnParticles(_v3.set(this.playerPos.x, 1.2, this.playerPos.z), 0xef4444, 14, 3.8);
  }

  public playHealEffect() {
    this.spawnParticles(_v3.set(this.playerPos.x, 1.0, this.playerPos.z), 0x10b981, 20, 3.0);
  }

  public playCoinEffect(x: number, z: number) {
    this.spawnParticles(_v3.set(x, 0.9, z), 0xfbbf24, 18, 3.4);
  }

  public playLevelUpEffect() {
    this.spawnParticles(_v3.set(this.playerPos.x, 1.1, this.playerPos.z), 0xfde047, 30, 5.2);
  }

  public spawnParticles(origin: THREE.Vector3, colorHex: number, count: number, speed = 3.5) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.particleTex,
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.22 + Math.random() * 0.25;
      sprite.scale.set(scale, scale, 1);
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.particleGroup.add(sprite);
      this.particles.push({
        mesh: sprite,
        vx: Math.cos(angle) * spd,
        vy: 1.5 + Math.random() * speed,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        gravity: 7.5,
      });
    }
  }

  public projectWorldToScreen(worldX: number, worldY: number, worldZ: number) {
    _proj.set(worldX, worldY, worldZ);
    _proj.project(this.camera);
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    return {
      x: ((_proj.x + 1) / 2) * width,
      y: ((-_proj.y + 1) / 2) * height,
      visible: _proj.z < 1 && _proj.z > -1,
    };
  }

  public getPlayerScreenPos() {
    return this.projectWorldToScreen(this.playerPos.x, 2.25, this.playerPos.z);
  }

  public getEnemyScreenPos(uid: string) {
    const entry = this.enemyActors.get(uid);
    if (!entry) return this.projectWorldToScreen(4, 2, 0);
    return this.projectWorldToScreen(
      entry.actor.group.position.x,
      2.3,
      entry.actor.group.position.z,
    );
  }

  private clearDynamicGroups() {
    while (this.envGroup.children.length > 0) {
      this.envGroup.remove(this.envGroup.children[0]);
    }
    while (this.actorGroup.children.length > 0) {
      this.actorGroup.remove(this.actorGroup.children[0]);
    }
    this.enemyActors.clear();
    this.lootMeshes.clear();
    this.obstacles = [];
    this.clickableTargets = [];
    this.nightPointLights = [];
    this.waterMesh = null;
    this.waterfallMesh = null;
    this.portalGroup = null;
  }

  private updateDayNightLighting(dt: number) {
    if (!this.currentZone) return;
    if (this.dayNightMode === 'auto') {
      this.dayNightTime = (this.dayNightTime + dt * 0.011) % 1;
    } else if (this.dayNightMode === 'day') {
      this.dayNightTime = 0.25;
    } else {
      this.dayNightTime = 0.78;
    }

    // 0..0.5 is day, 0.5..1.0 is night
    const sunAngle = this.dayNightTime * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle); // +1 noon, -1 midnight
    const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.25) / 0.7, 0, 1);

    // Move celestial orbs
    this.sunMesh.position.set(Math.cos(sunAngle) * 48, Math.sin(sunAngle) * 34 + 6, -34);
    this.sunMesh.visible = sunHeight > -0.15;
    this.moonMesh.position.set(-Math.cos(sunAngle) * 48, -Math.sin(sunAngle) * 34 + 6, -34);
    this.moonMesh.visible = sunHeight < 0.15;

    // Interpolate sky & fog colors
    _colA.setHex(this.currentZone.skyNightHex);
    _colB.setHex(this.currentZone.skyDayHex);
    _colA.lerp(_colB, dayFactor);
    (this.scene.background as THREE.Color).copy(_colA);

    if (this.scene.fog instanceof THREE.FogExp2) {
      _colA.setHex(this.currentZone.fogNightHex);
      _colB.setHex(this.currentZone.fogDayHex);
      _colA.lerp(_colB, dayFactor);
      this.scene.fog.color.copy(_colA);
    }

    // Key sun light & hemisphere fill
    this.sunLight.intensity = this.currentZone.isCave
      ? 0.65
      : THREE.MathUtils.lerp(0.45, 1.95, dayFactor);
    this.sunLight.color.setHex(dayFactor > 0.35 ? 0xfff1d6 : 0x7da4e0);
    this.sunLight.position.set(Math.cos(sunAngle) * 20, Math.max(8, Math.abs(sunHeight) * 26), 14);

    this.hemiLight.intensity = this.currentZone.isCave
      ? 0.45
      : THREE.MathUtils.lerp(0.35, 0.78, dayFactor);

    // Torch glow at night / inside caves
    const torchIntensity = this.currentZone.isCave
      ? 2.8
      : THREE.MathUtils.lerp(3.2, 0.0, dayFactor);
    for (const pl of this.nightPointLights) {
      pl.intensity = torchIntensity;
    }

    this.lastTimeReport += dt;
    if (this.lastTimeReport > 0.4) {
      this.lastTimeReport = 0;
      this.callbacks.onTimeOfDayUpdate(dayFactor < 0.4, this.dayNightTime);
    }
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      this.updateDayNightLighting(dt);

      // Animate clouds
      for (const c of this.clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 52) c.group.position.x = -52;
      }

      // Animate river & waterfall UV scroll + mist
      if (this.waterMesh) {
        this.textures.waterTex.offset.y -= dt * 0.45;
      }
      if (this.waterfallMesh) {
        this.textures.waterfallTex.offset.y += dt * 1.65;
        if (Math.random() < 0.35) {
          this.spawnParticles(_v3.set(7.5 + (Math.random() - 0.5) * 2.2, 0.4, -10.8), 0xe0f2fe, 1, 1.4);
        }
      }

      // Animate Portal rotation
      if (this.portalGroup) {
        const ring = this.portalGroup.getObjectByName('portalRing');
        if (ring && this.portalActive) {
          ring.rotation.z += dt * 1.6;
        }
      }

      // Animate NPC beacon bob
      if (this.npcGroup) {
        const beacon = this.npcGroup.getObjectByName('npcBeacon');
        if (beacon && beacon.visible) {
          beacon.rotation.y += dt * 2.2;
          beacon.position.y = 2.35 + Math.sin(elapsed * 3.5) * 0.14;
        }
      }

      // Animate Loot Drops bobbing
      for (const entry of this.lootMeshes.values()) {
        entry.group.rotation.y += dt * 2.1;
        entry.group.position.y =
          this.groundHeightAt(entry.data.worldX, entry.data.worldZ) +
          Math.sin(elapsed * 3.2) * 0.12;
      }

      // Animate Player Character
      if (this.playerActor) {
        if (this.playerAnimState === 'attack') {
          this.playerAnimTimer -= dt;
          const t = 1 - Math.max(0, this.playerAnimTimer) / 0.55;
          const lunge = Math.sin(t * Math.PI);
          const dashX = THREE.MathUtils.lerp(
            this.playerPos.x,
            Math.min(this.playerPos.x + 3.2, this.playerAttackTarget.x - 1.2),
            lunge,
          );
          this.playerActor.group.position.x = dashX;
          this.playerActor.rightArm.rotation.x = -Math.sin(t * Math.PI * 2) * 1.6;
          this.playerActor.torso.rotation.x = lunge * 0.28;
          if (this.playerAnimTimer <= 0) {
            this.playerAnimState = 'idle';
            this.playerActor.group.position.copy(this.playerPos);
            this.playerActor.rightArm.rotation.x = 0;
            this.playerActor.torso.rotation.x = 0;
          }
        } else {
          const dist = this.playerPos.distanceTo(this.playerTargetPos);
          if (dist > 0.08) {
            this.playerAnimState = 'walk';
            const speed = 6.2;
            _v3.subVectors(this.playerTargetPos, this.playerPos).normalize();
            const step = Math.min(dist, speed * dt);
            this.playerPos.addScaledVector(_v3, step);
            this.playerPos.y = this.groundHeightAt(this.playerPos.x, this.playerPos.z);
            this.playerActor.group.position.copy(this.playerPos);

            // Walk limb swing & footsteps
            const swing = Math.sin(elapsed * 13) * 0.65;
            this.playerActor.leftLeg.rotation.x = swing;
            this.playerActor.rightLeg.rotation.x = -swing;
            this.playerActor.leftArm.rotation.x = -swing * 0.7;
            this.playerActor.rightArm.rotation.x = swing * 0.7;
            this.playerActor.torso.position.y = 1.05 + Math.abs(Math.sin(elapsed * 13)) * 0.06;

            this.playerWalkSoundTimer -= dt;
            if (this.playerWalkSoundTimer <= 0) {
              soundEngine.playFootstep();
              this.playerWalkSoundTimer = 0.28;
            }
          } else {
            this.playerAnimState = 'idle';
            this.playerActor.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerActor.leftLeg.rotation.x, 0, 10, dt);
            this.playerActor.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerActor.rightLeg.rotation.x, 0, 10, dt);
            this.playerActor.leftArm.rotation.x = THREE.MathUtils.damp(this.playerActor.leftArm.rotation.x, 0, 10, dt);
            this.playerActor.rightArm.rotation.x = THREE.MathUtils.damp(this.playerActor.rightArm.rotation.x, 0, 10, dt);
            this.playerActor.torso.position.y = 1.05 + Math.sin(elapsed * 2.5) * 0.03;
          }
        }
      }

      // Animate Enemies
      for (const entry of this.enemyActors.values()) {
        if (entry.animState === 'attack') {
          entry.animTimer -= dt;
          const t = 1 - Math.max(0, entry.animTimer) / 0.5;
          const lunge = Math.sin(t * Math.PI);
          entry.actor.group.position.x = THREE.MathUtils.lerp(
            entry.homePos.x,
            this.playerPos.x + 1.4,
            lunge * 0.75,
          );
          entry.actor.rightArm.rotation.x = -Math.sin(t * Math.PI * 2) * 1.4;
          if (entry.animTimer <= 0) {
            entry.animState = 'idle';
            entry.actor.group.position.copy(entry.homePos);
            entry.actor.rightArm.rotation.x = 0;
          }
        } else {
          entry.actor.torso.position.y =
            1.05 + Math.sin(elapsed * 2.6 + entry.data.slotIndex) * 0.035;
          if (entry.actor.targetRing && entry.actor.targetRing.visible) {
            entry.actor.targetRing.rotation.z += dt * 1.8;
          }
        }
      }

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particleGroup.remove(p.mesh);
          (p.mesh.material as THREE.SpriteMaterial).dispose();
          this.particles.splice(i, 1);
          continue;
        }
        p.vy -= p.gravity * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        (p.mesh.material as THREE.SpriteMaterial).opacity = 1 - p.life / p.maxLife;
      }

      // Locked Second-Person Tactical Camera with smooth exponential damping
      const targetCamX = this.playerPos.x - 5.8;
      const targetCamY = 4.65;
      const targetCamZ = 7.05 + this.playerPos.z * 0.25;
      const targetLookX = this.playerPos.x + 5.1;
      const targetLookY = 1.25;
      const targetLookZ = 0;

      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, targetCamX, 5.5, dt);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, targetCamY, 5.5, dt);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, targetCamZ, 5.5, dt);

      this.currentCamLook.x = THREE.MathUtils.damp(this.currentCamLook.x, targetLookX, 6.0, dt);
      this.currentCamLook.y = THREE.MathUtils.damp(this.currentCamLook.y, targetLookY, 6.0, dt);
      this.currentCamLook.z = THREE.MathUtils.damp(this.currentCamLook.z, targetLookZ, 6.0, dt);

      _v3b.copy(this.currentCamPos);
      if (this.cameraShake > 0.005) {
        _v3b.x += (Math.random() - 0.5) * this.cameraShake;
        _v3b.y += (Math.random() - 0.5) * this.cameraShake;
        this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 12, dt);
      }

      this.camera.position.copy(_v3b);
      this.camera.lookAt(this.currentCamLook);

      // Emit screen-projected markers for HUD labels & MiniMap
      this.markerEmitTimer += dt;
      if (this.markerEmitTimer >= 0.06) {
        this.markerEmitTimer = 0;
        this.emitMarkersAndMiniMap();
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private emitMarkersAndMiniMap() {
    const markers: ScreenMarker[] = [];
    const minimap: MiniMapEntity[] = [
      { id: 'player', kind: 'player', x: this.playerPos.x, z: this.playerPos.z },
    ];

    for (const [uid, entry] of this.enemyActors.entries()) {
      const p = entry.actor.group.position;
      const scr = this.projectWorldToScreen(p.x, p.y + 2.45 * entry.actor.group.scale.y, p.z);
      markers.push({
        id: uid,
        label: entry.data.name,
        sublabel: entry.data.stunned ? 'มึนงง' : undefined,
        hp: entry.data.hp,
        maxHp: entry.data.maxHp,
        screenX: scr.x,
        screenY: scr.y,
        visible: scr.visible,
        kind: 'enemy',
        isTargeted: uid === this.targetedEnemyUid,
      });
      minimap.push({ id: uid, kind: 'enemy', x: p.x, z: p.z });
    }

    if (this.npcData) {
      const scr = this.projectWorldToScreen(this.npcData.x, 2.55, this.npcData.z);
      markers.push({
        id: 'npc',
        label: this.npcData.name,
        sublabel: this.npcData.rescued ? 'ช่วยเหลือแล้ว' : 'คลิกเพื่อพูดคุย',
        screenX: scr.x,
        screenY: scr.y,
        visible: scr.visible,
        kind: 'npc',
      });
      minimap.push({ id: 'npc', kind: 'npc', x: this.npcData.x, z: this.npcData.z });
    }

    for (const [uid, entry] of this.lootMeshes.entries()) {
      const p = entry.group.position;
      const scr = this.projectWorldToScreen(p.x, p.y + 1.15, p.z);
      markers.push({
        id: uid,
        label: entry.data.label,
        screenX: scr.x,
        screenY: scr.y,
        visible: scr.visible,
        kind: 'loot',
      });
      minimap.push({ id: uid, kind: 'loot', x: p.x, z: p.z });
    }

    if (this.portalGroup && this.portalActive) {
      const scr = this.projectWorldToScreen(14.2, 3.6, 0);
      markers.push({
        id: 'portal',
        label: 'เดินทางไปด่านถัดไป',
        screenX: scr.x,
        screenY: scr.y,
        visible: scr.visible,
        kind: 'portal',
      });
      minimap.push({ id: 'portal', kind: 'portal', x: 14.2, z: 0 });
    }

    this.callbacks.onMarkersUpdate(markers, minimap);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer?.domElement?.removeEventListener('pointerdown', this.handlePointerDown);
    this.textures?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
