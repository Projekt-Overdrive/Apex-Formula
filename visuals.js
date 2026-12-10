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

  // 5. Lush Mowed Circuit Grass
  const [gC, gX] = makeCanvas(256, 256);
  gX.fillStyle = '#2B4721';
  gX.fillRect(0, 0, 256, 256);
  for (let stripe = 0; stripe < 256; stripe += 32) {
    gX.fillStyle = (stripe / 32) % 2 === 0 ? 'rgba(255,255,255,0.036)' : 'rgba(0,0,0,0.045)';
    gX.fillRect(stripe, 0, 32, 256);
  }
  const gImg = gX.getImageData(0, 0, 256, 256);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const j = (Math.random() - 0.5) * 28;
    gImg.data[i] += j * 0.65;
    gImg.data[i + 1] += j;
    gImg.data[i + 2] += j * 0.45;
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

  return {
    asphalt,
    asphaltRough,
    runoff,
    kerb,
    grass,
    barrier,
    fence,
    pitFacade,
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
    dispose: () => mats.forEach((m) => m.dispose()),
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

  const groundAt = (x, z, step = 6) => {
    let minD2 = Infinity;
    let wSum = 0;
    let ySum = 0;
    for (let i = 0; i < N; i += step) {
      const s = samples[i];
      if (s.isBridge) continue;
      const d2 = (x - s.point.x) ** 2 + (z - s.point.z) ** 2;
      if (d2 < minD2) minD2 = d2;
      const w = 1 / ((d2 + 220) * (d2 + 220));
      wSum += w;
      ySum += w * s.point.y;
    }
    const smoothY = wSum > 0 ? ySum / wSum : 0;
    const blend = THREE.MathUtils.smoothstep(Math.sqrt(minD2), 24, 165);
    return smoothY - 1.45 + blend * (Math.sin(x * 0.008) * Math.cos(z * 0.007) * 6.5 + 1.2);
  };

  // High-density crack-free terrain
  const tGeo = tg(new THREE.PlaneGeometry(2500, 2500, 172, 172));
  tGeo.rotateX(-Math.PI / 2);
  const pa = tGeo.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, groundAt(pa.getX(i), pa.getZ(i), 4));
  tGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(tGeo, tm(new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.94 })));
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Gradient Sky Dome + Sun Bloom Disc + Soft Distant Cloud Cards
  const skyGeo = tg(new THREE.SphereGeometry(1850, 32, 20));
  const skyPos = skyGeo.attributes.position;
  const skyCol = new Float32Array(skyPos.count * 3);
  const cHorizon = new THREE.Color(circuit.meta.fogColor);
  const cMid = new THREE.Color(circuit.meta.skyColor);
  const cZenith = new THREE.Color(circuit.meta.skyColor).lerp(new THREE.Color('#0f2b68'), 0.48);
  const cWarmGlow = new THREE.Color(circuit.meta.id === 'spa' ? '#f1f5f9' : '#ffd29d');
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
  group.add(new THREE.Mesh(skyGeo, tm(new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }))));

  const sunSprite = new THREE.Sprite(tm(new THREE.SpriteMaterial({
    map: tex.spark, color: circuit.meta.id === 'spa' ? 0xf8fafc : 0xffdfaa,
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

  // Track Asphalt + FIA Textured Runoff Aprons + Catch Fences + Safety Barriers
  const rv = [], ru = [], ri = [];
  const dv = [], du = [], di = [];
  const blv = [], blu = [], bli = [];
  const brv = [], bru = [], bri = [];
  const flv = [], flu = [], fli = [];
  const frv = [], fru = [], fri = [];
  const segLen = circuit.totalLength / N;
  const tmpR = new THREE.Vector3();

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
  const roadMesh = new THREE.Mesh(rGeo, tm(new THREE.MeshStandardMaterial({
    map: tex.asphalt, roughness: 0.94, roughnessMap: tex.asphaltRough, bumpMap: tex.asphaltRough, bumpScale: 0.025, metalness: 0.06,
  })));
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const dGeo = tg(new THREE.BufferGeometry());
  dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dv, 3));
  dGeo.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2));
  dGeo.setIndex(di);
  dGeo.computeVertexNormals();
  const runoffMesh = new THREE.Mesh(dGeo, tm(new THREE.MeshStandardMaterial({ map: tex.runoff, roughness: 0.9 })));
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

  // Start/Finish Line, FIA Grid Slot Brackets, Gantry Banner & 5-Light Pod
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

  // Authentic Yellow/White FIA Starting Grid Brackets
  const slotMat = tm(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
  const slotSideMat = tm(new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
  const slotFrontGeo = tg(new THREE.PlaneGeometry(2.2, 0.22));
  const slotArmGeo = tg(new THREE.PlaneGeometry(0.18, 1.3));
  for (let gSlot = 0; gSlot < 8; gSlot++) {
    const dBack = 10 + gSlot * 9.5;
    const gt = (1 - dBack / circuit.totalLength) % 1;
    const gs = samples[Math.floor(gt * N) % N];
    const glat = gSlot % 2 === 0 ? -3.0 : 3.0;
    const gsQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), gs.tangent.clone().setY(0).normalize());
    const boxGrp = new THREE.Group();
    boxGrp.position.copy(gs.point).addScaledVector(gs.right, glat).addScaledVector(gs.tangent, 2.15);
    boxGrp.position.y += 0.063;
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

  // Detailed Pit Lane Garages, Race Control Glass Tower, Crowded Grandstands & Stadium Floodlights
  const archGroup = new THREE.Group();
  archGroup.position.copy(s0.point);
  archGroup.quaternion.copy(s0Q);
  const pitMat = tm(new THREE.MeshStandardMaterial({ map: tex.pitFacade, roughness: 0.45, metalness: 0.25 }));
  const pitWallMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.6, metalness: 0.3 }));
  const roofMat = tm(new THREE.MeshStandardMaterial({ color: 0xdbdfe6, roughness: 0.36, metalness: 0.5 }));
  const seatMat = tm(new THREE.MeshStandardMaterial({ map: tex.crowd, roughness: 0.82 }));
  const glassMat = tm(new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, metalness: 0.78, roughness: 0.1, clearcoat: 1 }));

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

  // Circuit-Specific Landmarks (Suzuka Ferris Wheel, Monaco Harbour & Tunnel, Silverstone Wing, Interlagos Lago)
  if (circuit.meta.id === 'suzuka') {
    const fwGrp = new THREE.Group();
    const sMid = samples[Math.floor(0.18 * N) % N];
    fwGrp.position.set(sMid.point.x + 150, groundAt(sMid.point.x + 150, sMid.point.z - 120) + 46, sMid.point.z - 120);
    fwGrp.rotation.y = 0.55;
    const fwRim = new THREE.Mesh(
      tg(new THREE.TorusGeometry(36, 1.1, 8, 36)),
      tm(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 1.4 }))
    );
    const fwHub = new THREE.Mesh(
      tg(new THREE.CylinderGeometry(2.8, 2.8, 4, 12)),
      tm(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 }))
    );
    fwHub.rotation.x = Math.PI / 2;
    const fwLegGeo = tg(new THREE.CylinderGeometry(0.9, 1.4, 52, 6));
    const legL = new THREE.Mesh(fwLegGeo, gMat);
    legL.position.set(-14, -24, 0);
    legL.rotation.z = -0.26;
    const legR = new THREE.Mesh(fwLegGeo, gMat);
    legR.position.set(14, -24, 0);
    legR.rotation.z = 0.26;
    fwGrp.add(fwRim, fwHub, legL, legR);
    group.add(fwGrp);
  } else if (circuit.meta.id === 'monaco') {
    // Mediterranean Harbour Water & Seawall + Portier Tunnel Arches
    const sea = new THREE.Mesh(
      tg(new THREE.PlaneGeometry(980, 760)),
      tm(new THREE.MeshPhysicalMaterial({ color: 0x0b4f7a, roughness: 0.14, metalness: 0.25, clearcoat: 0.85 }))
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(360, -0.35, 360);
    group.add(sea);

    const tunMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.65, metalness: 0.2 }));
    const tunStripMat = tm(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 1.4 }));
    for (let k = Math.floor(0.45 * N); k <= Math.floor(0.54 * N); k += 4) {
      const ts = samples[k % N];
      const ag = new THREE.Group();
      ag.position.copy(ts.point);
      ag.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), ts.tangent.clone().setY(0).normalize());
      const archRoof = new THREE.Mesh(tg(new THREE.BoxGeometry((hw + 4.4) * 2, 0.7, 8.2)), tunMat);
      archRoof.position.set(0, 6.2, 0);
      const archWallL = new THREE.Mesh(tg(new THREE.BoxGeometry(0.9, 6.4, 8.2)), tunMat);
      archWallL.position.set(-(hw + 4.1), 3.1, 0);
      const archWallR = new THREE.Mesh(tg(new THREE.BoxGeometry(0.9, 6.4, 8.2)), tunMat);
      archWallR.position.set(hw + 4.1, 3.1, 0);
      const lamp = new THREE.Mesh(tg(new THREE.BoxGeometry(2.6, 0.18, 4.4)), tunStripMat);
      lamp.position.set(0, 5.75, 0);
      ag.add(archRoof, archWallL, archWallR, lamp);
      group.add(ag);
    }
  } else if (circuit.meta.id === 'silverstone') {
    const wingRoof = new THREE.Mesh(
      tg(new THREE.BoxGeometry(16, 0.7, 140)),
      tm(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.55, roughness: 0.3 }))
    );
    wingRoof.position.set(-(hw + 14.5), 7.45, -18);
    wingRoof.rotation.z = -0.09;
    archGroup.add(wingRoof);
  } else if (circuit.meta.id === 'interlagos') {
    const lake = new THREE.Mesh(
      tg(new THREE.CircleGeometry(180, 32)),
      tm(new THREE.MeshPhysicalMaterial({ color: 0x134e6f, roughness: 0.18, metalness: 0.2 }))
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(-590, -2.5, 40);
    group.add(lake);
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

  // Instanced Forest Trees (varied conifer heights & colors outside runoff zones)
  const treeCount = 260;
  const trunkGeo = tg(new THREE.CylinderGeometry(0.24, 0.42, 3.6, 6));
  trunkGeo.translate(0, 1.8, 0);
  const coneGeo = tg(new THREE.ConeGeometry(2.6, 7.6, 7));
  coneGeo.translate(0, 6, 0);
  const coneTopGeo = tg(new THREE.ConeGeometry(1.8, 5.4, 7));
  coneTopGeo.translate(0, 9.2, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, tm(new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.9 })), treeCount);
  const cones = new THREE.InstancedMesh(coneGeo, tm(new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.88 })), treeCount);
  const conesTop = new THREE.InstancedMesh(coneTopGeo, tm(new THREE.MeshStandardMaterial({ color: 0x35692e, roughness: 0.86 })), treeCount);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let placed = 0, tries = 0;
  while (placed < treeCount && tries < 2500) {
    tries++;
    const s = samples[Math.floor(Math.random() * N)];
    const side = Math.random() > 0.5 ? 1 : -1;
    const tx = s.point.x + s.right.x * side * (hw + 22 + Math.random() * 210);
    const tz = s.point.z + s.right.z * side * (hw + 22 + Math.random() * 210);
    let close = false;
    for (let k = 0; k < N; k += 12) {
      if ((tx - samples[k].point.x) ** 2 + (tz - samples[k].point.z) ** 2 < 520) {
        close = true;
        break;
      }
    }
    if (close) continue;
    dummy.position.set(tx, groundAt(tx, tz) - 0.25, tz);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.scale.setScalar(0.75 + Math.random() * 0.85);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    cones.setMatrixAt(placed, dummy.matrix);
    conesTop.setMatrixAt(placed, dummy.matrix);
    col.setHSL(0.27 + (Math.random() - 0.5) * 0.06, 0.38, 0.21 + Math.random() * 0.13);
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

  return {
    group,
    startLightMats,
    groundAt,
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

  return {
    applyCircuitLighting: (meta) => {
      scene.background = new THREE.Color(meta.skyColor);
      scene.fog = new THREE.FogExp2(meta.fogColor, 0.00105);
      hemi.color.setHex(0xaad0f5);
      hemi.groundColor.setHex(0x384a2f);
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 420;
      const d = 46;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.camera.updateProjectionMatrix();
      rim.position.set(-130, 85, -110);
      rim.color.setHex(0xb8d4f0);
      rim.intensity = 0.38;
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
    },
    applyGarageLighting: () => {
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
      sun.position.copy(targetPos).add(_sunOff);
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
      bool isDriftSlideMode = uArtMode > 5.5;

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
        sampleOffset = vec2(0.707, -0.707) * shearSign * (slashBand * 0.024 * (1.0 - uProgress * 0.7) * uStrength);
        ringWave = slashBand * (1.0 - uProgress * 0.65);
      } else if (!isErsMode && !isDriftMode && !isDriftSlideMode) {
        // Mode 0: Heavy Barrier Crash (faceted glass shatter distortion)
        float facetAng = floor((angRaw / 6.2831853 + 0.5) * 14.0);
        float facetRnd = hash11(facetAng + uSeed * 9.3);
        sampleOffset = uvDir * ((facetRnd - 0.5) * 0.018 * (1.0 - uProgress * 0.6) * uStrength);
        float ringRadius = mix(0.06, 1.25, pow(uProgress, 0.64));
        float ringDist = dist - ringRadius;
        ringWave = exp(-(ringDist * ringDist) / 0.0030) * 0.75;
      }

      vec2 sampleUv = clamp(vUv + sampleOffset, vec2(0.001), vec2(0.999));
      float caShift = (0.004 + ringWave * 0.009 + squiggleAmt * 0.004) * uStrength;
      vec2 uvR = clamp(sampleUv + uvDir * caShift, vec2(0.001), vec2(0.999));
      vec2 uvB = clamp(sampleUv - uvDir * caShift, vec2(0.001), vec2(0.999));

      // Boost & Drift Slide Modes (keep center clear!)
      if (uBoostMode > 0.5 || isErsMode || isDriftMode || isDriftSlideMode) {
        vec3 baseCol = texture2D(tDiffuse, sampleUv).rgb;
        float edgeMask = smoothstep(isDriftSlideMode ? 0.34 : 0.28, 0.96, dist);
        vec3 blurCol;
        if (isDriftSlideMode) {
          // Lateral tire-slide directional motion smear biased along -uDriftDir
          vec2 slideVec = vec2(-uDriftDir * 0.022 / max(uAspect, 0.5), 0.004) * edgeMask * uStrength;
          vec2 tap1 = clamp(vUv + slideVec * 0.65, vec2(0.001), vec2(0.999));
          vec2 tap2 = clamp(vUv + slideVec * 1.35, vec2(0.001), vec2(0.999));
          blurCol = (baseCol + texture2D(tDiffuse, tap1).rgb + texture2D(tDiffuse, tap2).rgb) * 0.3333;
        } else if (isDriftMode) {
          // Swirling rotational vortex zoom-blur
          vec2 tang = vec2(-dir.y / max(uAspect, 0.01), dir.x);
          vec2 tap1 = clamp(vUv - (uvDir * 0.014 - tang * 0.016) * dist * uStrength, vec2(0.001), vec2(0.999));
          vec2 tap2 = clamp(vUv - (uvDir * 0.028 - tang * 0.032) * dist * uStrength, vec2(0.001), vec2(0.999));
          blurCol = (baseCol + texture2D(tDiffuse, tap1).rgb + texture2D(tDiffuse, tap2).rgb) * 0.3333;
        } else {
          // Supersonic radial Mach zoom-blur
          vec2 tap1 = clamp(vUv - uvDir * (0.016 * dist * uStrength), vec2(0.001), vec2(0.999));
          vec2 tap2 = clamp(vUv - uvDir * (0.034 * dist * uStrength), vec2(0.001), vec2(0.999));
          blurCol = (baseCol + texture2D(tDiffuse, tap1).rgb + texture2D(tDiffuse, tap2).rgb) * 0.3333;
        }
        vec3 caCol = vec3(texture2D(tDiffuse, uvR).r, blurCol.g, texture2D(tDiffuse, uvB).b);
        vec3 boostScene = mix(baseCol, caCol, clamp(uStrength * (0.26 + edgeMask * 0.74), 0.0, 1.0));
        vec3 edgeTintMul = isDriftSlideMode ? vec3(1.04, 1.06, 1.12) : isDriftMode ? vec3(1.18, 0.92, 0.72) : vec3(1.16, 0.84, 0.84);
        boostScene = mix(boostScene, boostScene * edgeTintMul, edgeMask * (isDriftSlideMode ? 0.32 : 0.50) * uStrength);
        vec3 rimTint = mix(uInkLight, uInkAccent, edgeMask);
        float overlayAlpha = clamp(edgeMask * (isDriftSlideMode ? 0.24 : 0.34) * uStrength, 0.0, 0.72);
        gl_FragColor = vec4(mix(boostScene, rimTint, overlayAlpha), orig.a);
        return;
      }

      // Non-boost ink modes (0 = Crash Halftone, 1 = Fatal Wipeout, 4 = Car Clash, 5 = Ground Slam)
      float lumC = luma(texture2D(tDiffuse, sampleUv).rgb);
      float lumR = luma(vec3(texture2D(tDiffuse, uvR).r, lumC, texture2D(tDiffuse, uvB).b));

      vec2 px = uResolution * (1.6 + squiggleAmt * 0.45);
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
      float edge = clamp(sqrt(gx * gx + gy * gy) * 2.0, 0.0, 1.0);

      float shaded = lumR - edge * 0.45;
      float bw = smoothstep(0.24, 0.56, shaded);
      bw = mix(bw, step(0.42, shaded), 0.60);
      bw = clamp(bw - edge * 0.38, 0.0, 1.0);

      // Mode 0: Authentic Manga Ben-Day Halftone Screentone in midtones
      if (!isFatal && !isClashMode && !isLandMode) {
        vec2 pixPos = vUv / max(uResolution, vec2(0.0005));
        vec2 rotPos = vec2(pixPos.x * 0.707 - pixPos.y * 0.707, pixPos.x * 0.707 + pixPos.y * 0.707);
        vec2 cell = fract(rotPos * 0.14) - 0.5;
        float dotDist = length(cell);
        float halftone = step(dotDist, (1.0 - shaded) * 0.54);
        float midMask = smoothstep(0.14, 0.34, shaded) * (1.0 - smoothstep(0.56, 0.80, shaded));
        bw = mix(bw, 1.0 - halftone, midMask * 0.75);
      }

      // Mode 1: Fatal Wipeout ink splatter & jagged fracture energy
      float shockMask = 0.0;
      if (isFatal) {
        float inkSplat = smoothstep(0.72, 0.90, noise2(scaled * 13.0 + vec2(uSeed * 5.3, frameStep * 2.1))) * smoothstep(0.18, 0.76, dist);
        shockMask = clamp(max(ringWave * 0.75, inkSplat * 0.72), 0.0, 0.88);
      } else if (isLandMode) {
        shockMask = clamp(ringWave * 0.68 * (1.0 - uProgress * 0.45), 0.0, 0.75);
      } else if (isClashMode) {
        shockMask = clamp(ringWave * 0.78, 0.0, 0.82);
      }

      float invertMask = clamp(uInvert, 0.0, 1.0);
      bw = mix(bw, 1.0 - bw, invertMask);
      bw = mix(bw, mix(1.0, 0.05, invertMask), shockMask);

      vec3 inkRgb = mix(uInkDark, uInkLight, bw);
      float accentMix = clamp((shockMask * 0.72 + edge * (isClashMode ? 0.45 : isLandMode ? 0.32 : 0.0)) * (1.0 - invertMask * 0.55), 0.0, 0.88);
      inkRgb = mix(inkRgb, uInkAccent, accentMix);
      float vibExtra = max(0.0, uVibrance - 1.0);
      inkRgb += uInkLight * edge * (0.55 * vibExtra);
      inkRgb = clamp(inkRgb * mix(1.0, uVibrance, 0.42), 0.0, 1.0);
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
  const MAX_SPARKS = 560;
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

  const MAX_SMOKE = 96;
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

  const emitSmoke = (x, y, z, sev) => {
    const idx = smokeCursor;
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
    smokePos[idx * 3] = x + (Math.random() - 0.5) * 0.8;
    smokePos[idx * 3 + 1] = y + Math.random() * 0.35;
    smokePos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.8;
    smokeVel[idx * 3] = (Math.random() - 0.5) * (1.8 + sev * 2.5);
    smokeVel[idx * 3 + 1] = 1.6 + Math.random() * 2.4;
    smokeVel[idx * 3 + 2] = (Math.random() - 0.5) * (1.8 + sev * 2.5);
    smokeMax[idx] = 0.65 + Math.random() * 0.65;
    smokeLife[idx] = smokeMax[idx];
    const shade = 0.38 + Math.random() * 0.24;
    smokeCol[idx * 3] = shade;
    smokeCol[idx * 3 + 1] = shade;
    smokeCol[idx * 3 + 2] = shade;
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
      sparkHeadAttr.needsUpdate = true;
      sparkTailAttr.needsUpdate = true;
      sparkWidthAttr.needsUpdate = true;
      sparkColorAttr.needsUpdate = true;
      smokePosAttr.needsUpdate = true;
      streakPosAttr.needsUpdate = true;
    },
    update: (pendingImpacts, dt, carPos, carFwd, carSpeedMs = 0) => {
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
        } else if (ev.kind === 'airJet') {
          sparksDirty = true;
          const n = Math.max(4, Math.round(5 + ev.severity * 6));
          for (let k = 0; k < n; k++) emitAirJet(ev.x, ev.y, ev.z, ev.severity, ev.rgb, carFwd, carSpeedMs);
        } else if (ev.kind === 'crash') {
          sparksDirty = true;
          for (let k = 0; k < 28; k++) emitSpark(ev.x, ev.y, ev.z, 1.0);
          for (let k = 0; k < 10; k++) emitSmoke(ev.x, ev.y, ev.z, 1.0);
        } else {
          emitSmoke(ev.x, ev.y, ev.z, ev.severity);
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
        const fade = (smokeLife[i] / Math.max(0.01, smokeMax[i])) * 0.52;
        smokeCol[i * 3] = fade;
        smokeCol[i * 3 + 1] = fade;
        smokeCol[i * 3 + 2] = fade;
      }
      if (smokeDirty) {
        smokePosAttr.needsUpdate = true;
        smokeColAttr.needsUpdate = true;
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

