import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// ============================================================================
// PROCEDURAL PBR TEXTURES (ASPHALT, TYRES, STEERING PCU, RUNOFF, GRANDSTANDS)
// ============================================================================
export function createTextures(maxAniso) {
  const aniso = Math.min(maxAniso || 4, 8);

  // 1. Weathered F1 Race Tarmac + Dual Rubbered Grooves + Crisp FIA Lines
  const [aC, aX] = makeCanvas(512, 512);
  aX.fillStyle = '#232730';
  aX.fillRect(0, 0, 512, 512);
  const aImg = aX.getImageData(0, 0, 512, 512);
  for (let i = 0; i < aImg.data.length; i += 4) {
    const px = (i / 4) % 512;
    const edgeMarble = Math.abs(px - 256) > 200 ? (Math.random() - 0.5) * 34 : 0;
    const speckle = Math.random() > 0.962 ? 18 : 0;
    const n = (Math.random() - 0.5) * 24 + edgeMarble + speckle;
    aImg.data[i] += n;
    aImg.data[i + 1] += n;
    aImg.data[i + 2] += n;
  }
  aX.putImageData(aImg, 0, 0);

  const grv = aX.createLinearGradient(0, 0, 512, 0);
  grv.addColorStop(0, 'rgba(0,0,0,0.28)');
  grv.addColorStop(0.14, 'rgba(0,0,0,0.02)');
  grv.addColorStop(0.34, 'rgba(6,8,12,0.36)');
  grv.addColorStop(0.5, 'rgba(12,14,18,0.16)');
  grv.addColorStop(0.66, 'rgba(6,8,12,0.36)');
  grv.addColorStop(0.86, 'rgba(0,0,0,0.02)');
  grv.addColorStop(1, 'rgba(0,0,0,0.28)');
  aX.fillStyle = grv;
  aX.fillRect(0, 0, 512, 512);

  aX.fillStyle = 'rgba(6,8,12,0.2)';
  for (let s = 0; s < 20; s++) {
    const sx = 92 + ((s * 67) % 326);
    aX.fillRect(sx, 0, 2 + (s % 4), 512);
  }
  // FIA painted white boundary lines + subtle inner tarmac shoulder seam
  aX.fillStyle = '#F1F5F9';
  aX.fillRect(7, 0, 11, 512);
  aX.fillRect(494, 0, 11, 512);
  aX.fillStyle = 'rgba(255,255,255,0.06)';
  aX.fillRect(254, 0, 4, 512);

  const asphalt = new THREE.CanvasTexture(aC);
  asphalt.colorSpace = THREE.SRGBColorSpace;
  asphalt.wrapS = THREE.ClampToEdgeWrapping;
  asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.anisotropy = aniso;

  // 2. Asphalt Roughness & Micro-Aggregate Bump Map (grazing sun sheen)
  const [arC, arX] = makeCanvas(256, 256);
  const arG = arX.createLinearGradient(0, 0, 256, 0);
  arG.addColorStop(0, '#EBEBEB');
  arG.addColorStop(0.22, '#CCCCCC');
  arG.addColorStop(0.36, '#7E7E7E');
  arG.addColorStop(0.64, '#7E7E7E');
  arG.addColorStop(0.78, '#CCCCCC');
  arG.addColorStop(1, '#EBEBEB');
  arX.fillStyle = arG;
  arX.fillRect(0, 0, 256, 256);
  const arImg = arX.getImageData(0, 0, 256, 256);
  for (let i = 0; i < arImg.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 28;
    const v = Math.max(70, Math.min(250, arImg.data[i] + n));
    arImg.data[i] = v;
    arImg.data[i + 1] = v;
    arImg.data[i + 2] = v;
  }
  arX.putImageData(arImg, 0, 0);
  const asphaltRough = new THREE.CanvasTexture(arC);
  asphaltRough.wrapS = THREE.ClampToEdgeWrapping;
  asphaltRough.wrapT = THREE.RepeatWrapping;
  asphaltRough.anisotropy = aniso;

  // 3. FIA Runoff Apron (painted blue/red grip strips + gravel border)
  const [roC, roX] = makeCanvas(256, 256);
  roX.fillStyle = '#303640';
  roX.fillRect(0, 0, 256, 256);
  const roImg = roX.getImageData(0, 0, 256, 256);
  for (let i = 0; i < roImg.data.length; i += 4) {
    const x = (i / 4) % 256;
    const n = (Math.random() - 0.5) * (x > 160 ? 36 : 18);
    roImg.data[i] += n;
    roImg.data[i + 1] += n;
    roImg.data[i + 2] += n;
  }
  roX.putImageData(roImg, 0, 0);
  roX.fillStyle = 'rgba(29, 78, 168, 0.36)';
  for (let y = 0; y < 256; y += 32) {
    roX.fillRect(14, y, 118, 15);
  }
  roX.fillStyle = 'rgba(136, 122, 98, 0.54)';
  roX.fillRect(160, 0, 96, 256);
  const runoff = new THREE.CanvasTexture(roC);
  runoff.colorSpace = THREE.SRGBColorSpace;
  runoff.wrapS = THREE.ClampToEdgeWrapping;
  runoff.wrapT = THREE.RepeatWrapping;
  runoff.anisotropy = aniso;

  // 4. Beveled FIA Kerbs with Dark Tyre Scrubs
  const [kC, kX] = makeCanvas(128, 256);
  for (let y = 0; y < 256; y += 64) {
    const isRed = (y / 64) % 2 === 0;
    kX.fillStyle = isRed ? '#D11E1E' : '#F4F6FA';
    kX.fillRect(0, y, 128, 64);
    kX.fillStyle = 'rgba(0,0,0,0.24)';
    kX.fillRect(0, y, 128, 5);
    kX.fillStyle = 'rgba(18,20,24,0.2)';
    kX.fillRect(12, y + 10, 28, 42);
    kX.fillRect(88, y + 16, 18, 28);
  }
  const kerb = new THREE.CanvasTexture(kC);
  kerb.colorSpace = THREE.SRGBColorSpace;
  kerb.wrapT = THREE.RepeatWrapping;
  kerb.anisotropy = aniso;

  // 5. Lush Mowed Circuit Grass (neutral base for biome vertex-color tinting)
  const [gC, gX] = makeCanvas(256, 256);
  gX.fillStyle = '#557A46';
  gX.fillRect(0, 0, 256, 256);
  for (let stripe = 0; stripe < 256; stripe += 32) {
    gX.fillStyle = (stripe / 32) % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
    gX.fillRect(stripe, 0, 32, 256);
  }
  const gImg = gX.getImageData(0, 0, 256, 256);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const j = (Math.random() - 0.5) * 32;
    gImg.data[i] += j * 0.7;
    gImg.data[i + 1] += j;
    gImg.data[i + 2] += j * 0.5;
  }
  gX.putImageData(gImg, 0, 0);
  const grass = new THREE.CanvasTexture(gC);
  grass.colorSpace = THREE.SRGBColorSpace;
  grass.wrapS = THREE.RepeatWrapping;
  grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(195, 195);
  grass.anisotropy = aniso;

  // 6. FIA Armco / Tecpro Safety Barrier + Championship Sponsor Ribbon
  const [bC, bX] = makeCanvas(256, 128);
  bX.fillStyle = '#B8C1CC';
  bX.fillRect(0, 0, 256, 128);
  bX.fillStyle = '#4B5563';
  bX.fillRect(0, 92, 256, 36);
  bX.fillStyle = '#DC2626';
  bX.fillRect(0, 12, 128, 18);
  bX.fillStyle = '#F8FAFC';
  bX.fillRect(128, 12, 128, 18);
  bX.fillStyle = '#090D16';
  bX.fillRect(0, 34, 256, 22);
  bX.fillStyle = '#F8FAFC';
  bX.font = 'bold 12px sans-serif';
  bX.textAlign = 'center';
  bX.fillText('APEX  FORMULA 1', 64, 49);
  bX.fillStyle = '#38BDF8';
  bX.fillText('WORLD  SERIES', 192, 49);
  bX.fillStyle = 'rgba(15,23,42,0.28)';
  bX.fillRect(0, 64, 256, 7);
  bX.fillRect(0, 79, 256, 6);
  for (let px = 0; px < 256; px += 64) {
    bX.fillStyle = 'rgba(15,23,42,0.34)';
    bX.fillRect(px, 0, 4, 128);
  }
  const barrier = new THREE.CanvasTexture(bC);
  barrier.colorSpace = THREE.SRGBColorSpace;
  barrier.wrapS = THREE.RepeatWrapping;
  barrier.wrapT = THREE.ClampToEdgeWrapping;
  barrier.anisotropy = aniso;

  // 7. Catch-Fence Translucent Wire Mesh
  const [fnC, fnX] = makeCanvas(64, 64);
  fnX.clearRect(0, 0, 64, 64);
  fnX.strokeStyle = 'rgba(203, 213, 225, 0.42)';
  fnX.lineWidth = 1.4;
  for (let x = 0; x <= 64; x += 8) {
    fnX.beginPath();
    fnX.moveTo(x, 0);
    fnX.lineTo(x, 64);
    fnX.stroke();
  }
  for (let y = 0; y <= 64; y += 8) {
    fnX.beginPath();
    fnX.moveTo(0, y);
    fnX.lineTo(64, y);
    fnX.stroke();
  }
  const fence = new THREE.CanvasTexture(fnC);
  fence.colorSpace = THREE.SRGBColorSpace;
  fence.wrapS = THREE.RepeatWrapping;
  fence.wrapT = THREE.RepeatWrapping;

  // 8. Illuminated Pit Garage Building Facade + Paddock Club Glass
  const [pitC, pitX] = makeCanvas(512, 128);
  pitX.fillStyle = '#151921';
  pitX.fillRect(0, 0, 512, 128);
  const teamAccents = ['#EF4444', '#38BDF8', '#F59E0B', '#34D399', '#A78BFA', '#F97316', '#E11D48', '#E2E8F0'];
  for (let bay = 0; bay < 8; bay++) {
    const bx = bay * 64 + 6;
    pitX.fillStyle = '#090C11';
    pitX.fillRect(bx, 56, 52, 72);
    pitX.fillStyle = teamAccents[bay];
    pitX.fillRect(bx + 2, 54, 48, 4);
    pitX.fillStyle = 'rgba(255,244,214,0.24)';
    pitX.fillRect(bx + 5, 64, 42, 62);
    pitX.fillStyle = '#0F172A';
    pitX.fillRect(bx, 16, 52, 28);
    pitX.fillStyle = 'rgba(56, 189, 248, 0.28)';
    pitX.fillRect(bx + 2, 18, 48, 12);
  }
  const pitFacade = new THREE.CanvasTexture(pitC);
  pitFacade.colorSpace = THREE.SRGBColorSpace;
  pitFacade.wrapS = THREE.RepeatWrapping;
  pitFacade.anisotropy = aniso;

  // 9. Crowded Grandstand Texture
  const [crC, crX] = makeCanvas(256, 128);
  crX.fillStyle = '#272C37';
  crX.fillRect(0, 0, 256, 128);
  const crowdCols = ['#EF4444', '#F8FAFC', '#38BDF8', '#FACC15', '#FB923C', '#94A3B8', '#10B981'];
  for (let row = 8; row < 122; row += 12) {
    crX.fillStyle = 'rgba(0,0,0,0.28)';
    crX.fillRect(0, row + 8, 256, 3);
    for (let col = 4; col < 252; col += 8) {
      if (Math.random() > 0.12) {
        crX.fillStyle = crowdCols[Math.floor(Math.random() * crowdCols.length)];
        crX.fillRect(col, row, 5, 7);
      }
    }
  }
  const crowd = new THREE.CanvasTexture(crC);
  crowd.colorSpace = THREE.SRGBColorSpace;
  crowd.wrapS = THREE.RepeatWrapping;
  crowd.wrapT = THREE.RepeatWrapping;
  crowd.repeat.set(6, 1);

  // 10. 2x2 Twill Carbon Fiber Weave
  const [cC, cX] = makeCanvas(64, 64);
  cX.fillStyle = '#14171D';
  cX.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      cX.fillStyle = ((x + y) / 8) % 2 === 0 ? '#29303C' : '#181C24';
      cX.fillRect(x, y, 7, 7);
    }
  }
  const carbon = new THREE.CanvasTexture(cC);
  carbon.colorSpace = THREE.SRGBColorSpace;
  carbon.wrapS = THREE.RepeatWrapping;
  carbon.wrapT = THREE.RepeatWrapping;
  carbon.repeat.set(7, 7);
  carbon.anisotropy = aniso;

  // 11. Start/Finish Checkered Line & Gantry Banner
  const [sC, sX] = makeCanvas(256, 64);
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      sX.fillStyle = ((x + y) / 16) % 2 === 0 ? '#F8FAFC' : '#14161A';
      sX.fillRect(x, y, 16, 16);
    }
  }
  const startLine = new THREE.CanvasTexture(sC);
  startLine.colorSpace = THREE.SRGBColorSpace;

  const [gbC, gbX] = makeCanvas(512, 64);
  gbX.fillStyle = '#0B0F17';
  gbX.fillRect(0, 0, 512, 64);
  gbX.fillStyle = '#DC2626';
  gbX.fillRect(0, 0, 96, 64);
  gbX.fillRect(416, 0, 96, 64);
  gbX.fillStyle = '#F8FAFC';
  gbX.font = 'bold 26px sans-serif';
  gbX.textAlign = 'center';
  gbX.textBaseline = 'middle';
  gbX.fillText('APEX  GRAND  PRIX', 256, 33);
  gbX.font = 'bold 18px sans-serif';
  gbX.fillText('FIA', 48, 33);
  gbX.fillText('F1', 464, 33);
  const gantryBanner = new THREE.CanvasTexture(gbC);
  gantryBanner.colorSpace = THREE.SRGBColorSpace;
  gantryBanner.anisotropy = aniso;

  // 12. FIA Digital Marshal Panel
  const [mpC, mpX] = makeCanvas(64, 64);
  mpX.fillStyle = '#090C12';
  mpX.fillRect(0, 0, 64, 64);
  mpX.fillStyle = '#10B981';
  for (let y = 10; y < 54; y += 8) {
    for (let x = 10; x < 54; x += 8) {
      mpX.fillRect(x, y, 5, 5);
    }
  }
  const marshalPanel = new THREE.CanvasTexture(mpC);
  marshalPanel.colorSpace = THREE.SRGBColorSpace;

  // 13. Steering Wheel PCU OLED Screen Texture
  const [wsC, wsX] = makeCanvas(256, 128);
  wsX.fillStyle = '#06080E';
  wsX.fillRect(0, 0, 256, 128);
  // Shift LED bar across top of wheel
  for (let i = 0; i < 15; i++) {
    wsX.fillStyle = i < 5 ? '#22C55E' : i < 10 ? '#EF4444' : '#38BDF8';
    wsX.fillRect(14 + i * 15.4, 8, 12, 10);
  }
  wsX.strokeStyle = 'rgba(255,255,255,0.16)';
  wsX.lineWidth = 2;
  wsX.strokeRect(10, 26, 236, 92);
  wsX.fillStyle = '#38BDF8';
  wsX.fillRect(16, 32, 64, 14);
  wsX.fillStyle = '#06080E';
  wsX.font = 'bold 10px sans-serif';
  wsX.fillText('ERS 94%', 22, 42);
  wsX.fillStyle = '#10B981';
  wsX.fillRect(176, 32, 64, 14);
  wsX.fillStyle = '#06080E';
  wsX.fillText('DELTA -0.1', 180, 42);
  wsX.fillStyle = '#FFFFFF';
  wsX.font = 'bold 46px sans-serif';
  wsX.textAlign = 'center';
  wsX.fillText('7', 128, 86);
  wsX.fillStyle = '#94A3B8';
  wsX.font = 'bold 12px sans-serif';
  wsX.fillText('298 KM/H', 128, 108);
  const wheelScreen = new THREE.CanvasTexture(wsC);
  wheelScreen.colorSpace = THREE.SRGBColorSpace;

  // 14. Tyre Tread Subtle Rubber Grain & Radial Motion Marks
  const [trC, trX] = makeCanvas(128, 256);
  trX.fillStyle = '#14161A';
  trX.fillRect(0, 0, 128, 256);
  const trImg = trX.getImageData(0, 0, 128, 256);
  for (let i = 0; i < trImg.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    trImg.data[i] += n;
    trImg.data[i + 1] += n;
    trImg.data[i + 2] += n;
  }
  trX.putImageData(trImg, 0, 0);
  trX.fillStyle = 'rgba(255,255,255,0.035)';
  trX.fillRect(28, 0, 4, 256);
  trX.fillRect(96, 0, 4, 256);
  trX.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = 0; y < 256; y += 64) trX.fillRect(0, y, 128, 2);
  const tyreTread = new THREE.CanvasTexture(trC);
  tyreTread.colorSpace = THREE.SRGBColorSpace;
  tyreTread.wrapT = THREE.RepeatWrapping;

  // 15. Soft Under-Car Contact Shadow
  const [shC, shX] = makeCanvas(128, 256);
  const sg = shX.createRadialGradient(64, 128, 12, 64, 128, 62);
  sg.addColorStop(0, 'rgba(0,0,0,0.92)');
  sg.addColorStop(0.58, 'rgba(0,0,0,0.48)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  shX.fillStyle = sg;
  shX.fillRect(0, 0, 128, 256);
  const shadow = new THREE.CanvasTexture(shC);

  // 16. Soft Radial Spark / Smoke / Sun Flare Sprite
  const [spC, spX] = makeCanvas(64, 64);
  const spg = spX.createRadialGradient(32, 32, 2, 32, 32, 30);
  spg.addColorStop(0, 'rgba(255,255,255,1)');
  spg.addColorStop(0.32, 'rgba(255,255,255,0.78)');
  spg.addColorStop(1, 'rgba(255,255,255,0)');
  spX.fillStyle = spg;
  spX.fillRect(0, 0, 64, 64);
  const spark = new THREE.CanvasTexture(spC);

  // 17. Compound Tyre Sidewall Textures (Pirelli-style dual-arc sidewall branding)
  const tyreColors = {
    supersoft: '#EC4899',
    soft: '#EF4444',
    medium: '#FACC15',
    hard: '#F1F5F9',
    inter: '#10B981',
    wet: '#38BDF8',
  };
  const tyres = {};
  for (const k of Object.keys(tyreColors)) {
    const [tc, tx] = makeCanvas(256, 256);
    tx.fillStyle = '#15171C';
    tx.fillRect(0, 0, 256, 256);
    tx.beginPath();
    tx.arc(128, 128, 118, 0, Math.PI * 2);
    tx.strokeStyle = 'rgba(255,255,255,0.07)';
    tx.lineWidth = 4;
    tx.stroke();
    // Dual racing sidewall arcs so wheel rotation reads unmistakably at speed
    tx.strokeStyle = tyreColors[k];
    tx.lineWidth = 11;
    tx.beginPath();
    tx.arc(128, 128, 102, 0.25, Math.PI - 0.25);
    tx.stroke();
    tx.beginPath();
    tx.arc(128, 128, 102, Math.PI + 0.25, Math.PI * 2 - 0.25);
    tx.stroke();
    if (k === 'wet' || k === 'inter') {
      // Subtle grooved tread ring cue near outer shoulder for wet-weather compounds
      tx.strokeStyle = k === 'wet' ? 'rgba(56,189,248,0.45)' : 'rgba(16,185,129,0.32)';
      tx.lineWidth = 3;
      for (let g = 0; g < 16; g++) {
        const a0 = (g / 16) * Math.PI * 2;
        tx.beginPath();
        tx.moveTo(128 + Math.cos(a0) * 112, 128 + Math.sin(a0) * 112);
        tx.lineTo(128 + Math.cos(a0 + 0.14) * 124, 128 + Math.sin(a0 + 0.14) * 124);
        tx.stroke();
      }
    }
    // Inner bead ring
    tx.beginPath();
    tx.arc(128, 128, 84, 0, Math.PI * 2);
    tx.strokeStyle = '#0D0E12';
    tx.lineWidth = 5;
    tx.stroke();
    tyres[k] = new THREE.CanvasTexture(tc);
    tyres[k].colorSpace = THREE.SRGBColorSpace;
  }

  // 18. Aero Wheel Cover Texture
  const [rmC, rmX] = makeCanvas(256, 256);
  rmX.fillStyle = '#D1D5DB';
  rmX.fillRect(0, 0, 256, 256);
  rmX.beginPath();
  rmX.arc(128, 128, 118, 0, Math.PI * 2);
  rmX.strokeStyle = '#6B7280';
  rmX.lineWidth = 10;
  rmX.stroke();
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    rmX.beginPath();
    rmX.moveTo(128 + Math.cos(ang) * 34, 128 + Math.sin(ang) * 34);
    rmX.lineTo(128 + Math.cos(ang) * 112, 128 + Math.sin(ang) * 112);
    rmX.strokeStyle = '#9CA3AF';
    rmX.lineWidth = 7;
    rmX.stroke();
  }
  rmX.beginPath();
  rmX.arc(128, 128, 22, 0, Math.PI * 2);
  rmX.fillStyle = '#DC2626';
  rmX.fill();
  const rimCover = new THREE.CanvasTexture(rmC);
  rimCover.colorSpace = THREE.SRGBColorSpace;

  // 19. Open 10-Spoke Forged Alloy Rim Texture
  const [rsC, rsX] = makeCanvas(256, 256);
  rsX.clearRect(0, 0, 256, 256);
  rsX.beginPath();
  rsX.arc(128, 128, 120, 0, Math.PI * 2);
  rsX.strokeStyle = '#F8FAFC';
  rsX.lineWidth = 16;
  rsX.stroke();
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    rsX.beginPath();
    rsX.moveTo(128 + Math.cos(ang) * 28, 128 + Math.sin(ang) * 28);
    rsX.lineTo(128 + Math.cos(ang) * 116, 128 + Math.sin(ang) * 116);
    rsX.strokeStyle = '#F8FAFC';
    rsX.lineWidth = 11;
    rsX.stroke();
  }
  rsX.beginPath();
  rsX.arc(128, 128, 34, 0, Math.PI * 2);
  rsX.fillStyle = '#E2E8F0';
  rsX.fill();
  rsX.beginPath();
  rsX.arc(128, 128, 14, 0, Math.PI * 2);
  rsX.fillStyle = '#EF4444';
  rsX.fill();
  const rimSpoke = new THREE.CanvasTexture(rsC);
  rimSpoke.colorSpace = THREE.SRGBColorSpace;

  // 20. FIA Corner Distance Marker Boards + DRS Board
  const boards = {};
  for (const dist of [150, 100, 50]) {
    const [bc, bx] = makeCanvas(128, 80);
    bx.fillStyle = '#F8FAFC';
    bx.fillRect(0, 0, 128, 80);
    bx.strokeStyle = '#DC2626';
    bx.lineWidth = 6;
    bx.strokeRect(3, 3, 122, 74);
    bx.fillStyle = '#090B0E';
    bx.font = 'bold 42px sans-serif';
    bx.textAlign = 'center';
    bx.textBaseline = 'middle';
    bx.fillText(String(dist), 64, 42);
    boards[dist] = new THREE.CanvasTexture(bc);
    boards[dist].colorSpace = THREE.SRGBColorSpace;
  }

  const [drsC, drsX] = makeCanvas(128, 80);
  drsX.fillStyle = '#064E3B';
  drsX.fillRect(0, 0, 128, 80);
  drsX.strokeStyle = '#34D399';
  drsX.lineWidth = 5;
  drsX.strokeRect(3, 3, 122, 74);
  drsX.fillStyle = '#ECFDF5';
  drsX.font = 'bold 38px sans-serif';
  drsX.textAlign = 'center';
  drsX.textBaseline = 'middle';
  drsX.fillText('DRS', 64, 42);
  const drsBoard = new THREE.CanvasTexture(drsC);
  drsBoard.colorSpace = THREE.SRGBColorSpace;

  // 21. Pit Lane Apron & Pit Crew Markings
  const [plC, plX] = makeCanvas(256, 512);
  plX.fillStyle = '#272C35';
  plX.fillRect(0, 0, 256, 512);
  const plImg = plX.getImageData(0, 0, 256, 512);
  for (let i = 0; i < plImg.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    plImg.data[i] += n;
    plImg.data[i + 1] += n;
    plImg.data[i + 2] += n;
  }
  plX.putImageData(plImg, 0, 0);
  plX.fillStyle = '#E2E8F0';
  plX.fillRect(210, 0, 8, 512);
  plX.fillStyle = '#EF4444';
  plX.fillRect(202, 0, 6, 512);
  for (let y = 16; y < 512; y += 64) {
    plX.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    plX.lineWidth = 3;
    plX.strokeRect(24, y, 76, 44);
    plX.fillStyle = 'rgba(248, 250, 252, 0.35)';
    plX.fillRect(108, y + 18, 12, 8);
  }
  const pitLane = new THREE.CanvasTexture(plC);
  pitLane.colorSpace = THREE.SRGBColorSpace;
  pitLane.wrapS = THREE.ClampToEdgeWrapping;
  pitLane.wrapT = THREE.RepeatWrapping;
  pitLane.repeat.set(1, 3);
  pitLane.anisotropy = aniso;

  return {
    asphalt,
    asphaltRough,
    runoff,
    kerb,
    grass,
    barrier,
    fence,
    pitFacade,
    pitLane,
    crowd,
    carbon,
    startLine,
    gantryBanner,
    marshalPanel,
    wheelScreen,
    tyreTread,
    shadow,
    spark,
    tyres,
    rimCover,
    rimSpoke,
    boards,
    drsBoard,
    dispose: () => {
      asphalt.dispose();
      asphaltRough.dispose();
      runoff.dispose();
      kerb.dispose();
      grass.dispose();
      barrier.dispose();
      fence.dispose();
      pitFacade.dispose();
      pitLane.dispose();
      crowd.dispose();
      carbon.dispose();
      startLine.dispose();
      gantryBanner.dispose();
      marshalPanel.dispose();
      wheelScreen.dispose();
      tyreTread.dispose();
      shadow.dispose();
      spark.dispose();
      rimCover.dispose();
      rimSpoke.dispose();
      drsBoard.dispose();
      Object.values(tyres).forEach((t) => t.dispose());
      Object.values(boards).forEach((b) => b.dispose());
    },
  };
}

// ============================================================================
// SCULPTED F1 CHASSIS, COCKPIT STEERING WHEEL & AERODYNAMIC CAR GEOMETRY
// ============================================================================
export function createSharedCarGeos() {
  const prep = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    if (x || y || z) g.translate(x, y, z);
    const out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    return out;
  };

  // Sculpted Monocoque Tub + Tapered Nosecone
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-2.72, 0.17);
  noseShape.lineTo(-1.82, 0.34);
  noseShape.lineTo(-0.92, 0.56);
  noseShape.lineTo(-0.04, 0.57);
  noseShape.lineTo(0.45, 0.96);
  noseShape.lineTo(1.48, 0.74);
  noseShape.lineTo(2.18, 0.34);
  noseShape.lineTo(2.18, 0.14);
  noseShape.lineTo(-2.72, 0.14);
  noseShape.closePath();
  const rawTub = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  const tub = prep(rawTub, 0.22, 0, 0, 0, -Math.PI / 2, 0);

  const paintGeo = mergeGeometries([
    tub,
    prep(new THREE.BoxGeometry(0.26, 0.11, 1.12), 0, 0.24, -2.18, 0.1, 0, 0),
    prep(new THREE.BoxGeometry(0.28, 0.22, 0.92), -0.34, 0.31, 1.16, 0, -0.19, 0),
    prep(new THREE.BoxGeometry(0.28, 0.22, 0.92), 0.34, 0.31, 1.16, 0, 0.19, 0),
    prep(new THREE.BoxGeometry(0.045, 0.58, 0.52), -0.54, 0.72, 2.28),
    prep(new THREE.BoxGeometry(0.045, 0.58, 0.52), 0.54, 0.72, 2.28),
    prep(new THREE.BoxGeometry(0.14, 0.06, 0.08), -0.44, 0.62, -0.46),
    prep(new THREE.BoxGeometry(0.14, 0.06, 0.08), 0.44, 0.62, -0.46),
  ], false);

  const sidepodPaintGeo = mergeGeometries([
    prep(new THREE.BoxGeometry(0.48, 0.27, 1.48), 0, 0.38, 0.26, 0, 0, 0),
    prep(new THREE.BoxGeometry(0.32, 0.18, 1.15), -0.02, 0.25, 0.35, 0, 0, 0),
  ], false);
  const sidepodCarbonGeo = mergeGeometries([
    prep(new THREE.BoxGeometry(0.34, 0.2, 0.08), 0.02, 0.39, -0.45),
    prep(new THREE.BoxGeometry(0.22, 0.03, 0.16), 0.02, 0.52, -0.08, -0.08, 0, 0),
    prep(new THREE.BoxGeometry(0.22, 0.03, 0.16), 0.02, 0.51, 0.16, -0.08, 0, 0),
    prep(new THREE.BoxGeometry(0.22, 0.03, 0.16), 0.02, 0.50, 0.40, -0.08, 0, 0),
  ], false);
  const sidepodAccentGeo = prep(new THREE.BoxGeometry(0.06, 0.05, 1.32), 0.19, 0.48, 0.25);

  const haloCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.28, 0.58, 0.26),
    new THREE.Vector3(-0.3, 0.67, -0.14),
    new THREE.Vector3(0, 0.72, -0.48),
    new THREE.Vector3(0.3, 0.67, -0.14),
    new THREE.Vector3(0.28, 0.58, 0.26),
  ]);

  const carbonGeo = mergeGeometries([
    prep(new THREE.BoxGeometry(1.74, 0.04, 3.18), 0, 0.11, 0.45),
    prep(new THREE.BoxGeometry(0.04, 0.12, 2.24), -0.84, 0.15, 0.52),
    prep(new THREE.BoxGeometry(0.04, 0.12, 2.24), 0.84, 0.15, 0.52),
    prep(new THREE.BoxGeometry(0.035, 0.15, 0.44), -0.68, 0.19, -0.58, 0, -0.22, 0),
    prep(new THREE.BoxGeometry(0.035, 0.15, 0.44), 0.68, 0.19, -0.58, 0, 0.22, 0),
    prep(new THREE.BoxGeometry(0.94, 0.038, 0.2), 0, 0.44, 2.22, 0.22, 0, 0),
    prep(new THREE.BoxGeometry(0.05, 0.48, 0.22), 0, 0.56, 2.22, 0.15, 0, 0),
    prep(new THREE.BoxGeometry(0.035, 0.38, 0.96), 0, 0.81, 1.08, -0.18, 0, 0),
    prep(new THREE.BoxGeometry(0.03, 0.18, 0.4), -0.34, 0.19, 2.12, -0.25, 0, 0),
    prep(new THREE.BoxGeometry(0.03, 0.18, 0.4), 0, 0.19, 2.12, -0.25, 0, 0),
    prep(new THREE.BoxGeometry(0.03, 0.18, 0.4), 0.34, 0.19, 2.12, -0.25, 0, 0),
    prep(new THREE.TubeGeometry(haloCurve, 16, 0.031, 6, false)),
    prep(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 6), 0, 0.61, -0.52, 0.45, 0, 0),
    prep(new THREE.BoxGeometry(0.18, 0.02, 0.025), -0.34, 0.58, -0.46, 0, 0, 0.22),
    prep(new THREE.BoxGeometry(0.18, 0.02, 0.025), 0.34, 0.58, -0.46, 0, 0, -0.22),
    prep(new THREE.BoxGeometry(0.68, 0.025, 0.05), -0.5, 0.34, -1.72, 0, -0.2, 0),
    prep(new THREE.BoxGeometry(0.68, 0.025, 0.05), 0.5, 0.34, -1.72, 0, 0.2, 0),
    prep(new THREE.BoxGeometry(0.68, 0.022, 0.045), -0.5, 0.24, -1.72, 0, -0.16, 0),
    prep(new THREE.BoxGeometry(0.68, 0.022, 0.045), 0.5, 0.24, -1.72, 0, 0.16, 0),
    prep(new THREE.BoxGeometry(0.64, 0.025, 0.05), -0.5, 0.34, 1.66, 0, 0.2, 0),
    prep(new THREE.BoxGeometry(0.64, 0.025, 0.05), 0.5, 0.34, 1.66, 0, -0.2, 0),
    prep(new THREE.BoxGeometry(0.64, 0.022, 0.045), -0.5, 0.24, 1.66, 0, 0.16, 0),
    prep(new THREE.BoxGeometry(0.64, 0.022, 0.045), 0.5, 0.24, 1.66, 0, -0.16, 0),
  ], false);

  const accentGeo = mergeGeometries([
    prep(new THREE.BoxGeometry(0.24, 0.05, 0.44), 0, 0.22, -2.54, 0.08, 0, 0),
    prep(new THREE.BoxGeometry(0.38, 0.045, 0.07), 0, 1.05, 0.44),
    prep(new THREE.BoxGeometry(0.08, 0.08, 0.12), 0, 1.0, 0.44),
  ], false);

  const chromeGeo = mergeGeometries([
    prep(new THREE.CylinderGeometry(0.05, 0.054, 0.24, 10), 0, 0.42, 2.16, Math.PI / 2, 0, 0),
    prep(new THREE.BoxGeometry(0.08, 0.04, 0.08), -0.88, 0.36, -1.75),
    prep(new THREE.BoxGeometry(0.08, 0.04, 0.08), 0.88, 0.36, -1.75),
    prep(new THREE.BoxGeometry(0.055, 0.11, 0.06), 0, 0.93, 2.28),
  ], false);

  // Cockpit Steering Wheel Geometry (for Halo cockpit + T-cam realism)
  const wheelBodyGeo = mergeGeometries([
    prep(new THREE.BoxGeometry(0.28, 0.145, 0.028), 0, 0, 0),
    prep(new THREE.BoxGeometry(0.045, 0.16, 0.042), -0.132, -0.005, 0.008),
    prep(new THREE.BoxGeometry(0.045, 0.16, 0.042), 0.132, -0.005, 0.008),
    prep(new THREE.BoxGeometry(0.18, 0.025, 0.03), 0, 0.074, 0.005),
  ], false);
  const wheelScreenGeo = new THREE.PlaneGeometry(0.165, 0.082);
  const wheelDialGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10);
  wheelDialGeo.rotateX(Math.PI / 2);

  const helmetGeo = new THREE.SphereGeometry(0.145, 14, 12);
  helmetGeo.translate(0, 0.57, 0.02);
  const visorGeo = new THREE.CylinderGeometry(0.148, 0.148, 0.07, 14, 1, true, Math.PI * 0.72, Math.PI * 0.56);
  visorGeo.translate(0, 0.58, 0.02);
  const frontMainGeo = new THREE.BoxGeometry(1.98, 0.035, 0.36);
  const frontFlapGeo = new THREE.BoxGeometry(1.9, 0.034, 0.25);
  frontFlapGeo.rotateX(0.16);
  const frontEndplateGeo = new THREE.BoxGeometry(0.045, 0.31, 0.56);
  const frontCascadeGeo = new THREE.BoxGeometry(0.66, 0.028, 0.16);
  const frontTipGeo = new THREE.BoxGeometry(0.06, 0.03, 0.28);
  frontTipGeo.rotateX(0.12);
  const rearMainGeo = new THREE.BoxGeometry(1.06, 0.04, 0.28);
  rearMainGeo.rotateX(0.18);
  const drsGeo = new THREE.BoxGeometry(1.03, 0.032, 0.22);
  drsGeo.rotateX(0.45);
  drsGeo.translate(0, -0.02, -0.08);
  const floorEdgeGeo = new THREE.BoxGeometry(0.08, 0.035, 2.25);

  const frontWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 28);
  frontWheelGeo.rotateZ(Math.PI / 2);
  const rearWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.42, 28);
  rearWheelGeo.rotateZ(Math.PI / 2);
  const wheelCapGeo = new THREE.CircleGeometry(0.215, 28);
  const barrelGeo = new THREE.CircleGeometry(0.205, 24);
  const outerDiscGeo = new THREE.CircleGeometry(0.178, 22);
  const caliperGeo = new THREE.BoxGeometry(0.015, 0.13, 0.085);
  const brakeDiscGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.045, 18);
  brakeDiscGeo.rotateZ(Math.PI / 2);
  const shadowGeo = new THREE.PlaneGeometry(2.75, 6.45);
  shadowGeo.rotateX(-Math.PI / 2);
  const rearLightGeo = new THREE.BoxGeometry(0.07, 0.11, 0.05);

  // Pearl White Tesla Model Y (SpaceX Edition) — Smooth Sculpted Crossover SUV Loft
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const sampleStops = (stops, z) => {
    if (z <= stops[0][0]) return stops[0][1];
    const last = stops[stops.length - 1];
    if (z >= last[0]) return last[1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [z0, v0] = stops[i], [z1, v1] = stops[i + 1];
      if (z <= z1) return lerp(v0, v1, smoothstep(z0, z1, z));
    }
    return last[1];
  };
  const buildClosedLoft = (rings) => {
    const numR = rings.length;
    const K = rings[0].length;
    const pos = [];
    const idx = [];
    for (let i = 0; i < numR; i++) {
      for (let j = 0; j < K; j++) {
        pos.push(rings[i][j][0], rings[i][j][1], rings[i][j][2]);
      }
    }
    // Front & rear center cap vertices
    const frontCIdx = pos.length / 3;
    let fx = 0, fy = 0, fz = 0;
    for (let j = 0; j < K; j++) { fx += rings[0][j][0]; fy += rings[0][j][1]; fz += rings[0][j][2]; }
    pos.push(fx / K, fy / K, fz / K - 0.012);
    const rearCIdx = pos.length / 3;
    let rx = 0, ry = 0, rz = 0;
    for (let j = 0; j < K; j++) { rx += rings[numR - 1][j][0]; ry += rings[numR - 1][j][1]; rz += rings[numR - 1][j][2]; }
    pos.push(rx / K, ry / K, rz / K + 0.012);

    for (let i = 0; i < numR - 1; i++) {
      for (let j = 0; j < K; j++) {
        const jn = (j + 1) % K;
        const a = i * K + j;
        const b = (i + 1) * K + j;
        const c = (i + 1) * K + jn;
        const d = i * K + jn;
        idx.push(a, b, c, a, c, d);
      }
    }
    for (let j = 0; j < K; j++) {
      const jn = (j + 1) % K;
      idx.push(frontCIdx, j, jn);
      const rOff = (numR - 1) * K;
      idx.push(rearCIdx, rOff + jn, rOff + j);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uvs = new Float32Array((pos.length / 3) * 2);
    for (let i = 0; i < numR; i++) {
      for (let j = 0; j < K; j++) {
        const pIdx = (i * K + j) * 2;
        uvs[pIdx] = j / K;
        uvs[pIdx + 1] = i / Math.max(1, numR - 1);
      }
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    nonIdx.computeVertexNormals();
    return nonIdx;
  };

  // Continuous Model Y body stations from front bumper (-2.28) to rear tailgate (+2.23)
  const zStations = [
    -2.28, -2.25, -2.20, -2.14, -2.06, -1.96, -1.86, -1.75, -1.64, -1.54, -1.44, -1.34,
    -1.22, -1.04, -0.82, -0.52, -0.18, 0.18, 0.55, 0.90, 1.14, 1.24, 1.34, 1.44,
    1.55, 1.66, 1.77, 1.88, 1.98, 2.08, 2.15, 2.20, 2.23,
  ];
  const wTopStops = [[-2.28, 0.16], [-2.22, 0.54], [-2.06, 0.72], [-1.75, 0.78], [-1.04, 0.77], [0.15, 0.79], [1.15, 0.80], [1.66, 0.79], [2.08, 0.71], [2.20, 0.54], [2.23, 0.20]];
  const wBeltStops = [[-2.28, 0.22], [-2.22, 0.68], [-2.06, 0.88], [-1.75, 0.94], [-1.04, 0.93], [0.15, 0.95], [1.15, 0.97], [1.66, 0.98], [2.08, 0.88], [2.20, 0.66], [2.23, 0.24]];
  const wMidStops = [[-2.28, 0.24], [-2.22, 0.74], [-2.06, 0.94], [-1.75, 0.99], [-1.04, 0.97], [0.15, 0.98], [1.15, 1.00], [1.66, 1.02], [2.08, 0.92], [2.20, 0.72], [2.23, 0.26]];
  const wSillStops = [[-2.28, 0.18], [-2.20, 0.66], [-2.02, 0.88], [-1.75, 0.97], [-1.04, 0.92], [0.15, 0.93], [1.15, 0.96], [1.66, 0.99], [2.08, 0.86], [2.20, 0.64], [2.23, 0.20]];
  const yTopCStops = [[-2.28, 0.48], [-2.22, 0.56], [-2.04, 0.65], [-1.75, 0.72], [-1.04, 0.85], [0.15, 0.89], [1.15, 0.96], [1.66, 1.02], [2.06, 1.07], [2.17, 0.96], [2.23, 0.70]];
  const yTopFStops = [[-2.28, 0.47], [-2.22, 0.56], [-2.04, 0.71], [-1.75, 0.84], [-1.04, 0.88], [0.15, 0.90], [1.15, 0.98], [1.66, 1.04], [2.06, 1.05], [2.17, 0.92], [2.23, 0.67]];
  const yBeltStops = [[-2.28, 0.43], [-2.22, 0.50], [-2.04, 0.64], [-1.75, 0.82], [-1.04, 0.85], [0.15, 0.87], [1.15, 0.94], [1.66, 0.98], [2.06, 0.95], [2.17, 0.82], [2.23, 0.58]];
  const yBaseSillStops = [[-2.28, 0.34], [-2.20, 0.25], [-1.96, 0.22], [1.96, 0.22], [2.15, 0.26], [2.23, 0.38]];
  const yFloorStops = [[-2.28, 0.34], [-2.18, 0.24], [-1.95, 0.21], [1.95, 0.21], [2.16, 0.26], [2.23, 0.38]];

  const tBodyRings = zStations.map((z) => {
    const wTop = sampleStops(wTopStops, z);
    const wBelt = sampleStops(wBeltStops, z);
    const wMid = sampleStops(wMidStops, z);
    const wSill = sampleStops(wSillStops, z);
    const yTopC = sampleStops(yTopCStops, z);
    const yTopF = sampleStops(yTopFStops, z);
    const yBelt = sampleStops(yBeltStops, z);
    const yBaseSill = sampleStops(yBaseSillStops, z);
    const yFloor = sampleStops(yFloorStops, z);

    const dzF = Math.abs(z + 1.75);
    const dzR = Math.abs(z - 1.66);
    const rF = 0.425, rR = 0.435;
    const archF = dzF < rF ? 0.36 + Math.sqrt(rF * rF - dzF * dzF) : 0;
    const archR = dzR < rR ? 0.36 + Math.sqrt(rR * rR - dzR * dzR) : 0;
    const archY = Math.max(archF, archR);
    const ySill = Math.max(yBaseSill, archY);
    const inWell = Math.max(smoothstep(0.46, 0.36, dzF), smoothstep(0.47, 0.37, dzR));
    const wInner = Math.min(wSill * 0.82, lerp(0.76, 0.50, inWell));
    const yMid = Math.max(ySill + 0.03, lerp(yBaseSill, yBelt, 0.54));
    const yTopMid = lerp(yTopC, yTopF, 0.72) + (z < -1.0 ? -0.008 : 0.006);
    const yShoulder = lerp(yTopF, yBelt, 0.65);
    const xLower = lerp(wSill, wMid, 0.58);
    const yLower = lerp(ySill, yMid, 0.42);
    const xShoulder = lerp(wBelt, wMid, 0.52);
    const yInnerArch = Math.max(yFloor + 0.015, ySill - 0.025);

    return [
      [0, yTopC, z],
      [wTop * 0.48, yTopMid, z],
      [wTop * 0.90, yTopF, z],
      [wBelt, yShoulder, z],
      [xShoulder, yBelt, z],
      [wMid, yMid, z],
      [xLower, yLower, z],
      [wSill, ySill, z],
      [wInner + 0.025, yInnerArch, z],
      [wInner, yFloor, z],
      [0, yFloor, z],
      [-wInner, yFloor, z],
      [-(wInner + 0.025), yInnerArch, z],
      [-wSill, ySill, z],
      [-xLower, yLower, z],
      [-wMid, yMid, z],
      [-xShoulder, yBelt, z],
      [-wBelt, yShoulder, z],
      [-wTop * 0.90, yTopF, z],
      [-wTop * 0.48, yTopMid, z],
    ];
  });
  const tBodyShell = buildClosedLoft(tBodyRings);

  // Smooth CatmullRom A-Pillar -> Fastback Roof Arch -> D-Pillar Frames + Cross Headers + Teardrop Mirrors
  const mkArchTube = (side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.73, 0.86, -1.03),
      new THREE.Vector3(side * 0.68, 1.14, -0.62),
      new THREE.Vector3(side * 0.62, 1.40, -0.18),
      new THREE.Vector3(side * 0.60, 1.44, 0.32),
      new THREE.Vector3(side * 0.59, 1.38, 0.84),
      new THREE.Vector3(side * 0.61, 1.22, 1.42),
      new THREE.Vector3(side * 0.67, 1.04, 1.98),
    ]);
    const tg = new THREE.TubeGeometry(curve, 30, 0.042, 10, false);
    const out = tg.index ? tg.toNonIndexed() : tg;
    if (out !== tg) tg.dispose();
    return out;
  };
  const mkHeaderBar = (z, yEdge, yPeak, w) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-w, yEdge, z),
      new THREE.Vector3(0, yPeak, z),
      new THREE.Vector3(w, yEdge, z),
    ]);
    const tg = new THREE.TubeGeometry(c, 14, 0.036, 8, false);
    const out = tg.index ? tg.toNonIndexed() : tg;
    if (out !== tg) tg.dispose();
    return out;
  };
  const mkMirror = (side) => {
    const sg = new THREE.SphereGeometry(0.082, 14, 10);
    sg.scale(1.22, 0.56, 0.88);
    return prep(sg, side * 1.03, 0.93, -0.74, 0, -side * 0.18, 0);
  };

  const teslaPaintGeo = mergeGeometries([
    tBodyShell,
    mkArchTube(-1),
    mkArchTube(1),
    mkHeaderBar(-0.18, 1.40, 1.435, 0.62),
    mkHeaderBar(0.84, 1.38, 1.41, 0.59),
    mkMirror(-1),
    mkMirror(1),
  ], false);

  // Smooth Curved Flush Glass Canopy (Windshield + Panoramic Roof + Fastback Hatch + Side Windows)
  const glassStations = [
    { z: -1.03, wB: 0.72, wR: 0.68, yB: 0.87, yR: 0.88, yDome: 0.89 },
    { z: -0.82, wB: 0.73, wR: 0.66, yB: 0.88, yR: 1.02, yDome: 1.04 },
    { z: -0.52, wB: 0.74, wR: 0.64, yB: 0.88, yR: 1.22, yDome: 1.25 },
    { z: -0.20, wB: 0.75, wR: 0.62, yB: 0.89, yR: 1.40, yDome: 1.445 },
    { z: 0.08,  wB: 0.76, wR: 0.61, yB: 0.90, yR: 1.43, yDome: 1.47 },
    { z: 0.34,  wB: 0.76, wR: 0.60, yB: 0.91, yR: 1.44, yDome: 1.475 },
    { z: 0.62,  wB: 0.76, wR: 0.60, yB: 0.92, yR: 1.41, yDome: 1.445 },
    { z: 0.86,  wB: 0.76, wR: 0.59, yB: 0.93, yR: 1.38, yDome: 1.41 },
    { z: 1.15,  wB: 0.75, wR: 0.60, yB: 0.96, yR: 1.31, yDome: 1.335 },
    { z: 1.45,  wB: 0.74, wR: 0.61, yB: 0.99, yR: 1.21, yDome: 1.23 },
    { z: 1.72,  wB: 0.71, wR: 0.63, yB: 1.02, yR: 1.13, yDome: 1.145 },
    { z: 1.96,  wB: 0.66, wR: 0.63, yB: 1.04, yR: 1.06, yDome: 1.07 },
  ];
  const gRings = glassStations.map((gs) => {
    const yMidSide = lerp(gs.yB, gs.yR, 0.52);
    const wMidSide = lerp(gs.wB, gs.wR, 0.46) + 0.015;
    const yUp = lerp(gs.yR, gs.yDome, 0.72);
    return [
      [0, gs.yDome, gs.z],
      [gs.wR * 0.52, yUp, gs.z],
      [gs.wR, gs.yR, gs.z],
      [wMidSide, yMidSide, gs.z],
      [gs.wB, gs.yB, gs.z],
      [gs.wB - 0.03, gs.yB - 0.01, gs.z],
      [-gs.wB + 0.03, gs.yB - 0.01, gs.z],
      [-gs.wB, gs.yB, gs.z],
      [-wMidSide, yMidSide, gs.z],
      [-gs.wR, gs.yR, gs.z],
      [-gs.wR * 0.52, yUp, gs.z],
    ];
  });
  const teslaGlassGeo = buildClosedLoft(gRings);

  // Curved Wheel-Well Inner Tubs, Matte-Black Crossover Fender Arches, Diffuser & SpaceX Cold-Gas Ports
  const mkArchFlare = (side, axleZ, rad) =>
    prep(new THREE.TorusGeometry(rad, 0.028, 10, 24, Math.PI * 1.04), side * 0.965, 0.36, axleZ, 0, Math.PI / 2, -0.02 * Math.PI);
  const mkWheelTub = (side, axleZ, rad, width) => {
    const cg = new THREE.CylinderGeometry(rad, rad, width, 18, 1, false, -Math.PI * 0.5, Math.PI);
    cg.rotateZ(Math.PI / 2);
    return prep(cg, side * 0.67, 0.36, axleZ);
  };
  const mkCurveTube = (pts, rad, segs = 18) => {
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, rad, 8, false);
    const out = tg.index ? tg.toNonIndexed() : tg;
    if (out !== tg) tg.dispose();
    return out;
  };
  const mkCapsule = (r, len, x, y, z, rx = 0, ry = 0, rz = 0) =>
    prep(new THREE.CapsuleGeometry(r, len, 6, 10), x, y, z, rx, ry, rz);

  const teslaCarbonGeo = mergeGeometries([
    // Circular matte-black crossover wheel arch moldings
    mkArchFlare(-1, -1.75, 0.43),
    mkArchFlare(1, -1.75, 0.43),
    mkArchFlare(-1, 1.66, 0.44),
    mkArchFlare(1, 1.66, 0.44),
    // Curved inner wheel-well drums
    mkWheelTub(-1, -1.75, 0.41, 0.36),
    mkWheelTub(1, -1.75, 0.41, 0.36),
    mkWheelTub(-1, 1.66, 0.42, 0.38),
    mkWheelTub(1, 1.66, 0.42, 0.38),
    // Smooth curved lower front splitter lip & air intake recess
    mkCurveTube([
      new THREE.Vector3(-0.78, 0.25, -2.08),
      new THREE.Vector3(-0.46, 0.24, -2.23),
      new THREE.Vector3(0, 0.24, -2.28),
      new THREE.Vector3(0.46, 0.24, -2.23),
      new THREE.Vector3(0.78, 0.25, -2.08),
    ], 0.032, 20),
    mkCapsule(0.055, 0.96, 0, 0.31, -2.21, 0, 0, Math.PI / 2),
    // Matte-black lower door rocker trim & rear curved SUV bumper diffuser
    mkCapsule(0.038, 2.34, -0.94, 0.23, -0.04, Math.PI / 2, 0, 0),
    mkCapsule(0.038, 2.34, 0.94, 0.23, -0.04, Math.PI / 2, 0, 0),
    mkCurveTube([
      new THREE.Vector3(-0.80, 0.28, 2.02),
      new THREE.Vector3(-0.48, 0.27, 2.18),
      new THREE.Vector3(0, 0.27, 2.23),
      new THREE.Vector3(0.48, 0.27, 2.18),
      new THREE.Vector3(0.80, 0.28, 2.02),
    ], 0.065, 20),
    // Tapered B-pillars, flush capsule door handles & curved mirror stalks
    mkCapsule(0.032, 0.46, -0.71, 1.15, 0.12, 0, 0, -0.22),
    mkCapsule(0.032, 0.46, 0.71, 1.15, 0.12, 0, 0, 0.22),
    mkCapsule(0.016, 0.14, -0.98, 0.80, -0.10, Math.PI / 2, 0, 0),
    mkCapsule(0.016, 0.14, 0.98, 0.80, -0.10, Math.PI / 2, 0, 0),
    mkCapsule(0.016, 0.14, -0.99, 0.82, 0.76, Math.PI / 2, 0, 0),
    mkCapsule(0.016, 0.14, 0.99, 0.82, 0.76, Math.PI / 2, 0, 0),
    mkCapsule(0.022, 0.11, -0.92, 0.90, -0.74, 0, 0, 1.25),
    mkCapsule(0.022, 0.11, 0.92, 0.90, -0.74, 0, 0, -1.25),
    // SpaceX Cold-Gas Air Propulsion Thruster Ports (4 underbody + 2 rear vector nozzles)
    prep(new THREE.CylinderGeometry(0.055, 0.075, 0.11, 12), -0.66, 0.16, -1.15),
    prep(new THREE.CylinderGeometry(0.055, 0.075, 0.11, 12), 0.66, 0.16, -1.15),
    prep(new THREE.CylinderGeometry(0.055, 0.075, 0.11, 12), -0.66, 0.16, 1.12),
    prep(new THREE.CylinderGeometry(0.055, 0.075, 0.11, 12), 0.66, 0.16, 1.12),
    prep(new THREE.CylinderGeometry(0.06, 0.085, 0.18, 14), -0.42, 0.33, 2.20, Math.PI / 2, 0, 0),
    prep(new THREE.CylinderGeometry(0.06, 0.085, 0.18, 14), 0.42, 0.33, 2.20, Math.PI / 2, 0, 0),
  ], false);

  const teslaTrimGeo = mergeGeometries([
    // Chrome Tesla T emblems & curved side window belt trim
    mkCapsule(0.012, 0.12, 0, 0.61, -2.14, 0, 0, Math.PI / 2),
    mkCapsule(0.014, 0.18, 0, 0.96, 2.18, 0, 0, Math.PI / 2),
    mkCurveTube([
      new THREE.Vector3(-0.77, 0.87, -0.82),
      new THREE.Vector3(-0.80, 0.89, 0.15),
      new THREE.Vector3(-0.79, 0.95, 1.15),
    ], 0.012, 16),
    mkCurveTube([
      new THREE.Vector3(0.77, 0.87, -0.82),
      new THREE.Vector3(0.80, 0.89, 0.15),
      new THREE.Vector3(0.79, 0.95, 1.15),
    ], 0.012, 16),
  ], false);

  const mkLampPod = (x, y, z, ry) => {
    const sg = new THREE.SphereGeometry(0.048, 12, 8);
    sg.scale(2.8, 0.55, 1.5);
    return prep(sg, x, y, z, 0.12, ry, 0);
  };
  const teslaHeadlightGeo = mergeGeometries([
    // Curved Juniper full-width LED DRL light bar & sleek swept headlamp pods
    mkCurveTube([
      new THREE.Vector3(-0.76, 0.55, -2.06),
      new THREE.Vector3(-0.46, 0.57, -2.21),
      new THREE.Vector3(0, 0.565, -2.265),
      new THREE.Vector3(0.46, 0.57, -2.21),
      new THREE.Vector3(0.76, 0.55, -2.06),
    ], 0.018, 24),
    mkLampPod(-0.62, 0.49, -2.12, -0.34),
    mkLampPod(0.62, 0.49, -2.12, 0.34),
  ], false);

  const teslaTaillightGeo = mergeGeometries([
    // Curved full-width Model Y rear red LED light bar & wraparound rear corners
    mkCurveTube([
      new THREE.Vector3(-0.82, 0.85, 2.04),
      new THREE.Vector3(-0.52, 0.87, 2.17),
      new THREE.Vector3(0, 0.875, 2.21),
      new THREE.Vector3(0.52, 0.87, 2.17),
      new THREE.Vector3(0.82, 0.85, 2.04),
    ], 0.025, 24),
  ], false);

  // Tesla Cybertruck — Brushed Stainless-Steel Triangular Exoskeleton Wedge
  const sampleLinear = (stops, z) => {
    if (z <= stops[0][0]) return stops[0][1];
    const last = stops[stops.length - 1];
    if (z >= last[0]) return last[1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [z0, v0] = stops[i], [z1, v1] = stops[i + 1];
      if (z <= z1) return lerp(v0, v1, (z - z0) / Math.max(1e-5, z1 - z0));
    }
    return last[1];
  };
  const cbZStations = [
    -2.42, -2.30, -2.23, -1.99, -1.75, -1.51, -1.35, -1.27, -0.72, -0.18,
    0.45, 0.85, 1.18, 1.42, 1.66, 1.90, 2.14, 2.38,
  ];
  const cbWTopStops = [[-2.42, 0.84], [-1.35, 0.86], [-0.18, 0.76], [0.85, 0.82], [2.38, 0.88]];
  const cbWShldrStops = [[-2.42, 0.94], [-1.35, 1.03], [-0.18, 1.04], [2.38, 1.01]];
  const cbWSillStops = [[-2.42, 0.86], [-1.35, 0.96], [-0.18, 0.96], [2.38, 0.94]];
  const cbYPeakStops = [[-2.42, 0.72], [-1.35, 0.98], [-0.18, 1.60], [2.38, 1.12]];
  const cbYShldrStops = [[-2.42, 0.68], [-1.35, 0.93], [-0.18, 1.05], [2.38, 1.08]];
  const cbYBaseStops = [[-2.42, 0.44], [-2.18, 0.28], [2.16, 0.28], [2.38, 0.46]];

  const cbBodyRings = cbZStations.map((z) => {
    const wTop = sampleLinear(cbWTopStops, z);
    const wSh = sampleLinear(cbWShldrStops, z);
    const wSill = sampleLinear(cbWSillStops, z);
    const yPeak = sampleLinear(cbYPeakStops, z);
    const ySh = sampleLinear(cbYShldrStops, z);
    const yBase = sampleLinear(cbYBaseStops, z);
    const dzF = Math.abs(z + 1.75);
    const dzR = Math.abs(z - 1.66);
    const trapArch = (dz) => (dz < 0.48 ? Math.min(0.84, 0.84 - Math.max(0, dz - 0.24) * 2.1) : 0);
    const yArch = Math.max(trapArch(dzF), trapArch(dzR));
    const ySill = Math.max(yBase, yArch);
    const inWell = dzF < 0.49 || dzR < 0.49;
    const wInner = inWell ? 0.50 : Math.min(wSill * 0.84, 0.78);
    const yRoofEdge = z < -1.35 ? lerp(yPeak, ySh, 0.14) : yPeak - 0.02;
    const yCrease = lerp(ySill, ySh, 0.48);
    const wCrease = lerp(wSill, wSh, 0.65) + 0.015;
    return [
      [0, yPeak, z],
      [wTop * 0.65, lerp(yPeak, yRoofEdge, 0.45), z],
      [wTop, yRoofEdge, z],
      [wSh, ySh, z],
      [wCrease, yCrease, z],
      [wSill, ySill, z],
      [wInner, Math.max(yBase, ySill - 0.02), z],
      [wInner, yBase, z],
      [0, yBase, z],
      [-wInner, yBase, z],
      [-wInner, Math.max(yBase, ySill - 0.02), z],
      [-wSill, ySill, z],
      [-wCrease, yCrease, z],
      [-wSh, ySh, z],
      [-wTop, yRoofEdge, z],
      [-wTop * 0.65, lerp(yPeak, yRoofEdge, 0.45), z],
    ];
  });
  const cyberPaintGeo = buildClosedLoft(cbBodyRings);

  const cbGlassStations = [
    { z: -1.34, wT: 0.79, wB: 0.90, yT: 0.995, yB: 0.945 },
    { z: -0.76, wT: 0.76, wB: 0.92, yT: 1.30, yB: 1.00 },
    { z: -0.18, wT: 0.74, wB: 0.95, yT: 1.608, yB: 1.055 },
    { z: 0.42,  wT: 0.76, wB: 0.96, yT: 1.495, yB: 1.065 },
    { z: 0.88,  wT: 0.78, wB: 0.96, yT: 1.405, yB: 1.072 },
  ];
  const cbGlassRings = cbGlassStations.map((gs) => [
    [0, gs.yT + 0.008, gs.z],
    [gs.wT, gs.yT, gs.z],
    [gs.wB + 0.025, gs.yB, gs.z],
    [0, gs.yB - 0.02, gs.z],
    [-(gs.wB + 0.025), gs.yB, gs.z],
    [-gs.wT, gs.yT, gs.z],
  ]);
  const cyberGlassGeo = buildClosedLoft(cbGlassRings);

  const mkTrapFlare = (side, axleZ) => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.50, 0.34);
    shape.lineTo(-0.30, 0.86);
    shape.lineTo(0.30, 0.86);
    shape.lineTo(0.50, 0.34);
    shape.lineTo(0.43, 0.34);
    shape.lineTo(0.25, 0.78);
    shape.lineTo(-0.25, 0.78);
    shape.lineTo(-0.43, 0.34);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    const out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    return prep(out, side * 0.96, 0, axleZ);
  };
  const cyberCarbonGeo = mergeGeometries([
    // Angular trapezoidal wheel-arch flares
    mkTrapFlare(-1, -1.75),
    mkTrapFlare(1, -1.75),
    mkTrapFlare(-1, 1.66),
    mkTrapFlare(1, 1.66),
    // Heavy-duty matte-black front & rear armor bumpers + bash plate
    prep(new THREE.BoxGeometry(1.92, 0.22, 0.22), 0, 0.43, -2.41, -0.14, 0, 0),
    prep(new THREE.BoxGeometry(1.48, 0.09, 0.36), 0, 0.28, -2.26, 0.22, 0, 0),
    prep(new THREE.BoxGeometry(1.98, 0.24, 0.20), 0, 0.44, 2.38, 0.08, 0, 0),
    // Lower door rocker armor skirts & inner wheel-well liners
    prep(new THREE.BoxGeometry(0.10, 0.14, 2.42), -0.95, 0.31, -0.04),
    prep(new THREE.BoxGeometry(0.10, 0.14, 2.42), 0.95, 0.31, -0.04),
    mkWheelTub(-1, -1.75, 0.41, 0.38),
    mkWheelTub(1, -1.75, 0.41, 0.38),
    mkWheelTub(-1, 1.66, 0.42, 0.40),
    mkWheelTub(1, 1.66, 0.42, 0.40),
    // Slatted matte-black motorized vault tonneau cover across rear bed
    prep(new THREE.BoxGeometry(1.44, 0.04, 1.48), 0, 1.26, 1.62, -0.186, 0, 0),
    prep(new THREE.BoxGeometry(0.06, 0.44, 0.06), -0.74, 1.24, -0.16, 0.18, 0, -0.26),
    prep(new THREE.BoxGeometry(0.06, 0.44, 0.06), 0.74, 1.24, -0.16, 0.18, 0, 0.26),
    // Triangular matte-black side mirrors & stalks
    prep(new THREE.BoxGeometry(0.16, 0.09, 0.13), -1.08, 1.00, -1.04, 0, -0.24, 0),
    prep(new THREE.BoxGeometry(0.16, 0.09, 0.13), 1.08, 1.00, -1.04, 0, 0.24, 0),
    prep(new THREE.BoxGeometry(0.12, 0.03, 0.05), -0.99, 0.98, -1.04),
    prep(new THREE.BoxGeometry(0.12, 0.03, 0.05), 0.99, 0.98, -1.04),
  ], false);

  const cyberTrimGeo = mergeGeometries([
    // Brushed angular sail-pillar top trim & tailgate edge accent
    prep(new THREE.BoxGeometry(0.04, 0.04, 2.58), -0.82, 1.36, 1.10, -0.186, 0.045, 0),
    prep(new THREE.BoxGeometry(0.04, 0.04, 2.58), 0.82, 1.36, 1.10, -0.186, -0.045, 0),
    prep(new THREE.BoxGeometry(1.76, 0.035, 0.05), 0, 0.70, -2.43),
  ], false);

  const cyberHeadlightGeo = mergeGeometries([
    // Signature Cybertruck full-width horizontal LED DRL bar + lower bumper fog pods
    prep(new THREE.BoxGeometry(1.76, 0.042, 0.04), 0, 0.72, -2.425),
    prep(new THREE.BoxGeometry(0.24, 0.035, 0.04), -0.68, 0.50, -2.45),
    prep(new THREE.BoxGeometry(0.24, 0.035, 0.04), 0.68, 0.50, -2.45),
  ], false);

  const cyberTaillightGeo = mergeGeometries([
    // Signature Cybertruck full-width rear red LED light bar
    prep(new THREE.BoxGeometry(1.88, 0.048, 0.04), 0, 1.10, 2.385),
    prep(new THREE.BoxGeometry(0.22, 0.035, 0.04), -0.76, 0.48, 2.42),
    prep(new THREE.BoxGeometry(0.22, 0.035, 0.04), 0.76, 0.48, 2.42),
  ], false);

  return {
    paintGeo,
    sidepodPaintGeo,
    sidepodCarbonGeo,
    sidepodAccentGeo,
    carbonGeo,
    accentGeo,
    chromeGeo,
    teslaPaintGeo,
    teslaCarbonGeo,
    teslaGlassGeo,
    teslaTrimGeo,
    teslaHeadlightGeo,
    teslaTaillightGeo,
    cyberPaintGeo,
    cyberCarbonGeo,
    cyberGlassGeo,
    cyberTrimGeo,
    cyberHeadlightGeo,
    cyberTaillightGeo,
    wheelBodyGeo,
    wheelScreenGeo,
    wheelDialGeo,
    helmetGeo,
    visorGeo,
    frontMainGeo,
    frontFlapGeo,
    frontEndplateGeo,
    frontCascadeGeo,
    frontTipGeo,
    rearMainGeo,
    drsGeo,
    floorEdgeGeo,
    frontWheelGeo,
    rearWheelGeo,
    wheelCapGeo,
    barrelGeo,
    outerDiscGeo,
    caliperGeo,
    brakeDiscGeo,
    shadowGeo,
    rearLightGeo,
    dispose: () => {
      paintGeo.dispose();
      sidepodPaintGeo.dispose();
      sidepodCarbonGeo.dispose();
      sidepodAccentGeo.dispose();
      carbonGeo.dispose();
      accentGeo.dispose();
      chromeGeo.dispose();
      teslaPaintGeo.dispose();
      teslaCarbonGeo.dispose();
      teslaGlassGeo.dispose();
      teslaTrimGeo.dispose();
      teslaHeadlightGeo.dispose();
      teslaTaillightGeo.dispose();
      cyberPaintGeo.dispose();
      cyberCarbonGeo.dispose();
      cyberGlassGeo.dispose();
      cyberTrimGeo.dispose();
      cyberHeadlightGeo.dispose();
      cyberTaillightGeo.dispose();
      wheelBodyGeo.dispose();
      wheelScreenGeo.dispose();
      wheelDialGeo.dispose();
      helmetGeo.dispose();
      visorGeo.dispose();
      frontMainGeo.dispose();
      frontFlapGeo.dispose();
      frontEndplateGeo.dispose();
      frontCascadeGeo.dispose();
      frontTipGeo.dispose();
      rearMainGeo.dispose();
      drsGeo.dispose();
      floorEdgeGeo.dispose();
      frontWheelGeo.dispose();
      rearWheelGeo.dispose();
      wheelCapGeo.dispose();
      barrelGeo.dispose();
      outerDiscGeo.dispose();
      caliperGeo.dispose();
      brakeDiscGeo.dispose();
      shadowGeo.dispose();
      rearLightGeo.dispose();
    },
  };
}

export function applyCarVisualConfig(car, livery, compound, specs, tex) {
  const { aero, frontWing, sidepod, floor, susp, brk, rim, finish } = specs;
  const fw = frontWing || { spanScaleX: 1, chordScaleZ: 1, flapPitchRad: 0, endplateScaleY: 1, endplateCantRad: 0, showCascade: true };
  const sp = sidepod || { widthScaleX: 1, showLouvers: true };
  const isTesla = Boolean(specs.isTeslaRoadster);
  const isCyber = Boolean(specs.isCybertruck);
  const isSpecialBody = isTesla || isCyber;
  car.isTesla = isTesla;
  car.isCybertruck = isCyber;
  if (car.f1BodyGroup) car.f1BodyGroup.visible = !isSpecialBody;
  if (car.teslaBodyGroup) car.teslaBodyGroup.visible = isTesla;
  if (car.cyberBodyGroup) car.cyberBodyGroup.visible = isCyber;

  const wantMap = !isSpecialBody && finish.useRawCarbonPaint ? tex.carbon : null;
  if (car.paintMat.map !== wantMap) {
    car.paintMat.map = wantMap;
    car.paintMat.needsUpdate = true;
  }
  car.paintMat.color.set(isCyber ? '#CBD5E1' : isTesla ? '#E4E8EE' : (finish.useRawCarbonPaint ? '#4A5160' : livery.primaryColor));
  car.paintMat.metalness = isCyber ? 0.90 : isTesla ? 0.18 : finish.metalness;
  car.paintMat.roughness = isCyber ? 0.24 : isTesla ? 0.22 : finish.roughness;
  car.paintMat.clearcoat = isCyber ? 0.12 : isTesla ? 0.55 : Math.min(0.7, finish.clearcoat);
  car.paintMat.clearcoatRoughness = isCyber ? 0.22 : isTesla ? 0.14 : Math.max(0.10, finish.clearcoatRoughness);
  car.paintMat.envMapIntensity = isCyber ? 0.88 : isTesla ? 0.65 : 0.72;

  car.accentMat.color.set(isSpecialBody ? '#0F172A' : livery.accentColor);
  car.helmetMat.color.set(isSpecialBody ? '#F8FAFC' : livery.helmetColor);
  if (car.sideMat.map !== tex.tyres[compound]) {
    car.sideMat.map = tex.tyres[compound];
    car.sideMat.needsUpdate = true;
  }

  const wantRimMap = isCyber ? tex.rimCover : isTesla ? tex.rimSpoke : (rim.hasAeroCovers ? tex.rimCover : tex.rimSpoke);
  const wantAlphaTest = isCyber ? 0 : isTesla ? 0.42 : (rim.hasAeroCovers ? 0 : 0.42);
  if (car.wheelRimMat.map !== wantRimMap || car.wheelRimMat.alphaTest !== wantAlphaTest) {
    car.wheelRimMat.map = wantRimMap;
    car.wheelRimMat.alphaTest = wantAlphaTest;
    car.wheelRimMat.needsUpdate = true;
  }
  car.wheelRimMat.color.setHex(isCyber ? 0x1e2430 : isTesla ? 0x262d38 : rim.rimColor);
  car.wheelRimMat.metalness = isCyber ? 0.42 : isTesla ? 0.88 : rim.rimMetalness;
  car.wheelRimMat.roughness = isCyber ? 0.48 : isTesla ? 0.22 : rim.rimRoughness;

  car.floorEdgeMat.color.setHex(floor.edgeColor);
  car.leftFloorEdge.visible = !isSpecialBody;
  car.rightFloorEdge.visible = !isSpecialBody;
  car.leftFloorEdge.scale.set(floor.edgeScaleX, 1, 1);
  car.rightFloorEdge.scale.set(floor.edgeScaleX, 1, 1);

  if (car.leftSidepod && car.rightSidepod) {
    car.leftSidepod.visible = !isSpecialBody;
    car.rightSidepod.visible = !isSpecialBody;
    car.leftSidepod.scale.set(sp.widthScaleX, 1, 1);
    car.rightSidepod.scale.set(sp.widthScaleX, 1, 1);
    if (car.sidepodLouvers) car.sidepodLouvers.forEach((m) => { m.visible = sp.showLouvers; });
  }

  car.brakeMat.color.setHex(brk.rotorColor);
  car.brakeMat.metalness = brk.rotorMetalness;

  car.baseFrontTilt = (aero.wingTiltRad * 0.25) + fw.flapPitchRad;
  car.frontFlap.visible = !isSpecialBody;
  car.frontFlap.scale.set(fw.spanScaleX, 1, fw.chordScaleZ);
  if (car.frontUpperFlap) {
    car.frontUpperFlap.rotation.set(car.baseFrontTilt, 0, 0);
  }
  if (car.frontEndplateL && car.frontEndplateR) {
    car.frontEndplateL.scale.set(1, fw.endplateScaleY, 1);
    car.frontEndplateR.scale.set(1, fw.endplateScaleY, 1);
    car.frontEndplateL.rotation.z = -fw.endplateCantRad;
    car.frontEndplateR.rotation.z = fw.endplateCantRad;
  }
  if (car.frontCascadeL && car.frontCascadeR) {
    car.frontCascadeL.visible = fw.showCascade;
    car.frontCascadeR.visible = fw.showCascade;
    car.frontCascadeL.rotation.x = car.baseFrontTilt * 1.15;
    car.frontCascadeR.rotation.x = car.baseFrontTilt * 1.15;
  }

  car.rearWingGroup.visible = !isSpecialBody;
  car.rearWingGroup.rotation.x = aero.wingTiltRad;
  car.rearWingGroup.scale.set(1, 1, aero.wingScaleZ);
  if (car.helmetGroup) car.helmetGroup.visible = !isSpecialBody;
  if (car.steerWheel) car.steerWheel.visible = !isSpecialBody;
  if (car.rearLightMesh) car.rearLightMesh.visible = !isSpecialBody;
  if (car.mirrorGroup) {
    if (isCyber) car.mirrorGroup.position.set(0, 0.62, -0.35);
    else if (isTesla) car.mirrorGroup.position.set(0, 0.45, -0.35);
    else car.mirrorGroup.position.set(0, 0, 0);
  }

  if (car.flKnuckle) car.flKnuckle.position.x = isCyber ? -0.82 : isTesla ? -0.80 : -0.88;
  if (car.frKnuckle) car.frKnuckle.position.x = isCyber ? 0.82 : isTesla ? 0.80 : 0.88;
  if (car.rlHub) car.rlHub.position.x = isCyber ? -0.80 : isTesla ? -0.78 : -0.88;
  if (car.rrHub) car.rrHub.position.x = isCyber ? 0.80 : isTesla ? 0.78 : 0.88;

  car.rideOffset = isSpecialBody ? 0 : susp.rideHeightDelta;
  car.chassis.position.y = car.rideOffset;
}

export function spawnCarInstance(geos, livery, compound, specs, tex) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const mats = [];
  const track = (m) => {
    mats.push(m);
    return m;
  };

  const paintMat = track(new THREE.MeshPhysicalMaterial({
    color: livery.primaryColor,
    metalness: 0.56,
    roughness: 0.24,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.72,
  }));
  const carbonMat = track(new THREE.MeshPhysicalMaterial({
    map: tex.carbon,
    color: 0x8b93a1,
    metalness: 0.28,
    roughness: 0.34,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
  }));
  const accentMat = track(new THREE.MeshPhysicalMaterial({
    color: livery.accentColor,
    metalness: 0.32,
    roughness: 0.26,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.68,
  }));
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22, envMapIntensity: 0.75 }));
  const helmetMat = track(new THREE.MeshPhysicalMaterial({
    color: livery.helmetColor,
    metalness: 0.38,
    roughness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.7,
  }));
  const visorMat = track(new THREE.MeshPhysicalMaterial({
    color: 0x0a0f1c,
    metalness: 0.94,
    roughness: 0.08,
    iridescence: 0.85,
    side: THREE.DoubleSide,
  }));
  const wheelScreenMat = track(new THREE.MeshBasicMaterial({ map: tex.wheelScreen }));
  const dialRedMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
  const dialCyanMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }));
  const dialAmberMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
  const treadMat = track(new THREE.MeshStandardMaterial({
    map: tex.tyreTread,
    roughness: 0.82,
    bumpMap: tex.tyreTread,
    bumpScale: 0.008,
  }));
  const sideMat = track(new THREE.MeshStandardMaterial({ map: tex.tyres[compound], roughness: 0.48 }));
  const barrelMat = track(new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.9, metalness: 0.15 }));
  const wheelRimMat = track(new THREE.MeshStandardMaterial({
    map: tex.rimCover,
    color: 0x181b22,
    metalness: 0.35,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const caliperMat = track(new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.65, roughness: 0.28 }));
  const floorEdgeMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.38, roughness: 0.38 }));
  const brakeMat = track(new THREE.MeshStandardMaterial({
    color: 0x262930,
    metalness: 0.6,
    roughness: 0.45,
    emissive: 0xff5a1f,
    emissiveIntensity: 0,
  }));
  const shadowMat = track(new THREE.MeshBasicMaterial({
    map: tex.shadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const rearLightMat = track(new THREE.MeshStandardMaterial({ color: 0x3f0a0a, emissive: 0xff1111, emissiveIntensity: 0.2 }));

  const sh = new THREE.Mesh(geos.shadowGeo, shadowMat);
  sh.position.y = 0.008;
  root.add(sh);

  const castMesh = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const f1BodyGroup = new THREE.Group();
  f1BodyGroup.add(
    castMesh(geos.paintGeo, paintMat),
    castMesh(geos.carbonGeo, carbonMat),
    castMesh(geos.accentGeo, accentMat),
    castMesh(geos.chromeGeo, chromeMat)
  );
  const sidepodLouvers = [];
  const mkSidepod = (side) => {
    const sg = new THREE.Group();
    sg.position.set(side * 0.49, 0, 0);
    sg.rotation.y = -side * 0.12;
    sg.add(castMesh(geos.sidepodPaintGeo, paintMat));
    const spCarb = castMesh(geos.sidepodCarbonGeo, carbonMat);
    sg.add(spCarb);
    sidepodLouvers.push(spCarb);
    const spAcc = castMesh(geos.sidepodAccentGeo, accentMat);
    spAcc.scale.x = side;
    if (side < 0) spAcc.position.x = -0.19;
    sg.add(spAcc);
    return sg;
  };
  const leftSidepod = mkSidepod(-1);
  const rightSidepod = mkSidepod(1);
  f1BodyGroup.add(leftSidepod, rightSidepod);
  chassis.add(f1BodyGroup);

  const teslaHeadMat = track(new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.15,
    roughness: 0.14,
  }));
  const teslaTailMat = track(new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.35,
    roughness: 0.18,
  }));
  const teslaGlassMesh = new THREE.Mesh(geos.teslaGlassGeo, visorMat);
  const teslaBodyGroup = new THREE.Group();
  teslaBodyGroup.visible = false;
  teslaBodyGroup.add(
    castMesh(geos.teslaPaintGeo, paintMat),
    castMesh(geos.teslaCarbonGeo, carbonMat),
    teslaGlassMesh,
    castMesh(geos.teslaTrimGeo, chromeMat),
    new THREE.Mesh(geos.teslaHeadlightGeo, teslaHeadMat),
    new THREE.Mesh(geos.teslaTaillightGeo, teslaTailMat)
  );
  chassis.add(teslaBodyGroup);

  const cyberGlassMesh = new THREE.Mesh(geos.cyberGlassGeo, visorMat);
  const cyberBodyGroup = new THREE.Group();
  cyberBodyGroup.visible = false;
  cyberBodyGroup.add(
    castMesh(geos.cyberPaintGeo, paintMat),
    castMesh(geos.cyberCarbonGeo, carbonMat),
    cyberGlassMesh,
    castMesh(geos.cyberTrimGeo, chromeMat),
    new THREE.Mesh(geos.cyberHeadlightGeo, teslaHeadMat),
    new THREE.Mesh(geos.cyberTaillightGeo, teslaTailMat)
  );
  chassis.add(cyberBodyGroup);

  // Driver Helmet Group (hidden in Halo cockpit camera so visor never obscures view)
  const helmetGroup = new THREE.Group();
  helmetGroup.add(castMesh(geos.helmetGeo, helmetMat), new THREE.Mesh(geos.visorGeo, visorMat));
  chassis.add(helmetGroup);

  // Sculpted Cockpit F1 Steering Wheel + PCU Display
  const steerWheel = new THREE.Group();
  steerWheel.position.set(0, 0.46, -0.3);
  steerWheel.rotation.x = -0.32;
  steerWheel.add(new THREE.Mesh(geos.wheelBodyGeo, carbonMat));
  const wScr = new THREE.Mesh(geos.wheelScreenGeo, wheelScreenMat);
  wScr.position.set(0, 0.008, 0.016);
  steerWheel.add(wScr);
  const d1 = new THREE.Mesh(geos.wheelDialGeo, dialRedMat);
  d1.position.set(-0.06, -0.048, 0.017);
  const d2 = new THREE.Mesh(geos.wheelDialGeo, dialCyanMat);
  d2.position.set(0, -0.048, 0.017);
  const d3 = new THREE.Mesh(geos.wheelDialGeo, dialAmberMat);
  d3.position.set(0.06, -0.048, 0.017);
  steerWheel.add(d1, d2, d3);
  chassis.add(steerWheel);

  // Dual Aerodynamic F1 Wing Mirrors (supports real-time rear-view render target in Halo Cockpit)
  const mirrorGroup = new THREE.Group();
  const mirrorPodGeo = new THREE.BoxGeometry(0.19, 0.082, 0.095);
  const mirrorStalkGeo = new THREE.BoxGeometry(0.08, 0.022, 0.036);
  const mirrorFaceGeo = new THREE.PlaneGeometry(0.165, 0.064);
  const mirrorMatL = track(new THREE.MeshBasicMaterial({ color: 0x334155 }));
  const mirrorMatR = track(new THREE.MeshBasicMaterial({ color: 0x334155 }));
  const buildWingMirror = (side, faceMat) => {
    const mg = new THREE.Group();
    mg.position.set(side * 0.56, 0.65, -0.36);
    mg.rotation.y = side * -0.18;
    const stalk = new THREE.Mesh(mirrorStalkGeo, carbonMat);
    stalk.position.set(-side * 0.09, -0.025, 0);
    stalk.rotation.z = side * 0.24;
    const pod = new THREE.Mesh(mirrorPodGeo, paintMat);
    pod.castShadow = true;
    const bezel = new THREE.Mesh(mirrorFaceGeo, carbonMat);
    bezel.position.set(0, 0, 0.048);
    const glass = new THREE.Mesh(mirrorFaceGeo, faceMat);
    glass.position.set(0, 0, 0.050);
    glass.scale.set(0.92, 0.88, 1);
    mg.add(stalk, pod, bezel, glass);
    mirrorGroup.add(mg);
    return glass;
  };
  const mirrorMeshL = buildWingMirror(-1, mirrorMatL);
  const mirrorMeshR = buildWingMirror(1, mirrorMatR);
  chassis.add(mirrorGroup);

  const leftFloorEdge = castMesh(geos.floorEdgeGeo, floorEdgeMat);
  leftFloorEdge.position.set(-0.88, 0.115, 0.45);
  const rightFloorEdge = castMesh(geos.floorEdgeGeo, floorEdgeMat);
  rightFloorEdge.position.set(0.88, 0.115, 0.45);
  chassis.add(leftFloorEdge, rightFloorEdge);

  const frontFlap = new THREE.Group();
  frontFlap.position.set(0, 0.14, -2.54);
  frontFlap.add(castMesh(geos.frontMainGeo, carbonMat));
  const frontUpperFlap = castMesh(geos.frontFlapGeo, paintMat);
  frontUpperFlap.position.set(0, 0.04, 0.09);
  frontFlap.add(frontUpperFlap);
  const frontCascadeL = castMesh(geos.frontCascadeGeo, accentMat);
  frontCascadeL.position.set(-0.56, 0.085, 0.06);
  const frontCascadeR = castMesh(geos.frontCascadeGeo, accentMat);
  frontCascadeR.position.set(0.56, 0.085, 0.06);
  frontFlap.add(frontCascadeL, frontCascadeR);
  const frontEndplateL = new THREE.Group();
  frontEndplateL.position.set(-0.98, 0.11, 0.04);
  frontEndplateL.add(castMesh(geos.frontEndplateGeo, paintMat));
  const tipL = castMesh(geos.frontTipGeo, accentMat);
  tipL.position.set(-0.01, 0.03, 0.02);
  frontEndplateL.add(tipL);
  const frontEndplateR = new THREE.Group();
  frontEndplateR.position.set(0.98, 0.11, 0.04);
  frontEndplateR.add(castMesh(geos.frontEndplateGeo, paintMat));
  const tipR = castMesh(geos.frontTipGeo, accentMat);
  tipR.position.set(0.01, 0.03, 0.02);
  frontEndplateR.add(tipR);
  frontFlap.add(frontEndplateL, frontEndplateR);
  chassis.add(frontFlap);

  const rl = new THREE.Mesh(geos.rearLightGeo, rearLightMat);
  rl.position.set(0, 0.3, 2.26);
  chassis.add(rl);

  const rearWingGroup = new THREE.Group();
  rearWingGroup.position.set(0, 0.82, 2.28);
  rearWingGroup.add(castMesh(geos.rearMainGeo, carbonMat));
  const drsFlap = new THREE.Group();
  drsFlap.position.set(0, 0.12, 0.16);
  drsFlap.add(castMesh(geos.drsGeo, accentMat));
  rearWingGroup.add(drsFlap);
  chassis.add(rearWingGroup);

  const flKnuckle = new THREE.Group();
  flKnuckle.position.set(-0.88, 0.36, -1.75);
  const frKnuckle = new THREE.Group();
  frKnuckle.position.set(0.88, 0.36, -1.75);
  const rlHub = new THREE.Group();
  rlHub.position.set(-0.88, 0.36, 1.66);
  const rrHub = new THREE.Group();
  rrHub.position.set(0.88, 0.36, 1.66);
  root.add(flKnuckle, frKnuckle, rlHub, rrHub);

  const wheels = [];
  const mkWheel = (parent, isRear, side) => {
    const rotY = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const innerDisc = new THREE.Mesh(geos.brakeDiscGeo, brakeMat);
    innerDisc.position.x = -side * (isRear ? 0.14 : 0.11);
    parent.add(innerDisc);
    const outerDisc = new THREE.Mesh(geos.outerDiscGeo, brakeMat);
    outerDisc.position.x = side * (isRear ? 0.2122 : 0.1722);
    outerDisc.rotation.y = rotY;
    parent.add(outerDisc);
    const caliper = new THREE.Mesh(geos.caliperGeo, caliperMat);
    caliper.position.set(side * (isRear ? 0.2134 : 0.1734), 0.04, isRear ? -0.11 : 0.11);
    parent.add(caliper);

    const wg = new THREE.Group();
    const tyreMesh = new THREE.Mesh(isRear ? geos.rearWheelGeo : geos.frontWheelGeo, [treadMat, sideMat, sideMat]);
    tyreMesh.castShadow = true;
    tyreMesh.receiveShadow = true;
    wg.add(tyreMesh);
    const barrel = new THREE.Mesh(geos.barrelGeo, barrelMat);
    barrel.position.x = side * (isRear ? 0.211 : 0.171);
    barrel.rotation.y = rotY;
    wg.add(barrel);
    const cap = new THREE.Mesh(geos.wheelCapGeo, wheelRimMat);
    cap.position.x = side * (isRear ? 0.2145 : 0.1745);
    cap.rotation.y = rotY;
    wg.add(cap);
    parent.add(wg);
    wheels.push(wg);
  };
  mkWheel(flKnuckle, false, -1);
  mkWheel(frKnuckle, false, 1);
  mkWheel(rlHub, true, -1);
  mkWheel(rrHub, true, 1);

  const inst = {
    root,
    chassis,
    isTesla: false,
    isCybertruck: false,
    f1BodyGroup,
    leftSidepod,
    rightSidepod,
    sidepodLouvers,
    teslaBodyGroup,
    teslaGlassMesh,
    cyberBodyGroup,
    cyberGlassMesh,
    helmetGroup,
    steerWheel,
    mirrorGroup,
    mirrorMeshL,
    mirrorMeshR,
    mirrorMatL,
    mirrorMatR,
    flKnuckle,
    frKnuckle,
    rlHub,
    rrHub,
    wheels,
    frontFlap,
    frontUpperFlap,
    frontEndplateL,
    frontEndplateR,
    frontCascadeL,
    frontCascadeR,
    baseFrontTilt: 0,
    rearWingGroup,
    drsFlap,
    leftFloorEdge,
    rightFloorEdge,
    rearLightMesh: rl,
    shadowMesh: sh,
    shadowMat,
    paintMat,
    accentMat,
    helmetMat,
    sideMat,
    wheelRimMat,
    floorEdgeMat,
    rearLightMat,
    brakeMat,
    rideOffset: 0,
    dispose: () => {
      mirrorPodGeo.dispose();
      mirrorStalkGeo.dispose();
      mirrorFaceGeo.dispose();
      mats.forEach((m) => m.dispose());
    },
  };
  applyCarVisualConfig(inst, livery, compound, specs, tex);
  return inst;
}

// ============================================================================
// TRACK SCENE, SKYLINE LANDMARKS, FIA INFRASTRUCTURE & CATCH FENCES
// ============================================================================
export function buildTrackScene(circuit, tex) {
  const group = new THREE.Group();
  const geos = [];
  const mats = [];
  const tg = (g) => { geos.push(g); return g; };
  const tm = (m) => { mats.push(m); return m; };

  const N = circuit.sampleCount;
  const hw = circuit.halfWidth;
  const samples = circuit.samples;
  const cId = circuit.meta.id;

  const groundAt = (x, z, step = 6) => {
    let minD2 = Infinity;
    let wSum = 0;
    let ySum = 0;
    for (let i = 0; i < N; i += step) {
      const s = samples[i];
      if (s.isBridge) continue;
      const dx = x - s.point.x;
      const dz = z - s.point.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
      const w = 1 / ((d2 + 220) * (d2 + 220));
      wSum += w;
      ySum += w * s.point.y;
    }
    const smoothY = wSum > 0 ? ySum / wSum : 0;
    if (typeof circuit.evalTerrainY === 'function') {
      return circuit.evalTerrainY(x, z, minD2, smoothY);
    }
    const blend = THREE.MathUtils.smoothstep(Math.sqrt(Math.max(0, minD2)), 24, 175);
    return smoothY - 1.45 + blend * (Math.sin(x * 0.008) * Math.cos(z * 0.007) * 5.2 + 1.0);
  };

  // Safe track & bridge clearance check so buildings/grandstands/trees never overlap asphalt
  const isSpotClear = (x, z, minClear = hw + 22, skipBridgeCheck = false) => {
    const c2 = minClear * minClear;
    for (let k = 0; k < N; k += 4) {
      const sk = samples[k];
      if (skipBridgeCheck && sk.isBridge) continue;
      const dx = x - sk.point.x;
      const dz = z - sk.point.z;
      if (dx * dx + dz * dz < c2) return false;
    }
    return true;
  };

  // High-density biome terrain with vertex colors matching circuit geography
  const tGeo = tg(new THREE.PlaneGeometry(2500, 2500, 204, 204));
  tGeo.rotateX(-Math.PI / 2);
  const pa = tGeo.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    pa.setY(i, groundAt(pa.getX(i), pa.getZ(i), 4));
  }
  tGeo.computeVertexNormals();
  const nrm = tGeo.attributes.normal;
  const tCols = new Float32Array(pa.count * 3);
  const cBase = new THREE.Color(
    cId === 'monaco' ? '#7b876a'
      : cId === 'spa' ? '#4f6d40'
      : cId === 'silverstone' ? '#627d4e'
      : cId === 'monza' ? '#51793e'
      : cId === 'interlagos' ? '#4d7c3f'
      : '#5b8244'
  );
  const cSlope = new THREE.Color(
    cId === 'monaco' ? '#b8ad96'
      : cId === 'spa' ? '#47555e'
      : cId === 'silverstone' ? '#6d757d'
      : cId === 'interlagos' ? '#8c5f3f'
      : '#5e6656'
  );
  const cAlt = new THREE.Color(
    cId === 'monaco' ? '#989a90'
      : cId === 'silverstone' ? '#5d656f'
      : cId === 'spa' ? '#364d2d'
      : cId === 'monza' ? '#6c7c48'
      : cId === 'interlagos' ? '#3f6a36'
      : '#74854d'
  );
  const vColTmp = new THREE.Color();
  for (let i = 0; i < pa.count; i++) {
    const vx = pa.getX(i);
    const vy = pa.getY(i);
    const vz = pa.getZ(i);
    const ny = THREE.MathUtils.clamp(nrm.getY(i), 0, 1);
    const slopeFactor = THREE.MathUtils.smoothstep(1 - ny, 0.04, 0.32);
    const patchWave = 0.5 + 0.5 * Math.sin(vx * 0.013 + vz * 0.011);
    vColTmp.copy(cBase).lerp(cAlt, patchWave * 0.38);
    if (cId === 'silverstone') {
      // Historic airfield concrete apron patches outside outer perimeters
      const apron = THREE.MathUtils.smoothstep(Math.hypot(vx - 40, vz + 20), 420, 620) * (patchWave > 0.52 ? 0.65 : 0);
      vColTmp.lerp(cAlt, apron);
    } else if (cId === 'monaco') {
      // Harbor stone quay transition near sea level
      const quay = (1 - THREE.MathUtils.smoothstep(vy, 0.5, 6.0)) * THREE.MathUtils.smoothstep(vz, 60, 260);
      vColTmp.lerp(cAlt, quay * 0.72);
    }
    vColTmp.lerp(cSlope, slopeFactor * 0.75);
    tCols[i * 3] = vColTmp.r;
    tCols[i * 3 + 1] = vColTmp.g;
    tCols[i * 3 + 2] = vColTmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
  const terrainMesh = new THREE.Mesh(
    tGeo,
    tm(new THREE.MeshStandardMaterial({ map: tex.grass, vertexColors: true, roughness: 0.94 }))
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Gradient Sky Dome + Sun Bloom Disc + Soft Distant Cloud Cards
  const skyGeo = tg(new THREE.SphereGeometry(1850, 32, 20));
  const skyPos = skyGeo.attributes.position;
  const skyCol = new Float32Array(skyPos.count * 3);
  const cHorizon = new THREE.Color(circuit.meta.fogColor);
  const cMid = new THREE.Color(circuit.meta.skyColor);
  const cZenith = new THREE.Color(circuit.meta.skyColor).lerp(new THREE.Color('#0f2b68'), 0.48);
  const cWarmGlow = new THREE.Color(cId === 'spa' ? '#f1f5f9' : '#ffd29d');
  const sunDir = new THREE.Vector3(140, 190, 95).normalize();
  const vTmp = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < skyPos.count; i++) {
    vTmp.set(skyPos.getX(i), skyPos.getY(i), skyPos.getZ(i)).normalize();
    const yn = THREE.MathUtils.clamp(vTmp.y * 1.35, 0, 1);
    if (yn < 0.25) tmpCol.copy(cHorizon).lerp(cMid, yn / 0.25);
    else tmpCol.copy(cMid).lerp(cZenith, (yn - 0.25) / 0.75);
    const sunAlign = Math.pow(Math.max(0, vTmp.dot(sunDir)), 8);
    tmpCol.lerp(cWarmGlow, sunAlign * 0.45);
    skyCol[i * 3] = tmpCol.r;
    skyCol[i * 3 + 1] = tmpCol.g;
    skyCol[i * 3 + 2] = tmpCol.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCol, 3));
  const skyMat = tm(new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  const sunSprite = new THREE.Sprite(tm(new THREE.SpriteMaterial({
    map: tex.spark, color: cId === 'spa' ? 0xf8fafc : 0xffdfaa,
    transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, fog: false, depthWrite: false,
  })));
  sunSprite.position.copy(sunDir).multiplyScalar(1450);
  sunSprite.scale.set(360, 360, 1);
  group.add(sunSprite);

  const cloudMat = tm(new THREE.SpriteMaterial({
    map: tex.spark, color: 0xf8fafc, transparent: true, opacity: 0.22, fog: false, depthWrite: false,
  }));
  for (let c = 0; c < 18; c++) {
    const ang = (c / 18) * Math.PI * 2 + 0.3;
    const dist = 1150 + (c % 3) * 180;
    const sp = new THREE.Sprite(cloudMat);
    sp.position.set(Math.cos(ang) * dist, 180 + (c % 4) * 55, Math.sin(ang) * dist);
    sp.scale.set(420 + (c % 3) * 160, 75 + (c % 2) * 35, 1);
    group.add(sp);
  }

  // Track Asphalt + FIA Textured Runoff Aprons (with corner gravel traps) + Catch Fences + Safety Barriers
  const rv = [], ru = [], ri = [];
  const dv = [], du = [], dc = [], di = [];
  const blv = [], blu = [], bli = [];
  const brv = [], bru = [], bri = [];
  const flv = [], flu = [], fli = [];
  const frv = [], fru = [], fri = [];
  const segLen = circuit.totalLength / N;
  const tmpR = new THREE.Vector3();
  const useCornerGravel = cId !== 'monaco';

  for (let i = 0; i <= N; i++) {
    const s = samples[i % N];
    tmpR.copy(s.right).multiplyScalar(Math.cos(s.banking));
    tmpR.y += Math.sin(s.banking);
    const lp = s.point.clone().addScaledVector(tmpR, -hw);
    const rp = s.point.clone().addScaledVector(tmpR, hw);
    rv.push(lp.x, lp.y + 0.04, lp.z, rp.x, rp.y + 0.04, rp.z);
    const vC = (i * segLen) / 14;
    ru.push(0, vC, 1, vC);

    const leftWall = s.leftWallDist ?? (hw + (s.isBridge ? 1.35 : 4.4));
    const rightWall = s.rightWallDist ?? (hw + (s.isBridge ? 1.35 : 4.4));
    const skirtPad = s.isBridge ? 0.28 : 1.35;
    const skirtDrop = s.isBridge ? 0.65 : 2.35;

    const lIn = s.point.clone().addScaledVector(tmpR, -(hw - 0.05));
    const lOut = s.point.clone().addScaledVector(tmpR, -(leftWall + 0.22));
    const lSkirt = s.point.clone().addScaledVector(tmpR, -(leftWall + skirtPad));
    const rIn = s.point.clone().addScaledVector(tmpR, hw - 0.05);
    const rOut = s.point.clone().addScaledVector(tmpR, rightWall + 0.22);
    const rSkirt = s.point.clone().addScaledVector(tmpR, rightWall + skirtPad);
    dv.push(
      lSkirt.x, lSkirt.y - skirtDrop, lSkirt.z,
      lOut.x, lOut.y - 0.02, lOut.z,
      lIn.x, lIn.y + 0.02, lIn.z,
      rIn.x, rIn.y + 0.02, rIn.z,
      rOut.x, rOut.y - 0.02, rOut.z,
      rSkirt.x, rSkirt.y - skirtDrop, rSkirt.z,
      lIn.x, lIn.y - 0.65, lIn.z,
      rIn.x, rIn.y - 0.65, rIn.z
    );
    const vRun = (i * segLen) / 10;
    du.push(1, vRun, 0.72, vRun, 0, vRun, 0, vRun, 0.72, vRun, 1, vRun, 0.2, vRun, 0.2, vRun);

    // Highlight outer braking corners with authentic gravel trap tint on permanent circuits
    const leftOuterGrav = useCornerGravel && !s.isBridge && s.curvature > 0.014
      ? THREE.MathUtils.smoothstep(s.curvature, 0.014, 0.026)
      : 0;
    const rightOuterGrav = useCornerGravel && !s.isBridge && s.curvature < -0.014
      ? THREE.MathUtils.smoothstep(-s.curvature, 0.014, 0.026)
      : 0;
    const lr = 1 + leftOuterGrav * 0.68, lg = 1 + leftOuterGrav * 0.42, lb = 1 - leftOuterGrav * 0.14;
    const rr = 1 + rightOuterGrav * 0.68, rg = 1 + rightOuterGrav * 0.42, rb = 1 - rightOuterGrav * 0.14;
    dc.push(
      lr, lg, lb,
      lr, lg, lb,
      1, 1, 1,
      1, 1, 1,
      rr, rg, rb,
      rr, rg, rb,
      0.85, 0.85, 0.88,
      0.85, 0.85, 0.88
    );

    const bL = s.point.clone().addScaledVector(tmpR, -leftWall);
    const bR = s.point.clone().addScaledVector(tmpR, rightWall);
    const wallBot = s.isBridge ? 0.75 : 2.2;
    blv.push(bL.x, bL.y - wallBot, bL.z, bL.x, bL.y + 1.15, bL.z);
    brv.push(bR.x, bR.y - wallBot, bR.z, bR.x, bR.y + 1.15, bR.z);
    flv.push(bL.x, bL.y + 1.15, bL.z, bL.x, bL.y + 2.85, bL.z);
    frv.push(bR.x, bR.y + 1.15, bR.z, bR.x, bR.y + 2.85, bR.z);
    const uB = (i * segLen) / 7;
    const uF = (i * segLen) / 2.2;
    blu.push(uB, 0, uB, 1);
    bru.push(uB, 0, uB, 1);
    flu.push(uF, 0, uF, 1);
    fru.push(uF, 0, uF, 1);

    if (i < N) {
      const a = i * 2;
      ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      const da = i * 8, db = (i + 1) * 8;
      di.push(
        da + 0, da + 1, db + 0, da + 1, db + 1, db + 0,
        da + 1, da + 2, db + 1, da + 2, db + 2, db + 1,
        da + 3, da + 4, db + 3, da + 4, db + 4, db + 3,
        da + 4, da + 5, db + 4, da + 5, db + 5, db + 4,
        da + 6, db + 6, da + 7, da + 7, db + 6, db + 7
      );
      bli.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      bri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      fli.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      fri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const rGeo = tg(new THREE.BufferGeometry());
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
  rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
  rGeo.setIndex(ri);
  rGeo.computeVertexNormals();
  const roadMat = tm(new THREE.MeshStandardMaterial({
    map: tex.asphalt, roughness: 0.94, roughnessMap: tex.asphaltRough, bumpMap: tex.asphaltRough, bumpScale: 0.025, metalness: 0.06,
  }));
  const roadMesh = new THREE.Mesh(rGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const dGeo = tg(new THREE.BufferGeometry());
  dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dv, 3));
  dGeo.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2));
  dGeo.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3));
  dGeo.setIndex(di);
  dGeo.computeVertexNormals();
  const runoffMat = tm(new THREE.MeshStandardMaterial({
    map: tex.runoff, vertexColors: true, roughness: 0.92,
  }));
  const runoffMesh = new THREE.Mesh(dGeo, runoffMat);
  runoffMesh.receiveShadow = true;
  group.add(runoffMesh);

  const bMat = tm(new THREE.MeshStandardMaterial({ map: tex.barrier, metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide }));
  for (const [verts, uvs, idx] of [[blv, blu, bli], [brv, bru, bri]]) {
    const g = tg(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const bm = new THREE.Mesh(g, bMat);
    bm.receiveShadow = true;
    group.add(bm);
  }

  const fenceMat = tm(new THREE.MeshBasicMaterial({
    map: tex.fence, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false,
  }));
  for (const [verts, uvs, idx] of [[flv, flu, fli], [frv, fru, fri]]) {
    const g = tg(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    group.add(new THREE.Mesh(g, fenceMat));
  }

  // Kerbs
  const kv = [], ku = [], ki = [];
  let kCur = 0;
  const addKerb = (isLeft) => {
    let inRun = false, start = 0;
    for (let i = 0; i <= N; i++) {
      const s = samples[i % N];
      const act = i < N && (isLeft ? s.hasLeftKerb : s.hasRightKerb);
      if (act && !inRun) {
        inRun = true;
        start = i;
      } else if (!act && inRun) {
        inRun = false;
        for (let k = start; k <= i; k++) {
          const sk = samples[k % N], sg = isLeft ? -1 : 1;
          const bY = Math.sin(sk.banking) * sg * hw;
          const pIn = sk.point.clone().addScaledVector(sk.right, sg * (hw - 0.15));
          const pOut = sk.point.clone().addScaledVector(sk.right, sg * (hw + 0.95));
          pIn.y += bY + 0.04;
          pOut.y += bY + 0.075;
          if (isLeft) kv.push(pOut.x, pOut.y, pOut.z, pIn.x, pIn.y, pIn.z);
          else kv.push(pIn.x, pIn.y, pIn.z, pOut.x, pOut.y, pOut.z);
          const v = ((k - start) * segLen) / 2.2;
          ku.push(0, v, 1, v);
          if (k < i) {
            const a = kCur + (k - start) * 2;
            ki.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          }
        }
        kCur += (i - start + 1) * 2;
      }
    }
  };
  addKerb(true);
  addKerb(false);
  if (kv.length) {
    const kGeo = tg(new THREE.BufferGeometry());
    kGeo.setAttribute('position', new THREE.Float32BufferAttribute(kv, 3));
    kGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ku, 2));
    kGeo.setIndex(ki);
    kGeo.computeVertexNormals();
    const kMesh = new THREE.Mesh(kGeo, tm(new THREE.MeshStandardMaterial({
      map: tex.kerb, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })));
    kMesh.receiveShadow = true;
    group.add(kMesh);
  }

  // Tecpro / FIA Tyre-Wall Energy-Absorbing Impact Cushions along Heavy Corner Outside Walls
  const tecRedMat = tm(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55, metalness: 0.1 }));
  const tecWhiteMat = tm(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.1 }));
  const tecGeo = tg(new THREE.BoxGeometry(0.68, 1.05, 3.6));
  const tecReds = [];
  const tecWhites = [];
  const tecDummy = new THREE.Object3D();
  for (let i = 0; i < N; i += 4) {
    const s = samples[i];
    if (s.isBridge || Math.abs(s.curvature) < 0.021) continue;
    const isOutLeft = s.curvature > 0;
    const wallDist = isOutLeft ? s.leftWallDist : s.rightWallDist;
    const sideSign = isOutLeft ? -1 : 1;
    const wallInDist = Math.max(hw + 0.8, wallDist - 0.36);
    tecDummy.position.copy(s.point).addScaledVector(s.right, sideSign * wallInDist);
    tecDummy.position.y += Math.sin(s.banking) * sideSign * wallInDist + 0.52;
    tecDummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), s.tangent.clone().setY(0).normalize());
    tecDummy.updateMatrix();
    if ((i / 4) % 2 === 0) tecReds.push(tecDummy.matrix.clone());
    else tecWhites.push(tecDummy.matrix.clone());
  }
  if (tecReds.length) {
    const imR = new THREE.InstancedMesh(tecGeo, tecRedMat, tecReds.length);
    tecReds.forEach((m, idx) => imR.setMatrixAt(idx, m));
    imR.instanceMatrix.needsUpdate = true;
    group.add(imR);
  }
  if (tecWhites.length) {
    const imW = new THREE.InstancedMesh(tecGeo, tecWhiteMat, tecWhites.length);
    tecWhites.forEach((m, idx) => imW.setMatrixAt(idx, m));
    imW.instanceMatrix.needsUpdate = true;
    group.add(imW);
  }

  // Start/Finish Line, 20-Slot FIA Grid Brackets, Gantry Banner & 5-Light Pod
  const s0 = samples[0];
  const s0Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), s0.tangent.clone().setY(0).normalize());
  const sl = new THREE.Mesh(
    tg(new THREE.PlaneGeometry(hw * 1.94, 2.6)),
    tm(new THREE.MeshStandardMaterial({ map: tex.startLine, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  );
  sl.position.copy(s0.point).setY(s0.point.y + 0.065);
  sl.quaternion.copy(s0Q);
  sl.rotateX(-Math.PI / 2);
  sl.receiveShadow = true;
  group.add(sl);

  // Authentic Yellow/White FIA Starting Grid Brackets (up to 20 grid positions)
  const slotMat = tm(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2 }));
  const slotSideMat = tm(new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2 }));
  const slotFrontGeo = tg(new THREE.PlaneGeometry(2.2, 0.22));
  const slotArmGeo = tg(new THREE.PlaneGeometry(0.18, 1.3));
  for (let gSlot = 0; gSlot < 20; gSlot++) {
    const dBack = 10 + gSlot * 9.5;
    const gt = ((1 - dBack / circuit.totalLength) % 1 + 1) % 1;
    const gs = samples[Math.floor(gt * N) % N];
    const glat = gSlot % 2 === 0 ? -3.0 : 3.0;
    const gsQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), gs.tangent.clone().setY(0).normalize());
    const boxGrp = new THREE.Group();
    boxGrp.position.copy(gs.point).addScaledVector(gs.right, glat).addScaledVector(gs.tangent, 2.15);
    boxGrp.position.y += Math.sin(gs.banking) * glat + 0.063;
    boxGrp.quaternion.copy(gsQ);

    const frontBar = new THREE.Mesh(slotFrontGeo, slotMat);
    frontBar.rotation.x = -Math.PI / 2;
    boxGrp.add(frontBar);
    for (const sgn of [-1, 1]) {
      const arm = new THREE.Mesh(slotArmGeo, slotSideMat);
      arm.rotation.x = -Math.PI / 2;
      arm.position.set(sgn * 1.01, 0, 0.65);
      boxGrp.add(arm);
    }
    group.add(boxGrp);
  }

  const gantry = new THREE.Group();
  gantry.position.copy(s0.point);
  gantry.quaternion.copy(s0Q);
  const gMat = tm(new THREE.MeshStandardMaterial({ color: 0x161920, metalness: 0.78, roughness: 0.28 }));
  const bannerMat = tm(new THREE.MeshStandardMaterial({ map: tex.gantryBanner, roughness: 0.42, metalness: 0.15 }));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(tg(new THREE.BoxGeometry(0.48, 9.2, 0.48)), gMat);
    post.position.set(side * (hw + 1.6), 2.6, 0);
    post.castShadow = true;
    gantry.add(post);
  }
  const beam = new THREE.Mesh(tg(new THREE.BoxGeometry((hw + 1.9) * 2, 1.35, 0.72)), [gMat, gMat, gMat, gMat, bannerMat, bannerMat]);
  beam.position.set(0, 6.55, 0);
  beam.castShadow = true;
  gantry.add(beam);

  const startLightMats = [];
  const podGeo = tg(new THREE.BoxGeometry(0.75, 0.88, 0.25));
  const bulbGeo = tg(new THREE.CircleGeometry(0.24, 14));
  for (let l = 0; l < 5; l++) {
    const lx = (l - 2) * 1.15;
    const pod = new THREE.Mesh(podGeo, gMat);
    pod.position.set(lx, 5.4, 0.28);
    gantry.add(pod);
    const lMat = tm(new THREE.MeshStandardMaterial({ color: 0x2a0808, emissive: 0xff1e1e, emissiveIntensity: 0 }));
    startLightMats.push(lMat);
    const bulb = new THREE.Mesh(bulbGeo, lMat);
    bulb.position.set(lx, 5.4, 0.42);
    gantry.add(bulb);
  }
  group.add(gantry);

  // Detailed Pit Lane Apron, Pit Wall, Garages, Race Control Tower, Main Grandstand & Stadium Floodlights
  const archGroup = new THREE.Group();
  archGroup.position.copy(s0.point);
  archGroup.quaternion.copy(s0Q);
  const pitMat = tm(new THREE.MeshStandardMaterial({ map: tex.pitFacade, roughness: 0.45, metalness: 0.25 }));
  const pitRoadMat = tm(new THREE.MeshStandardMaterial({ map: tex.pitLane, roughness: 0.88, metalness: 0.05 }));
  const pitWallMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.6, metalness: 0.3 }));
  const roofMat = tm(new THREE.MeshStandardMaterial({ color: 0xdbdfe6, roughness: 0.36, metalness: 0.5 }));
  const seatMat = tm(new THREE.MeshStandardMaterial({ map: tex.crowd, roughness: 0.82 }));
  const glassMat = tm(new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, metalness: 0.78, roughness: 0.1, clearcoat: 1 }));

  // Pit lane asphalt apron in front of garage bays (open entry z ∈ [+40..+64], open exit z ∈ [-96..-72])
  const pitApron = new THREE.Mesh(tg(new THREE.PlaneGeometry(7.8, 160)), pitRoadMat);
  pitApron.rotation.x = -Math.PI / 2;
  pitApron.position.set(-(hw + 7.9), 0.02, -16);
  pitApron.receiveShadow = true;
  const pitApronBase = new THREE.Mesh(tg(new THREE.BoxGeometry(8.4, 2.0, 162)), pitWallMat);
  pitApronBase.position.set(-(hw + 7.9), -1.01, -16);
  const pitLaneWall = new THREE.Mesh(tg(new THREE.BoxGeometry(0.45, 1.08, 112)), pitWallMat);
  pitLaneWall.position.set(-(hw + 4.35), 0.52, -16);
  const pitOuterWall = new THREE.Mesh(tg(new THREE.BoxGeometry(0.45, 1.08, 156)), pitWallMat);
  pitOuterWall.position.set(-(hw + 11.95), 0.52, -16);

  // Glowing Pit Entry Chevrons, Pit Box Stop Zone & Stop/Go FIA Gantry Light
  const pitLaneArrowMat = tm(new THREE.MeshStandardMaterial({
    color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.65, roughness: 0.35,
  }));
  for (let ci = 0; ci < 3; ci++) {
    const ch = new THREE.Mesh(tg(new THREE.BoxGeometry(2.6, 0.04, 0.9)), pitLaneArrowMat);
    ch.position.set(-(hw + 5.8 + ci * 0.7), 0.04, 56 - ci * 5.2);
    ch.rotation.y = 0.32;
    archGroup.add(ch);
  }
  const pitBoxStripeMat = tm(new THREE.MeshStandardMaterial({
    color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.05, roughness: 0.4,
  }));
  const pitBoxMatL = new THREE.Mesh(tg(new THREE.PlaneGeometry(0.28, 8.8)), pitBoxStripeMat);
  pitBoxMatL.rotation.x = -Math.PI / 2;
  pitBoxMatL.position.set(-(hw + 9.2), 0.045, -14);
  const pitBoxMatR = pitBoxMatL.clone();
  pitBoxMatR.position.set(-(hw + 6.4), 0.045, -14);
  const pitBoxStopBar = new THREE.Mesh(tg(new THREE.PlaneGeometry(3.0, 0.55)), pitBoxStripeMat);
  pitBoxStopBar.rotation.x = -Math.PI / 2;
  pitBoxStopBar.position.set(-(hw + 7.8), 0.048, -18.2);
  const pitStopLightMat = tm(new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.25,
  }));
  const pitRigBar = new THREE.Mesh(tg(new THREE.BoxGeometry(4.2, 0.22, 0.28)), gMat);
  pitRigBar.position.set(-(hw + 7.8), 3.35, -18);
  const pitRigLight = new THREE.Mesh(tg(new THREE.BoxGeometry(1.4, 0.42, 0.34)), pitStopLightMat);
  pitRigLight.position.set(-(hw + 7.8), 3.35, -17.85);
  archGroup.add(pitApron, pitApronBase, pitLaneWall, pitOuterWall, pitBoxMatL, pitBoxMatR, pitBoxStopBar, pitRigBar, pitRigLight);

  // Team pit-wall telemetry stands along the pit wall
  for (let pz = -68; pz <= 28; pz += 24) {
    const pwCanopy = new THREE.Mesh(tg(new THREE.BoxGeometry(1.8, 0.16, 4.4)), gMat);
    pwCanopy.position.set(-(hw + 5.2), 2.55, pz);
    const pwPost = new THREE.Mesh(tg(new THREE.BoxGeometry(0.24, 2.1, 0.24)), gMat);
    pwPost.position.set(-(hw + 4.55), 1.5, pz - 1.8);
    const pwPost2 = pwPost.clone();
    pwPost2.position.set(-(hw + 4.55), 1.5, pz + 1.8);
    archGroup.add(pwCanopy, pwPost, pwPost2);
  }

  const pitBldg = new THREE.Mesh(tg(new THREE.BoxGeometry(10, 6.6, 134)), [pitMat, pitMat, pitWallMat, pitWallMat, pitWallMat, pitWallMat]);
  pitBldg.position.set(-(hw + 14.5), 3.3, -18);
  pitBldg.castShadow = true;
  pitBldg.receiveShadow = true;
  const pitPlinth = new THREE.Mesh(tg(new THREE.BoxGeometry(11.6, 2.4, 136)), pitWallMat);
  pitPlinth.position.set(-(hw + 14.5), -1.15, -18);
  pitPlinth.receiveShadow = true;
  const pitRoof = new THREE.Mesh(tg(new THREE.BoxGeometry(13.2, 0.55, 138)), roofMat);
  pitRoof.position.set(-(hw + 13.8), 6.85, -18);
  const towerBase = new THREE.Mesh(tg(new THREE.BoxGeometry(7, 15.8, 9)), pitWallMat);
  towerBase.position.set(-(hw + 14.2), 5.6, 58);
  const towerGlass = new THREE.Mesh(tg(new THREE.BoxGeometry(8.6, 3.8, 10.6)), glassMat);
  towerGlass.position.set(-(hw + 14.2), 14.5, 58);
  archGroup.add(pitBldg, pitPlinth, pitRoof, towerBase, towerGlass);

  const standPlinth = new THREE.Mesh(tg(new THREE.BoxGeometry(16.8, 2.4, 124)), pitWallMat);
  standPlinth.position.set(hw + 20.2, -1.15, -15);
  standPlinth.receiveShadow = true;
  archGroup.add(standPlinth);
  for (let tier = 0; tier < 4; tier++) {
    const stand = new THREE.Mesh(tg(new THREE.BoxGeometry(4.2, 1.8, 122)), tier === 3 ? pitWallMat : seatMat);
    stand.position.set(hw + 14.5 + tier * 3.8, 0.9 + tier * 1.65, -15);
    stand.receiveShadow = true;
    archGroup.add(stand);
  }
  const standRoof = new THREE.Mesh(tg(new THREE.BoxGeometry(16.5, 0.45, 126)), roofMat);
  standRoof.position.set(hw + 19.8, 8.8, -15);
  standRoof.rotation.z = 0.14;
  archGroup.add(standRoof);

  // Trackside Floodlight Pylons
  const lampMat = tm(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 1.85 }));
  for (let lt = -70; lt <= 70; lt += 35) {
    const pylon = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.2, 0.36, 17.4, 6)), gMat);
    pylon.position.set(-(hw + 21), 6.3, lt);
    const head = new THREE.Mesh(tg(new THREE.BoxGeometry(2.8, 1.1, 0.7)), lampMat);
    head.position.set(-(hw + 19.6), 14.8, lt);
    head.rotation.z = -0.35;
    archGroup.add(pylon, head);
  }
  group.add(archGroup);

  // Secondary Corner Grandstands & Broadcast/Marshal Towers at Key Sector Sightlines
  const addSecondaryStand = (tFrac, preferSide = 1, standLen = 64) => {
    const s = samples[Math.floor(tFrac * N) % N];
    if (s.isBridge) return;
    for (const side of [preferSide, -preferSide]) {
      const distOut = (side > 0 ? s.rightWallDist : s.leftWallDist) + 18;
      const cx = s.point.x + s.right.x * side * distOut;
      const cz = s.point.z + s.right.z * side * distOut;
      const endCheck1 = isSpotClear(cx + s.tangent.x * standLen * 0.45, cz + s.tangent.z * standLen * 0.45, hw + 13);
      const endCheck2 = isSpotClear(cx - s.tangent.x * standLen * 0.45, cz - s.tangent.z * standLen * 0.45, hw + 13);
      if (!isSpotClear(cx, cz, hw + 15) || !endCheck1 || !endCheck2) continue;
      const gy = groundAt(cx, cz);
      const sg = new THREE.Group();
      sg.position.set(cx, gy, cz);
      sg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), s.tangent.clone().setY(0).normalize());
      if (side < 0) sg.rotateY(Math.PI);
      const pl = new THREE.Mesh(tg(new THREE.BoxGeometry(12.5, 4.4, standLen + 2)), pitWallMat);
      pl.position.set(0, -1.6, 0);
      sg.add(pl);
      for (let tier = 0; tier < 3; tier++) {
        const st = new THREE.Mesh(tg(new THREE.BoxGeometry(3.8, 1.7, standLen)), tier === 2 ? pitWallMat : seatMat);
        st.position.set(-3.2 + tier * 3.1, 0.85 + tier * 1.5, 0);
        sg.add(st);
      }
      const rf = new THREE.Mesh(tg(new THREE.BoxGeometry(13.2, 0.42, standLen + 2)), roofMat);
      rf.position.set(0.4, 7.2, 0);
      rf.rotation.z = 0.14;
      sg.add(rf);
      group.add(sg);
      return;
    }
  };
  addSecondaryStand(0.16, 1, 68);
  addSecondaryStand(0.56, -1, 58);
  addSecondaryStand(0.82, 1, 62);

  // FIA TV Broadcast & Sector Timing Cranes
  const towerSteelMat = tm(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 }));
  const beaconMat = tm(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xef4444, emissiveIntensity: 0.9 }));
  for (const bt of [0.22, 0.44, 0.72]) {
    const bs = samples[Math.floor(bt * N) % N];
    if (bs.isBridge) continue;
    const bx = bs.point.x + bs.right.x * (bs.rightWallDist + 10);
    const bz = bs.point.z + bs.right.z * (bs.rightWallDist + 10);
    if (!isSpotClear(bx, bz, hw + 7.5)) continue;
    const by = groundAt(bx, bz);
    const tw = new THREE.Group();
    tw.position.set(bx, by, bz);
    const mast = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.45, 0.75, 16, 6)), towerSteelMat);
    mast.position.y = 7.2;
    const pod = new THREE.Mesh(tg(new THREE.BoxGeometry(3.4, 2.2, 3.4)), glassMat);
    pod.position.y = 15.2;
    const beacon = new THREE.Mesh(tg(new THREE.BoxGeometry(3.8, 0.35, 3.8)), beaconMat);
    beacon.position.y = 16.4;
    tw.add(mast, pod, beacon);
    group.add(tw);
  }

  // Circuit-Specific Realistic Landmarks
  const stoneMat = tm(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.86 }));
  const concMat = tm(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 }));
  if (cId === 'suzuka') {
    // Detailed Suzuka Giant Ferris Wheel (Spokes, Dual Truss Rims & 16 Glowing Gondolas)
    const fwGrp = new THREE.Group();
    const sMid = samples[Math.floor(0.18 * N) % N];
    const fwx = sMid.point.x + 150;
    const fwz = sMid.point.z - 120;
    fwGrp.position.set(fwx, groundAt(fwx, fwz) + 46, fwz);
    fwGrp.rotation.y = 0.55;
    const fwRim = new THREE.Mesh(
      tg(new THREE.TorusGeometry(36, 1.15, 8, 40)),
      tm(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 1.45 }))
    );
    const fwInnerRim = new THREE.Mesh(
      tg(new THREE.TorusGeometry(24, 0.65, 6, 32)),
      tm(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xf472b6, emissiveIntensity: 0.9 }))
    );
    const fwHub = new THREE.Mesh(
      tg(new THREE.CylinderGeometry(3.0, 3.0, 4.4, 14)),
      tm(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 }))
    );
    fwHub.rotation.x = Math.PI / 2;
    const spokeGeo = tg(new THREE.CylinderGeometry(0.18, 0.18, 72, 4));
    for (let sp = 0; sp < 8; sp++) {
      const spk = new THREE.Mesh(spokeGeo, gMat);
      spk.rotation.z = (sp / 8) * Math.PI;
      fwGrp.add(spk);
    }
    const gndGeo = tg(new THREE.BoxGeometry(2.6, 2.8, 2.4));
    const gndColors = [0x38bdf8, 0xfacc15, 0xf472b6, 0x34d399];
    const gndMats = gndColors.map((col) => tm(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75 })));
    for (let gi = 0; gi < 16; gi++) {
      const ga = (gi / 16) * Math.PI * 2;
      const gnd = new THREE.Mesh(gndGeo, gndMats[gi % gndMats.length]);
      gnd.position.set(Math.cos(ga) * 36.2, Math.sin(ga) * 36.2, 0);
      fwGrp.add(gnd);
    }
    const fwLegGeo = tg(new THREE.CylinderGeometry(0.95, 1.55, 56, 6));
    const legL = new THREE.Mesh(fwLegGeo, gMat);
    legL.position.set(-14, -24, 0);
    legL.rotation.z = -0.26;
    const legR = new THREE.Mesh(fwLegGeo, gMat);
    legR.position.set(14, -24, 0);
    legR.rotation.z = 0.26;
    fwGrp.add(fwRim, fwInnerRim, fwHub, legL, legR);
    group.add(fwGrp);

    // Crossover Bridge Support Piers & Steel Truss Stringers (strictly outside lower road corridor!)
    const deckUnderMat = tm(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, metalness: 0.35 }));
    for (let k = 0; k < N; k += 8) {
      const bs = samples[k];
      if (!bs.isBridge) continue;
      // Under-deck girder
      const beamG = new THREE.Mesh(tg(new THREE.BoxGeometry(hw * 2 + 1.8, 0.7, 3.8)), deckUnderMat);
      beamG.position.copy(bs.point).setY(bs.point.y - 0.9);
      beamG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), bs.tangent.clone().setY(0).normalize());
      group.add(beamG);
      // Place support piers only where completely clear of lower track road & runoff
      if (k % 24 === 0) {
        for (const side of [-1, 1]) {
          const px = bs.point.x + bs.right.x * side * (hw + 1.15);
          const pz = bs.point.z + bs.right.z * side * (hw + 1.15);
          if (!isSpotClear(px, pz, hw + 5.0, true)) continue;
          const baseH = groundAt(px, pz) - 1.5;
          const colH = Math.max(2, bs.point.y - baseH - 0.5);
          const pier = new THREE.Mesh(tg(new THREE.BoxGeometry(1.1, colH, 1.4)), concMat);
          pier.position.set(px, baseH + colH * 0.5, pz);
          group.add(pier);
        }
      }
    }
  } else if (cId === 'monaco') {
    // Mediterranean Harbour Water, Quay Wall, Luxury Yachts & Riviera Cliffside Cityscape
    const sea = new THREE.Mesh(
      tg(new THREE.PlaneGeometry(1080, 820)),
      tm(new THREE.MeshPhysicalMaterial({ color: 0x0b4f7a, roughness: 0.14, metalness: 0.25, clearcoat: 0.85 }))
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(360, -0.45, 360);
    group.add(sea);

    // Floating Jetties & Moored Luxury Superyachts inside Port Hercule
    const dockMat = tm(new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.85 }));
    const hullMat = tm(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.8 }));
    const deckMat = tm(new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.78 }));
    const cabinGlass = tm(new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.12 }));
    const yachtSpots = [
      { x: 185, z: 365, yaw: 0.42, len: 34 },
      { x: 245, z: 335, yaw: 0.35, len: 42 },
      { x: 305, z: 390, yaw: 0.48, len: 38 },
      { x: 295, z: 255, yaw: -0.25, len: 30 },
      { x: 375, z: 300, yaw: 0.18, len: 46 },
    ];
    for (const ys of yachtSpots) {
      if (!isSpotClear(ys.x, ys.z, hw + 26)) continue;
      const yg = new THREE.Group();
      yg.position.set(ys.x, -0.1, ys.z);
      yg.rotation.y = ys.yaw;
      const hull = new THREE.Mesh(tg(new THREE.BoxGeometry(7.2, 2.8, ys.len)), hullMat);
      hull.position.y = 0.8;
      const bow = new THREE.Mesh(tg(new THREE.ConeGeometry(3.8, 8.5, 4)), hullMat);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.scale.set(1.25, 1, 0.55);
      bow.position.set(0, 1.0, ys.len * 0.5 + 3.0);
      const teak = new THREE.Mesh(tg(new THREE.BoxGeometry(6.6, 0.25, ys.len * 0.88)), deckMat);
      teak.position.set(0, 2.25, -1);
      const superStruct = new THREE.Mesh(tg(new THREE.BoxGeometry(5.2, 2.6, ys.len * 0.52)), hullMat);
      superStruct.position.set(0, 3.6, -2);
      const bridgeWin = new THREE.Mesh(tg(new THREE.BoxGeometry(5.45, 1.15, ys.len * 0.34)), cabinGlass);
      bridgeWin.position.set(0, 4.1, 0.5);
      const topFly = new THREE.Mesh(tg(new THREE.BoxGeometry(4.0, 1.4, ys.len * 0.3)), hullMat);
      topFly.position.set(0, 5.4, -3.5);
      yg.add(hull, bow, teak, superStruct, bridgeWin, topFly);
      group.add(yg);
    }
    const jetty = new THREE.Mesh(tg(new THREE.BoxGeometry(5.5, 0.5, 130)), dockMat);
    jetty.position.set(220, 0.05, 415);
    jetty.rotation.y = 0.42;
    if (isSpotClear(220, 415, hw + 24)) group.add(jetty);

    // Tiered Monegasque Riviera Cliffside Apartments & Belle-Époque Casino Terrace
    const facadeColors = [0xe8dcc8, 0xd9c2a3, 0xe5b899, 0xd2d6dc, 0xcab8a1];
    const facadeMats = facadeColors.map((col) => tm(new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })));
    const roofTileMat = tm(new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.82 }));
    const bldgSpots = [
      [-260, -295, 34, 24, 28], [-195, -315, 38, 28, 30], [-125, -330, 42, 30, 34],
      [-45, -310, 36, 26, 28], [40, -265, 32, 22, 26], [125, -245, 34, 22, 24],
      [-375, -180, 30, 22, 28], [-395, -80, 28, 20, 26], [-390, 25, 30, 20, 24],
      [-185, -390, 48, 36, 40], [-95, -410, 50, 38, 44], [5, -370, 44, 34, 38]
    ];
    for (let bi = 0; bi < bldgSpots.length; bi++) {
      const [bx, bz, bw, bd, bh] = bldgSpots[bi];
      if (!isSpotClear(bx, bz, hw + 26)) continue;
      const by = groundAt(bx, bz);
      const bMat2 = facadeMats[bi % facadeMats.length];
      const bMesh = new THREE.Mesh(tg(new THREE.BoxGeometry(bw, bh + 6, bd)), bMat2);
      bMesh.position.set(bx, by + bh * 0.5 - 3, bz);
      const bRoof = new THREE.Mesh(tg(new THREE.BoxGeometry(bw + 1.2, 1.4, bd + 1.2)), roofTileMat);
      bRoof.position.set(bx, by + bh + 0.6, bz);
      group.add(bMesh, bRoof);
    }

    // Portier Tunnel with Concrete Ribbed Vault & Warm Tunnel Lamps
    const tunMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.65, metalness: 0.2 }));
    const tunStripMat = tm(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 1.55 }));
    for (let k = Math.floor(0.45 * N); k <= Math.floor(0.54 * N); k += 4) {
      const ts = samples[k % N];
      const ag = new THREE.Group();
      ag.position.copy(ts.point);
      ag.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), ts.tangent.clone().setY(0).normalize());
      const archRoof = new THREE.Mesh(tg(new THREE.BoxGeometry((hw + 4.4) * 2, 0.75, 8.2)), tunMat);
      archRoof.position.set(0, 6.2, 0);
      const archWallL = new THREE.Mesh(tg(new THREE.BoxGeometry(0.95, 6.4, 8.2)), tunMat);
      archWallL.position.set(-(hw + 4.1), 3.1, 0);
      const archWallR = new THREE.Mesh(tg(new THREE.BoxGeometry(0.95, 6.4, 8.2)), tunMat);
      archWallR.position.set(hw + 4.1, 3.1, 0);
      const lamp = new THREE.Mesh(tg(new THREE.BoxGeometry(2.6, 0.18, 4.4)), tunStripMat);
      lamp.position.set(0, 5.75, 0);
      ag.add(archRoof, archWallL, archWallR, lamp);
      group.add(ag);
    }
  } else if (cId === 'silverstone') {
    // Iconic Silverstone Wing Pit Roof + Historic WWII Airfield Control Tower & Aviation Hangars
    const wingRoof = new THREE.Mesh(
      tg(new THREE.BoxGeometry(16, 0.7, 140)),
      tm(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.55, roughness: 0.3 }))
    );
    wingRoof.position.set(-(hw + 14.5), 7.45, -18);
    wingRoof.rotation.z = -0.09;
    archGroup.add(wingRoof);

    const hangarMat = tm(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.62 }));
    const brickMat = tm(new THREE.MeshStandardMaterial({ color: 0x7c3f34, roughness: 0.85 }));
    const hangarSites = [
      [540, -140, 0.08],
      [550, -35, 0.08],
      [535, 70, 0.08]
    ];
    for (const [hx, hz, hyaw] of hangarSites) {
      if (!isSpotClear(hx, hz, hw + 38)) continue;
      const hy = groundAt(hx, hz);
      const hg = new THREE.Group();
      hg.position.set(hx, hy, hz);
      hg.rotation.y = hyaw;
      const body = new THREE.Mesh(tg(new THREE.BoxGeometry(36, 11, 56)), hangarMat);
      body.position.y = 5.0;
      const roof = new THREE.Mesh(tg(new THREE.CylinderGeometry(18.2, 18.2, 56.5, 16, 1, false, -Math.PI / 2, Math.PI)), hangarMat);
      roof.rotation.x = -Math.PI / 2;
      roof.scale.set(1, 1, 0.45);
      roof.position.y = 10.4;
      hg.add(body, roof);
      group.add(hg);
    }
    if (isSpotClear(505, 195, hw + 30)) {
      const cy = groundAt(505, 195);
      const ctrl = new THREE.Mesh(tg(new THREE.BoxGeometry(14, 17, 14)), brickMat);
      ctrl.position.set(505, cy + 8, 195);
      const ctrlTop = new THREE.Mesh(tg(new THREE.BoxGeometry(16.5, 4.2, 16.5)), glassMat);
      ctrlTop.position.set(505, cy + 17.5, 195);
      group.add(ctrl, ctrlTop);
    }
  } else if (cId === 'monza') {
    // Historic Sopraelevata Steeply-Banked Concrete Oval Berm outside the eastern Royal Park
    const bankCurve = [];
    for (let b = 0; b <= 16; b++) {
      const ang = -0.35 + (b / 16) * 1.45;
      bankCurve.push({
        x: 340 + Math.cos(ang) * 265,
        z: 270 + Math.sin(ang) * 265,
        nx: Math.cos(ang),
        nz: Math.sin(ang)
      });
    }
    for (let b = 0; b < bankCurve.length - 1; b++) {
      const p0 = bankCurve[b];
      const p1 = bankCurve[b + 1];
      const mx = (p0.x + p1.x) * 0.5;
      const mz = (p0.z + p1.z) * 0.5;
      if (!isSpotClear(mx, mz, hw + 32)) continue;
      const segL = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 3;
      const gy = groundAt(mx, mz);
      const slab = new THREE.Mesh(tg(new THREE.BoxGeometry(18, 2.2, segL)), concMat);
      slab.position.set(mx, gy + 5.2, mz);
      slab.rotation.y = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));
      slab.rotateZ(0.46);
      const pier = new THREE.Mesh(tg(new THREE.BoxGeometry(4, 10, 4)), stoneMat);
      pier.position.set(mx + p0.nx * 6.5, gy + 2.5, mz + p0.nz * 6.5);
      group.add(slab, pier);
    }
  } else if (cId === 'spa') {
    // Iconic Eau Rouge / Raidillon Valley Chalets & Hillside Bleacher Terrace
    const chaletMat = tm(new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.85 }));
    const chaletWall = tm(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }));
    const chalets = [
      [-170, -70, 0.25], [-120, -90, 0.15], [-40, -100, -0.1]
    ];
    for (const [cx, cz, cyaw] of chalets) {
      if (!isSpotClear(cx, cz, hw + 20)) continue;
      const cy = groundAt(cx, cz);
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      cg.rotation.y = cyaw;
      const base = new THREE.Mesh(tg(new THREE.BoxGeometry(16, 8.5, 22)), chaletWall);
      base.position.y = 3.6;
      const roof = new THREE.Mesh(tg(new THREE.ConeGeometry(16, 5.5, 4)), chaletMat);
      roof.position.y = 10.2;
      roof.rotation.y = Math.PI / 4;
      cg.add(base, roof);
      group.add(cg);
    }
  } else if (cId === 'interlagos') {
    // Guarapiranga Reservoir + Distant São Paulo Skyline Towers along outer western ridge
    const lake = new THREE.Mesh(
      tg(new THREE.CircleGeometry(210, 36)),
      tm(new THREE.MeshPhysicalMaterial({ color: 0x134e6f, roughness: 0.18, metalness: 0.2 }))
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(-600, -2.5, 45);
    group.add(lake);

    const towerMat = tm(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 }));
    for (let st = 0; st < 16; st++) {
      const tx = -580 - (st % 4) * 55 + Math.sin(st * 2.1) * 18;
      const tz = -320 + st * 44;
      if (!isSpotClear(tx, tz, hw + 40)) continue;
      const ty = groundAt(tx, tz);
      const th = 38 + (st % 5) * 18;
      const tw = 16 + (st % 3) * 6;
      const bld = new THREE.Mesh(tg(new THREE.BoxGeometry(tw, th, tw)), st % 3 === 0 ? glassMat : towerMat);
      bld.position.set(tx, ty + th * 0.5 - 2, tz);
      group.add(bld);
    }
  }

  // Over-Track Sponsor Bridges
  const brMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.32 }));
  const brAccMat = tm(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }));
  for (const bt of [0.28, 0.66]) {
    const bs = samples[Math.floor(bt * N) % N];
    if (bs.isBridge) continue;
    const bg = new THREE.Group();
    bg.position.copy(bs.point);
    bg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), bs.tangent.clone().setY(0).normalize());
    for (const side of [-1, 1]) {
      const pil = new THREE.Mesh(tg(new THREE.BoxGeometry(0.65, 9.4, 0.65)), brMat);
      pil.position.set(side * (hw + 4.4), 2.5, 0);
      pil.castShadow = true;
      bg.add(pil);
    }
    const span = new THREE.Mesh(tg(new THREE.BoxGeometry((hw + 4.8) * 2, 1.5, 1.1)), [brMat, brMat, brMat, brMat, bannerMat, bannerMat]);
    span.position.set(0, 6.4, 0);
    span.castShadow = true;
    const stripe = new THREE.Mesh(tg(new THREE.BoxGeometry((hw + 4.8) * 2, 0.26, 1.18)), brAccMat);
    stripe.position.set(0, 7.05, 0);
    bg.add(span, stripe);
    group.add(bg);
  }

  // Braking Boards + DRS Zone Boards + FIA Digital Marshal Light Panels
  const bGeo = tg(new THREE.PlaneGeometry(1.75, 1.1));
  const bPost = tg(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6));
  const bBackMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  for (const b of circuit.brakingBoards) {
    const bs = samples[Math.floor(b.t * N) % N];
    if (bs.isBridge) continue;
    const bg = new THREE.Group();
    const pos = bs.point.clone().addScaledVector(bs.right, (b.side === 'left' ? -1 : 1) * (hw + 2.4));
    bg.position.set(pos.x, pos.y + 1.1, pos.z);
    bg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), bs.tangent.clone().setY(0).normalize());
    bg.add(new THREE.Mesh(bGeo, tm(new THREE.MeshStandardMaterial({ map: tex.boards[b.dist] }))));
    const post = new THREE.Mesh(bPost, bBackMat);
    post.position.set(0, -1.15, -0.02);
    bg.add(post);
    group.add(bg);
  }

  // DRS Activation Boards
  const drsMat = tm(new THREE.MeshStandardMaterial({ map: tex.drsBoard, emissive: 0x10b981, emissiveIntensity: 0.28 }));
  const drsZones = Array.isArray(circuit.drsZones) ? circuit.drsZones : [];
  for (const dz of drsZones) {
    const ds = samples[Math.floor(dz.startT * N) % N];
    if (ds.isBridge) continue;
    const dg = new THREE.Group();
    const dPos = ds.point.clone().addScaledVector(ds.right, -(hw + 2.4));
    dg.position.set(dPos.x, dPos.y + 1.15, dPos.z);
    dg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), ds.tangent.clone().setY(0).normalize());
    dg.add(new THREE.Mesh(bGeo, drsMat));
    const post = new THREE.Mesh(bPost, bBackMat);
    post.position.set(0, -1.15, -0.02);
    dg.add(post);
    group.add(dg);
  }

  // FIA Digital LED Marshal Light Panels around circuit (with anchored ground posts)
  const mGeo = tg(new THREE.BoxGeometry(0.95, 0.95, 0.14));
  const mPostGeo = tg(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6));
  const mMat = tm(new THREE.MeshStandardMaterial({
    map: tex.marshalPanel, emissiveMap: tex.marshalPanel, emissive: 0x10b981, emissiveIntensity: 1.4,
  }));
  for (let m = 0; m < 10; m++) {
    const ms = samples[Math.floor(((m + 0.4) / 10) * N) % N];
    if (ms.isBridge) continue;
    const side = m % 2 === 0 ? -1 : 1;
    const mg = new THREE.Group();
    mg.position.copy(ms.point).addScaledVector(ms.right, side * (hw + 3.6));
    mg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), ms.tangent.clone().setY(0).normalize());
    const mp = new THREE.Mesh(mGeo, mMat);
    mp.position.y = 2.35;
    const mPost = new THREE.Mesh(mPostGeo, bBackMat);
    mPost.position.set(0, 0.55, -0.05);
    mg.add(mp, mPost);
    group.add(mg);
  }

  // Instanced Biome Woodland (dense conifers at Spa/Suzuka, sparse Riviera trees at Monaco, Royal Parkland at Monza)
  const treeCount = cId === 'monaco' ? 95 : (cId === 'spa' || cId === 'monza' ? 380 : 280);
  const trunkGeo = tg(new THREE.CylinderGeometry(0.24, 0.42, 3.6, 6));
  trunkGeo.translate(0, 1.8, 0);
  const coneGeo = tg(new THREE.ConeGeometry(cId === 'monza' ? 3.2 : 2.6, 7.6, 7));
  coneGeo.translate(0, 6, 0);
  const coneTopGeo = tg(new THREE.ConeGeometry(cId === 'monza' ? 2.4 : 1.8, 5.4, 7));
  coneTopGeo.translate(0, 9.2, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, tm(new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.9 })), treeCount);
  const cones = new THREE.InstancedMesh(coneGeo, tm(new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.88 })), treeCount);
  const conesTop = new THREE.InstancedMesh(coneTopGeo, tm(new THREE.MeshStandardMaterial({ color: 0x35692e, roughness: 0.86 })), treeCount);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let placed = 0, tries = 0;
  while (placed < treeCount && tries < 3600) {
    tries++;
    const s = samples[Math.floor(Math.random() * N)];
    const side = Math.random() > 0.5 ? 1 : -1;
    const tx = s.point.x + s.right.x * side * (hw + 24 + Math.random() * 240);
    const tz = s.point.z + s.right.z * side * (hw + 24 + Math.random() * 240);
    if (cId === 'monaco' && tx > 120 && tz > 140) continue; // Keep Port Hercule sea water clear of trees
    if (cId === 'interlagos' && Math.hypot(tx + 600, tz - 45) < 220) continue; // Keep Guarapiranga lake clear
    if (!isSpotClear(tx, tz, hw + 17)) continue;
    dummy.position.set(tx, groundAt(tx, tz) - 0.25, tz);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    const treeScale = cId === 'monaco' ? (0.55 + Math.random() * 0.55) : (0.78 + Math.random() * 0.92);
    dummy.scale.setScalar(treeScale);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    cones.setMatrixAt(placed, dummy.matrix);
    conesTop.setMatrixAt(placed, dummy.matrix);
    const hueBase = cId === 'spa' ? 0.31 : cId === 'monaco' ? 0.23 : 0.27;
    const satBase = cId === 'spa' ? 0.34 : cId === 'monaco' ? 0.28 : 0.40;
    const litBase = cId === 'spa' ? 0.16 : cId === 'monaco' ? 0.24 : 0.20;
    col.setHSL(hueBase + (Math.random() - 0.5) * 0.05, satBase, litBase + Math.random() * 0.12);
    cones.setColorAt(placed, col);
    conesTop.setColorAt(placed, col);
    placed++;
  }
  trunks.count = placed;
  cones.count = placed;
  conesTop.count = placed;
  trunks.instanceMatrix.needsUpdate = true;
  cones.instanceMatrix.needsUpdate = true;
  conesTop.instanceMatrix.needsUpdate = true;
  if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
  if (conesTop.instanceColor) conesTop.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  cones.computeBoundingSphere();
  conesTop.computeBoundingSphere();
  group.add(trunks, cones, conesTop);

  const skyBaseCols = Float32Array.from(skyCol);
  const _wHor = new THREE.Color();
  const _wMid = new THREE.Color();
  const _wZen = new THREE.Color();
  const _wGlow = new THREE.Color();
  const _wTmp = new THREE.Color();
  const _wSunDir = new THREE.Vector3();
  const setWeatherVisuals = (weather) => {
    const w = weather || {};
    const wet = THREE.MathUtils.clamp(Number(w.wetness) || 0, 0, 1);
    const rain = THREE.MathUtils.clamp(Number(w.rainIntensity) || 0, 0, 1);
    const tod = w.timeOfDay || 'day';
    const skyTint = w.skyColor || circuit.meta.skyColor;
    const fogTint = w.fogColor || circuit.meta.fogColor;
    _wHor.set(fogTint);
    _wMid.set(skyTint);
    _wZen.set(skyTint).lerp(new THREE.Color(tod === 'twilight' ? '#040814' : tod === 'storm' ? '#131d29' : '#0f2b68'), tod === 'sunset' ? 0.42 : 0.54);
    _wGlow.set(tod === 'sunset' ? '#ff9f43' : tod === 'twilight' ? '#f97316' : rain > 0.2 ? '#94a3b8' : '#ffd29d');
    const sunAz = tod === 'sunset' ? -0.45 : 0.65;
    const sunElev = tod === 'sunset' ? 0.24 : tod === 'twilight' ? 0.14 : 0.85;
    _wSunDir.set(Math.cos(sunAz), sunElev, Math.sin(sunAz)).normalize();
    const sArr = skyGeo.attributes.color.array;
    const pArr = skyGeo.attributes.position.array;
    for (let i = 0; i < skyPos.count; i++) {
      const len = Math.hypot(pArr[i * 3], pArr[i * 3 + 1], pArr[i * 3 + 2]) || 1;
      const vx = pArr[i * 3] / len, vy = pArr[i * 3 + 1] / len, vz = pArr[i * 3 + 2] / len;
      const yn = THREE.MathUtils.clamp(vy * 1.35, 0, 1);
      if (yn < 0.25) _wTmp.copy(_wHor).lerp(_wMid, yn / 0.25);
      else _wTmp.copy(_wMid).lerp(_wZen, (yn - 0.25) / 0.75);
      const sunAlign = Math.pow(Math.max(0, vx * _wSunDir.x + vy * _wSunDir.y + vz * _wSunDir.z), 8);
      _wTmp.lerp(_wGlow, sunAlign * (rain > 0.2 ? 0.14 : tod === 'sunset' ? 0.62 : 0.35));
      sArr[i * 3] = _wTmp.r;
      sArr[i * 3 + 1] = _wTmp.g;
      sArr[i * 3 + 2] = _wTmp.b;
    }
    skyGeo.attributes.color.needsUpdate = true;

    sunSprite.position.copy(_wSunDir).multiplyScalar(1450);
    sunSprite.material.color.set(tod === 'sunset' ? 0xff9b4a : tod === 'twilight' ? 0xfb7185 : 0xffdfaa);
    sunSprite.material.opacity = THREE.MathUtils.clamp((0.48 - rain * 0.42) * (tod === 'twilight' ? 0.45 : 1), 0.04, 0.65);

    cloudMat.color.set(rain > 0.2 ? 0x526071 : tod === 'sunset' ? 0xfdba74 : 0xf8fafc);
    cloudMat.opacity = THREE.MathUtils.clamp(0.22 + rain * 0.34 + (w.condition === 'overcast' ? 0.16 : 0), 0.16, 0.64);

    // Wet tarmac specular sheen & darker saturated wet rubber contrast
    roadMat.roughness = THREE.MathUtils.lerp(0.94, 0.20, wet);
    roadMat.metalness = THREE.MathUtils.lerp(0.06, 0.36, wet);
    roadMat.color.setScalar(THREE.MathUtils.lerp(1.0, 0.68, wet));
    pitRoadMat.roughness = THREE.MathUtils.lerp(0.88, 0.26, wet);
    pitRoadMat.color.setScalar(THREE.MathUtils.lerp(1.0, 0.72, wet));
    runoffMat.roughness = THREE.MathUtils.lerp(0.92, 0.34, wet);
    lampMat.emissiveIntensity = (tod === 'twilight' || tod === 'sunset' || rain > 0.3) ? 3.2 : 1.45;
  };
  void skyBaseCols;

  return {
    group,
    startLightMats,
    groundAt,
    roadMat,
    runoffMat,
    pitRoadMat,
    skyMesh,
    lampMat,
    pitStopLightMat,
    pitLaneArrowMat,
    setWeatherVisuals,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

// ============================================================================
// 3D F1 PIT GARAGE SHOWROOM (TURNTABLE, SOFTBOX RIG, TYRE RACKS & TELEMETRY WALL)
// ============================================================================
export function buildGarageScene(tex, isSoft = false) {
  const group = new THREE.Group();
  const geos = [];
  const mats = [];
  const texs = [];
  const tg = (g) => { geos.push(g); return g; };
  const tm = (m) => { mats.push(m); return m; };
  const tt = (t) => { texs.push(t); return t; };

  // Procedural Garage Floor Epoxy & Pit-Box Markings Texture
  const [gfC, gfX] = makeCanvas(512, 512);
  gfX.fillStyle = '#151922';
  gfX.fillRect(0, 0, 512, 512);
  gfX.strokeStyle = 'rgba(255,255,255,0.05)';
  gfX.lineWidth = 2;
  for (let p = 0; p <= 512; p += 64) {
    gfX.beginPath(); gfX.moveTo(p, 0); gfX.lineTo(p, 512); gfX.stroke();
    gfX.beginPath(); gfX.moveTo(0, p); gfX.lineTo(512, p); gfX.stroke();
  }
  gfX.strokeStyle = 'rgba(225, 6, 0, 0.45)';
  gfX.lineWidth = 6;
  gfX.strokeRect(18, 18, 476, 476);
  const gfTex = tt(new THREE.CanvasTexture(gfC));
  gfTex.colorSpace = THREE.SRGBColorSpace;
  gfTex.wrapS = THREE.RepeatWrapping;
  gfTex.wrapT = THREE.RepeatWrapping;
  gfTex.repeat.set(6, 6);

  // Illuminated Back Wall Sign ("APEX FORMULA GARAGE")
  const [signC, signX] = makeCanvas(1024, 160);
  signX.fillStyle = '#0B0F17';
  signX.fillRect(0, 0, 1024, 160);
  signX.fillStyle = '#E10600';
  signX.fillRect(0, 146, 1024, 14);
  signX.fillStyle = '#F8FAFC';
  signX.font = 'bold 64px sans-serif';
  signX.textAlign = 'center';
  signX.textBaseline = 'middle';
  signX.fillText('APEX  FORMULA  ·  TEAM  GARAGE', 512, 76);
  const signTex = tt(new THREE.CanvasTexture(signC));
  signTex.colorSpace = THREE.SRGBColorSpace;

  // Telemetry Wall Monitor Screen
  const [monC, monX] = makeCanvas(512, 256);
  monX.fillStyle = '#070B12';
  monX.fillRect(0, 0, 512, 256);
  monX.strokeStyle = '#1E293B';
  monX.lineWidth = 4;
  monX.strokeRect(8, 8, 496, 240);
  monX.fillStyle = '#38BDF8';
  monX.font = 'bold 20px monospace';
  monX.fillText('AERO CFD · VENTURI PRESSURE MAP', 26, 42);
  monX.strokeStyle = '#22C55E';
  monX.lineWidth = 3;
  monX.beginPath();
  for (let x = 28; x <= 480; x += 14) {
    const y = 135 + Math.sin(x * 0.04) * 32 + Math.cos(x * 0.09) * 18;
    if (x === 28) monX.moveTo(x, y); else monX.lineTo(x, y);
  }
  monX.stroke();
  monX.strokeStyle = '#EF4444';
  monX.beginPath();
  for (let x = 28; x <= 480; x += 14) {
    const y = 182 + Math.cos(x * 0.05) * 22;
    if (x === 28) monX.moveTo(x, y); else monX.lineTo(x, y);
  }
  monX.stroke();
  const monTex = tt(new THREE.CanvasTexture(monC));
  monTex.colorSpace = THREE.SRGBColorSpace;

  const floorMesh = new THREE.Mesh(
    tg(new THREE.PlaneGeometry(34, 34)),
    tm(new THREE.MeshStandardMaterial({ map: gfTex, roughness: 0.38, metalness: 0.22 }))
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Motorized Circular Turntable Plinth (Top surface flush at y = 0.088m)
  const plinthMat = tm(new THREE.MeshStandardMaterial({ color: 0x2a313d, metalness: 0.85, roughness: 0.24 }));
  const plinthMesh = new THREE.Mesh(tg(new THREE.CylinderGeometry(3.55, 3.72, 0.08, 48)), plinthMat);
  plinthMesh.position.y = 0.04;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  const deckMat = tm(new THREE.MeshStandardMaterial({ map: tex.carbon, color: 0x3b4250, metalness: 0.35, roughness: 0.32 }));
  const deckMesh = new THREE.Mesh(tg(new THREE.CylinderGeometry(3.26, 3.26, 0.016, 48)), deckMat);
  deckMesh.position.y = 0.08;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  const accentLedMat = tm(new THREE.MeshStandardMaterial({ color: 0xe10600, emissive: 0xe10600, emissiveIntensity: 1.55, roughness: 0.2 }));
  const ringLed = new THREE.Mesh(tg(new THREE.TorusGeometry(3.41, 0.024, 10, 64)), accentLedMat);
  ringLed.rotation.x = Math.PI / 2;
  ringLed.position.y = 0.085;
  group.add(ringLed);

  // Pit Bay Walls & Ribbed Carbon Pillars
  const wallMat = tm(new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.72, metalness: 0.22 }));
  const pillarMat = tm(new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.45, metalness: 0.55 }));
  const backWall = new THREE.Mesh(tg(new THREE.BoxGeometry(24, 7.6, 0.4)), wallMat);
  backWall.position.set(0, 3.8, -8.8);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(tg(new THREE.BoxGeometry(0.4, 7.6, 22)), wallMat);
  leftWall.position.set(-10.8, 3.8, 0.5);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(tg(new THREE.BoxGeometry(0.4, 7.6, 22)), wallMat);
  rightWall.position.set(10.8, 3.8, 0.5);
  rightWall.receiveShadow = true;
  const ceiling = new THREE.Mesh(tg(new THREE.PlaneGeometry(24, 24)), wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 7.4, 0.5);
  group.add(backWall, leftWall, rightWall, ceiling);

  for (let px = -9; px <= 9; px += 4.5) {
    const pil = new THREE.Mesh(tg(new THREE.BoxGeometry(0.45, 7.4, 0.45)), pillarMat);
    pil.position.set(px, 3.7, -8.45);
    group.add(pil);
    const strip = new THREE.Mesh(tg(new THREE.BoxGeometry(0.08, 5.2, 0.08)), accentLedMat);
    strip.position.set(px, 3.4, -8.2);
    group.add(strip);
  }

  // Garage Header Sign & Telemetry Display Screens
  const signMesh = new THREE.Mesh(
    tg(new THREE.PlaneGeometry(9.6, 1.5)),
    tm(new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.35 }))
  );
  signMesh.position.set(0, 5.3, -8.45);
  group.add(signMesh);

  const monMat = tm(new THREE.MeshStandardMaterial({ map: monTex, emissiveMap: monTex, emissive: 0xffffff, emissiveIntensity: 0.65, roughness: 0.25 }));
  for (const sx of [-5.2, 5.2]) {
    const scr = new THREE.Mesh(tg(new THREE.PlaneGeometry(3.4, 1.7)), monMat);
    scr.position.set(sx, 2.7, -8.45);
    group.add(scr);
  }

  // Team Pit Tool Chests & Stacked Pirelli Tyre Racks on Left/Right Pit Bays
  const cabMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e242f, metalness: 0.7, roughness: 0.34 }));
  const rackMat = tm(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28 }));
  const tyreGeo = tg(new THREE.TorusGeometry(0.28, 0.11, 10, 20));
  const tyreMat = tm(new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.85 }));
  for (const side of [-1, 1]) {
    const cab = new THREE.Mesh(tg(new THREE.BoxGeometry(1.1, 1.35, 3.4)), cabMat);
    cab.position.set(side * 9.5, 0.675, -4.5);
    cab.castShadow = true;
    const rackFrame = new THREE.Mesh(tg(new THREE.BoxGeometry(0.85, 2.6, 4.6)), rackMat);
    rackFrame.position.set(side * 9.7, 1.3, 1.2);
    group.add(cab, rackFrame);
    for (let row = 0; row < 2; row++) {
      for (let t = 0; t < 6; t++) {
        const ty = new THREE.Mesh(tyreGeo, tyreMat);
        ty.rotation.y = Math.PI / 2;
        ty.position.set(side * 9.55, 0.82 + row * 1.15, -0.6 + t * 0.72);
        group.add(ty);
      }
    }
  }

  // Overhead Softbox LED Light Rig Banks
  const trussMat = tm(new THREE.MeshStandardMaterial({ color: 0x161b24, metalness: 0.8, roughness: 0.3 }));
  const softDiffuserMat = tm(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 1.55 }));
  for (const zBank of [-2.4, 0, 2.4]) {
    const housing = new THREE.Mesh(tg(new THREE.BoxGeometry(6.8, 0.22, 0.95)), trussMat);
    housing.position.set(0, 5.55, zBank);
    const diffuser = new THREE.Mesh(tg(new THREE.PlaneGeometry(6.4, 0.72)), softDiffuserMat);
    diffuser.rotation.x = Math.PI / 2;
    diffuser.position.set(0, 5.42, zBank);
    group.add(housing, diffuser);
  }

  return {
    group,
    setAccentColor: (hex) => {
      accentLedMat.color.set(hex || '#E10600');
      accentLedMat.emissive.set(hex || '#E10600');
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

// ============================================================================
// SCENE LIGHTING RIG, CAR-TRACKING SHADOWS & SELECTIVE BLOOM COMPOSER
// ============================================================================
const _sunOff = new THREE.Vector3(140, 190, 95);

export function setupSceneLighting(scene, renderer, isSoft = false) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.90;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xaad0f5, 0x384a2f, 0.70);
  const sun = new THREE.DirectionalLight(0xfff0d4, 1.95);
  sun.position.copy(_sunOff);
  if (!isSoft) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 420;
    const d = 46;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
  }
  scene.add(sun.target);

  const rim = new THREE.DirectionalLight(0xb8d4f0, 0.38);
  rim.position.set(-130, 85, -110);
  scene.add(hemi, sun, rim);

  let _curSunOff = _sunOff.clone();
  return {
    applyCircuitLighting: (meta, weather = null) => {
      const w = weather || {};
      const skyTint = w.skyColor || meta.skyColor;
      const fogTint = w.fogColor || meta.fogColor;
      const fogMult = Math.max(0.7, Number(w.fogDensityMult) || 1);
      const wet = THREE.MathUtils.clamp(Number(w.wetness) || 0, 0, 1);
      const rain = THREE.MathUtils.clamp(Number(w.rainIntensity) || 0, 0, 1);
      const tod = w.timeOfDay || 'day';

      scene.background = new THREE.Color(skyTint);
      scene.fog = new THREE.FogExp2(fogTint, 0.00105 * fogMult);
      hemi.color.setHex(tod === 'sunset' ? 0xfdba74 : tod === 'twilight' ? 0x64748b : rain > 0.3 ? 0x94a3b8 : 0xaad0f5);
      hemi.groundColor.setHex(tod === 'twilight' ? 0x1e293b : 0x384a2f);
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 420;
      const d = 46;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.camera.updateProjectionMatrix();

      if (tod === 'sunset') {
        _curSunOff.set(170, 82, -95);
        sun.color.setHex(0xffa95c);
        sun.intensity = 2.05 * (1 - rain * 0.42);
        hemi.intensity = 0.64;
        rim.color.setHex(0x818cf8);
        rim.intensity = 0.46;
      } else if (tod === 'twilight') {
        _curSunOff.set(-140, 58, 120);
        sun.color.setHex(0x93c5fd);
        sun.intensity = 1.05 * (1 - rain * 0.25);
        hemi.intensity = 0.72;
        rim.color.setHex(0x38bdf8);
        rim.intensity = 0.56;
      } else {
        _curSunOff.copy(_sunOff);
        rim.position.set(-130, 85, -110);
        rim.color.setHex(rain > 0.25 ? 0x94a3b8 : 0xb8d4f0);
        rim.intensity = rain > 0.25 ? 0.50 : 0.38;
        if (meta.id === 'spa') {
          sun.color.setHex(0xf1f6ff);
          sun.intensity = 1.75;
          hemi.intensity = 0.75;
        } else if (meta.id === 'suzuka') {
          sun.color.setHex(0xffe7cb);
          sun.intensity = 2.00;
          hemi.intensity = 0.68;
        } else if (meta.id === 'silverstone') {
          sun.color.setHex(0xf3f7ff);
          sun.intensity = 1.82;
          hemi.intensity = 0.74;
        } else if (meta.id === 'monaco') {
          sun.color.setHex(0xfff4df);
          sun.intensity = 2.05;
          hemi.intensity = 0.72;
        } else if (meta.id === 'interlagos') {
          sun.color.setHex(0xffe8c2);
          sun.intensity = 2.02;
          hemi.intensity = 0.70;
        } else {
          sun.color.setHex(0xfff0d4);
          sun.intensity = 1.95;
          hemi.intensity = 0.70;
        }
        if (rain > 0.05) {
          sun.intensity *= (1 - rain * 0.52);
          hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, 0.84, rain);
          sun.color.lerp(new THREE.Color(0xcbd5e1), rain * 0.65);
        }
      }
      scene.environmentIntensity = THREE.MathUtils.clamp(0.62 + wet * 0.34 - rain * 0.14, 0.45, 0.95);
    },
    applyGarageLighting: () => {
      _curSunOff.copy(_sunOff);
      scene.background = new THREE.Color('#090d14');
      scene.fog = new THREE.FogExp2('#090d14', 0.015);
      hemi.color.setHex(0xdbeafe);
      hemi.groundColor.setHex(0x1e2430);
      hemi.intensity = 1.15;
      sun.color.setHex(0xfff8ee);
      sun.intensity = 2.05;
      sun.target.position.set(0, 0.4, 0);
      sun.position.set(5.5, 9.5, 6.2);
      if (!isSoft) {
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 32;
        sun.shadow.camera.left = -7;
        sun.shadow.camera.right = 7;
        sun.shadow.camera.top = 7;
        sun.shadow.camera.bottom = -7;
        sun.shadow.camera.updateProjectionMatrix();
      }
      rim.position.set(-4.5, 4.2, -5.2);
      rim.color.setHex(0xd8ecff);
      rim.intensity = 1.05;
    },
    updateSunTarget: (targetPos) => {
      sun.target.position.copy(targetPos);
      sun.position.copy(targetPos).add(_curSunOff);
    },
    dispose: () => {
      envTex.dispose();
    },
  };
}

const ImpactInkShader = {
  uniforms: {
    tDiffuse: { value: null },
    uStrength: { value: 0 },
    uInvert: { value: 0 },
    uProgress: { value: 0 },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uAspect: { value: 1.777 },
    uSeed: { value: 1.0 },
    uRayDensity: { value: 42.0 },
    uResolution: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uInkDark: { value: new THREE.Color(0x050608) },
    uInkLight: { value: new THREE.Color(0xfafafa) },
    uInkAccent: { value: new THREE.Color(0xffffff) },
    uBoostMode: { value: 0.0 },
    uVibrance: { value: 1.0 },
    uSquiggle: { value: 0.0 },
    uArtMode: { value: 0.0 },
    uDriftDir: { value: 1.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uInvert;
    uniform float uProgress;
    uniform vec2 uCenter;
    uniform float uAspect;
    uniform float uSeed;
    uniform float uRayDensity;
    uniform vec2 uResolution;
    uniform vec3 uInkDark;
    uniform vec3 uInkLight;
    uniform vec3 uInkAccent;
    uniform float uBoostMode;
    uniform float uVibrance;
    uniform float uSquiggle;
    uniform float uArtMode;
    uniform float uDriftDir;
    varying vec2 vUv;

    float hash11(float p) {
      p = fract(p * 0.1031);
      p *= p + 33.33;
      p *= p + p;
      return fract(p);
    }

    float hash21(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float luma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec4 orig = texture2D(tDiffuse, vUv);
      if (uStrength <= 0.001) {
        gl_FragColor = orig;
        return;
      }

      bool isFatal = uArtMode > 0.5 && uArtMode < 1.5;
      bool isErsMode = uArtMode > 1.5 && uArtMode < 2.5;
      bool isDriftMode = uArtMode > 2.5 && uArtMode < 3.5;
      bool isClashMode = uArtMode > 3.5 && uArtMode < 4.5;
      bool isLandMode = uArtMode > 4.5 && uArtMode < 5.5;
      bool isDriftSlideMode = uArtMode > 5.5 && uArtMode < 6.5;
      bool isCataclysmMode = uArtMode > 6.5 && uArtMode < 7.5;
      bool isOverclockMode = uArtMode > 7.5 && uArtMode < 8.5;
      bool isChronoMode = uArtMode > 8.5 && uArtMode < 9.5;
      bool isShockwaveMode = uArtMode > 9.5 && uArtMode < 10.5;
      bool isWarpMode = uArtMode > 10.5 && uArtMode < 11.5;
      bool isVortexMode = uArtMode > 11.5;
      bool isAbilityFx = uArtMode > 6.5;

      float squiggleAmt = isFatal ? max(0.0, uSquiggle) : 0.0;
      float frameStep = floor(uProgress * 15.0 + hash11(uSeed * 1.7 + floor(uProgress * 22.0)) * 0.85);
      vec2 centerJitter = vec2(
        hash11(uSeed * 3.1 + frameStep * 1.3) - 0.5,
        hash11(uSeed * 7.3 + frameStep * 2.1) - 0.5
      ) * (0.045 * squiggleAmt * uStrength);

      vec2 diff = vUv - (uCenter + centerJitter);
      vec2 scaled = vec2(diff.x * uAspect, diff.y);
      float dist = length(scaled);
      vec2 dir = dist > 0.0001 ? scaled / dist : vec2(1.0, 0.0);
      vec2 uvDir = vec2(dir.x / max(uAspect, 0.01), dir.y);
      float angRaw = atan(scaled.y, scaled.x);

      // Mode-specific distortion & shockwaves
      vec2 sampleOffset = vec2(0.0);
      float ringWave = 0.0;
      if (isFatal) {
        float nRing = noise2(vec2(angRaw * 4.5 + uSeed, frameStep * 0.75 + uProgress * 6.0));
        float ringWobble = (
          sin(angRaw * 7.0 + uSeed * 4.3 + frameStep * 1.9) * 0.055 +
          sin(angRaw * 19.0 - uSeed * 2.7 - frameStep * 3.1) * 0.032 +
          (nRing - 0.5) * 0.16
        ) * squiggleAmt;
        float ringRadius = mix(0.05, 1.38, pow(uProgress, 0.66)) + ringWobble;
        float ringDist = dist - ringRadius;
        ringWave = exp(-(ringDist * ringDist) / 0.0052);
        float wA = noise2(vUv * vec2(18.0, 14.0) + vec2(frameStep * 1.7, uSeed * 2.9)) - 0.5;
        float wB = noise2(vUv * vec2(34.0, 29.0) + vec2(uSeed * 4.1, frameStep * 2.3)) - 0.5;
        sampleOffset = vec2(
          sin(vUv.y * 42.0 + frameStep * 3.2 + uSeed * 5.0) * 0.007 + wA * 0.022,
          cos(vUv.x * 38.0 - frameStep * 2.7 + uSeed * 3.7) * 0.007 + wB * 0.022
        ) * squiggleAmt * uStrength - uvDir * (ringWave * 0.024 * uStrength);
      } else if (isLandMode) {
        float ellipseDist = length(vec2(scaled.x * 0.72, scaled.y * 1.65));
        float ringRadius = mix(0.08, 1.35, pow(uProgress, 0.58));
        float ringDist = ellipseDist - ringRadius;
        ringWave = exp(-(ringDist * ringDist) / 0.0042);
        float quakeY = sin(uProgress * 68.0) * (1.0 - uProgress) * 0.018 * uStrength;
        sampleOffset = vec2(0.0, quakeY) - vec2(0.0, dir.y * ringWave * 0.028 * uStrength);
      } else if (isClashMode) {
        float slashD1 = abs(scaled.x * 0.707 + scaled.y * 0.707);
        float slashD2 = abs(scaled.x * 0.707 - scaled.y * 0.707);
        float slashBand = max(exp(-(slashD1 * slashD1) / 0.0032), exp(-(slashD2 * slashD2) / 0.0032));
        float shearSign = step(0.0, scaled.x * 0.707 + scaled.y * 0.707) * 2.0 - 1.0;
        sampleOffset = vec2(0.707, -0.707) * shearSign * (slashBand * 0.026 * (1.0 - uProgress * 0.65) * uStrength);
        ringWave = slashBand * (1.0 - uProgress * 0.60);
      } else if (isCataclysmMode) {
        float cRadius = mix(0.06, 1.42, pow(uProgress, 0.54));
        float cDist = dist - cRadius;
        ringWave = exp(-(cDist * cDist) / 0.0045);
        sampleOffset = -uvDir * (ringWave * 0.028 * uStrength);
      } else if (isOverclockMode) {
        float heatWave = sin(vUv.y * 56.0 - uProgress * 34.0 + uSeed) * smoothstep(0.28, 0.92, dist);
        float cRadius = mix(0.10, 1.25, uProgress);
        ringWave = exp(-pow(dist - cRadius, 2.0) / 0.0065) * 0.85;
        sampleOffset = vec2(heatWave * 0.009 * uStrength, -abs(heatWave) * 0.004 * uStrength);
      } else if (isChronoMode) {
        float ripple = sin(dist * 26.0 - uProgress * 16.0) * exp(-abs(dist - 0.58) * 3.2);
        ringWave = max(0.0, ripple) * 0.9;
        sampleOffset = -uvDir * (ripple * 0.016 * (1.0 - uProgress * 0.5) * uStrength);
      } else if (isShockwaveMode) {
        float d1 = dist - mix(0.05, 1.38, pow(uProgress, 0.50));
        float d2 = dist - mix(0.02, 1.15, pow(max(0.0, uProgress - 0.14), 0.55));
        ringWave = max(exp(-(d1 * d1) / 0.0048), exp(-(d2 * d2) / 0.0042) * 0.85);
        float scanLine = step(0.84, hash11(floor(vUv.y * 72.0) + floor(uProgress * 28.0) * 1.3 + uSeed));
        float glitchX = (hash11(floor(vUv.y * 72.0) + uSeed * 4.1) - 0.5) * 0.042 * scanLine * (1.0 - uProgress);
        sampleOffset = vec2(glitchX, 0.0) - uvDir * (ringWave * 0.022 * uStrength);
      } else if (isWarpMode) {
        float edgeZone = smoothstep(0.32, 0.95, dist);
        sampleOffset = vec2(dir.x / max(uAspect, 0.5), 0.0) * (0.014 * edgeZone * (1.0 - uProgress * 0.5) * uStrength);
      } else if (isVortexMode) {
        vec2 tang = vec2(-dir.y / max(uAspect, 0.01), dir.x);
        float swirlZone = smoothstep(0.22, 0.92, dist) * (1.0 - uProgress * 0.45);
        float horizonRing = dist - mix(0.95, 0.28, pow(uProgress, 0.72));
        ringWave = exp(-(horizonRing * horizonRing) / 0.0068);
        sampleOffset = tang * (0.032 * swirlZone * uStrength) + uvDir * (0.016 * swirlZone * uStrength);
      } else if (!isErsMode && !isDriftMode && !isDriftSlideMode) {
        // Mode 0: Heavy Barrier Crash (faceted glass shatter distortion)
        float facetAng = floor((angRaw / 6.2831853 + 0.5) * 14.0);
        float facetRnd = hash11(facetAng + uSeed * 9.3);
        sampleOffset = uvDir * ((facetRnd - 0.5) * 0.020 * (1.0 - uProgress * 0.55) * uStrength);
        float ringRadius = mix(0.06, 1.25, pow(uProgress, 0.64));
        float ringDist = dist - ringRadius;
        ringWave = exp(-(ringDist * ringDist) / 0.0030) * 0.80;
      }

      vec2 sampleUv = clamp(vUv + sampleOffset, vec2(0.001), vec2(0.999));
      float caShift = (isWarpMode ? 0.012 : (0.0048 + ringWave * 0.011 + squiggleAmt * 0.0045)) * uStrength;
      vec2 uvR = clamp(sampleUv + uvDir * caShift, vec2(0.001), vec2(0.999));
      vec2 uvB = clamp(sampleUv - uvDir * caShift, vec2(0.001), vec2(0.999));

      // Boost, Drift Slide & Per-Ability Modes (keep center driving lane crystal-clear!)
      if (uBoostMode > 0.5 || isErsMode || isDriftMode || isDriftSlideMode || isAbilityFx) {
        vec3 baseCol = texture2D(tDiffuse, sampleUv).rgb;
        float edgeStart = isWarpMode ? 0.22 : isChronoMode ? 0.30 : isVortexMode ? 0.26 : isDriftSlideMode ? 0.34 : isCataclysmMode ? 0.25 : 0.28;
        float edgeMask = smoothstep(edgeStart, 0.94, dist);
        vec3 blurCol;
        if (isDriftSlideMode) {
          vec2 slideVec = vec2(-uDriftDir * 0.024 / max(uAspect, 0.5), 0.004) * edgeMask * uStrength;
          vec2 tap1 = clamp(vUv + slideVec * 0.45, vec2(0.001), vec2(0.999));
          vec2 tap2 = clamp(vUv + slideVec * 0.90, vec2(0.001), vec2(0.999));
          vec2 tap3 = clamp(vUv + slideVec * 1.40, vec2(0.001), vec2(0.999));
          blurCol = (baseCol + texture2D(tDiffuse, tap1).rgb + texture2D(tDiffuse, tap2).rgb + texture2D(tDiffuse, tap3).rgb) * 0.25;
        } else if (isDriftMode || isVortexMode) {
          vec2 tang = vec2(-dir.y / max(uAspect, 0.01), dir.x);
          float swirlMix = isVortexMode ? 1.85 : 1.0;
          vec2 tap1 = clamp(sampleUv - (uvDir * 0.010 - tang * 0.014 * swirlMix) * dist * uStrength, vec2(0.001), vec2(0.999));
          vec2 tap2 = clamp(sampleUv - (uvDir * 0.020 - tang * 0.028 * swirlMix) * dist * uStrength, vec2(0.001), vec2(0.999));
          vec2 tap3 = clamp(sampleUv - (uvDir * 0.032 - tang * 0.042 * swirlMix) * dist * uStrength, vec2(0.001), vec2(0.999));
          blurCol = (baseCol + texture2D(tDiffuse, tap1).rgb + texture2D(tDiffuse, tap2).rgb + texture2D(tDiffuse, tap3).rgb) * 0.25;
        } else {
          float stretch = isWarpMode ? 2.15 : isCataclysmMode ? 1.45 : isOverclockMode ? 1.32 : isShockwaveMode ? 0.85 : isChronoMode ? 0.55 : 1.08;
          vec2 tap1 = clamp(sampleUv - uvDir * (0.012 * stretch * dist * uStrength), vec2(0.001), vec2(0.999));
          vec2 tap2 = clamp(sampleUv - uvDir * (0.024 * stretch * dist * uStrength), vec2(0.001), vec2(0.999));
          vec2 tap3 = clamp(sampleUv - uvDir * (0.038 * stretch * dist * uStrength), vec2(0.001), vec2(0.999));
          blurCol = (baseCol + texture2D(tDiffuse, tap1).rgb + texture2D(tDiffuse, tap2).rgb + texture2D(tDiffuse, tap3).rgb) * 0.25;
        }
        vec3 caCol = vec3(texture2D(tDiffuse, uvR).r, blurCol.g, texture2D(tDiffuse, uvB).b);
        vec3 boostScene = mix(baseCol, caCol, clamp(uStrength * (0.30 + edgeMask * 0.70), 0.0, 1.0));

        if (isChronoMode) {
          float grayL = luma(boostScene);
          boostScene = mix(boostScene, vec3(grayL) * vec3(0.92, 0.84, 1.18), edgeMask * 0.52 * uStrength);
        }

        // Anime perimeter radial speed-line rays (outer frame only)
        float rayNoise = hash11(floor((angRaw + 3.14159) * uRayDensity * 0.5) + uSeed * 3.7);
        float rayTooth = pow(max(0.0, sin(angRaw * uRayDensity + uSeed * 5.0 + uProgress * 6.0) * 0.5 + 0.5), 12.0);
        float speedRays = rayTooth * (0.55 + 0.45 * rayNoise) * smoothstep(0.36, 0.90, dist);
        float rayScale = isCataclysmMode ? 0.62 : isWarpMode ? 0.52 : isOverclockMode ? 0.48 : isChronoMode ? 0.18 : isShockwaveMode ? 0.34 : isVortexMode ? 0.28 : isDriftSlideMode ? 0.16 : 0.30;
        float rayAlpha = speedRays * rayScale * uStrength;

        // Crisp high-contrast flash spike (customized invert per ability)
        float invPeak = clamp(uInvert, 0.0, 1.0);
        if (invPeak > 0.01) {
          float lumB = luma(boostScene);
          float monoInk = step(0.42, lumB);
          vec3 negCol = mix(uInkDark, uInkLight, 1.0 - monoInk);
          boostScene = mix(boostScene, negCol, invPeak * (isChronoMode ? (0.32 + edgeMask * 0.62) : (0.45 + edgeMask * 0.45)));
        }

        vec3 edgeTintMul = isCataclysmMode ? vec3(1.28, 0.78, 0.72)
          : isOverclockMode ? vec3(1.36, 0.72, 0.56)
          : isChronoMode ? vec3(0.86, 0.72, 1.34)
          : isShockwaveMode ? vec3(1.34, 0.94, 0.62)
          : isWarpMode ? vec3(0.68, 1.18, 1.38)
          : isVortexMode ? vec3(0.82, 0.64, 1.32)
          : isDriftSlideMode ? vec3(1.06, 1.08, 1.14)
          : isDriftMode ? vec3(1.20, 0.92, 0.72)
          : vec3(1.18, 0.84, 0.84);
        float tintStr = isAbilityFx ? 0.58 : isDriftSlideMode ? 0.34 : 0.52;
        boostScene = mix(boostScene, boostScene * edgeTintMul, edgeMask * tintStr * uStrength);
        vec3 rimTint = mix(uInkLight, uInkAccent, edgeMask);
        float overlayAlpha = clamp(edgeMask * (isCataclysmMode ? 0.42 : isAbilityFx ? 0.38 : isDriftSlideMode ? 0.25 : 0.36) * uStrength + ringWave * (isAbilityFx ? 0.36 : 0.0), 0.0, 0.78);
        vec3 outBoost = mix(boostScene, rimTint, overlayAlpha);
        outBoost = mix(outBoost, uInkAccent, clamp(rayAlpha, 0.0, 0.72));
        gl_FragColor = vec4(outBoost, orig.a);
        return;
      }

      // Non-boost ink modes (0 = Crash Halftone, 1 = Fatal Wipeout, 4 = Car Clash, 5 = Ground Slam)
      float lumC = luma(texture2D(tDiffuse, sampleUv).rgb);
      float lumR = luma(vec3(texture2D(tDiffuse, uvR).r, lumC, texture2D(tDiffuse, uvB).b));

      vec2 px = uResolution * (1.7 + squiggleAmt * 0.48);
      float lTL = luma(texture2D(tDiffuse, clamp(sampleUv + vec2(-px.x,  px.y), 0.001, 0.999)).rgb);
      float lTC = luma(texture2D(tDiffuse, clamp(sampleUv + vec2(  0.0,  px.y), 0.001, 0.999)).rgb);
      float lTR = luma(texture2D(tDiffuse, clamp(sampleUv + vec2( px.x,  px.y), 0.001, 0.999)).rgb);
      float lML = luma(texture2D(tDiffuse, clamp(sampleUv + vec2(-px.x,   0.0), 0.001, 0.999)).rgb);
      float lMR = luma(texture2D(tDiffuse, clamp(sampleUv + vec2( px.x,   0.0), 0.001, 0.999)).rgb);
      float lBL = luma(texture2D(tDiffuse, clamp(sampleUv + vec2(-px.x, -px.y), 0.001, 0.999)).rgb);
      float lBC = luma(texture2D(tDiffuse, clamp(sampleUv + vec2(  0.0, -px.y), 0.001, 0.999)).rgb);
      float lBR = luma(texture2D(tDiffuse, clamp(sampleUv + vec2( px.x, -px.y), 0.001, 0.999)).rgb);

      float gx = -lTL - 2.0 * lML - lBL + lTR + 2.0 * lMR + lBR;
      float gy = -lTL - 2.0 * lTC - lTR + lBL + 2.0 * lBC + lBR;
      float edge = clamp(sqrt(gx * gx + gy * gy) * 2.25, 0.0, 1.0);

      float shaded = lumR - edge * 0.48;
      float bw = smoothstep(0.22, 0.54, shaded);
      bw = mix(bw, step(0.42, shaded), 0.66);
      bw = clamp(bw - edge * 0.40, 0.0, 1.0);

      // Mode 0: Authentic Manga Ben-Day Halftone Screentone in midtones
      if (!isFatal && !isClashMode && !isLandMode) {
        vec2 pixPos = vUv / max(uResolution, vec2(0.0005));
        vec2 rotPos = vec2(pixPos.x * 0.707 - pixPos.y * 0.707, pixPos.x * 0.707 + pixPos.y * 0.707);
        vec2 cell = fract(rotPos * 0.14) - 0.5;
        float dotDist = length(cell);
        float halftone = step(dotDist, (1.0 - shaded) * 0.56);
        float midMask = smoothstep(0.14, 0.34, shaded) * (1.0 - smoothstep(0.56, 0.80, shaded));
        bw = mix(bw, 1.0 - halftone, midMask * 0.78);
      }

      // Mode 1: Fatal Wipeout ink splatter & jagged fracture energy + manga speed lines
      float shockMask = 0.0;
      if (isFatal) {
        float inkSplat = smoothstep(0.70, 0.89, noise2(scaled * 13.0 + vec2(uSeed * 5.3, frameStep * 2.1))) * smoothstep(0.16, 0.76, dist);
        shockMask = clamp(max(ringWave * 0.78, inkSplat * 0.74), 0.0, 0.90);
      } else if (isLandMode) {
        shockMask = clamp(ringWave * 0.72 * (1.0 - uProgress * 0.42), 0.0, 0.78);
      } else if (isClashMode) {
        shockMask = clamp(ringWave * 0.82, 0.0, 0.86);
      }

      float outerRay = pow(max(0.0, sin(angRaw * uRayDensity + uSeed * 3.1) * 0.5 + 0.5), 14.0) * smoothstep(0.40, 0.92, dist);
      float invertMask = clamp(uInvert, 0.0, 1.0);
      bw = mix(bw, 1.0 - bw, invertMask);
      bw = mix(bw, mix(1.0, 0.05, invertMask), shockMask);

      vec3 inkRgb = mix(uInkDark, uInkLight, bw);
      float accentMix = clamp((shockMask * 0.74 + outerRay * 0.42 + edge * (isClashMode ? 0.48 : isLandMode ? 0.35 : 0.15)) * (1.0 - invertMask * 0.50), 0.0, 0.90);
      inkRgb = mix(inkRgb, uInkAccent, accentMix);
      float vibExtra = max(0.0, uVibrance - 1.0);
      inkRgb += uInkLight * edge * (0.62 * vibExtra);
      inkRgb = clamp(inkRgb * mix(1.0, uVibrance, 0.45), 0.0, 1.0);
      vec3 finalRgb = mix(orig.rgb, inkRgb, clamp(uStrength, 0.0, 1.0));
      gl_FragColor = vec4(finalRgb, orig.a);
    }
  `,
};

export function createPostPipeline(renderer, scene, camera, isSoft) {
  if (isSoft) {
    return {
      isSoft: true,
      render: () => renderer.render(scene, camera),
      setSize: (w, h) => renderer.setSize(w, h),
      setImpactState: () => {},
      dispose: () => {},
    };
  }
  const w = Math.max(1, renderer.domElement.clientWidth || window.innerWidth);
  const h = Math.max(1, renderer.domElement.clientHeight || window.innerHeight);
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.16, 0.30, 1.45);
  const outputPass = new OutputPass();
  const impactPass = new ShaderPass(ImpactInkShader);
  impactPass.enabled = false;
  impactPass.uniforms.uAspect.value = w / Math.max(1, h);
  impactPass.uniforms.uResolution.value.set(1 / w, 1 / h);

  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);
  composer.addPass(impactPass);

  return {
    isSoft: false,
    render: () => composer.render(),
    setSize: (nw, nh) => {
      const sw = Math.max(1, nw);
      const sh = Math.max(1, nh);
      renderer.setSize(sw, sh);
      composer.setSize(sw, sh);
      bloomPass.resolution.set(sw, sh);
      impactPass.uniforms.uAspect.value = sw / sh;
      impactPass.uniforms.uResolution.value.set(1 / sw, 1 / sh);
    },
    setImpactState: ({ strength = 0, invert = 0, progress = 0, centerX = 0.5, centerY = 0.5, rayDensity = 42, seed = 1, darkHex = 0x050608, lightHex = 0xfafafa, accentHex = 0xffffff, boostMode = false, vibrance = 1.0, squiggle = 0.0, artMode = 0, driftDir = 1.0 } = {}) => {
      const s = Math.max(0, Math.min(1, strength));
      impactPass.enabled = s > 0.001;
      if (!impactPass.enabled) return;
      impactPass.uniforms.uStrength.value = s;
      impactPass.uniforms.uInvert.value = Math.max(0, Math.min(1, invert));
      impactPass.uniforms.uProgress.value = Math.max(0, Math.min(1, progress));
      impactPass.uniforms.uCenter.value.set(centerX, centerY);
      impactPass.uniforms.uRayDensity.value = rayDensity;
      impactPass.uniforms.uSeed.value = seed;
      impactPass.uniforms.uInkDark.value.setHex(darkHex);
      impactPass.uniforms.uInkLight.value.setHex(lightHex);
      impactPass.uniforms.uInkAccent.value.setHex(accentHex);
      impactPass.uniforms.uBoostMode.value = boostMode ? 1.0 : 0.0;
      impactPass.uniforms.uVibrance.value = vibrance;
      impactPass.uniforms.uSquiggle.value = squiggle;
      impactPass.uniforms.uArtMode.value = artMode;
      impactPass.uniforms.uDriftDir.value = driftDir || 1.0;
    },
    dispose: () => {
      bloomPass.dispose();
      impactPass.dispose();
      composer.dispose();
    },
  };
}

// ============================================================================
// POOLED MOTORSPORT PARTICLES (SPARKS, SMOKE, HIGH-SPEED WIND STREAKS)
// ============================================================================
export function createVisualFx(scene, tex) {
  const MAX_SPARKS = 960;
  const sparkGeo = new THREE.BufferGeometry();
  const quadVerts = MAX_SPARKS * 4;
  const sparkHeadAttrData = new Float32Array(quadVerts * 3);
  const sparkTailAttrData = new Float32Array(quadVerts * 3);
  const sparkCornerData = new Float32Array(quadVerts * 2);
  const sparkWidthData = new Float32Array(quadVerts);
  const sparkColorData = new Float32Array(quadVerts * 4);
  const sparkIndices = new Uint16Array(MAX_SPARKS * 6);

  for (let i = 0; i < MAX_SPARKS; i++) {
    const v = i * 4;
    sparkCornerData[v * 2] = -1; sparkCornerData[v * 2 + 1] = 0;
    sparkCornerData[(v + 1) * 2] = 1; sparkCornerData[(v + 1) * 2 + 1] = 0;
    sparkCornerData[(v + 2) * 2] = 1; sparkCornerData[(v + 2) * 2 + 1] = 1;
    sparkCornerData[(v + 3) * 2] = -1; sparkCornerData[(v + 3) * 2 + 1] = 1;
    for (let k = 0; k < 4; k++) {
      sparkHeadAttrData[(v + k) * 3 + 1] = -9999;
      sparkTailAttrData[(v + k) * 3 + 1] = -9999;
    }
    const idx = i * 6;
    sparkIndices[idx] = v;
    sparkIndices[idx + 1] = v + 1;
    sparkIndices[idx + 2] = v + 2;
    sparkIndices[idx + 3] = v;
    sparkIndices[idx + 4] = v + 2;
    sparkIndices[idx + 5] = v + 3;
  }

  const sparkHeadAttr = new THREE.BufferAttribute(sparkHeadAttrData, 3);
  sparkHeadAttr.setUsage(THREE.DynamicDrawUsage);
  const sparkTailAttr = new THREE.BufferAttribute(sparkTailAttrData, 3);
  sparkTailAttr.setUsage(THREE.DynamicDrawUsage);
  const sparkCornerAttr = new THREE.BufferAttribute(sparkCornerData, 2);
  const sparkWidthAttr = new THREE.BufferAttribute(sparkWidthData, 1);
  sparkWidthAttr.setUsage(THREE.DynamicDrawUsage);
  const sparkColorAttr = new THREE.BufferAttribute(sparkColorData, 4);
  sparkColorAttr.setUsage(THREE.DynamicDrawUsage);

  sparkGeo.setAttribute('position', sparkHeadAttr);
  sparkGeo.setAttribute('aTail', sparkTailAttr);
  sparkGeo.setAttribute('aCorner', sparkCornerAttr);
  sparkGeo.setAttribute('aWidth', sparkWidthAttr);
  sparkGeo.setAttribute('aColor', sparkColorAttr);
  sparkGeo.setIndex(new THREE.BufferAttribute(sparkIndices, 1));

  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec3 aTail;
      attribute vec2 aCorner;
      attribute float aWidth;
      attribute vec4 aColor;
      varying vec2 vUv;
      varying vec4 vColor;

      void main() {
        vUv = aCorner;
        vColor = aColor;
        vec4 mvHead = modelViewMatrix * vec4(position, 1.0);
        vec4 mvTail = modelViewMatrix * vec4(aTail, 1.0);
        vec2 seg2 = mvHead.xy - mvTail.xy;
        float segLen = length(seg2);
        vec2 dir2 = segLen > 0.0005 ? (seg2 / segLen) : vec2(0.0, 1.0);
        vec2 perp2 = vec2(-dir2.y, dir2.x);

        vec3 pView = mix(mvTail.xyz, mvHead.xyz, aCorner.y);
        float minLen = aWidth * 3.8;
        if (segLen < minLen) {
          float pad = (minLen - segLen) * 0.5;
          pView.xy += dir2 * ((aCorner.y - 0.5) * 2.0 * pad);
        }
        float tipTaper = mix(0.20, 1.0, smoothstep(0.0, 0.35, aCorner.y)) * (1.0 - smoothstep(0.84, 1.0, aCorner.y * 0.96));
        pView.xy += perp2 * (aCorner.x * aWidth * max(0.16, tipTaper));
        gl_Position = projectionMatrix * vec4(pView, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      varying vec4 vColor;

      void main() {
        float across = max(0.0, 1.0 - abs(vUv.x));
        float body = smoothstep(0.0, 0.62, across);
        float core = pow(across, 2.2);
        float along = pow(clamp(vUv.y, 0.0, 1.0), 0.36) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
        float hotCore = pow(across, 2.8) * smoothstep(0.28, 0.88, vUv.y) * (1.0 - smoothstep(0.90, 1.0, vUv.y));
        float intensity = (mix(core, body, 0.55) * along * 1.45 + hotCore * 0.95) * vColor.a;
        if (intensity < 0.01) discard;
        vec3 col = mix(vColor.rgb * 1.18, vColor.rgb * 1.65 + vec3(0.78), clamp(hotCore * 1.25, 0.0, 0.92));
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });

  const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
  sparkMesh.frustumCulled = false;
  sparkMesh.renderOrder = 6;
  scene.add(sparkMesh);

  // Per-particle CPU simulation arrays
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkVel = new Float32Array(MAX_SPARKS * 3);
  const sparkDir = new Float32Array(MAX_SPARKS * 3); // unit streak orientation vector
  const sparkBaseCol = new Float32Array(MAX_SPARKS * 3);
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkMax = new Float32Array(MAX_SPARKS);
  const sparkGrav = new Float32Array(MAX_SPARKS);
  const sparkFloorY = new Float32Array(MAX_SPARKS);
  const sparkLen = new Float32Array(MAX_SPARKS);
  const sparkHalfW = new Float32Array(MAX_SPARKS);
  const sparkBounce = new Uint8Array(MAX_SPARKS);
  let sparkCursor = 0;

  const writeSparkQuad = (i, hx, hy, hz, tx, ty, tz, hw, r, g, b, a) => {
    const v = i * 4;
    for (let k = 0; k < 4; k++) {
      const p3 = (v + k) * 3;
      const p4 = (v + k) * 4;
      sparkHeadAttrData[p3] = hx;
      sparkHeadAttrData[p3 + 1] = hy;
      sparkHeadAttrData[p3 + 2] = hz;
      sparkTailAttrData[p3] = tx;
      sparkTailAttrData[p3 + 1] = ty;
      sparkTailAttrData[p3 + 2] = tz;
      sparkWidthData[v + k] = hw;
      sparkColorData[p4] = r;
      sparkColorData[p4 + 1] = g;
      sparkColorData[p4 + 2] = b;
      sparkColorData[p4 + 3] = a;
    }
  };

  const MAX_SMOKE = 128;
  const smokeGeo = new THREE.BufferGeometry();
  const smokePos = new Float32Array(MAX_SMOKE * 3);
  const smokeCol = new Float32Array(MAX_SMOKE * 3);
  const smokeVel = new Float32Array(MAX_SMOKE * 3);
  const smokeLife = new Float32Array(MAX_SMOKE);
  const smokeMax = new Float32Array(MAX_SMOKE);
  for (let i = 0; i < MAX_SMOKE; i++) smokePos[i * 3 + 1] = -9999;
  const smokePosAttr = new THREE.BufferAttribute(smokePos, 3);
  smokePosAttr.setUsage(THREE.DynamicDrawUsage);
  const smokeColAttr = new THREE.BufferAttribute(smokeCol, 3);
  smokeColAttr.setUsage(THREE.DynamicDrawUsage);
  smokeGeo.setAttribute('position', smokePosAttr);
  smokeGeo.setAttribute('color', smokeColAttr);
  const smokeMat = new THREE.PointsMaterial({
    map: tex.spark, size: 2.0, transparent: true, opacity: 0.52, depthWrite: false, vertexColors: true,
  });
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  smokePoints.frustumCulled = false;
  scene.add(smokePoints);
  let smokeCursor = 0;

  // High-Speed Air Vortex / Wind Streaks (adds F1 300+ km/h sensation)
  const MAX_STREAKS = 56;
  const streakGeo = new THREE.BufferGeometry();
  const streakPos = new Float32Array(MAX_STREAKS * 6);
  for (let i = 0; i < MAX_STREAKS * 2; i++) streakPos[i * 3 + 1] = -9999;
  const streakPosAttr = new THREE.BufferAttribute(streakPos, 3);
  streakPosAttr.setUsage(THREE.DynamicDrawUsage);
  streakGeo.setAttribute('position', streakPosAttr);
  const streakMat = new THREE.LineBasicMaterial({
    color: 0xe2e8f0, transparent: true, opacity: 0.18, depthWrite: false,
  });
  const streakLines = new THREE.LineSegments(streakGeo, streakMat);
  streakLines.frustumCulled = false;
  scene.add(streakLines);
  const streakMeta = Array.from({ length: MAX_STREAKS }, (_, i) => ({
    ang: (i / MAX_STREAKS) * Math.PI * 2,
    rad: 2.4 + (i % 5) * 1.15,
    ahead: (i % 7) * 3.8,
  }));

  // 3D Falling Rain Streaks (pooled camera/car-following volume; hidden when sheltered)
  const MAX_RAIN = 180;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(MAX_RAIN * 6);
  for (let i = 0; i < MAX_RAIN * 2; i++) rainPos[i * 3 + 1] = -9999;
  const rainPosAttr = new THREE.BufferAttribute(rainPos, 3);
  rainPosAttr.setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position', rainPosAttr);
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbd5e1, transparent: true, opacity: 0.42, depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);
  const rainDrops = Array.from({ length: MAX_RAIN }, () => ({
    ox: (Math.random() - 0.5) * 44,
    oy: Math.random() * 18,
    oz: (Math.random() - 0.5) * 44,
    spd: 24 + Math.random() * 12,
  }));

  const allocSpark = (x, y, z, vx, vy, vz, dx, dy, dz, len, hw, maxLife, grav, floorY, bounce, rgb) => {
    const idx = sparkCursor;
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    sparkPos[idx * 3] = x;
    sparkPos[idx * 3 + 1] = y;
    sparkPos[idx * 3 + 2] = z;
    sparkVel[idx * 3] = vx;
    sparkVel[idx * 3 + 1] = vy;
    sparkVel[idx * 3 + 2] = vz;
    const dLen = Math.hypot(dx, dy, dz) || 1;
    sparkDir[idx * 3] = dx / dLen;
    sparkDir[idx * 3 + 1] = dy / dLen;
    sparkDir[idx * 3 + 2] = dz / dLen;
    sparkLen[idx] = len;
    sparkHalfW[idx] = hw;
    sparkMax[idx] = maxLife;
    sparkLife[idx] = maxLife;
    sparkGrav[idx] = grav;
    sparkFloorY[idx] = floorY;
    sparkBounce[idx] = bounce ? 1 : 0;
    const br = rgb ? rgb[0] : 1.45;
    const bg = rgb ? rgb[1] : 0.82 + Math.random() * 0.24;
    const bb = rgb ? rgb[2] : 0.24;
    sparkBaseCol[idx * 3] = br;
    sparkBaseCol[idx * 3 + 1] = bg;
    sparkBaseCol[idx * 3 + 2] = bb;
    writeSparkQuad(
      idx,
      x, y, z,
      x - sparkDir[idx * 3] * len, y - sparkDir[idx * 3 + 1] * len, z - sparkDir[idx * 3 + 2] * len,
      hw, br, bg, bb, 1
    );
  };

  const emitSpark = (x, y, z, sev, rgb = null) => {
    const spd = 8 + sev * 18 + Math.random() * 7;
    const ang = Math.random() * Math.PI * 2;
    const vx = Math.cos(ang) * spd * (0.45 + Math.random() * 0.75);
    const vy = 3.0 + Math.random() * (5.8 + sev * 7.2);
    const vz = Math.sin(ang) * spd * (0.45 + Math.random() * 0.75);
    allocSpark(
      x + (Math.random() - 0.5) * 0.42,
      y + Math.random() * 0.22,
      z + (Math.random() - 0.5) * 0.42,
      vx, vy, vz,
      vx, vy, vz,
      1.35 + sev * 1.15 + Math.random() * 0.75,
      0.082 + Math.random() * 0.048,
      0.28 + Math.random() * 0.28,
      19.6,
      y - 0.14,
      true,
      rgb
    );
  };

  const emitBoostStreak = (ev, fallbackFwd, fallbackSpeed) => {
    const sev = ev.severity ?? 0.5;
    const style = ev.carStyle || 'f1';
    const fx = ev.dx !== undefined ? ev.dx : (fallbackFwd ? fallbackFwd.x : 0);
    const fz = ev.dz !== undefined ? ev.dz : (fallbackFwd ? fallbackFwd.z : -1);
    const rx = -fz;
    const rz = fx;
    const spd = ev.carSpeed !== undefined ? ev.carSpeed : fallbackSpeed;

    // Exact per-car exhaust/thruster port anchors & visual scale
    let sideX = 0;
    let offY = 0.36;
    let rearDist = 2.24;
    let scale = 1.0;

    if (ev.anchored) {
      if (style === 'cyber') {
        scale = 1.35;
        if (Math.random() < 0.82) {
          sideX = (Math.random() < 0.5 ? -1 : 1) * (0.72 + (Math.random() - 0.5) * 0.14);
          offY = 0.44 + (Math.random() - 0.5) * 0.09;
          rearDist = 2.48;
        } else {
          sideX = (Math.random() - 0.5) * 0.58;
          offY = 0.41 + (Math.random() - 0.5) * 0.06;
          rearDist = 2.45;
        }
      } else if (style === 'tesla') {
        scale = 1.12;
        sideX = (Math.random() < 0.5 ? -1 : 1) * (0.42 + (Math.random() - 0.5) * 0.07);
        offY = 0.33 + (Math.random() - 0.5) * 0.07;
        rearDist = 2.28;
      } else {
        scale = 1.0;
        if (Math.random() < 0.72) {
          // Single central F1 exhaust tailpipe
          sideX = (Math.random() - 0.5) * 0.07;
          offY = 0.42 + (Math.random() - 0.5) * 0.06;
          rearDist = 2.24;
        } else {
          // Lower twin diffuser channels
          sideX = (Math.random() < 0.5 ? -1 : 1) * (0.24 + (Math.random() - 0.5) * 0.08);
          offY = 0.22 + (Math.random() - 0.5) * 0.05;
          rearDist = 2.18;
        }
      }
    } else {
      sideX = (Math.random() < 0.5 ? -1 : 1) * (0.20 + Math.random() * 0.34);
      offY = 0.04 + (Math.random() - 0.35) * 0.16;
      rearDist = 0;
    }

    const px = ev.x - fx * rearDist + rx * sideX;
    const py = ev.y + offY;
    const pz = ev.z - fz * rearDist + rz * sideX;

    // Two-layer plume: attached roaring flame jet at the nozzle + high-speed trailing embers
    const isCore = Math.random() < 0.56;
    const inherit = isCore
      ? spd * 0.94 - (4 + Math.random() * 5)
      : spd * (0.56 + Math.random() * 0.16) - (16 + sev * 13 + Math.random() * 11);
    const lat = (Math.random() - 0.5) * (isCore ? (1.8 + sev * 1.2) : (3.6 + sev * 2.4)) * scale;
    const vx = fx * inherit + rx * lat;
    const vy = (Math.random() - (isCore ? 0.38 : 0.25)) * (isCore ? 1.6 : 2.4) + (isCore ? 0.15 : 0.55);
    const vz = fz * inherit + rz * lat;
    const sdx = -fx + rx * (lat * (isCore ? 0.032 : 0.045));
    const sdy = vy * 0.035;
    const sdz = -fz + rz * (lat * (isCore ? 0.032 : 0.045));
    const streakL = (isCore
      ? (2.1 + sev * 1.45 + Math.min(1.2, spd * 0.015) + Math.random() * 0.7)
      : (2.4 + sev * 1.55 + Math.min(1.4, spd * 0.018) + Math.random() * 0.9)) * scale;
    const hw = (isCore
      ? (0.145 + Math.random() * 0.075)
      : (0.095 + Math.random() * 0.055)) * scale;
    const life = isCore ? (0.075 + Math.random() * 0.045) : (0.15 + Math.random() * 0.11);
    const floorY = ev.anchored ? ev.y - 0.02 : ev.y - 0.22;
    allocSpark(px, py, pz, vx, vy, vz, sdx, sdy, sdz, streakL, hw, life, isCore ? 0.5 : 1.6, floorY, false, ev.rgb);
  };

  const emitDriftSkidSpark = (ev, fallbackFwd, fallbackSpeed) => {
    const sev = ev.severity ?? 0.45;
    const style = ev.carStyle || 'f1';
    const fx = ev.dx !== undefined ? ev.dx : (fallbackFwd ? fallbackFwd.x : 0);
    const fz = ev.dz !== undefined ? ev.dz : (fallbackFwd ? fallbackFwd.z : -1);
    const rx = -fz;
    const rz = fx;
    const spd = ev.carSpeed !== undefined ? ev.carSpeed : fallbackSpeed;

    let scale = 1.0;
    let wheelX = 0.94;
    let rearDist = 1.66;
    if (style === 'cyber') {
      scale = 1.28;
      wheelX = 0.90;
    } else if (style === 'tesla') {
      scale = 1.12;
      wheelX = 0.85;
    }

    // Bias ~74% to loaded outside rear tyre; on F1 also spark off the center titanium skid plank
    let sideSign = ev.driftDir ? (Math.random() < 0.74 ? -Math.sign(ev.driftDir) : Math.sign(ev.driftDir)) : (Math.random() < 0.5 ? -1 : 1);
    let sideOffset = sideSign * (wheelX + (Math.random() - 0.35) * 0.16);
    let offY = 0.06 + Math.random() * 0.10;
    if (ev.anchored && style === 'f1' && sev > 0.48 && Math.random() < 0.22) {
      sideOffset = (Math.random() - 0.5) * 0.36;
      rearDist = 1.44;
      offY = 0.05 + Math.random() * 0.05;
    }

    const px = ev.anchored ? (ev.x - fx * rearDist + rx * sideOffset) : (ev.x + (Math.random() - 0.5) * 0.28);
    const py = ev.anchored ? (ev.y + offY) : (ev.y + 0.04 + Math.random() * 0.10);
    const pz = ev.anchored ? (ev.z - fz * rearDist + rz * sideOffset) : (ev.z + (Math.random() - 0.5) * 0.28);

    const sx = ev.anchored ? (rx * sideSign) : (ev.sx !== undefined ? ev.sx : rx * sideSign);
    const sz = ev.anchored ? (rz * sideSign) : (ev.sz !== undefined ? ev.sz : rz * sideSign);

    const inherit = spd * (0.42 + Math.random() * 0.22);
    const kickBack = 11 + sev * 10 + Math.random() * 8;
    const outward = (4.2 + Math.random() * (6.4 + sev * 3.4)) * scale;
    const vx = fx * (inherit - kickBack) + sx * outward + rx * (Math.random() - 0.5) * 3.2;
    const vy = 2.4 + Math.random() * (5.2 + sev * 3.8);
    const vz = fz * (inherit - kickBack) + sz * outward + rz * (Math.random() - 0.5) * 3.2;
    const sdx = -fx * 1.1 + sx * 0.42;
    const sdy = vy * 0.08;
    const sdz = -fz * 1.1 + sz * 0.42;
    const streakL = (1.45 + sev * 1.15 + Math.random() * 0.8) * scale;
    const hw = (0.082 + Math.random() * 0.052) * scale;
    const life = 0.20 + Math.random() * 0.18;
    const floorY = ev.anchored ? ev.y - 0.02 : ev.y - 0.08;
    allocSpark(px, py, pz, vx, vy, vz, sdx, sdy, sdz, streakL, hw, life, 18.5, floorY, true, ev.rgb);
  };

  const emitSmoke = (x, y, z, sev, rgb = null) => {
    const idx = smokeCursor;
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
    smokePos[idx * 3] = x + (Math.random() - 0.5) * 0.8;
    smokePos[idx * 3 + 1] = y + Math.random() * 0.35;
    smokePos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.8;
    smokeVel[idx * 3] = (Math.random() - 0.5) * (1.8 + sev * 2.5);
    smokeVel[idx * 3 + 1] = 1.4 + Math.random() * 2.2;
    smokeVel[idx * 3 + 2] = (Math.random() - 0.5) * (1.8 + sev * 2.5);
    smokeMax[idx] = 0.65 + Math.random() * 0.65;
    smokeLife[idx] = smokeMax[idx];
    const shade = 0.38 + Math.random() * 0.24;
    smokeCol[idx * 3] = rgb ? rgb[0] * shade : shade;
    smokeCol[idx * 3 + 1] = rgb ? rgb[1] * shade : shade;
    smokeCol[idx * 3 + 2] = rgb ? rgb[2] * shade : shade;
  };

  const emitAirJet = (x, y, z, sev, rgb = null, fallbackFwd = null, fallbackSpeed = 0) => {
    const fx = fallbackFwd ? fallbackFwd.x : 0;
    const fz = fallbackFwd ? fallbackFwd.z : -1;
    const inherit = fallbackSpeed * 0.84;
    const spread = 2.2 + sev * 2.6;
    const vx = fx * inherit + (Math.random() - 0.5) * spread;
    const vy = -(18 + Math.random() * (11 + sev * 9));
    const vz = fz * inherit + (Math.random() - 0.5) * spread;
    const br = rgb ? rgb[0] : 0.95;
    const bg = rgb ? rgb[1] : 1.4;
    const bb = rgb ? rgb[2] : 1.8;
    allocSpark(
      x + (Math.random() - 0.5) * 0.32,
      y - Math.random() * 0.1,
      z + (Math.random() - 0.5) * 0.32,
      vx, vy, vz,
      0, -1, 0,
      1.85 + sev * 1.1 + Math.random() * 0.65,
      0.095 + Math.random() * 0.055,
      0.16 + Math.random() * 0.10,
      2.5,
      -9999,
      false,
      [br, bg, bb]
    );
  };

  const emitTraitAura = (ev, fallbackFwd, fallbackSpeed) => {
    const sev = ev.severity ?? 0.65;
    const sub = ev.sub || 'flanks';
    const fx = ev.dx !== undefined ? ev.dx : (fallbackFwd ? fallbackFwd.x : 0);
    const fz = ev.dz !== undefined ? ev.dz : (fallbackFwd ? fallbackFwd.z : -1);
    const rx = -fz;
    const rz = fx;
    const spd = ev.carSpeed !== undefined ? ev.carSpeed : fallbackSpeed;
    const col = (ev.rgb2 && Math.random() < 0.44) ? ev.rgb2 : (ev.rgb || [0.4, 1.4, 2.2]);

    let px = ev.x, py = ev.y + 0.35, pz = ev.z;
    let vx = 0, vy = 1.5, vz = 0;
    let sdx = -fx, sdy = 0, sdz = -fz;
    let streakL = 1.2 + sev * 0.9, hw = 0.075, life = 0.24, grav = 4.5, bounce = false;

    if (sub === 'wingtips') {
      const side = Math.random() < 0.5 ? -1 : 1;
      px = ev.x - fx * 2.18 + rx * (side * 0.56);
      py = ev.y + 0.92 + (Math.random() - 0.5) * 0.06;
      pz = ev.z - fz * 2.18 + rz * (side * 0.56);
      const inherit = spd * 0.72 - (10 + Math.random() * 8);
      const swirl = (Math.random() - 0.5) * 1.8;
      vx = fx * inherit + rx * swirl;
      vy = (Math.random() - 0.45) * 1.4;
      vz = fz * inherit + rz * swirl;
      sdx = -fx; sdy = vy * 0.04; sdz = -fz;
      streakL = 2.4 + sev * 1.8 + Math.min(1.6, spd * 0.02);
      hw = 0.068 + sev * 0.04;
      life = 0.16 + Math.random() * 0.08;
      grav = 0.6;
    } else if (sub === 'flanks') {
      const side = Math.random() < 0.5 ? -1 : 1;
      const along = (Math.random() - 0.35) * 2.2;
      px = ev.x + fx * along + rx * (side * (0.92 + Math.random() * 0.28));
      py = ev.y + 0.28 + Math.random() * 0.42;
      pz = ev.z + fz * along + rz * (side * (0.92 + Math.random() * 0.28));
      const inherit = spd * 0.65 - (14 + sev * 12);
      vx = fx * inherit + rx * (side * (1.2 + Math.random() * 1.8));
      vy = 0.5 + Math.random() * 1.8;
      vz = fz * inherit + rz * (side * (1.2 + Math.random() * 1.8));
      sdx = -fx; sdy = 0.05; sdz = -fz;
      streakL = 1.9 + sev * 1.4;
      hw = 0.07 + sev * 0.04;
      life = 0.16 + Math.random() * 0.10;
      grav = 1.8;
    } else if (sub === 'frontWheels' || sub === 'wheels') {
      const side = ev.side ? Math.sign(ev.side) : (Math.random() < 0.5 ? -1 : 1);
      const axleZ = sub === 'frontWheels' ? 1.52 : (Math.random() < 0.5 ? 1.52 : -1.62);
      px = ev.x + fx * axleZ + rx * (side * 0.88);
      py = ev.y + 0.12 + Math.random() * 0.22;
      pz = ev.z + fz * axleZ + rz * (side * 0.88);
      const kick = spd * 0.45 - (12 + sev * 11 + Math.random() * 7);
      vx = fx * kick + rx * (side * (3.2 + Math.random() * 4.2));
      vy = 2.6 + Math.random() * (4.5 + sev * 3.5);
      vz = fz * kick + rz * (side * (3.2 + Math.random() * 4.2));
      sdx = -fx * 0.9 + rx * side * 0.35; sdy = 0.35; sdz = -fz * 0.9 + rz * side * 0.35;
      streakL = 1.2 + sev * 1.0 + Math.random() * 0.6;
      hw = 0.075 + Math.random() * 0.04;
      life = 0.20 + Math.random() * 0.15;
      grav = 14.5;
      bounce = true;
    } else if (sub === 'nose') {
      const side = (Math.random() - 0.5) * 1.4;
      px = ev.x + fx * 2.15 + rx * side;
      py = ev.y + 0.18 + Math.random() * 0.28;
      pz = ev.z + fz * 2.15 + rz * side;
      vx = fx * (spd * 0.92 + 6 + Math.random() * 5) + rx * (side * 2.4);
      vy = 0.8 + Math.random() * 2.4;
      vz = fz * (spd * 0.92 + 6 + Math.random() * 5) + rz * (side * 2.4);
      sdx = fx; sdy = 0.06; sdz = fz;
      streakL = 1.6 + sev * 1.1;
      hw = 0.08 + sev * 0.04;
      life = 0.14 + Math.random() * 0.08;
      grav = 2.5;
    } else if (sub === 'upward' || sub === 'crown') {
      const ang = Math.random() * Math.PI * 2;
      const rad = sub === 'crown' ? (0.45 + Math.random() * 0.6) : (0.55 + Math.random() * 1.2);
      px = ev.x + Math.cos(ang) * rad;
      py = ev.y + (sub === 'crown' ? 0.95 : 0.25) + Math.random() * 0.35;
      pz = ev.z + Math.sin(ang) * rad;
      vx = fx * (spd * 0.78) + Math.cos(ang) * (1.2 + Math.random() * 1.8);
      vy = 4.2 + Math.random() * (4.5 + sev * 3.5);
      vz = fz * (spd * 0.78) + Math.sin(ang) * (1.2 + Math.random() * 1.8);
      sdx = 0; sdy = 1; sdz = 0;
      streakL = 0.9 + sev * 0.75;
      hw = 0.068 + Math.random() * 0.035;
      life = 0.24 + Math.random() * 0.16;
      grav = -1.5;
    } else if (sub === 'coolMist') {
      const side = Math.random() < 0.5 ? -1 : 1;
      const axle = Math.random() < 0.5 ? 1.35 : -1.55;
      const wx = ev.x + fx * axle + rx * (side * 0.85);
      const wy = ev.y + 0.22;
      const wz = ev.z + fz * axle + rz * (side * 0.85);
      if (Math.random() < 0.45) emitSmoke(wx, wy, wz, sev * 0.65, col);
      px = wx; py = wy; pz = wz;
      vx = fx * (spd * 0.58 - 6) + rx * (side * (3.2 + Math.random() * 3.0));
      vy = 1.2 + Math.random() * 2.4;
      vz = fz * (spd * 0.58 - 6) + rz * (side * (3.2 + Math.random() * 3.0));
      sdx = -fx + rx * side * 0.4; sdy = 0.2; sdz = -fz + rz * side * 0.4;
      streakL = 1.15 + sev * 0.7;
      hw = 0.085;
      life = 0.22 + Math.random() * 0.12;
      grav = 2.0;
    } else if (sub === 'vortex') {
      const ang = Math.random() * Math.PI * 2;
      const r0 = 1.2 + Math.random() * 1.4;
      const tx = -Math.sin(ang), tz = Math.cos(ang);
      px = ev.x + Math.cos(ang) * r0;
      py = ev.y + 0.24 + Math.random() * 0.65;
      pz = ev.z + Math.sin(ang) * r0;
      const tanSpd = 7.5 + sev * 8.5;
      vx = fx * (spd * 0.76) + tx * tanSpd;
      vy = 1.4 + Math.random() * 2.6;
      vz = fz * (spd * 0.76) + tz * tanSpd;
      sdx = tx; sdy = 0.18; sdz = tz;
      streakL = 1.35 + sev * 0.9;
      hw = 0.075 + sev * 0.035;
      life = 0.20 + Math.random() * 0.14;
      grav = 1.2;
    } else {
      // 'exhaust'
      const side = (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.22);
      px = ev.x - fx * 2.22 + rx * side;
      py = ev.y + 0.36 + Math.random() * 0.12;
      pz = ev.z - fz * 2.22 + rz * side;
      const inherit = spd * 0.70 - (12 + sev * 12);
      vx = fx * inherit + rx * (Math.random() - 0.5) * 3.2;
      vy = 0.4 + Math.random() * 2.2;
      vz = fz * inherit + rz * (Math.random() - 0.5) * 3.2;
      sdx = -fx; sdy = 0.06; sdz = -fz;
      streakL = 2.0 + sev * 1.5;
      hw = 0.10 + sev * 0.04;
      life = 0.14 + Math.random() * 0.09;
      grav = 1.4;
    }

    allocSpark(px, py, pz, vx, vy, vz, sdx, sdy, sdz, streakL, hw, life, grav, ev.y - 0.02, bounce, col);
  };

  const emitTraitBeam = (ev) => {
    const sx = ev.x, sy = ev.y + 0.45, sz = ev.z;
    const tx = ev.tx, ty = (ev.ty ?? ev.y) + 0.45, tz = ev.tz;
    const dx = tx - sx, dy = ty - sy, dz = tz - sz;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.5) return;
    const ux = dx / dist, uy = dy / dist, uz = dz / dist;
    const px = -uz, pz = ux;
    const frac = Math.random();
    const wobble = (Math.random() - 0.5) * 0.95;
    const x = sx + dx * frac + px * wobble;
    const y = sy + dy * frac + (Math.random() - 0.3) * 0.45;
    const z = sz + dz * frac + pz * wobble;
    const spd = Math.min(82, Math.max(24, dist * 2.6));
    const col = (ev.rgb2 && Math.random() < 0.45) ? ev.rgb2 : (ev.rgb || [0.25, 2.1, 1.85]);
    allocSpark(
      x, y, z,
      ux * spd, uy * spd + 0.6, uz * spd,
      ux, uy, uz,
      Math.min(3.4, 1.4 + dist * 0.08),
      0.085 + Math.random() * 0.04,
      0.16 + Math.random() * 0.10,
      0.0,
      -9999,
      false,
      col
    );
  };

  const smokeTint = new Float32Array(MAX_SMOKE * 3);
  for (let i = 0; i < MAX_SMOKE * 3; i++) smokeTint[i] = 1;

  const emitSmokeCustom = (x, y, z, severity = 0.5, rgb = null, vxOff = 0, vyOff = 0, vzOff = 0, lifeBase = 0.45) => {
    const idx = smokeCursor;
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
    smokePos[idx * 3] = x + (Math.random() - 0.5) * 0.45;
    smokePos[idx * 3 + 1] = y + 0.14 + Math.random() * 0.18;
    smokePos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
    smokeVel[idx * 3] = vxOff + (Math.random() - 0.5) * 1.6;
    smokeVel[idx * 3 + 1] = vyOff + 1.0 + Math.random() * 1.5;
    smokeVel[idx * 3 + 2] = vzOff + (Math.random() - 0.5) * 1.6;
    const ml = lifeBase + Math.random() * 0.25 + severity * 0.2;
    smokeMax[idx] = ml;
    smokeLife[idx] = ml;
    smokeTint[idx * 3] = rgb ? rgb[0] : 1;
    smokeTint[idx * 3 + 1] = rgb ? rgb[1] : 1;
    smokeTint[idx * 3 + 2] = rgb ? rgb[2] : 1;
    smokeCol[idx * 3] = 0.55 * smokeTint[idx * 3];
    smokeCol[idx * 3 + 1] = 0.55 * smokeTint[idx * 3 + 1];
    smokeCol[idx * 3 + 2] = 0.55 * smokeTint[idx * 3 + 2];
  };

  return {
    emitSpark,
    emitSmoke,
    clear: () => {
      for (let i = 0; i < MAX_SPARKS; i++) {
        sparkLife[i] = 0;
        writeSparkQuad(i, 0, -9999, 0, 0, -9999, 0, 0, 0, 0, 0, 0);
      }
      for (let i = 0; i < MAX_SMOKE; i++) { smokeLife[i] = 0; smokePos[i * 3 + 1] = -9999; }
      for (let i = 0; i < MAX_STREAKS * 2; i++) streakPos[i * 3 + 1] = -9999;
      rainLines.visible = false;
      sparkHeadAttr.needsUpdate = true;
      sparkTailAttr.needsUpdate = true;
      sparkWidthAttr.needsUpdate = true;
      sparkColorAttr.needsUpdate = true;
      smokePosAttr.needsUpdate = true;
      streakPosAttr.needsUpdate = true;
    },
    update: (pendingImpacts, dt, carPos, carFwd, carSpeedMs = 0, rainIntensity = 0) => {
      let sparksDirty = false;
      while (pendingImpacts.length > 0) {
        const ev = pendingImpacts.pop();
        if (ev.kind === 'spark') {
          sparksDirty = true;
          const n = Math.max(4, Math.round(8 + ev.severity * 14));
          for (let k = 0; k < n; k++) emitSpark(ev.x, ev.y, ev.z, ev.severity, ev.rgb);
        } else if (ev.kind === 'driftSpark') {
          sparksDirty = true;
          if (ev.mode === 'boost') {
            const n = Math.max(7, Math.round(9 + (ev.severity ?? 0.4) * 8));
            for (let k = 0; k < n; k++) emitBoostStreak(ev, carFwd, carSpeedMs);
          } else {
            const n = Math.max(5, Math.round(6 + (ev.severity ?? 0.4) * 7));
            for (let k = 0; k < n; k++) emitDriftSkidSpark(ev, carFwd, carSpeedMs);
          }
        } else if (ev.kind === 'traitAura') {
          sparksDirty = true;
          const n = Math.max(1, Math.min(18, Math.round(ev.count ?? (2 + (ev.severity ?? 0.6) * 4))));
          for (let k = 0; k < n; k++) emitTraitAura(ev, carFwd, carSpeedMs);
        } else if (ev.kind === 'traitBeam') {
          sparksDirty = true;
          const n = Math.max(1, Math.min(12, Math.round(ev.count ?? 3)));
          for (let k = 0; k < n; k++) emitTraitBeam(ev);
        } else if (ev.kind === 'airJet') {
          sparksDirty = true;
          const n = Math.max(4, Math.round(5 + ev.severity * 6));
          for (let k = 0; k < n; k++) emitAirJet(ev.x, ev.y, ev.z, ev.severity, ev.rgb, carFwd, carSpeedMs);
        } else if (ev.kind === 'wetSpray') {
          const wetCol = [0.85, 0.94, 1.05];
          const fx = ev.dx ?? 0, fz = ev.dz ?? -1;
          const spd = ev.carSpeed ?? 30;
          const backSpd = -Math.min(16, spd * 0.24);
          emitSmokeCustom(ev.x - fx * 1.45, ev.y + 0.14, ev.z - fz * 1.45, ev.severity ?? 0.6, wetCol, fx * backSpd, 0.9 + (ev.severity ?? 0.5) * 1.4, fz * backSpd, 0.24);
        } else if (ev.kind === 'crash') {
          sparksDirty = true;
          for (let k = 0; k < 28; k++) emitSpark(ev.x, ev.y, ev.z, 1.0);
          for (let k = 0; k < 10; k++) emitSmokeCustom(ev.x, ev.y, ev.z, 1.0);
        } else {
          emitSmokeCustom(ev.x, ev.y, ev.z, ev.severity, ev.rgb);
        }
      }

      for (let i = 0; i < MAX_SPARKS; i++) {
        if (sparkLife[i] <= 0) continue;
        sparksDirty = true;
        sparkLife[i] -= dt;
        if (sparkLife[i] <= 0) {
          writeSparkQuad(i, 0, -9999, 0, 0, -9999, 0, 0, 0, 0, 0, 0);
          continue;
        }
        sparkVel[i * 3 + 1] -= sparkGrav[i] * dt;
        sparkPos[i * 3] += sparkVel[i * 3] * dt;
        sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
        sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
        if (sparkBounce[i] && sparkPos[i * 3 + 1] < sparkFloorY[i]) {
          sparkPos[i * 3 + 1] = sparkFloorY[i];
          sparkVel[i * 3 + 1] = Math.abs(sparkVel[i * 3 + 1]) * 0.42;
          sparkVel[i * 3] *= 0.82;
          sparkVel[i * 3 + 2] *= 0.82;
          sparkDir[i * 3] = sparkVel[i * 3];
          sparkDir[i * 3 + 1] = sparkVel[i * 3 + 1];
          sparkDir[i * 3 + 2] = sparkVel[i * 3 + 2];
          const dL = Math.hypot(sparkDir[i * 3], sparkDir[i * 3 + 1], sparkDir[i * 3 + 2]) || 1;
          sparkDir[i * 3] /= dL;
          sparkDir[i * 3 + 1] /= dL;
          sparkDir[i * 3 + 2] /= dL;
        }
        const fade = Math.max(0, sparkLife[i] / Math.max(0.01, sparkMax[i]));
        const curLen = sparkLen[i] * (0.42 + 0.58 * fade);
        const curW = sparkHalfW[i] * (0.45 + 0.55 * fade);
        const hx = sparkPos[i * 3];
        const hy = sparkPos[i * 3 + 1];
        const hz = sparkPos[i * 3 + 2];
        const tx = hx - sparkDir[i * 3] * curLen;
        const ty = hy - sparkDir[i * 3 + 1] * curLen;
        const tz = hz - sparkDir[i * 3 + 2] * curLen;
        writeSparkQuad(
          i, hx, hy, hz, tx, ty, tz, curW,
          sparkBaseCol[i * 3], sparkBaseCol[i * 3 + 1], sparkBaseCol[i * 3 + 2], fade
        );
      }
      if (sparksDirty) {
        sparkHeadAttr.needsUpdate = true;
        sparkTailAttr.needsUpdate = true;
        sparkWidthAttr.needsUpdate = true;
        sparkColorAttr.needsUpdate = true;
      }

      let smokeDirty = false;
      for (let i = 0; i < MAX_SMOKE; i++) {
        if (smokeLife[i] <= 0) continue;
        smokeDirty = true;
        smokeLife[i] -= dt;
        if (smokeLife[i] <= 0) { smokePos[i * 3 + 1] = -9999; continue; }
        smokeVel[i * 3] *= Math.exp(-1.5 * dt);
        smokeVel[i * 3 + 2] *= Math.exp(-1.5 * dt);
        smokePos[i * 3] += smokeVel[i * 3] * dt;
        smokePos[i * 3 + 1] += smokeVel[i * 3 + 1] * dt;
        smokePos[i * 3 + 2] += smokeVel[i * 3 + 2] * dt;
        const fade = (smokeLife[i] / Math.max(0.01, smokeMax[i])) * 0.55;
        smokeCol[i * 3] = fade * smokeTint[i * 3];
        smokeCol[i * 3 + 1] = fade * smokeTint[i * 3 + 1];
        smokeCol[i * 3 + 2] = fade * smokeTint[i * 3 + 2];
      }
      if (smokeDirty) {
        smokePosAttr.needsUpdate = true;
        smokeColAttr.needsUpdate = true;
      }

      // 3D Falling Rain Volume around car
      if (carPos && rainIntensity > 0.04) {
        const activeCount = Math.max(24, Math.min(MAX_RAIN, Math.round(MAX_RAIN * rainIntensity)));
        const fwdX = carFwd ? carFwd.x : 0;
        const fwdZ = carFwd ? carFwd.z : -1;
        const slant = Math.min(1.6, carSpeedMs * 0.022);
        rainMat.opacity = THREE.MathUtils.clamp(0.18 + rainIntensity * 0.44, 0.14, 0.58);
        for (let i = 0; i < MAX_RAIN; i++) {
          if (i >= activeCount) {
            rainPos[i * 6 + 1] = -9999;
            rainPos[i * 6 + 4] = -9999;
            continue;
          }
          const rd = rainDrops[i];
          rd.oy -= rd.spd * dt;
          if (rd.oy < -0.5) {
            rd.oy += 18.5;
            rd.ox = (Math.random() - 0.5) * 44;
            rd.oz = (Math.random() - 0.5) * 44;
          }
          const px = carPos.x + fwdX * 6 + rd.ox;
          const py = carPos.y + rd.oy;
          const pz = carPos.z + fwdZ * 6 + rd.oz;
          rainPos[i * 6] = px;
          rainPos[i * 6 + 1] = py;
          rainPos[i * 6 + 2] = pz;
          rainPos[i * 6 + 3] = px + fwdX * slant;
          rainPos[i * 6 + 4] = py - (0.78 + rainIntensity * 0.55);
          rainPos[i * 6 + 5] = pz + fwdZ * slant;
        }
        rainPosAttr.needsUpdate = true;
        rainLines.visible = true;
      } else {
        rainLines.visible = false;
      }

      // Subtle peripheral aero wind streaks above 225 km/h
      const kmh = carSpeedMs * 3.6;
      if (carPos && carFwd && kmh > 225) {
        const strength = THREE.MathUtils.clamp((kmh - 225) / 105, 0, 1);
        streakMat.opacity = strength * 0.2;
        const rx = -carFwd.z;
        const rz = carFwd.x;
        const len = 1.6 + strength * 2.8;
        for (let i = 0; i < MAX_STREAKS; i++) {
          const sm = streakMeta[i];
          sm.ahead -= carSpeedMs * 0.55 * dt;
          if (sm.ahead < -8) {
            sm.ahead += 30;
            sm.ang = Math.random() * Math.PI * 2;
            sm.rad = 2.6 + Math.random() * 4.2;
          }
          const ox = Math.cos(sm.ang) * sm.rad;
          const oy = 0.55 + Math.abs(Math.sin(sm.ang)) * (sm.rad * 0.52);
          const bx = carPos.x + carFwd.x * sm.ahead + rx * ox;
          const by = carPos.y + oy;
          const bz = carPos.z + carFwd.z * sm.ahead + rz * ox;
          streakPos[i * 6] = bx;
          streakPos[i * 6 + 1] = by;
          streakPos[i * 6 + 2] = bz;
          streakPos[i * 6 + 3] = bx - carFwd.x * len;
          streakPos[i * 6 + 4] = by;
          streakPos[i * 6 + 5] = bz - carFwd.z * len;
        }
        streakPosAttr.needsUpdate = true;
        streakLines.visible = true;
      } else {
        streakLines.visible = false;
      }
    },
    dispose: () => {
      sparkGeo.dispose();
      sparkMat.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
      streakGeo.dispose();
      streakMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
    },
  };
}

export function createAssistLineOverlay(scene) {
  const N = 44;
  const HALF_W = 0.78;
  const [cC, cX] = makeCanvas(64, 128);
  cX.clearRect(0, 0, 64, 128);
  // Subtle edge guide rails
  cX.fillStyle = 'rgba(255,255,255,0.42)';
  cX.fillRect(2, 0, 4, 128);
  cX.fillRect(58, 0, 4, 128);
  // Center soft glow corridor
  const laneGrad = cX.createLinearGradient(0, 0, 64, 0);
  laneGrad.addColorStop(0, 'rgba(255,255,255,0.0)');
  laneGrad.addColorStop(0.25, 'rgba(255,255,255,0.16)');
  laneGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  laneGrad.addColorStop(0.75, 'rgba(255,255,255,0.16)');
  laneGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
  cX.fillStyle = laneGrad;
  cX.fillRect(0, 0, 64, 128);
  // Crisp forward chevron arrow pointing -V / forward along track
  cX.fillStyle = 'rgba(255,255,255,0.95)';
  cX.beginPath();
  cX.moveTo(32, 18);
  cX.lineTo(54, 62);
  cX.lineTo(44, 62);
  cX.lineTo(32, 39);
  cX.lineTo(20, 62);
  cX.lineTo(10, 62);
  cX.closePath();
  cX.fill();

  const tex = new THREE.CanvasTexture(cC);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;

  const vertCount = N * 2;
  const pos = new Float32Array(vertCount * 3);
  const col = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const idx = [];
  for (let i = 0; i < N; i++) {
    const v = i / (N - 1);
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = v * 14;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = v * 14;
    if (i < N - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.BufferAttribute(col, 3);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);

  const _cSafe = new THREE.Color(0x10e898);
  const _cOpenShift = new THREE.Color(0x22d3ee);
  const _cLift = new THREE.Color(0xf59e0b);
  const _cBrake = new THREE.Color(0xef4444);
  const _tmpCol = new THREE.Color();

  return {
    mesh,
    setVisible(vis) {
      mesh.visible = !!vis;
    },
    update(points, uvPhase = 0) {
      if (!points || points.length < N) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      tex.offset.y = -uvPhase;
      for (let i = 0; i < N; i++) {
        const pt = points[i];
        const edgeFade = i === 0 ? 0.12 : i === N - 1 ? 0.08 : i > N - 7 ? (N - 1 - i) / 6 : 1;
        const w = HALF_W * (0.72 + 0.28 * edgeFade);
        const y = pt.y + 0.065;
        const lx = pt.x - pt.rx * w;
        const lz = pt.z - pt.rz * w;
        const rx = pt.x + pt.rx * w;
        const rz = pt.z + pt.rz * w;

        const baseP = i * 6;
        pos[baseP] = lx;
        pos[baseP + 1] = y;
        pos[baseP + 2] = lz;
        pos[baseP + 3] = rx;
        pos[baseP + 4] = y;
        pos[baseP + 5] = rz;

        const b = THREE.MathUtils.clamp(pt.brakeHeat || 0, 0, 1);
        const a = THREE.MathUtils.clamp(pt.avoidHeat || 0, 0, 1);
        if (b < 0.42) {
          _tmpCol.copy(_cSafe).lerp(_cOpenShift, a);
          _tmpCol.lerp(_cLift, b / 0.42);
        } else {
          _tmpCol.copy(_cLift).lerp(_cBrake, (b - 0.42) / 0.58);
        }
        _tmpCol.multiplyScalar(0.32 + 0.68 * edgeFade);

        col[baseP] = _tmpCol.r;
        col[baseP + 1] = _tmpCol.g;
        col[baseP + 2] = _tmpCol.b;
        col[baseP + 3] = _tmpCol.r;
        col[baseP + 4] = _tmpCol.g;
        col[baseP + 5] = _tmpCol.b;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export function createCataclysmPathOverlay(scene) {
  const N = 44;
  const HALF_W = 1.25;
  const [cC, cX] = makeCanvas(128, 128);
  cX.clearRect(0, 0, 128, 128);

  // Outer crimson annihilation boundary rails
  cX.fillStyle = 'rgba(255, 255, 255, 0.92)';
  cX.fillRect(0, 0, 5, 128);
  cX.fillRect(123, 0, 5, 128);
  cX.fillStyle = 'rgba(255, 224, 102, 0.78)';
  cX.fillRect(7, 0, 3, 128);
  cX.fillRect(118, 0, 3, 128);

  // Translucent obliteration corridor wash
  const beamGrad = cX.createLinearGradient(0, 0, 128, 0);
  beamGrad.addColorStop(0.0, 'rgba(255, 48, 48, 0.0)');
  beamGrad.addColorStop(0.12, 'rgba(255, 58, 44, 0.28)');
  beamGrad.addColorStop(0.5, 'rgba(255, 215, 110, 0.40)');
  beamGrad.addColorStop(0.88, 'rgba(255, 58, 44, 0.28)');
  beamGrad.addColorStop(1.0, 'rgba(255, 48, 48, 0.0)');
  cX.fillStyle = beamGrad;
  cX.fillRect(5, 0, 118, 128);

  // Forward annihilation chevron + energy spine
  cX.fillStyle = 'rgba(255, 255, 255, 0.96)';
  cX.fillRect(62, 0, 4, 128);
  cX.beginPath();
  cX.moveTo(64, 16);
  cX.lineTo(106, 62);
  cX.lineTo(90, 62);
  cX.lineTo(64, 34);
  cX.lineTo(38, 62);
  cX.lineTo(22, 62);
  cX.closePath();
  cX.fill();

  const tex = new THREE.CanvasTexture(cC);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;

  const vertCount = N * 2;
  const pos = new Float32Array(vertCount * 3);
  const col = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const idx = [];
  for (let i = 0; i < N; i++) {
    const v = i / (N - 1);
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = v * 7;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = v * 7;
    if (i < N - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.BufferAttribute(col, 3);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  scene.add(mesh);

  const _cReady = new THREE.Color(0xef4444);
  const _cReadyGold = new THREE.Color(0xfacc15);
  const _cBlast = new THREE.Color(0xffffff);
  const _cBlastCrimson = new THREE.Color(0xff2626);
  const _tmpCol = new THREE.Color();

  return {
    mesh,
    setVisible(vis) {
      mesh.visible = !!vis;
    },
    update(points, uvPhase = 0, isActive = false, pulse = 0) {
      if (!points || points.length < N) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      tex.offset.y = -uvPhase;
      mat.opacity = isActive ? 0.90 : 0.36 + 0.10 * (0.5 + 0.5 * Math.sin(pulse * 5.2));
      for (let i = 0; i < N; i++) {
        const pt = points[i];
        const edgeFade = i === 0 ? 0.25 : i === N - 1 ? 0.05 : i > N - 8 ? (N - 1 - i) / 7 : 1;
        const w = HALF_W * (isActive ? 1.06 : 0.96);
        const y = pt.y + (isActive ? 0.11 : 0.085);
        const lx = pt.x - pt.rx * w;
        const lz = pt.z - pt.rz * w;
        const rx = pt.x + pt.rx * w;
        const rz = pt.z + pt.rz * w;

        const baseP = i * 6;
        pos[baseP] = lx;
        pos[baseP + 1] = y;
        pos[baseP + 2] = lz;
        pos[baseP + 3] = rx;
        pos[baseP + 4] = y;
        pos[baseP + 5] = rz;

        const prog = i / (N - 1);
        if (isActive) {
          _tmpCol.copy(_cBlast).lerp(_cBlastCrimson, prog * 0.72);
        } else {
          _tmpCol.copy(_cReady).lerp(_cReadyGold, Math.sin(prog * Math.PI) * 0.45);
        }
        _tmpCol.multiplyScalar(0.35 + 0.65 * edgeFade);

        col[baseP] = _tmpCol.r;
        col[baseP + 1] = _tmpCol.g;
        col[baseP + 2] = _tmpCol.b;
        col[baseP + 3] = _tmpCol.r;
        col[baseP + 4] = _tmpCol.g;
        col[baseP + 5] = _tmpCol.b;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

// ============================================================================
// PER-TRAIT CUSTOM 3D AURAS, SIGILS, SHIELDS, GHOSTS & EXPANDING SHOCKWAVES
// ============================================================================
export function createTraitVfxSystem(scene, isSoft = false) {
  const carGroup = new THREE.Group();
  carGroup.visible = false;
  scene.add(carGroup);

  // 1. Dynamic 3D Floor Sigil / Halo / Chrono Dial / Accretion Disc / Radar Sweep
  const sigilGeo = new THREE.PlaneGeometry(8.6, 8.6);
  sigilGeo.rotateX(-Math.PI * 0.5);
  const sigilMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uMode: { value: 0 }, // 0=laminar, 1=chrono, 2=karmaSeal, 3=vortex, 4=radar, 5=cataclysm
      uColorA: { value: new THREE.Color(0xa855f7) },
      uColorB: { value: new THREE.Color(0xfde047) },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform float uAlpha;
      uniform float uMode;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        if (uAlpha <= 0.005) discard;
        float r = length(vUv);
        if (r > 1.0 || r < 0.22) discard;
        float a = atan(vUv.y, vUv.x);

        float outerRing = exp(-pow((r - 0.88) * 18.0, 2.0));
        float innerRing = exp(-pow((r - 0.54) * 20.0, 2.0));
        float pattern = outerRing * 0.72 + innerRing * 0.38;
        vec3 col = mix(uColorA, uColorB, clamp((r - 0.35) * 1.4, 0.0, 1.0));

        if (uMode > 0.5 && uMode < 1.5) {
          // Chrono dial ticks + sweep hand
          float ticks = pow(max(0.0, cos(a * 12.0 - uTime * 2.4)), 14.0) * smoothstep(0.62, 0.94, r) * (1.0 - smoothstep(0.92, 0.98, r));
          float sweep = exp(-pow(mod(a + uTime * 5.0 + 3.14159, 6.28318) - 3.14159, 2.0) * 18.0) * smoothstep(0.32, 0.88, r);
          pattern += ticks * 0.95 + sweep * 0.65;
          col = mix(uColorA, uColorB, clamp(ticks + sweep, 0.0, 1.0));
        } else if (uMode >= 1.5 && uMode < 2.5) {
          // Karma / Nanoweave hexagonal seal
          float hexR = cos(3.14159 / 6.0) / max(0.3, cos(mod(a + uTime * 1.5, 1.04719) - 0.52359));
          float hexEdge = exp(-pow((r / hexR - 0.68) * 24.0, 2.0));
          float runes = pow(max(0.0, cos(a * 6.0 + uTime * 3.0)), 8.0) * innerRing;
          pattern += hexEdge * 0.85 + runes * 0.95;
          col = mix(uColorA, uColorB, clamp(hexEdge + runes, 0.0, 1.0));
        } else if (uMode >= 2.5 && uMode < 3.5) {
          // Singularity / Typhoon spiral accretion
          float arm = 0.5 + 0.5 * cos(a * 4.0 - r * 14.0 + uTime * 7.5);
          float swirl = pow(arm, 2.8) * smoothstep(0.24, 0.45, r) * (1.0 - smoothstep(0.84, 1.0, r));
          pattern += swirl * 0.95;
          col = mix(uColorA, uColorB, swirl);
        } else if (uMode >= 3.5 && uMode < 4.5) {
          // Bloodhound hunter radar sweep + crosshairs
          float sweepAng = mod(a - uTime * 5.2, 6.28318);
          float beam = exp(-sweepAng * 2.8) * smoothstep(0.3, 0.92, r);
          float cross = (exp(-abs(vUv.x) * 42.0) + exp(-abs(vUv.y) * 42.0)) * smoothstep(0.45, 0.92, r) * 0.45;
          pattern += beam * 0.85 + cross;
          col = mix(uColorA, uColorB, clamp(beam, 0.0, 1.0));
        } else if (uMode >= 4.5) {
          // Cataclysm jagged eclipse ring
          float jags = pow(max(0.0, sin(a * 8.0 - uTime * 12.0)), 6.0) * smoothstep(0.65, 0.98, r);
          float core = exp(-pow((r - 0.72) * 14.0, 2.0)) * (0.85 + 0.35 * sin(uTime * 18.0));
          pattern += jags * 1.1 + core * 0.95;
          col = mix(uColorA, uColorB, clamp(jags + core * 0.5, 0.0, 1.0));
        }

        float fade = (1.0 - smoothstep(0.88, 1.0, r)) * smoothstep(0.22, 0.34, r);
        float aOut = clamp(pattern * fade * uAlpha, 0.0, 0.92);
        gl_FragColor = vec4(col * aOut * 1.45, aOut);
      }
    `,
  });
  const sigilMesh = new THREE.Mesh(sigilGeo, sigilMat);
  sigilMesh.position.y = 0.06;
  sigilMesh.renderOrder = 5;
  carGroup.add(sigilMesh);

  // 2. Fresnel Energy Shield / Phase Ghost Dome
  const shieldGeo = new THREE.SphereGeometry(1, isSoft ? 16 : 24, isSoft ? 10 : 14);
  const shieldMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uHex: { value: 1 },
      uColorA: { value: new THREE.Color(0xf97316) },
      uColorB: { value: new THREE.Color(0xffffff) },
    },
    vertexShader: /* glsl */`
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform float uAlpha;
      uniform float uHex;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        if (uAlpha <= 0.005) discard;
        vec3 n = normalize(vNormalV);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(1.0 - max(0.0, abs(dot(n, v))), 2.3);
        float scan = 0.5 + 0.5 * sin(vLocalPos.z * 14.0 - uTime * 11.0);
        float lattice = 0.5 + 0.5 * sin(vLocalPos.x * 16.0 + uTime * 3.0) * cos(vLocalPos.y * 16.0);
        float pat = mix(0.45 + 0.55 * scan, 0.35 + 0.65 * pow(lattice, 2.0), uHex);
        float aOut = clamp((fresnel * 1.15 + 0.14 * pat) * uAlpha, 0.0, 0.78);
        vec3 col = mix(uColorA, uColorB, clamp(fresnel * 0.75 + scan * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col * (0.9 + pat * 0.65), aOut);
      }
    `,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 0.58, -0.05);
  shieldMesh.scale.set(1.38, 0.92, 2.85);
  shieldMesh.renderOrder = 8;
  carGroup.add(shieldMesh);

  // 3. Forward Prow Breaker Cone (Cataclysm / Berserker / Slingshot / Apex Scalpel)
  const prowGeo = new THREE.ConeGeometry(0.85, 2.8, 4, 1, true);
  prowGeo.rotateX(-Math.PI * 0.5);
  prowGeo.rotateZ(Math.PI * 0.25);
  const prowMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const prowMesh = new THREE.Mesh(prowGeo, prowMat);
  prowMesh.position.set(0, 0.44, -2.55);
  prowMesh.renderOrder = 8;
  carGroup.add(prowMesh);

  // 4. Twin Rear Wingtip Aero Blades / Ribbons
  const bladeGeo = new THREE.PlaneGeometry(0.38, 2.75);
  bladeGeo.rotateX(-Math.PI * 0.5);
  const bladeMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const bladeL = new THREE.Mesh(bladeGeo, bladeMat);
  bladeL.position.set(-0.56, 0.96, 3.32);
  bladeL.renderOrder = 7;
  const bladeR = new THREE.Mesh(bladeGeo, bladeMat);
  bladeR.position.set(0.56, 0.96, 3.32);
  bladeR.renderOrder = 7;
  carGroup.add(bladeL, bladeR);

  // 5. Orbital Halo Nodes (Perpetual Reactor, Laws of Causation, Singularity, Dynamo, Catapult)
  const orbitGroup = new THREE.Group();
  carGroup.add(orbitGroup);
  const orbitNodeGeo = new THREE.OctahedronGeometry(0.16, 0);
  const orbitNodes = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(orbitNodeGeo, m);
    mesh.renderOrder = 8;
    orbitGroup.add(mesh);
    orbitNodes.push({ mesh, mat: m });
  }

  // 6. Pooled World-Space Expanding 3D Shockwave Rings
  const MAX_RINGS = 10;
  const ringGeo = new THREE.PlaneGeometry(2, 2);
  ringGeo.rotateX(-Math.PI * 0.5);
  const ringPool = [];
  for (let i = 0; i < MAX_RINGS; i++) {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      uniforms: {
        uProg: { value: 0 },
        uColorA: { value: new THREE.Color(0xf97316) },
        uColorB: { value: new THREE.Color(0xfef08a) },
      },
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uProg;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float wave = exp(-pow((r - 0.86) * 16.0, 2.0));
          float inner = exp(-pow((r - 0.64) * 18.0, 2.0)) * 0.55;
          float wash = smoothstep(0.42, 0.88, r) * (1.0 - smoothstep(0.88, 1.0, r)) * 0.28;
          float fade = pow(1.0 - uProg, 1.35);
          float intensity = (wave + inner + wash) * fade;
          if (intensity <= 0.01) discard;
          vec3 col = mix(uColorA, uColorB, clamp(wave * 0.85, 0.0, 1.0));
          gl_FragColor = vec4(col * intensity * 1.65, clamp(intensity, 0.0, 0.92));
        }
      `,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;
    scene.add(mesh);
    ringPool.push({ mesh, mat, active: false, elapsed: 0, duration: 0.65, startR: 1.5, maxR: 12 });
  }
  let ringCursor = 0;

  const spawnRing = (x, y, z, colorAHex = 0xf97316, colorBHex = 0xfef08a, maxRadius = 12, duration = 0.65, startRadius = 1.6) => {
    const slot = ringPool[ringCursor];
    ringCursor = (ringCursor + 1) % MAX_RINGS;
    slot.active = true;
    slot.elapsed = 0;
    slot.duration = Math.max(0.22, duration);
    slot.startR = startRadius;
    slot.maxR = maxRadius;
    slot.mat.uniforms.uColorA.value.setHex(colorAHex);
    slot.mat.uniforms.uColorB.value.setHex(colorBHex);
    slot.mat.uniforms.uProg.value = 0;
    slot.mesh.position.set(x, y + 0.14, z);
    slot.mesh.scale.setScalar(startRadius);
    slot.mesh.visible = true;
  };

  // 7. Pooled Car Afterimage Hologram Ghosts (Quantum Warp / Cataclysm / Chrono / Upshift Nitro)
  const MAX_GHOSTS = 5;
  const ghostBodyGeo = new THREE.BoxGeometry(1.18, 0.34, 4.35);
  const ghostWingGeo = new THREE.BoxGeometry(1.92, 0.08, 0.52);
  const ghostRearGeo = new THREE.BoxGeometry(1.12, 0.14, 0.44);
  const ghostPool = [];
  for (let i = 0; i < MAX_GHOSTS; i++) {
    const gMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const root = new THREE.Group();
    const b = new THREE.Mesh(ghostBodyGeo, gMat);
    b.position.y = 0.36;
    const fw = new THREE.Mesh(ghostWingGeo, gMat);
    fw.position.set(0, 0.22, -2.02);
    const rw = new THREE.Mesh(ghostRearGeo, gMat);
    rw.position.set(0, 0.94, 1.98);
    root.add(b, fw, rw);
    root.visible = false;
    root.renderOrder = 7;
    scene.add(root);
    ghostPool.push({ root, mat: gMat, life: 0, maxLife: 0.28 });
  }
  let ghostCursor = 0;
  let ghostSpawnTimer = 0;

  let clock = 0;
  let auraTimer = 0;
  const _cA = new THREE.Color();
  const _cB = new THREE.Color();
  const _tmpCol = new THREE.Color();

  const clear = () => {
    carGroup.visible = false;
    sigilMat.uniforms.uAlpha.value = 0;
    shieldMat.uniforms.uAlpha.value = 0;
    prowMat.opacity = 0;
    bladeMat.opacity = 0;
    for (const o of orbitNodes) o.mat.opacity = 0;
    for (const r of ringPool) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const g of ghostPool) {
      g.life = 0;
      g.root.visible = false;
    }
  };

  const dispose = () => {
    scene.remove(carGroup);
    sigilGeo.dispose(); sigilMat.dispose();
    shieldGeo.dispose(); shieldMat.dispose();
    prowGeo.dispose(); prowMat.dispose();
    bladeGeo.dispose(); bladeMat.dispose();
    orbitNodeGeo.dispose();
    for (const o of orbitNodes) o.mat.dispose();
    ringGeo.dispose();
    for (const r of ringPool) {
      scene.remove(r.mesh);
      r.mat.dispose();
    }
    ghostBodyGeo.dispose();
    ghostWingGeo.dispose();
    ghostRearGeo.dispose();
    for (const g of ghostPool) {
      scene.remove(g.root);
      g.mat.dispose();
    }
  };

  const update = (dt, ctx) => {
    clock += dt;

    // Advance world-space shockwave rings
    for (let i = 0; i < MAX_RINGS; i++) {
      const r = ringPool[i];
      if (!r.active) continue;
      r.elapsed += dt;
      const p = r.elapsed / r.duration;
      if (p >= 1) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - p, 2.4);
      const rad = THREE.MathUtils.lerp(r.startR, r.maxR, easeOut);
      r.mesh.scale.setScalar(rad);
      r.mat.uniforms.uProg.value = p;
    }

    // Advance afterimage ghosts
    for (let i = 0; i < MAX_GHOSTS; i++) {
      const g = ghostPool[i];
      if (g.life <= 0) continue;
      g.life -= dt;
      if (g.life <= 0) {
        g.root.visible = false;
        continue;
      }
      const f = g.life / g.maxLife;
      g.mat.opacity = f * 0.34;
    }

    if (!ctx || ctx.disabled || !ctx.carPos || !Array.isArray(ctx.traitIds) || ctx.traitIds.length === 0) {
      carGroup.visible = false;
      return;
    }

    const ids = ctx.traitIds;
    const has = (id) => ids.includes(id);
    const spd = Math.abs(ctx.carSpeed || 0);
    const yaw = ctx.carYaw || 0;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const isHub = Boolean(ctx.isHub);
    const scaleFactor = isHub ? 0.65 : 1.0;

    carGroup.visible = true;
    carGroup.position.copy(ctx.carPos);
    carGroup.rotation.set(ctx.carPitch || 0, yaw, ctx.carRoll || 0, 'YXZ');

    // ---- Determine 3D Car Layers from active/equipped traits ----
    let sigilA = 0, sigilMode = 0, sigilC1 = 0x38bdf8, sigilC2 = 0xffffff, sigilScale = 1.0;
    let shieldA = 0, shieldHex = 0.5, shieldC1 = 0xf97316, shieldC2 = 0xffffff, shieldScale = 1.0;
    let bladeA = 0, bladeC = 0xa855f7, bladeLen = 1.0;
    let prowA = 0, prowC = 0xef4444, prowScale = 1.0;
    let orbitA = 0, orbitC1 = 0xfde047, orbitC2 = 0xa855f7, orbitRad = 1.55, orbitSpd = 2.6, orbitY = 0.92;
    let ghostCol = null, ghostRate = 0;

    const ab = ctx.abilityActiveId;

    // 1) Sigil Priority (Abilities -> Major Trigger States -> Ambient Signature)
    if (ab === 'cataclysm') {
      sigilA = 0.85; sigilMode = 5; sigilC1 = 0xef4444; sigilC2 = 0xfde047; sigilScale = 1.02;
      prowA = 0.72; prowC = 0xef4444; prowScale = 1.08 + 0.10 * Math.sin(clock * 28);
      bladeA = 0.68; bladeC = 0xef4444; bladeLen = 1.25;
      ghostCol = 0xef4444; ghostRate = 0.045;
    } else if (ab === 'chrono_apex') {
      sigilA = 0.78; sigilMode = 1; sigilC1 = 0xa855f7; sigilC2 = 0xfde047; sigilScale = 1.15;
      bladeA = 0.52; bladeC = 0xc084fc; bladeLen = 1.35;
      ghostCol = 0xa855f7; ghostRate = 0.065;
    } else if (ab === 'singularity_vortex') {
      sigilA = 0.86; sigilMode = 3; sigilC1 = 0x6366f1; sigilC2 = 0xf472b6; sigilScale = 1.52;
      orbitA = 0.88; orbitC1 = 0x818cf8; orbitC2 = 0xf472b6; orbitRad = 2.25; orbitSpd = 6.2; orbitY = 0.68;
    } else if (ab === 'crimson_overclock') {
      sigilA = 0.72; sigilMode = 5; sigilC1 = 0xef4444; sigilC2 = 0xfacc15; sigilScale = 1.12;
      bladeA = 0.72; bladeC = 0xef4444; bladeLen = 1.55;
    } else if (ab === 'anarchy_shockwave') {
      sigilA = 0.75; sigilMode = 2; sigilC1 = 0xf97316; sigilC2 = 0xfef08a; sigilScale = 1.22;
    } else if (ctx.causationKarmaS > 0 || ctx.causationReactionS > 0) {
      sigilA = 0.88; sigilMode = 2; sigilC1 = 0xf97316; sigilC2 = 0xc084fc; sigilScale = 1.34;
      if (ctx.causationReactionS > 0 && bladeA <= 0) {
        bladeA = 0.64; bladeC = 0xf97316; bladeLen = 1.48;
      }
      if (!ghostCol) { ghostCol = ctx.causationKarmaS > 0 ? 0xf97316 : 0xc084fc; ghostRate = 0.082; }
    } else if (has('drift_typhoon') && ctx.driftActive) {
      sigilA = 0.48 + (ctx.driftLevel || 0) * 0.14; sigilMode = 3; sigilC1 = 0xa855f7; sigilC2 = 0xfb923c; sigilScale = 1.05 + (ctx.driftLevel || 0) * 0.12;
    } else if (has('bloodhound_protocol') && (ctx.hunterActive || isHub)) {
      sigilA = ctx.hunterActive ? 0.66 : 0.24; sigilMode = 4; sigilC1 = 0xf97316; sigilC2 = 0xef4444; sigilScale = 1.12;
    } else if (has('tyre_whisperer') && (ctx.cleanAirActive || isHub)) {
      sigilA = ctx.cleanAirActive ? 0.56 : 0.22; sigilMode = 0; sigilC1 = 0xc084fc; sigilC2 = 0x34d399; sigilScale = 1.02;
    } else if (has('last_place_fury') && (ctx.finalLapActive || isHub)) {
      sigilA = ctx.finalLapActive ? 0.62 : 0.20; sigilMode = 5; sigilC1 = 0x10b981; sigilC2 = 0xfde047; sigilScale = 1.08;
    } else if (has('laws_of_causation')) {
      sigilA = 0.38 + (ctx.causationCharge || 0) * 0.44; sigilMode = 2; sigilC1 = 0xf97316; sigilC2 = 0xc084fc; sigilScale = 1.15;
    } else if (has('reinforced_aero') && ctx.autoRepairActive) {
      sigilA = 0.32; sigilMode = 2; sigilC1 = 0x94a3b8; sigilC2 = 0xe2e8f0; sigilScale = 0.96;
    }

    // 2) Energy Shield / Phase Dome
    if (ab === 'quantum_warp') {
      shieldA = 0.68; shieldHex = 0.15; shieldC1 = 0x06b6d4; shieldC2 = 0xf8fafc; shieldScale = 1.06;
      ghostCol = 0x06b6d4; ghostRate = 0.048;
    } else if (ctx.secondWindInvulnS > 0) {
      shieldA = 0.74; shieldHex = 1.0; shieldC1 = has('launch_clutch') && ctx.holeshotBurstS > 0 ? 0xfbbf24 : 0xf97316; shieldC2 = 0xfef08a; shieldScale = 1.10;
    } else if (ctx.causationKarmaS > 0) {
      shieldA = 0.70; shieldHex = 1.0; shieldC1 = 0xf97316; shieldC2 = 0xc084fc; shieldScale = 1.08;
    } else if (has('phoenix_underdog') && ctx.bottomTwoShieldActive) {
      shieldA = 0.42 + 0.10 * Math.sin(clock * 6); shieldHex = 0.8; shieldC1 = 0xa855f7; shieldC2 = 0xf472b6; shieldScale = 1.03;
    } else if (has('apex_sovereign') && ctx.isOffTrack) {
      shieldA = 0.38; shieldHex = 0.6; shieldC1 = 0x34d399; shieldC2 = 0xf97316; shieldScale = 1.02;
    }

    // 3) Wingtip Blades / Side Flank Fins
    if (bladeA <= 0) {
      if (has('drs_overdrive') && (ctx.drsActive || isHub)) {
        bladeA = ctx.drsActive ? 0.66 : 0.22; bladeC = 0xa855f7; bladeLen = ctx.drsActive ? 1.45 : 0.85;
      } else if (has('apex_predator') && (ctx.overtakeSurgeS > 0 || isHub)) {
        bladeA = ctx.overtakeSurgeS > 0 ? (0.42 + (ctx.overtakeStacks || 1) * 0.18) : 0.18; bladeC = 0xa3e635; bladeLen = 1.0 + (ctx.overtakeStacks || 1) * 0.28;
      } else if (has('phoenix_underdog') && (ctx.comebackFactor > 0.12 || isHub)) {
        bladeA = Math.max(0.18, (ctx.comebackFactor || 0) * 0.58); bladeC = 0xf472b6; bladeLen = 0.9 + (ctx.comebackFactor || 0) * 0.55;
      } else if (has('last_place_fury') && ctx.finalLapActive) {
        bladeA = 0.54; bladeC = 0x10b981; bladeLen = 1.35;
      } else if (has('phantom_slipstream') && (ctx.upshiftNitroS > 0 || spd > 18)) {
        bladeA = ctx.upshiftNitroS > 0 ? 0.58 : 0.16; bladeC = 0x38bdf8; bladeLen = ctx.upshiftNitroS > 0 ? 1.3 : 0.8;
        if (ctx.upshiftNitroS > 0 && !ghostCol) { ghostCol = 0xfb923c; ghostRate = 0.11; }
      }
    }

    // 4) Nose Prow Crest
    if (prowA <= 0) {
      if (has('berserker_chassis') && (ctx.rageBurstT > 0 || spd > 8 || isHub)) {
        prowA = ctx.rageBurstT > 0 ? 0.64 : 0.24; prowC = ctx.rageBurstT > 0 ? 0xef4444 : 0xea580c; prowScale = ctx.rageBurstT > 0 ? 1.25 : 0.92;
      } else if (has('slipstream_magnet') && (ctx.slingshotCharge > 0.18 || ctx.slingshotBurstS > 0)) {
        prowA = ctx.slingshotBurstS > 0 ? 0.58 : 0.18 + ctx.slingshotCharge * 0.35; prowC = 0x22d3ee; prowScale = 0.95;
      } else if (has('apex_bite') && (ctx.trailBrake > 0.2 || ctx.brake > 0.35)) {
        prowA = 0.42; prowC = 0x60a5fa; prowScale = 0.82;
      }
    }

    // 5) Orbital Halo Nodes
    if (orbitA <= 0) {
      if (has('laws_of_causation')) {
        orbitA = 0.95; orbitC1 = 0xf97316; orbitC2 = 0xc084fc; orbitRad = 1.62; orbitSpd = (ctx.causationKarmaS > 0 || ctx.causationReactionS > 0) ? 6.8 : 2.8; orbitY = 1.02;
      } else if (has('immortal_v10')) {
        orbitA = 0.76; orbitC1 = 0xf59e0b; orbitC2 = 0xfef08a; orbitRad = 1.15; orbitSpd = ctx.ersActive ? 6.4 : 2.8; orbitY = 1.05;
      } else if (has('drift_capacitor') && (ctx.driftActive || isHub)) {
        orbitA = ctx.driftActive ? 0.82 : 0.35; orbitC1 = 0x10b981; orbitC2 = 0x38bdf8; orbitRad = 1.32; orbitSpd = 4.6; orbitY = 0.72;
      } else if (has('featherweight_weave') && ((ctx.hairpinCharge || 0) > 0.1 || ctx.hairpinBurstS > 0 || isHub)) {
        const ch = ctx.hairpinCharge || 0;
        orbitA = ctx.hairpinBurstS > 0 ? 0.85 : (0.28 + ch * 0.55);
        orbitC1 = 0x34d399; orbitC2 = 0xa7f3d0;
        orbitRad = 1.55 - ch * 0.65;
        orbitSpd = 2.6 + ch * 6.5;
        orbitY = 0.78;
      } else if (has('apex_sovereign')) {
        orbitA = ctx.isOffTrack ? 0.82 : 0.38; orbitC1 = 0x34d399; orbitC2 = 0xf97316; orbitRad = 0.72; orbitSpd = 2.4; orbitY = 1.24;
      }
    }

    // Apply mesh uniforms & transforms
    sigilMesh.visible = sigilA > 0.01;
    if (sigilMesh.visible) {
      sigilMat.uniforms.uTime.value = clock;
      sigilMat.uniforms.uAlpha.value = sigilA * (0.85 + 0.15 * Math.sin(clock * 6));
      sigilMat.uniforms.uMode.value = sigilMode;
      sigilMat.uniforms.uColorA.value.setHex(sigilC1);
      sigilMat.uniforms.uColorB.value.setHex(sigilC2);
      sigilMesh.scale.setScalar(sigilScale);
    }

    shieldMesh.visible = shieldA > 0.01;
    if (shieldMesh.visible) {
      shieldMat.uniforms.uTime.value = clock;
      shieldMat.uniforms.uAlpha.value = shieldA;
      shieldMat.uniforms.uHex.value = shieldHex;
      shieldMat.uniforms.uColorA.value.setHex(shieldC1);
      shieldMat.uniforms.uColorB.value.setHex(shieldC2);
      shieldMesh.scale.set(1.38 * shieldScale, 0.92 * shieldScale, 2.85 * shieldScale);
    }

    prowMesh.visible = prowA > 0.01;
    if (prowMesh.visible) {
      prowMat.color.setHex(prowC);
      prowMat.opacity = prowA;
      prowMesh.scale.set(prowScale, prowScale, prowScale);
    }

    bladeL.visible = bladeR.visible = bladeA > 0.01;
    if (bladeL.visible) {
      bladeMat.color.setHex(bladeC);
      bladeMat.opacity = bladeA;
      bladeL.scale.set(1, 1, bladeLen);
      bladeR.scale.set(1, 1, bladeLen);
      const zCenter = 1.95 + 1.37 * bladeLen;
      bladeL.position.z = zCenter;
      bladeR.position.z = zCenter;
    }

    for (let i = 0; i < orbitNodes.length; i++) {
      const o = orbitNodes[i];
      o.mesh.visible = orbitA > 0.01;
      if (o.mesh.visible) {
        const ang = clock * orbitSpd + (i / orbitNodes.length) * Math.PI * 2;
        o.mesh.position.set(
          Math.cos(ang) * orbitRad,
          orbitY + Math.sin(clock * 4 + i * 2.1) * 0.14,
          Math.sin(ang) * (orbitRad * 1.15)
        );
        o.mesh.rotation.y = ang * 1.8;
        o.mesh.rotation.x = clock * 2.5;
        o.mat.color.setHex(i % 2 === 0 ? orbitC1 : orbitC2);
        o.mat.opacity = orbitA;
      }
    }

    // Spawn afterimage hologram ghosts when warping/dashing
    if (ghostCol !== null && spd > 10 && !isHub) {
      ghostSpawnTimer -= dt;
      if (ghostSpawnTimer <= 0) {
        ghostSpawnTimer = ghostRate;
        const g = ghostPool[ghostCursor];
        ghostCursor = (ghostCursor + 1) % MAX_GHOSTS;
        g.root.position.copy(ctx.carPos);
        g.root.rotation.set(ctx.carPitch || 0, yaw, ctx.carRoll || 0, 'YXZ');
        g.mat.color.setHex(ghostCol);
        g.mat.opacity = 0.34;
        g.maxLife = 0.24;
        g.life = 0.24;
        g.root.visible = true;
      }
    } else if (ghostCol !== null && spd > 10 && isHub) {
      ghostSpawnTimer -= dt;
      if (ghostSpawnTimer <= 0) {
        ghostSpawnTimer = ghostRate * 1.3;
        const g = ghostPool[ghostCursor];
        ghostCursor = (ghostCursor + 1) % MAX_GHOSTS;
        g.root.position.copy(ctx.carPos);
        g.root.rotation.set(ctx.carPitch || 0, yaw, ctx.carRoll || 0, 'YXZ');
        g.mat.color.setHex(ghostCol);
        g.mat.opacity = 0.28;
        g.maxLife = 0.20;
        g.life = 0.20;
        g.root.visible = true;
      }
    }

    // ---- Continuous Per-Trait Particle Choreography (~28 Hz emit cadence) ----
    auraTimer += dt;
    if (auraTimer < 0.036 || !ctx.pendingImpacts) return;
    auraTimer = 0;

    const pushAura = (sub, rgb, rgb2 = null, sev = 0.6, count = 2, extra = null) => {
      ctx.pendingImpacts.push({
        kind: 'traitAura',
        sub,
        x: ctx.carPos.x,
        y: ctx.carPos.y,
        z: ctx.carPos.z,
        dx: fx,
        dz: fz,
        carSpeed: spd,
        severity: sev * scaleFactor,
        count: Math.max(1, Math.round(count * scaleFactor)),
        rgb,
        rgb2,
        ...extra,
      });
    };

    const pushBeam = (fromPos, toPos, rgb, rgb2 = null, count = 2) => {
      if (!fromPos || !toPos) return;
      ctx.pendingImpacts.push({
        kind: 'traitBeam',
        x: fromPos.x,
        y: fromPos.y,
        z: fromPos.z,
        tx: toPos.x,
        ty: toPos.y,
        tz: toPos.z,
        rgb,
        rgb2,
        count,
      });
    };

    // Normal Tier (7)
    if (has('backmarker_surge') && ((ctx.comebackFactor || 0) > 0.08 || (isHub && spd > 3))) {
      const cf = Math.max(isHub ? 0.45 : 0, ctx.comebackFactor || 0);
      pushAura('flanks', [0.35, 1.55, 2.35], [0.85, 1.15, 1.45], 0.4 + cf * 0.55, Math.ceil(1 + cf * 3));
    }
    if (has('slipstream_magnet')) {
      if ((ctx.slingshotCharge || 0) > 0.14 && ctx.vampTargetPos) {
        pushBeam(ctx.carPos, ctx.vampTargetPos, [0.22, 1.95, 2.35], [1.2, 2.1, 2.4], 2);
        pushAura('nose', [0.22, 1.95, 2.35], null, 0.55, 2);
      } else if (ctx.slingshotBurstS > 0 || (isHub && spd > 6)) {
        pushAura('nose', [0.22, 1.95, 2.35], [1.6, 2.1, 2.4], 0.72, 3);
      }
    }
    if (has('apex_bite') && (ctx.trailBrake > 0.18 || ctx.brake > 0.35 || (isHub && Math.abs(ctx.steer || 0) > 0.45 && spd > 8))) {
      pushAura('frontWheels', [0.45, 1.45, 2.55], [1.75, 2.05, 2.45], 0.75, 3);
    }
    if (has('reinforced_aero') && (ctx.autoRepairActive || (isHub && Math.random() < 0.45))) {
      pushAura('upward', [1.45, 1.65, 2.05], [2.1, 2.2, 2.4], 0.52, 2);
    }
    if (has('kerb_dancer') && (ctx.onKerb || (isHub && Math.random() < 0.35))) {
      pushAura(ctx.onKerb ? 'wheels' : 'upward', [2.35, 0.42, 0.42], [1.95, 2.05, 2.2], ctx.onKerb ? 0.85 : 0.42, ctx.onKerb ? 4 : 1);
    }
    if (has('launch_clutch') && (ctx.countdownRevActive || ctx.holeshotBurstS > 0 || (isHub && spd > 4 && spd < 32))) {
      pushAura('exhaust', [2.45, 1.65, 0.22], [2.1, 2.1, 1.8], ctx.holeshotBurstS > 0 ? 0.95 : 0.55, ctx.holeshotBurstS > 0 ? 4 : 2);
    }
    if (has('kinetic_scavenger') && ((ctx.brake > 0.25 && spd > 12) || (isHub && Math.random() < 0.35))) {
      pushAura('upward', [0.32, 2.15, 1.25], [2.35, 1.85, 0.35], 0.58, 2);
    }

    // Genesis Tier (6)
    if (has('last_place_fury') && (ctx.finalLapActive || (isHub && spd > 4))) {
      pushAura('wingtips', [0.22, 2.25, 1.15], [2.45, 2.05, 0.28], ctx.finalLapActive ? 0.92 : 0.48, ctx.finalLapActive ? 4 : 2);
    }
    if (has('drift_capacitor') && (ctx.driftActive || (isHub && Math.random() < 0.35))) {
      pushAura('wheels', [0.22, 2.25, 1.25], [0.35, 1.65, 2.45], ctx.driftActive ? 0.82 : 0.4, ctx.driftActive ? 3 : 1);
    }
    if (has('cryo_compound') && (spd > 15 || isHub)) {
      if (Math.random() < (isHub ? 0.32 : 0.55)) {
        pushAura('coolMist', [0.38, 2.15, 2.45], [0.22, 2.05, 1.35], 0.52, 2);
      }
    }
    if (has('slipstream_vortex')) {
      if (ctx.vampTargetPos) {
        pushBeam(ctx.vampTargetPos, ctx.carPos, [0.15, 2.15, 1.35], [0.25, 2.25, 2.35], 3);
        pushAura('upward', [0.22, 2.15, 1.35], [0.45, 2.35, 2.25], 0.65, 2);
      } else if (isHub && Math.random() < 0.45) {
        pushAura('nose', [0.15, 1.95, 1.25], [0.25, 2.05, 2.35], 0.45, 2);
      }
    }
    if (has('apex_predator') && (ctx.overtakeSurgeS > 0 || (isHub && spd > 6))) {
      const stacks = ctx.overtakeStacks || 1;
      pushAura('flanks', [1.15, 2.35, 0.25], [0.22, 2.15, 1.15], 0.6 + stacks * 0.22, 2 + stacks);
    }
    if (has('featherweight_weave') && ((ctx.hairpinCharge || 0) > 0.14 || ctx.hairpinBurstS > 0 || (isHub && Math.random() < 0.4))) {
      pushAura(ctx.hairpinBurstS > 0 ? 'exhaust' : 'vortex', [0.35, 2.35, 1.45], [1.45, 2.45, 1.85], ctx.hairpinBurstS > 0 ? 0.9 : 0.55, 3);
    }

    // Nexus Tier (5 + 1 TOTALITY)
    if (has('phoenix_underdog') && ((ctx.comebackFactor || 0) > 0.10 || ctx.bottomTwoShieldActive || (isHub && spd > 4))) {
      pushAura('wingtips', [1.75, 0.52, 2.45], [2.45, 0.55, 1.65], 0.65 + (ctx.comebackFactor || 0) * 0.4, 3);
    }
    if (has('drs_overdrive') && (ctx.drsActive || (isHub && ctx.drsOpen))) {
      pushAura('wingtips', [1.65, 0.42, 2.55], [0.35, 1.75, 2.55], 0.85, 4);
    }
    if (has('tyre_whisperer') && (ctx.cleanAirActive || (isHub && spd > 4))) {
      pushAura('coolMist', [1.75, 0.95, 2.55], [0.38, 2.25, 1.45], 0.58, 2);
    }
    if (has('kinetic_reactor') && ((ctx.thermalOverdriveFactor || 0) > 0.06 || (isHub && spd > 8))) {
      const tf = Math.max(isHub ? 0.4 : 0, ctx.thermalOverdriveFactor || 0);
      pushAura('wheels', [1.65, 0.35, 2.45], [2.55, 2.05, 0.22], 0.48 + tf * 0.55, Math.ceil(1 + tf * 3));
      if (tf > 0.28) pushAura('exhaust', [2.55, 2.05, 0.22], [1.65, 0.35, 2.45], 0.72, 2);
    }
    if (has('drift_typhoon') && (ctx.driftActive || (isHub && Math.random() < 0.35))) {
      pushAura('vortex', [1.65, 0.42, 2.55], [2.55, 1.05, 0.25], 0.68 + (ctx.driftLevel || 0) * 0.15, 3);
    }
    if (has('laws_of_causation')) {
      if (ctx.causationKarmaS > 0 || ctx.causationReactionS > 0) {
        pushAura('vortex', [2.55, 0.95, 0.22], [1.85, 0.48, 2.55], 1.0, 4);
        pushAura('wingtips', [2.55, 1.35, 0.25], [2.15, 0.65, 2.55], 0.85, 2);
        if (ctx.causationReactionS > 0) pushAura('coolMist', [2.55, 1.05, 0.28], [1.85, 0.55, 2.55], 0.72, 2);
      } else if ((ctx.causationCharge || 0) > 0.14 || (isHub && Math.random() < 0.55)) {
        pushAura('upward', [2.55, 0.95, 0.22], [1.85, 0.48, 2.55], 0.56 + (ctx.causationCharge || 0) * 0.35, 2);
      }
    }

    // Anarchy Passives (7)
    if (has('titanium_monocoque') && (ctx.secondWindInvulnS > 0 || (isHub && Math.random() < 0.32))) {
      pushAura('flanks', [2.55, 0.95, 0.22], [2.15, 2.25, 2.45], ctx.secondWindInvulnS > 0 ? 0.95 : 0.45, ctx.secondWindInvulnS > 0 ? 4 : 1);
    }
    if (has('bloodhound_protocol')) {
      if (ctx.hunterActive && ctx.hunterTargetPos) {
        pushBeam(ctx.carPos, ctx.hunterTargetPos, [2.55, 0.42, 0.18], [2.45, 0.18, 0.18], 2);
        pushAura('nose', [2.55, 0.72, 0.18], [2.45, 0.18, 0.18], 0.72, 2);
      } else if (isHub && Math.random() < 0.4) {
        pushAura('nose', [2.55, 0.65, 0.18], [2.35, 0.18, 0.18], 0.45, 2);
      }
    }
    if (has('zero_lift_madness') && (spd > 28 || isHub)) {
      const highSpd = spd > 61 ? 1.0 : 0.45;
      pushAura('exhaust', [2.55, 0.95, 0.18], [2.55, 2.05, 0.22], highSpd, spd > 61 ? 3 : 2);
      if (spd > 61) pushAura('vortex', [2.55, 2.05, 0.22], null, 0.65, 1);
    }
    if (has('berserker_chassis') && (ctx.rageBurstT > 0 || spd > 18 || isHub)) {
      pushAura('nose', [2.45, 0.45, 0.15], [2.45, 0.85, 0.75], ctx.rageBurstT > 0 ? 0.95 : 0.48, ctx.rageBurstT > 0 ? 4 : 2);
    }
    if (has('phantom_slipstream') && (ctx.upshiftNitroS > 0 || spd > 18 || isHub)) {
      pushAura(ctx.upshiftNitroS > 0 ? 'exhaust' : 'flanks', [2.55, 0.98, 0.25], [0.35, 1.85, 2.55], ctx.upshiftNitroS > 0 ? 0.92 : 0.44, ctx.upshiftNitroS > 0 ? 4 : 2);
    }
    if (has('apex_sovereign') && (ctx.isOffTrack || (isHub && Math.random() < 0.45))) {
      pushAura(ctx.isOffTrack ? 'wheels' : 'crown', [0.35, 2.25, 1.35], [2.55, 1.05, 0.18], ctx.isOffTrack ? 0.95 : 0.48, ctx.isOffTrack ? 4 : 2);
    }
    if (has('immortal_v10') && (ctx.ersActive || spd > 12 || isHub)) {
      pushAura(ctx.ersActive ? 'coolMist' : 'upward', [2.55, 1.65, 0.18], [2.55, 2.35, 0.68], ctx.ersActive ? 0.72 : 0.42, 2);
    }

    // Anarchy Active Abilities (6) — continuous active field FX
    if (ab === 'crimson_overclock') {
      pushAura('exhaust', [2.55, 0.18, 0.18], [2.55, 2.05, 0.18], 1.0, 4);
      pushAura('wingtips', [2.55, 0.18, 0.18], [2.55, 2.05, 0.18], 0.9, 2);
    } else if (ab === 'chrono_apex') {
      pushAura('wheels', [1.75, 0.45, 2.55], [2.55, 2.25, 0.35], 0.88, 3);
      pushAura('vortex', [1.75, 0.45, 2.55], null, 0.72, 2);
    } else if (ab === 'anarchy_shockwave') {
      pushAura('upward', [2.55, 0.95, 0.18], [2.55, 2.35, 0.75], 0.92, 4);
    } else if (ab === 'quantum_warp') {
      pushAura('flanks', [0.18, 2.15, 2.55], [2.25, 2.45, 2.55], 0.95, 4);
    } else if (ab === 'singularity_vortex') {
      pushAura('vortex', [0.85, 0.45, 2.55], [2.45, 0.45, 1.75], 0.96, 4);
      if (Array.isArray(ctx.vortexTargetPositions)) {
        for (let k = 0; k < ctx.vortexTargetPositions.length; k++) {
          pushBeam(ctx.vortexTargetPositions[k], ctx.carPos, [0.85, 0.45, 2.55], [2.45, 0.45, 1.75], 2);
        }
      }
    } else if (ab === 'cataclysm') {
      pushAura('nose', [2.6, 0.22, 0.14], [2.55, 2.15, 0.22], 1.0, 4);
      pushAura('wingtips', [2.6, 0.22, 0.14], [2.55, 2.15, 0.22], 0.95, 3);
    }
  };

  return {
    spawnRing,
    update,
    clear,
    dispose,
  };
}

