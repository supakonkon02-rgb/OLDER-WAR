import * as THREE from 'three';

export interface ProceduralTextureSet {
  groundTex: THREE.CanvasTexture;
  stoneTex: THREE.CanvasTexture;
  waterTex: THREE.CanvasTexture;
  waterfallTex: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  particleTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Stylized Earth/Grass Terrain Texture
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 256;
  gCanvas.height = 256;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#d8d4c8';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    const r = 2 + (i % 5);
    gCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(60,45,30,0.12)';
    gCtx.fillRect(px, py, r, r);
  }
  const groundTex = new THREE.CanvasTexture(gCanvas);
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.wrapS = THREE.RepeatWrapping;
  groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(16, 16);
  groundTex.anisotropy = aniso;

  // 2. Ancient Ayutthaya Brick & Stone Path Texture
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.fillStyle = '#735a47';
  sCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 4;
  const bw = 256 / cols;
  const bh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tone = 110 + ((r * 7 + c * 13) % 28);
      sCtx.fillStyle = `rgb(${tone + 18}, ${tone - 2}, ${tone - 16})`;
      sCtx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }
  const stoneTex = new THREE.CanvasTexture(sCanvas);
  stoneTex.colorSpace = THREE.SRGBColorSpace;
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(12, 2);
  stoneTex.anisotropy = aniso;

  // 3. Flowing River Water Texture
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wCtx = wCanvas.getContext('2d')!;
  wCtx.fillStyle = '#1d6fa3';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const y = (i * 19) % 256;
    const x = (i * 47) % 256;
    wCtx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.25)' : 'rgba(14, 116, 144, 0.35)';
    wCtx.fillRect(x, y, 42, 4);
  }
  const waterTex = new THREE.CanvasTexture(wCanvas);
  waterTex.colorSpace = THREE.SRGBColorSpace;
  waterTex.wrapS = THREE.RepeatWrapping;
  waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(8, 2);
  waterTex.anisotropy = aniso;

  // 4. Waterfall Vertical Foam Texture
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 128;
  wfCanvas.height = 256;
  const wfCtx = wfCanvas.getContext('2d')!;
  const grad = wfCtx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.5, '#7dd3fc');
  grad.addColorStop(1, '#38bdf8');
  wfCtx.fillStyle = grad;
  wfCtx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 70; i++) {
    const x = (i * 23) % 128;
    const y = (i * 31) % 256;
    wfCtx.fillStyle = 'rgba(255,255,255,0.45)';
    wfCtx.fillRect(x, y, 5, 28);
  }
  const waterfallTex = new THREE.CanvasTexture(wfCanvas);
  waterfallTex.colorSpace = THREE.SRGBColorSpace;
  waterfallTex.wrapS = THREE.RepeatWrapping;
  waterfallTex.wrapT = THREE.RepeatWrapping;
  waterfallTex.repeat.set(2, 3);
  waterfallTex.anisotropy = aniso;

  // 5. Soft Radial Contact Shadow Texture
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.65)');
  shGrad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowTex = new THREE.CanvasTexture(shCanvas);

  // 6. Soft Glow Particle Sprite
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 64;
  pCanvas.height = 64;
  const pCtx = pCanvas.getContext('2d')!;
  const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pGrad.addColorStop(0, 'rgba(255,255,255,1)');
  pGrad.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  pGrad.addColorStop(1, 'rgba(255,255,255,0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const particleTex = new THREE.CanvasTexture(pCanvas);

  return {
    groundTex,
    stoneTex,
    waterTex,
    waterfallTex,
    contactShadowTex,
    particleTex,
    dispose: () => {
      groundTex.dispose();
      stoneTex.dispose();
      waterTex.dispose();
      waterfallTex.dispose();
      contactShadowTex.dispose();
      particleTex.dispose();
    },
  };
}
