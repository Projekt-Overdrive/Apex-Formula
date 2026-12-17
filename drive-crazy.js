// Drive Crazy Moto X3M — 2D Vex X3M Motorcycle Obby & Physics Stunt Game

const STORAGE_KEY = "drive_crazy_progress_v1";

const LEGACY_VEHICLE_MAP = {
  monster: "mx250",
  hauler: "enduro",
  buggy: "trials",
  crawler: "scrambler",
  stunt: "apex_x3m"
};

function resolveVehicleId(id) {
  if (VEHICLES[id]) return id;
  if (id && LEGACY_VEHICLE_MAP[id] && VEHICLES[LEGACY_VEHICLE_MAP[id]]) return LEGACY_VEHICLE_MAP[id];
  return "mx250";
}

const VEHICLES = {
  mx250: {
    id: "mx250",
    name: "MX 250 Dirtbike",
    bodyColor: "#F97316",
    accentColor: "#FACC15",
    cabColor: "#1E293B",
    helmetColor: "#F8FAFC",
    visorColor: "#F97316",
    wheelR: 14.5,
    wheelBase: 68,
    chassisW: 76,
    chassisH: 22,
    restLen: 26,
    stiffness: 88,
    damping: 7.4,
    maxSpeed: 460,
    revSpeed: 215,
    driveForce: 545,
    airTorque: 4.70,
    wheelieAng: 0.56,
    wheelieGain: 1.72,
    mass: 0.92
  },
  trials: {
    id: "trials",
    name: "Trials Pro X",
    bodyColor: "#14B8A6",
    accentColor: "#A3E635",
    cabColor: "#18181B",
    helmetColor: "#E2E8F0",
    visorColor: "#84CC16",
    wheelR: 13.5,
    wheelBase: 64,
    chassisW: 72,
    chassisH: 20,
    restLen: 28,
    stiffness: 82,
    damping: 6.8,
    maxSpeed: 450,
    revSpeed: 225,
    driveForce: 565,
    airTorque: 5.35,
    wheelieAng: 0.62,
    wheelieGain: 1.85,
    mass: 0.84
  },
  enduro: {
    id: "enduro",
    name: "Enduro Heavy",
    bodyColor: "#EAB308",
    accentColor: "#F97316",
    cabColor: "#1E293B",
    helmetColor: "#FEF08A",
    visorColor: "#0F172A",
    wheelR: 15,
    wheelBase: 74,
    chassisW: 82,
    chassisH: 23,
    restLen: 26,
    stiffness: 96,
    damping: 8.4,
    maxSpeed: 435,
    revSpeed: 210,
    driveForce: 595,
    airTorque: 4.15,
    wheelieAng: 0.50,
    wheelieGain: 1.65,
    mass: 1.04
  },
  scrambler: {
    id: "scrambler",
    name: "Vex Shredder",
    bodyColor: "#DC2626",
    accentColor: "#F8FAFC",
    cabColor: "#1F2937",
    helmetColor: "#1E293B",
    visorColor: "#EF4444",
    wheelR: 15.5,
    wheelBase: 70,
    chassisW: 78,
    chassisH: 23,
    restLen: 28,
    stiffness: 92,
    damping: 8.0,
    maxSpeed: 442,
    revSpeed: 220,
    driveForce: 615,
    airTorque: 4.50,
    wheelieAng: 0.55,
    wheelieGain: 1.72,
    mass: 0.98
  },
  apex_x3m: {
    id: "apex_x3m",
    name: "Apex X3M Stunt",
    bodyColor: "#F1F5F9",
    accentColor: "#EF4444",
    cabColor: "#0F172A",
    helmetColor: "#DC2626",
    visorColor: "#38BDF8",
    wheelR: 14.5,
    wheelBase: 70,
    chassisW: 78,
    chassisH: 21,
    restLen: 26,
    stiffness: 88,
    damping: 7.5,
    maxSpeed: 498,
    revSpeed: 235,
    driveForce: 590,
    airTorque: 5.05,
    wheelieAng: 0.58,
    wheelieGain: 1.78,
    mass: 0.88
  }
};

function shadeHex(hex, factor) {
  if (!hex || hex[0] !== "#" || (hex.length !== 7 && hex.length !== 4)) return hex;
  const full = hex.length === 4
    ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
    : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = factor >= 0 ? clampByte(r + (255 - r) * factor) : clampByte(r * (1 + factor));
  const ng = factor >= 0 ? clampByte(g + (255 - g) * factor) : clampByte(g * (1 + factor));
  const nb = factor >= 0 ? clampByte(b + (255 - b) * factor) : clampByte(b * (1 + factor));
  return `#${nr.toString(16).padStart(2, "0")}${ng.toString(16).padStart(2, "0")}${nb.toString(16).padStart(2, "0")}`;
}

const _texCache = new WeakMap();
function getSurfaceTextures(drawCtx) {
  let entry = _texCache.get(drawCtx);
  if (entry) return entry;
  entry = { rockPat: null, grainPat: null };
  if (typeof document !== "undefined" && typeof document.createElement === "function" && typeof drawCtx.createPattern === "function") {
    try {
      const rCan = document.createElement("canvas");
      rCan.width = 96;
      rCan.height = 96;
      const rCtx = rCan.getContext("2d");
      if (rCtx) {
        for (let i = 0; i < 420; i++) {
          const x = (i * 53 + (i % 7) * 19) % 96;
          const y = (i * 79 + (i % 11) * 13) % 96;
          const s = 1 + (i % 3);
          rCtx.fillStyle = i % 3 === 0 ? "rgba(255, 244, 224, 0.065)" : "rgba(8, 8, 10, 0.19)";
          rCtx.fillRect(x, y, s, (i % 2) + 1);
        }
        for (let i = 0; i < 24; i++) {
          const x = (i * 37) % 96;
          const y = (i * 61) % 96;
          rCtx.strokeStyle = "rgba(0, 0, 0, 0.16)";
          rCtx.lineWidth = 1;
          rCtx.beginPath();
          rCtx.moveTo(x, y);
          rCtx.lineTo(x + ((i % 2) * 2 - 1) * 9, y + 5);
          rCtx.stroke();
        }
        entry.rockPat = drawCtx.createPattern(rCan, "repeat");
      }

      const gCan = document.createElement("canvas");
      gCan.width = 96;
      gCan.height = 96;
      const gCtx = gCan.getContext("2d");
      if (gCtx) {
        for (let i = 0; i < 160; i++) {
          const x = (i * 41) % 96;
          const y = (i * 23 + (i % 5) * 7) % 96;
          const len = 8 + (i % 18);
          gCtx.fillStyle = i % 2 === 0 ? "rgba(0, 0, 0, 0.13)" : "rgba(255, 255, 255, 0.045)";
          gCtx.fillRect(x, y, len, 1);
        }
        entry.grainPat = drawCtx.createPattern(gCan, "repeat");
      }
    } catch {}
  }
  _texCache.set(drawCtx, entry);
  return entry;
}

const VEHICLE_TONES = Object.fromEntries(
  Object.entries(VEHICLES).map(([k, v]) => [
    k,
    {
      bodyLit: shadeHex(v.bodyColor, 0.10),
      bodyMid: shadeHex(v.bodyColor, -0.16),
      bodyTop: shadeHex(v.bodyColor, 0.06),
      bodySide: shadeHex(v.bodyColor, -0.40),
      bodyDeep: shadeHex(v.bodyColor, -0.58),
      cabLit: shadeHex(v.cabColor, 0.10),
      cabTop: shadeHex(v.cabColor, 0.05),
      cabSide: shadeHex(v.cabColor, -0.42),
      accentLit: shadeHex(v.accentColor, 0.08),
      accentDark: shadeHex(v.accentColor, -0.38)
    }
  ])
);

const BIOMES = {
  meadow: {
    skyTop: "#446D92",
    skyMid: "#82A5C4",
    skyBot: "#D4E1EB",
    sun: "#FFF5D6",
    sunGlow: "rgba(255, 240, 206, 0.30)",
    cloudColor: "rgba(244, 247, 250, 0.40)",
    horizonHaze: "rgba(212, 225, 235, 0.54)",
    hillFar: "#7A96AF",
    hillNear: "#5B778F",
    mountainFarLit: "#88A1B8",
    mountainFarShade: "#637E96",
    mountainNearLit: "#657E6C",
    mountainNearShade: "#415647",
    groundFill: "#463A30",
    groundDeep: "#221C17",
    groundSide: "#332922",
    groundBack: "#1E1914",
    groundCap: "#465F37",
    groundCapLit: "#627C4E",
    groundTopLit: "#536E40",
    groundTopShade: "#374B2A",
    groundBackCap: "#2B3C20",
    propMain: "#2B4029",
    propAccent: "#385235",
    waterFar: "rgba(44, 96, 122, 0.80)",
    waterTop: "rgba(24, 72, 98, 0.88)",
    waterBot: "rgba(11, 38, 54, 0.96)",
    waterFoam: "rgba(218, 232, 240, 0.46)"
  },
  canyon: {
    skyTop: "#785A4D",
    skyMid: "#BF8869",
    skyBot: "#E6CFAF",
    sun: "#FFF2D8",
    sunGlow: "rgba(255, 226, 184, 0.32)",
    cloudColor: "rgba(248, 232, 212, 0.34)",
    horizonHaze: "rgba(230, 207, 175, 0.50)",
    hillFar: "#B07F60",
    hillNear: "#8E5C42",
    mountainFarLit: "#BF8E6D",
    mountainFarShade: "#8F6147",
    mountainNearLit: "#9E6444",
    mountainNearShade: "#6D3F28",
    groundFill: "#643624",
    groundDeep: "#331910",
    groundSide: "#482417",
    groundBack: "#2B150D",
    groundCap: "#8C4D32",
    groundCapLit: "#AD6848",
    groundTopLit: "#9C5A3C",
    groundTopShade: "#6E3921",
    groundBackCap: "#582C18",
    propMain: "#6E3D28",
    propAccent: "#475933",
    waterFar: "rgba(42, 92, 114, 0.78)",
    waterTop: "rgba(24, 70, 92, 0.88)",
    waterBot: "rgba(12, 38, 52, 0.96)",
    waterFoam: "rgba(216, 230, 238, 0.42)"
  },
  alpine: {
    skyTop: "#335473",
    skyMid: "#6D93B4",
    skyBot: "#D4E0EA",
    sun: "#FAFCFF",
    sunGlow: "rgba(236, 244, 252, 0.32)",
    cloudColor: "rgba(238, 243, 248, 0.48)",
    horizonHaze: "rgba(212, 224, 234, 0.58)",
    hillFar: "#8699AB",
    hillNear: "#5E7183",
    mountainFarLit: "#ACBCCA",
    mountainFarShade: "#6D8094",
    mountainNearLit: "#8395A6",
    mountainNearShade: "#4B5D6E",
    groundFill: "#38404B",
    groundDeep: "#1B2027",
    groundSide: "#282F38",
    groundBack: "#161B21",
    groundCap: "#B8C7D6",
    groundCapLit: "#DCE6F0",
    groundTopLit: "#CFDCE8",
    groundTopShade: "#889CB0",
    groundBackCap: "#74889C",
    propMain: "#34414C",
    propAccent: "#B6C6D4",
    waterFar: "rgba(64, 112, 140, 0.80)",
    waterTop: "rgba(36, 82, 112, 0.88)",
    waterBot: "rgba(14, 44, 66, 0.96)",
    waterFoam: "rgba(226, 236, 244, 0.48)"
  },
  dusk: {
    skyTop: "#1B1E33",
    skyMid: "#433856",
    skyBot: "#A6636B",
    sun: "#FCD99C",
    sunGlow: "rgba(255, 192, 134, 0.28)",
    cloudColor: "rgba(204, 148, 154, 0.26)",
    horizonHaze: "rgba(166, 99, 107, 0.38)",
    hillFar: "#4A3E5C",
    hillNear: "#332942",
    mountainFarLit: "#5E4C6D",
    mountainFarShade: "#3B2F4A",
    mountainNearLit: "#483652",
    mountainNearShade: "#271D31",
    groundFill: "#28282F",
    groundDeep: "#131419",
    groundSide: "#1C1D23",
    groundBack: "#111216",
    groundCap: "#623E4C",
    groundCapLit: "#8B5A6B",
    groundTopLit: "#754A59",
    groundTopShade: "#4A2D39",
    groundBackCap: "#3A232D",
    propMain: "#32273D",
    propAccent: "#7D4657",
    waterFar: "rgba(58, 66, 106, 0.78)",
    waterTop: "rgba(38, 45, 84, 0.88)",
    waterBot: "rgba(16, 18, 40, 0.96)",
    waterFoam: "rgba(216, 174, 184, 0.38)"
  },
  volcano: {
    skyTop: "#14121B",
    skyMid: "#361D19",
    skyBot: "#823A22",
    sun: "#F5C68E",
    sunGlow: "rgba(235, 124, 58, 0.30)",
    cloudColor: "rgba(64, 54, 50, 0.42)",
    horizonHaze: "rgba(130, 58, 34, 0.36)",
    hillFar: "#38241E",
    hillNear: "#241916",
    mountainFarLit: "#4F2E23",
    mountainFarShade: "#261814",
    mountainNearLit: "#3C2621",
    mountainNearShade: "#1A1311",
    groundFill: "#221D1C",
    groundDeep: "#0D0B0B",
    groundSide: "#181413",
    groundBack: "#0B0909",
    groundCap: "#70331B",
    groundCapLit: "#BD672E",
    groundTopLit: "#8A3F21",
    groundTopShade: "#4F2010",
    groundBackCap: "#3B180C",
    propMain: "#211B19",
    propAccent: "#AD4918",
    waterFar: "rgba(204, 88, 36, 0.86)",
    waterTop: "rgba(178, 52, 22, 0.92)",
    waterBot: "rgba(86, 16, 10, 0.98)",
    waterFoam: "rgba(245, 198, 108, 0.65)"
  }
};

function makeSuspensionBridge(xStart, xEnd, y, count) {
  const span = xEnd - xStart;
  const step = span / count;
  const planks = [];
  for (let i = 0; i < count; i++) {
    planks.push({
      x: xStart + (i + 0.5) * step,
      y,
      restX: xStart + (i + 0.5) * step,
      restY: y,
      w: step + 3,
      h: 14,
      angle: 0,
      vx: 0,
      vy: 0,
      va: 0,
      kind: "bridge",
      crumbleDelay: 0,
      touchedT: -1,
      fallen: false,
      anchorLeft: i === 0,
      anchorRight: i === count - 1,
      anchorLx: xStart,
      anchorRx: xEnd,
      anchorY: y
    });
  }
  return planks;
}

function makeCrumbleBridge(xStart, xEnd, yStart, count, delay = 0.44, yEnd = yStart) {
  const span = xEnd - xStart;
  const step = span / count;
  const slopeAngle = Math.atan2(yEnd - yStart, Math.max(1, span));
  const planks = [];
  for (let i = 0; i < count; i++) {
    const frac = (i + 0.5) / count;
    const py = yStart + (yEnd - yStart) * frac;
    planks.push({
      x: xStart + frac * span,
      y: py,
      restX: xStart + frac * span,
      restY: py,
      w: step - 3,
      h: 15,
      angle: slopeAngle,
      vx: 0,
      vy: 0,
      va: 0,
      kind: "crumble",
      crumbleDelay: delay,
      touchedT: -1,
      fallen: false,
      anchorLeft: false,
      anchorRight: false
    });
  }
  return planks;
}

const LEVELS = [
  {
    id: 1,
    name: "Moto Act 1: Gorge",
    subtitle: "Hit a backflip off the boost ramp, duck the sawblade, detonate the TNT stack, and balance the narrow seesaw",
    biome: "meadow",
    vehicle: "mx250",
    parTime: 11.5,
    waterY: -135,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 2880,
    finishY: 16,
    checkpoints: [
      { x: 760, y: 0 },
      { x: 2095, y: 16 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 290, y: 0 },
      { x: 350, y: 34 }, { x: 375, y: -190 }, { x: 485, y: -190 }, { x: 510, y: 0 },
      { x: 840, y: 0 }, { x: 880, y: -190 }, { x: 1330, y: -190 }, { x: 1370, y: 0 },
      { x: 1740, y: 0 }, { x: 1775, y: -190 }, { x: 2015, y: -190 }, { x: 2045, y: 16 },
      { x: 2150, y: 16 }, { x: 2180, y: -190 }, { x: 2540, y: -190 }, { x: 2570, y: 16 },
      { x: 3120, y: 16 }, { x: 3280, y: 200 }
    ],
    planks: [
      ...makeSuspensionBridge(836, 1374, -2, 9)
    ],
    seesaws: [
      { pivotX: 2360, pivotY: 22, halfLen: 165, thickness: 18, angle: -0.08, va: 0, maxAngle: 0.36 }
    ],
    platforms: [
      { x: 325, y: 20, w: 78, h: 16, angle: 0.34, kind: "boost", boostPower: 260 },
      { x: 1675, y: 7, w: 90, h: 18, angle: 0.14, kind: "bounce", bouncePower: 555 },
      { x: 1875, y: 172, w: 120, h: 18, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 1500, y: 18, w: 34, h: 34, kind: "wood" },
      { x: 1500, y: 54, w: 34, h: 34, kind: "wood" },
      { x: 1545, y: 18, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [],
    spikes: [
      { x: 430, y: -180, w: 96, h: 16, angle: 0 },
      { x: 1835, y: -180, w: 110, h: 16, angle: 0 },
      { x: 1965, y: -180, w: 90, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 655, y: 152, len: 136, thickness: 16, speed: 2.1, angle: -0.92 }
    ]
  },
  {
    id: 2,
    name: "Tipping Point",
    subtitle: "Thread the saw-guarded ferry, cross steep twin seesaws, dodge canyon boulders, and clear TNT spikes",
    biome: "canyon",
    vehicle: "enduro",
    parTime: 18,
    waterY: -135,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 3280,
    finishY: 30,
    checkpoints: [
      { x: 1035, y: 18 },
      { x: 1925, y: 30 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 400, y: 0 },
      { x: 440, y: -195 }, { x: 925, y: -195 }, { x: 955, y: 18 },
      { x: 1090, y: 18 }, { x: 1120, y: -195 }, { x: 1845, y: -195 }, { x: 1875, y: 30 },
      { x: 2100, y: 30 }, { x: 2180, y: 102 }, { x: 2410, y: 102 }, { x: 2475, y: 30 },
      { x: 2885, y: 30 }, { x: 2915, y: -195 }, { x: 3055, y: -195 }, { x: 3085, y: 30 },
      { x: 3560, y: 30 }, { x: 3720, y: 220 }
    ],
    planks: [],
    seesaws: [
      { pivotX: 1300, pivotY: 28, halfLen: 168, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.36 },
      { pivotX: 1675, pivotY: 34, halfLen: 164, thickness: 18, angle: 0.08, va: 0, maxAngle: 0.38 }
    ],
    platforms: [
      { x: 695, y: 14, w: 206, h: 20, angle: 0, kind: "moving", baseX: 695, baseY: 14, moveAmpX: 148, moveAmpY: 0, moveFreq: 1.45, movePhase: 2.8 },
      { x: 2525, y: 36, w: 96, h: 18, angle: 0.12, kind: "bounce", bouncePower: 645 },
      { x: 2840, y: 40, w: 100, h: 16, angle: 0.34, kind: "boost", boostPower: 370 }
    ],
    crates: [
      { x: 2005, y: 48, w: 34, h: 34, kind: "wood" },
      { x: 2005, y: 84, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 2245, y: 128, r: 24 },
      { x: 2355, y: 128, r: 23 }
    ],
    spikes: [
      { x: 1490, y: -185, w: 120, h: 16, angle: 0 },
      { x: 2660, y: 38, w: 106, h: 16, angle: 0 },
      { x: 2985, y: -185, w: 126, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 705, y: 170, len: 138, thickness: 16, speed: -2.05, angle: 0.55 }
    ]
  },
  {
    id: 3,
    name: "Crumble Gauntlet",
    subtitle: "Time the buzzsaw onto 0.22s crumble planks, blast past TNT, and stick the final boost flip",
    biome: "meadow",
    vehicle: "enduro",
    parTime: 16,
    waterY: -135,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 3450,
    finishY: 30,
    checkpoints: [
      { x: 1015, y: 16 },
      { x: 2405, y: 58 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 380, y: 0 },
      { x: 420, y: -195 }, { x: 890, y: -195 }, { x: 920, y: 16 },
      { x: 1575, y: 16 }, { x: 1605, y: -195 }, { x: 2295, y: -195 }, { x: 2325, y: 58 },
      { x: 2560, y: 58 }, { x: 2670, y: 28 }, { x: 2705, y: -195 }, { x: 2835, y: -195 }, { x: 2860, y: 30 },
      { x: 3050, y: 30 }, { x: 3080, y: -195 }, { x: 3175, y: -195 }, { x: 3200, y: 30 },
      { x: 3720, y: 30 }, { x: 3880, y: 210 }
    ],
    planks: [
      ...makeCrumbleBridge(380, 922, -2, 8, 0.22, 14),
      ...makeCrumbleBridge(1795, 2328, 24, 8, 0.27, 58)
    ],
    seesaws: [],
    platforms: [
      { x: 1145, y: 22, w: 88, h: 18, angle: 0.20, kind: "bounce", bouncePower: 555 },
      { x: 1695, y: 20, w: 166, h: 20, angle: 0, kind: "steel" },
      { x: 2625, y: 35, w: 92, h: 18, angle: 0.25, kind: "bounce", bouncePower: 640 },
      { x: 2990, y: 42, w: 112, h: 16, angle: 0.34, kind: "boost", boostPower: 455 }
    ],
    crates: [
      { x: 2535, y: 76, w: 34, h: 34, kind: "tnt" },
      { x: 2535, y: 112, w: 34, h: 34, kind: "wood" }
    ],
    boulders: [],
    spikes: [
      { x: 1265, y: 24, w: 104, h: 16, angle: 0 },
      { x: 2770, y: -185, w: 115, h: 16, angle: 0 },
      { x: 3128, y: -185, w: 96, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 295, y: 150, len: 134, thickness: 16, speed: 2.15, angle: 0.45 },
      { x: 1505, y: 184, len: 136, thickness: 16, speed: -2.05, angle: 2.45 },
      { x: 3325, y: 180, len: 136, thickness: 16, speed: 2.15, angle: 0.2 }
    ]
  },
  {
    id: 4,
    name: "Trials Stairway",
    subtitle: "Pop wheelies up jagged steps past boulders, weave under twin bridge sawblades, and flip twin ramps",
    biome: "alpine",
    vehicle: "trials",
    parTime: 22,
    waterY: -140,
    hazardLabel: "Ice Water",
    startX: 110,
    startY: 56,
    finishX: 3550,
    finishY: 54,
    checkpoints: [
      { x: 1415, y: 44 },
      { x: 2345, y: 44 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 340, y: 0 },
      { x: 372, y: 46 }, { x: 465, y: 46 },
      { x: 497, y: 92 }, { x: 590, y: 92 },
      { x: 622, y: 138 }, { x: 715, y: 138 },
      { x: 747, y: 184 }, { x: 1090, y: 184 },
      { x: 1340, y: 44 }, { x: 1680, y: 44 },
      { x: 1720, y: -200 }, { x: 2255, y: -200 }, { x: 2290, y: 44 },
      { x: 2680, y: 44 }, { x: 2715, y: -200 }, { x: 2810, y: -200 }, { x: 2840, y: 44 },
      { x: 3055, y: 44 }, { x: 3090, y: -200 }, { x: 3240, y: -200 }, { x: 3270, y: 54 },
      { x: 3820, y: 54 }, { x: 3980, y: 240 }
    ],
    planks: makeSuspensionBridge(1676, 2294, 42, 10),
    seesaws: [],
    platforms: [
      { x: 2625, y: 54, w: 108, h: 16, angle: 0.35, kind: "boost", boostPower: 515 },
      { x: 3000, y: 54, w: 108, h: 16, angle: 0.38, kind: "boost", boostPower: 475 }
    ],
    crates: [
      { x: 2910, y: 62, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 830, y: 212, r: 26 },
      { x: 940, y: 214, r: 27 },
      { x: 1045, y: 212, r: 25 }
    ],
    spikes: [
      { x: 2762, y: -190, w: 100, h: 16, angle: 0 },
      { x: 3165, y: -190, w: 125, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1545, y: 202, len: 132, thickness: 16, speed: 1.80, angle: 0.65 },
      { x: 1990, y: 202, len: 132, thickness: 16, speed: -1.80, angle: 1.55 },
      { x: 2475, y: 208, len: 130, thickness: 16, speed: 1.65, angle: 0.35 }
    ]
  },
  {
    id: 5,
    name: "Sky Needle",
    subtitle: "Land thin sky girders, ride the vertical lift, thread ceiling spikes, and balance the chasm seesaw",
    biome: "canyon",
    vehicle: "scrambler",
    parTime: 12.5,
    waterY: -145,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 3340,
    finishY: 32,
    checkpoints: [
      { x: 925, y: 82 },
      { x: 1925, y: 42 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 455, y: 0 },
      { x: 650, y: 84 }, { x: 675, y: -205 },
      { x: 1850, y: -205 }, { x: 1875, y: 42 },
      { x: 2275, y: 42 }, { x: 2310, y: -205 }, { x: 2710, y: -205 }, { x: 2735, y: 32 },
      { x: 3600, y: 32 }, { x: 3760, y: 220 }
    ],
    planks: makeCrumbleBridge(1375, 1878, 72, 8, 0.17, 42),
    seesaws: [
      { pivotX: 2505, pivotY: 72, halfLen: 168, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.30 }
    ],
    platforms: [
      { x: 595, y: 66, w: 114, h: 16, angle: 0.38, kind: "boost", boostPower: 295 },
      { x: 925, y: 64, w: 186, h: 20, angle: -0.02, kind: "steel" },
      { x: 1215, y: 74, w: 168, h: 20, angle: 0, kind: "moving", baseX: 1215, baseY: 74, moveAmpX: 0, moveAmpY: 44, moveFreq: 1.65, movePhase: 1.8 },
      { x: 2065, y: 48, w: 90, h: 18, angle: 0.17, kind: "bounce", bouncePower: 555 },
      { x: 2180, y: 368, w: 125, h: 18, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 2955, y: 50, w: 34, h: 34, kind: "wood" },
      { x: 2955, y: 86, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 3095, y: 66, r: 25 }
    ],
    spikes: [
      { x: 2190, y: 50, w: 112, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 2845, y: 164, len: 136, thickness: 16, speed: 2.35, angle: 0.55 }
    ]
  },
  {
    id: 6,
    name: "Clockwork Gorge",
    subtitle: "Time both fast ferries under spinning saws, sprint 0.21s ice slats, and bounce over floor spikes",
    biome: "alpine",
    vehicle: "mx250",
    parTime: 19,
    waterY: -140,
    hazardLabel: "Ice Water",
    startX: 110,
    startY: 56,
    finishX: 3680,
    finishY: 42,
    checkpoints: [
      { x: 1100, y: 20 },
      { x: 1850, y: 118 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 420, y: 0 },
      { x: 460, y: -200 }, { x: 990, y: -200 }, { x: 1018, y: 14 }, { x: 1055, y: 20 },
      { x: 1435, y: 20 }, { x: 1465, y: -200 }, { x: 1695, y: -200 }, { x: 1725, y: 118 },
      { x: 2060, y: 118 }, { x: 2100, y: -200 }, { x: 2925, y: -200 }, { x: 2960, y: 42 },
      { x: 3920, y: 42 }, { x: 4080, y: 240 }
    ],
    planks: makeCrumbleBridge(2415, 2964, 114, 8, 0.21, 38),
    seesaws: [],
    platforms: [
      { x: 735, y: 6, w: 180, h: 20, angle: 0, kind: "moving", baseX: 735, baseY: 6, moveAmpX: 160, moveAmpY: 0, moveFreq: 1.45, movePhase: 2.8 },
      { x: 1585, y: 72, w: 192, h: 20, angle: 0, kind: "moving", baseX: 1585, baseY: 72, moveAmpX: 0, moveAmpY: 48, moveFreq: 1.55, movePhase: 5.4 },
      { x: 1995, y: 124, w: 96, h: 16, angle: 0.35, kind: "boost", boostPower: 325 },
      { x: 2310, y: 118, w: 128, h: 20, angle: 0, kind: "steel" },
      { x: 3095, y: 48, w: 90, h: 18, angle: 0.12, kind: "bounce", bouncePower: 575 }
    ],
    crates: [
      { x: 1315, y: 38, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [],
    spikes: [
      { x: 3240, y: 50, w: 148, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1235, y: 170, len: 136, thickness: 16, speed: -2.15, angle: 0.65 },
      { x: 3475, y: 192, len: 138, thickness: 16, speed: 2.25, angle: 1.3 }
    ]
  },
  {
    id: 7,
    name: "Blade Canyon",
    subtitle: "Brake before the TNT stack, thread twin bridge saws, bounce to the high beam, and outrun boulders",
    biome: "dusk",
    vehicle: "trials",
    parTime: 14.5,
    waterY: -140,
    hazardLabel: "Water",
    startX: 110,
    startY: 130,
    finishX: 3380,
    finishY: 20,
    checkpoints: [
      { x: 830, y: 14 },
      { x: 1775, y: 14 }
    ],
    terrain: [
      { x: -240, y: 220 }, { x: -40, y: 86 }, { x: 340, y: 86 },
      { x: 640, y: 14 }, { x: 1120, y: 14 },
      { x: 1160, y: -200 }, { x: 1685, y: -200 }, { x: 1720, y: 14 }, { x: 2195, y: 14 },
      { x: 2265, y: 36 }, { x: 2305, y: -200 }, { x: 2705, y: -200 }, { x: 2735, y: 20 },
      { x: 3640, y: 20 }, { x: 3800, y: 210 }
    ],
    planks: makeSuspensionBridge(1116, 1724, 12, 10),
    seesaws: [
      { pivotX: 2505, pivotY: 42, halfLen: 164, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.36 }
    ],
    platforms: [
      { x: 1895, y: 20, w: 92, h: 18, angle: 0.18, kind: "bounce", bouncePower: 595 },
      { x: 2075, y: 88, w: 128, h: 20, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 695, y: 32, w: 34, h: 34, kind: "wood" },
      { x: 695, y: 68, w: 34, h: 34, kind: "tnt" },
      { x: 695, y: 104, w: 34, h: 34, kind: "wood" },
      { x: 740, y: 32, w: 34, h: 34, kind: "wood" }
    ],
    boulders: [
      { x: 2945, y: 68, r: 26 },
      { x: 3095, y: 68, r: 25 }
    ],
    spikes: [
      { x: 2070, y: 22, w: 160, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 960, y: 154, len: 136, thickness: 16, speed: 2.05, angle: -0.72 },
      { x: 1425, y: 156, len: 136, thickness: 16, speed: -2.05, angle: 0.45 },
      { x: 3205, y: 144, len: 138, thickness: 16, speed: 2.10, angle: 2.15 }
    ]
  },
  {
    id: 8,
    name: "Seesaw Shredder",
    subtitle: "Flip across three steep chasm seesaws, sprint 0.15s crumble slats, and clear the TNT boulder chase",
    biome: "dusk",
    vehicle: "scrambler",
    parTime: 13.5,
    waterY: -140,
    hazardLabel: "Water",
    startX: 110,
    startY: 76,
    finishX: 3860,
    finishY: 36,
    checkpoints: [
      { x: 1030, y: 32 },
      { x: 2305, y: 38 }
    ],
    terrain: [
      { x: -240, y: 170 }, { x: -40, y: 28 }, { x: 475, y: 28 },
      { x: 510, y: -200 }, { x: 905, y: -200 }, { x: 930, y: 32 },
      { x: 1140, y: 32 }, { x: 1170, y: -200 }, { x: 1575, y: -200 }, { x: 1600, y: 32 },
      { x: 1805, y: 32 }, { x: 1835, y: -200 }, { x: 2215, y: -200 }, { x: 2240, y: 38 },
      { x: 2470, y: 38 }, { x: 2510, y: -200 }, { x: 3000, y: -200 }, { x: 3035, y: 74 },
      { x: 3260, y: 36 }, { x: 3295, y: -200 }, { x: 3440, y: -200 }, { x: 3465, y: 36 },
      { x: 4120, y: 36 }, { x: 4280, y: 210 }
    ],
    planks: makeCrumbleBridge(2470, 3038, 74, 9, 0.15, 74),
    seesaws: [
      { pivotX: 705, pivotY: 28, halfLen: 168, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.38 },
      { pivotX: 1375, pivotY: 32, halfLen: 168, thickness: 18, angle: 0.06, va: 0, maxAngle: 0.38 },
      { pivotX: 2035, pivotY: 34, halfLen: 168, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.38 }
    ],
    platforms: [
      { x: 2415, y: 44, w: 90, h: 18, angle: 0.15, kind: "bounce", bouncePower: 595 },
      { x: 3200, y: 42, w: 90, h: 16, angle: 0.37, kind: "boost", boostPower: 305 }
    ],
    crates: [
      { x: 3110, y: 76, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 3585, y: 78, r: 25 },
      { x: 3695, y: 78, r: 25 }
    ],
    spikes: [
      { x: 3368, y: -190, w: 135, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1375, y: 184, len: 136, thickness: 16, speed: 2.35, angle: 1.15 },
      { x: 3640, y: 184, len: 134, thickness: 16, speed: -2.20, angle: 0.95 }
    ]
  },
  {
    id: 9,
    name: "Magma Crucible",
    subtitle: "Launch a double backflip off the lava ramp, cross 0.15s slats, weave twin buzzsaws, and climb boulder steps",
    biome: "volcano",
    vehicle: "apex_x3m",
    parTime: 18,
    waterY: -145,
    hazardLabel: "Lava",
    startX: 110,
    startY: 56,
    finishX: 3940,
    finishY: 76,
    checkpoints: [
      { x: 1645, y: 90 },
      { x: 2865, y: 84 }
    ],
    terrain: [
      { x: -240, y: 150 }, { x: -40, y: 0 }, { x: 465, y: 0 },
      { x: 660, y: 88 }, { x: 685, y: -215 },
      { x: 1575, y: -215 }, { x: 1605, y: 90 },
      { x: 2500, y: 90 }, { x: 2530, y: -215 },
      { x: 2775, y: -215 }, { x: 2805, y: 84 },
      { x: 2935, y: 84 },
      { x: 2965, y: 124 }, { x: 3025, y: 124 },
      { x: 3055, y: 164 }, { x: 3330, y: 164 },
      { x: 3500, y: 76 }, { x: 4200, y: 76 }, { x: 4360, y: 240 }
    ],
    planks: makeCrumbleBridge(1065, 1608, 86, 9, 0.15, 88),
    seesaws: [],
    platforms: [
      { x: 595, y: 50, w: 110, h: 16, angle: 0.43, kind: "boost", boostPower: 325 },
      { x: 945, y: 82, w: 136, h: 20, angle: -0.02, kind: "steel" },
      { x: 2235, y: 96, w: 92, h: 18, angle: 0.15, kind: "bounce", bouncePower: 625 },
      { x: 2670, y: 86, w: 136, h: 20, angle: 0, kind: "moving", baseX: 2670, baseY: 86, moveAmpX: 0, moveAmpY: 64, moveFreq: 1.75, movePhase: 1.9 },
      { x: 3565, y: 82, w: 80, h: 16, angle: 0.16, kind: "bounce", bouncePower: 430 }
    ],
    crates: [
      { x: 2130, y: 108, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 3115, y: 192, r: 26 },
      { x: 3210, y: 192, r: 26 },
      { x: 3295, y: 191, r: 25 }
    ],
    spikes: [
      { x: 2385, y: 98, w: 150, h: 16, angle: 0 },
      { x: 3680, y: 84, w: 82, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1745, y: 242, len: 134, thickness: 16, speed: 1.95, angle: 0.65 },
      { x: 2005, y: 242, len: 134, thickness: 16, speed: -1.95, angle: 1.35 }
    ]
  },
  {
    id: 10,
    name: "Skyline Flip",
    subtitle: "Chain aerial flip beams, race 0.16s sky slats, dodge ceiling spikes, and nail the TNT shuttle",
    biome: "canyon",
    vehicle: "scrambler",
    parTime: 13.5,
    waterY: -145,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 3560,
    finishY: 64,
    checkpoints: [
      { x: 1385, y: 106 },
      { x: 2805, y: 64 }
    ],
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 455, y: 0 },
      { x: 495, y: -210 }, { x: 2740, y: -210 }, { x: 2770, y: 64 },
      { x: 3820, y: 64 }, { x: 3980, y: 240 }
    ],
    planks: makeCrumbleBridge(920, 1265, 68, 6, 0.16, 96),
    seesaws: [
      { pivotX: 2515, pivotY: 74, halfLen: 170, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.38 }
    ],
    platforms: [
      { x: 395, y: 10, w: 104, h: 16, angle: 0.40, kind: "boost", boostPower: 310 },
      { x: 755, y: 68, w: 130, h: 20, angle: 0, kind: "steel" },
      { x: 1495, y: 90, w: 300, h: 20, angle: 0, kind: "steel" },
      { x: 1625, y: 102, w: 90, h: 18, angle: 0.14, kind: "bounce", bouncePower: 550 },
      { x: 2105, y: 84, w: 178, h: 20, angle: 0, kind: "moving", baseX: 2105, baseY: 84, moveAmpX: 130, moveAmpY: 0, moveFreq: 1.35, movePhase: 2.8 },
      { x: 2995, y: 70, w: 90, h: 18, angle: 0.17, kind: "bounce", bouncePower: 545 },
      { x: 3130, y: 368, w: 118, h: 18, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 2885, y: 84, w: 34, h: 34, kind: "wood" },
      { x: 2885, y: 120, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [],
    spikes: [
      { x: 1815, y: -198, w: 235, h: 16, angle: 0 },
      { x: 3145, y: 72, w: 132, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1525, y: 252, len: 136, thickness: 16, speed: 2.30, angle: 0.4 },
      { x: 2530, y: 252, len: 134, thickness: 16, speed: -2.20, angle: 1.8 }
    ]
  },
  {
    id: 11,
    name: "Avalanche Pass",
    subtitle: "Scale boulder slopes, race 0.18s ice slats between sawblades, and survive the blind spike crest",
    biome: "alpine",
    vehicle: "trials",
    parTime: 19,
    waterY: -145,
    hazardLabel: "Ice Water",
    startX: 110,
    startY: 56,
    finishX: 3980,
    finishY: 56,
    checkpoints: [
      { x: 1500, y: 98 },
      { x: 2530, y: 122 }
    ],
    terrain: [
      { x: -240, y: 150 }, { x: -40, y: 0 }, { x: 320, y: 0 },
      { x: 750, y: 152 }, { x: 960, y: 152 },
      { x: 1000, y: -210 }, { x: 1425, y: -210 }, { x: 1455, y: 98 },
      { x: 1815, y: 98 }, { x: 1850, y: -210 }, { x: 2105, y: -210 }, { x: 2135, y: 108 }, { x: 2220, y: 122 },
      { x: 2580, y: 122 }, { x: 2620, y: -210 }, { x: 3060, y: -210 }, { x: 3090, y: 56 },
      { x: 3320, y: 122 }, { x: 3500, y: 56 }, { x: 4240, y: 56 }, { x: 4400, y: 240 }
    ],
    planks: [
      ...makeCrumbleBridge(960, 1460, 150, 8, 0.18, 98),
      ...makeCrumbleBridge(2580, 3094, 120, 8, 0.18, 56)
    ],
    seesaws: [],
    platforms: [
      { x: 1975, y: 96, w: 192, h: 20, angle: 0, kind: "moving", baseX: 1975, baseY: 96, moveAmpX: 0, moveAmpY: 28, moveFreq: 1.35, movePhase: 5.48 },
      { x: 3310, y: 126, w: 94, h: 18, angle: 0.16, kind: "bounce", bouncePower: 585 },
      { x: 3440, y: 432, w: 120, h: 18, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 2335, y: 140, w: 34, h: 34, kind: "wood" },
      { x: 2335, y: 176, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 785, y: 182, r: 27 },
      { x: 895, y: 182, r: 26 },
      { x: 2435, y: 152, r: 26 }
    ],
    spikes: [
      { x: 3435, y: 84, w: 120, h: 16, angle: -0.33 },
      { x: 3535, y: 64, w: 68, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1670, y: 256, len: 134, thickness: 16, speed: -1.70, angle: 0.9 },
      { x: 3850, y: 218, len: 134, thickness: 16, speed: 1.85, angle: 0.2 }
    ]
  },
  {
    id: 12,
    name: "Buzzsaw Foundry",
    subtitle: "Dodge 4 heavy sawblades on tight ferries, duck low steel ceilings, and wheelie the swaying bridge",
    biome: "dusk",
    vehicle: "mx250",
    parTime: 18,
    waterY: -145,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 3740,
    finishY: 40,
    checkpoints: [
      { x: 1085, y: 30 },
      { x: 2215, y: 60 }
    ],
    terrain: [
      { x: -240, y: 150 }, { x: -40, y: 0 }, { x: 470, y: 0 },
      { x: 510, y: -210 }, { x: 1005, y: -210 }, { x: 1035, y: 30 },
      { x: 1635, y: 30 }, { x: 1670, y: -210 }, { x: 2145, y: -210 }, { x: 2175, y: 60 },
      { x: 2675, y: 60 }, { x: 2715, y: -210 }, { x: 3190, y: -210 }, { x: 3220, y: 40 },
      { x: 3980, y: 40 }, { x: 4140, y: 220 }
    ],
    planks: makeSuspensionBridge(2670, 3225, 50, 9),
    seesaws: [],
    platforms: [
      { x: 755, y: 14, w: 182, h: 20, angle: 0, kind: "moving", baseX: 755, baseY: 14, moveAmpX: 158, moveAmpY: 0, moveFreq: 1.45, movePhase: 2.8 },
      { x: 1400, y: 36, w: 90, h: 18, angle: 0.24, kind: "bounce", bouncePower: 555 },
      { x: 1530, y: 368, w: 118, h: 18, angle: 0, kind: "steel" },
      { x: 1905, y: 52, w: 180, h: 20, angle: 0, kind: "moving", baseX: 1905, baseY: 52, moveAmpX: 158, moveAmpY: 0, moveFreq: 1.50, movePhase: 2.1 },
      { x: 2390, y: 66, w: 94, h: 16, angle: 0.35, kind: "boost", boostPower: 280 }
    ],
    crates: [
      { x: 2310, y: 78, w: 34, h: 34, kind: "tnt" },
      { x: 2310, y: 114, w: 34, h: 34, kind: "wood" }
    ],
    boulders: [],
    spikes: [
      { x: 1535, y: 38, w: 114, h: 16, angle: 0 },
      { x: 2545, y: 68, w: 140, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 325, y: 152, len: 134, thickness: 16, speed: 2.15, angle: 0.2 },
      { x: 1240, y: 184, len: 134, thickness: 16, speed: -2.15, angle: 1.4 },
      { x: 1905, y: 208, len: 134, thickness: 16, speed: 2.15, angle: 0.9 },
      { x: 2945, y: 212, len: 136, thickness: 16, speed: 2.20, angle: -0.6 }
    ]
  },
  {
    id: 13,
    name: "TNT Breaker",
    subtitle: "Blast TNT stacks ahead of 0.24s crumble planks, balance seesaws under blades, and outrun canyon boulders",
    biome: "canyon",
    vehicle: "enduro",
    parTime: 16.5,
    waterY: -145,
    hazardLabel: "Water",
    startX: 110,
    startY: 56,
    finishX: 3880,
    finishY: 36,
    checkpoints: [
      { x: 1120, y: 20 },
      { x: 2500, y: 58 }
    ],
    terrain: [
      { x: -240, y: 150 }, { x: -40, y: 0 }, { x: 515, y: 0 },
      { x: 555, y: -210 }, { x: 1025, y: -210 }, { x: 1055, y: 20 },
      { x: 1290, y: 24 }, { x: 1325, y: -210 }, { x: 1715, y: -210 }, { x: 1745, y: 24 },
      { x: 1995, y: 24 }, { x: 2025, y: -210 }, { x: 2395, y: -210 }, { x: 2425, y: 58 },
      { x: 2665, y: 58 }, { x: 2740, y: 114 }, { x: 2945, y: 114 }, { x: 3015, y: 36 },
      { x: 3205, y: 36 }, { x: 3235, y: -210 }, { x: 3365, y: -210 }, { x: 3390, y: 36 },
      { x: 4140, y: 36 }, { x: 4300, y: 220 }
    ],
    planks: makeCrumbleBridge(515, 1055, -2, 8, 0.24, 20),
    seesaws: [
      { pivotX: 1525, pivotY: 28, halfLen: 168, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.38 },
      { pivotX: 2205, pivotY: 42, halfLen: 168, thickness: 18, angle: 0.06, va: 0, maxAngle: 0.38 }
    ],
    platforms: [
      { x: 3145, y: 44, w: 122, h: 16, angle: 0.31, kind: "boost", boostPower: 430 },
      { x: 3535, y: 48, w: 128, h: 20, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 365, y: 18, w: 34, h: 34, kind: "wood" },
      { x: 365, y: 54, w: 34, h: 34, kind: "tnt" },
      { x: 365, y: 90, w: 34, h: 34, kind: "wood" }
    ],
    boulders: [
      { x: 2805, y: 140, r: 24 },
      { x: 2905, y: 139, r: 23 }
    ],
    spikes: [
      { x: 3300, y: -195, w: 115, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1865, y: 162, len: 136, thickness: 16, speed: 2.15, angle: -0.9 },
      { x: 3740, y: 178, len: 136, thickness: 16, speed: -2.10, angle: 0.5 }
    ]
  },
  {
    id: 14,
    name: "Obsidian Hellfire",
    subtitle: "Flip onto the lava girder, sprint 0.15s magma slats, ride twin ferries under blades, and bounce-flip spikes",
    biome: "volcano",
    vehicle: "scrambler",
    parTime: 17.5,
    waterY: -150,
    hazardLabel: "Lava",
    startX: 110,
    startY: 56,
    finishX: 4120,
    finishY: 64,
    checkpoints: [
      { x: 1765, y: 94 },
      { x: 3060, y: 64 }
    ],
    terrain: [
      { x: -240, y: 150 }, { x: -40, y: 0 }, { x: 445, y: 0 },
      { x: 635, y: 82 }, { x: 665, y: -220 },
      { x: 2985, y: -220 }, { x: 3015, y: 64 },
      { x: 4400, y: 64 }, { x: 4560, y: 240 }
    ],
    planks: makeCrumbleBridge(1055, 1655, 82, 9, 0.15, 86),
    seesaws: [],
    platforms: [
      { x: 575, y: 46, w: 110, h: 16, angle: 0.37, kind: "boost", boostPower: 340 },
      { x: 915, y: 72, w: 188, h: 20, angle: -0.02, kind: "steel" },
      { x: 1875, y: 84, w: 340, h: 20, angle: 0, kind: "steel" },
      { x: 2265, y: 92, w: 164, h: 20, angle: 0, kind: "moving", baseX: 2265, baseY: 92, moveAmpX: 125, moveAmpY: 0, moveFreq: 1.65, movePhase: 2.8 },
      { x: 2605, y: 86, w: 172, h: 20, angle: 0, kind: "moving", baseX: 2605, baseY: 86, moveAmpX: 0, moveAmpY: 48, moveFreq: 1.70, movePhase: 1.9 },
      { x: 2855, y: 80, w: 164, h: 20, angle: 0, kind: "steel" },
      { x: 3340, y: 70, w: 92, h: 18, angle: 0.14, kind: "bounce", bouncePower: 575 },
      { x: 3495, y: 376, w: 122, h: 18, angle: 0, kind: "steel" }
    ],
    crates: [
      { x: 3630, y: 82, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 3745, y: 100, r: 26 },
      { x: 3865, y: 100, r: 25 },
      { x: 3975, y: 100, r: 24 }
    ],
    spikes: [
      { x: 3490, y: 72, w: 132, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1945, y: 252, len: 136, thickness: 16, speed: -2.35, angle: 0.4 },
      { x: 2605, y: 296, len: 136, thickness: 16, speed: 2.25, angle: 1.7 },
      { x: 3205, y: 222, len: 136, thickness: 16, speed: 2.35, angle: -1.1 }
    ]
  },
  {
    id: 15,
    name: "Vex X3M Finale",
    subtitle: "The ultimate moto obby: boulder steps, TNT blast, 0.14s slats, triple-saw corridor & lava flip jump!",
    biome: "volcano",
    vehicle: "apex_x3m",
    parTime: 20,
    waterY: -150,
    hazardLabel: "Lava",
    startX: 110,
    startY: 64,
    finishX: 4680,
    finishY: 86,
    checkpoints: [
      { x: 1390, y: 66 },
      { x: 2450, y: 82 }
    ],
    terrain: [
      { x: -240, y: 160 }, { x: -40, y: 10 }, { x: 330, y: 10 },
      { x: 365, y: 52 }, { x: 460, y: 52 },
      { x: 495, y: 94 }, { x: 590, y: 94 },
      { x: 625, y: 136 }, { x: 800, y: 136 },
      { x: 840, y: -220 }, { x: 1290, y: -220 }, { x: 1320, y: 66 },
      { x: 1480, y: 66 }, { x: 1510, y: -220 }, { x: 1915, y: -220 },
      { x: 1940, y: 74 }, { x: 2075, y: 74 }, { x: 2105, y: -220 },
      { x: 2375, y: -220 }, { x: 2405, y: 82 },
      { x: 3560, y: 82 }, { x: 3600, y: -220 },
      { x: 4160, y: -220 }, { x: 4195, y: 86 },
      { x: 4920, y: 86 }, { x: 5080, y: 260 }
    ],
    planks: makeCrumbleBridge(800, 1324, 134, 8, 0.14, 64),
    seesaws: [
      { pivotX: 1705, pivotY: 78, halfLen: 168, thickness: 18, angle: -0.06, va: 0, maxAngle: 0.38 }
    ],
    platforms: [
      { x: 2238, y: 74, w: 172, h: 20, angle: 0, kind: "moving", baseX: 2238, baseY: 74, moveAmpX: 0, moveAmpY: 46, moveFreq: 1.55, movePhase: 4.6 },
      { x: 3340, y: 88, w: 92, h: 18, angle: 0.14, kind: "bounce", bouncePower: 650 },
      { x: 3675, y: 114, w: 175, h: 20, angle: -0.02, kind: "steel" },
      { x: 3845, y: 112, w: 115, h: 16, angle: 0.42, kind: "boost", boostPower: 395 },
      { x: 4270, y: 92, w: 80, h: 18, angle: 0.16, kind: "bounce", bouncePower: 430 }
    ],
    crates: [
      { x: 745, y: 154, w: 34, h: 34, kind: "tnt" },
      { x: 745, y: 190, w: 34, h: 34, kind: "wood" },
      { x: 2745, y: 100, w: 34, h: 34, kind: "wood" },
      { x: 2745, y: 136, w: 34, h: 34, kind: "tnt" }
    ],
    boulders: [
      { x: 685, y: 168, r: 26 },
      { x: 4485, y: 118, r: 26 },
      { x: 4575, y: 118, r: 25 }
    ],
    spikes: [
      { x: 3485, y: 90, w: 115, h: 16, angle: 0 },
      { x: 4385, y: 94, w: 72, h: 16, angle: 0 }
    ],
    spinners: [
      { x: 1705, y: 224, len: 134, thickness: 16, speed: 2.25, angle: 0.25 },
      { x: 2600, y: 232, len: 136, thickness: 16, speed: -2.15, angle: -0.45 },
      { x: 2885, y: 226, len: 136, thickness: 16, speed: 2.25, angle: 0.35 },
      { x: 3170, y: 226, len: 136, thickness: 16, speed: -2.25, angle: 1.50 }
    ]
  }
];

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return {
          stars: parsed.stars && typeof parsed.stars === "object" ? parsed.stars : {},
          bestTimes: parsed.bestTimes && typeof parsed.bestTimes === "object" ? parsed.bestTimes : {},
          lastLevel: Number.isFinite(Number(parsed.lastLevel)) ? Math.max(1, Math.min(LEVELS.length, Number(parsed.lastLevel))) : 1,
          pedalsMode: ["auto", "on", "off"].includes(parsed.pedalsMode) ? parsed.pedalsMode : "auto",
          muted: typeof parsed.muted === "boolean" ? parsed.muted : null,
          volume: typeof parsed.volume === "number" && Number.isFinite(parsed.volume) ? clamp(parsed.volume, 0, 1) : null,
          likedIds: parsed.likedIds && typeof parsed.likedIds === "object" ? parsed.likedIds : {},
          uploadedWins: parsed.uploadedWins && typeof parsed.uploadedWins === "object" ? parsed.uploadedWins : {}
        };
      }
    }
  } catch {}
  return { stars: {}, bestTimes: {}, lastLevel: 1, pedalsMode: "auto", muted: null, volume: null, likedIds: {}, uploadedWins: {} };
}

function saveProgress(prog) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {}
}

const CREATOR_DRAFT_KEY = "drive_crazy_creator_draft_v1";
const CREATOR_TOKEN_KEY = "drive_crazy_creator_token_v1";
const UPLOADED_CACHE_KEY = "drive_crazy_uploaded_cache_v1";

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getCreatorToken() {
  try {
    let tok = localStorage.getItem(CREATOR_TOKEN_KEY);
    if (!tok || tok.length < 12) {
      tok = "dc-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(CREATOR_TOKEN_KEY, tok);
    }
    return tok;
  } catch {
    return "dc-ephemeral-builder";
  }
}

function readUploadedCache() {
  try {
    const raw = localStorage.getItem(UPLOADED_CACHE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeUploadedCache(list) {
  try {
    localStorage.setItem(UPLOADED_CACHE_KEY, JSON.stringify((list || []).slice(0, 60)));
  } catch {}
}

function normalizePlayableLevel(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const biome = BIOMES[src.biome] ? src.biome : "meadow";
  const vehicle = resolveVehicleId(src.vehicle);
  const terrain = (Array.isArray(src.terrain) && src.terrain.length >= 2 ? src.terrain : [
    { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 1800, y: 0 }, { x: 1960, y: 160 }
  ]).map((pt) => ({
    x: Number(pt.x) || 0,
    y: Number(pt.y) || 0
  })).sort((a, b) => a.x - b.x);
  const startX = Number.isFinite(Number(src.startX)) ? Number(src.startX) : 110;
  const startY = Number.isFinite(Number(src.startY)) ? Number(src.startY) : 56;
  const finishX = Number.isFinite(Number(src.finishX)) ? Number(src.finishX) : 1850;
  const finishY = Number.isFinite(Number(src.finishY)) ? Number(src.finishY) : 0;
  const planks = (Array.isArray(src.planks) ? src.planks : []).map((pl) => {
    const px = Number(pl.x) || 0;
    const py = Number(pl.y) || 0;
    return {
      x: px,
      y: py,
      restX: Number.isFinite(Number(pl.restX)) ? Number(pl.restX) : px,
      restY: Number.isFinite(Number(pl.restY)) ? Number(pl.restY) : py,
      w: Math.max(24, Number(pl.w) || 56),
      h: Math.max(10, Number(pl.h) || 15),
      angle: Number(pl.angle) || 0,
      vx: 0,
      vy: 0,
      va: 0,
      kind: pl.kind === "crumble" ? "crumble" : "bridge",
      crumbleDelay: Number(pl.crumbleDelay) || 0.42,
      touchedT: -1,
      fallen: false,
      anchorLeft: Boolean(pl.anchorLeft),
      anchorRight: Boolean(pl.anchorRight),
      anchorLx: pl.anchorLx !== undefined ? Number(pl.anchorLx) : undefined,
      anchorRx: pl.anchorRx !== undefined ? Number(pl.anchorRx) : undefined,
      anchorY: pl.anchorY !== undefined ? Number(pl.anchorY) : undefined
    };
  });
  const seesaws = (Array.isArray(src.seesaws) ? src.seesaws : []).map((ss) => ({
    pivotX: Number(ss.pivotX) || 600,
    pivotY: Number(ss.pivotY) || 30,
    halfLen: clamp(Number(ss.halfLen) || 190, 70, 340),
    thickness: clamp(Number(ss.thickness) || 18, 12, 32),
    angle: clamp(Number(ss.angle) || 0, -0.45, 0.45),
    va: 0,
    maxAngle: clamp(Number(ss.maxAngle) || 0.36, 0.12, 0.55)
  }));
  const platforms = (Array.isArray(src.platforms) ? src.platforms : []).map((p) => {
    const kind = ["boost", "bounce", "moving", "steel"].includes(p.kind) ? p.kind : "steel";
    const px = Number(p.x) || 500;
    const py = Number(p.y) || 30;
    return {
      x: px,
      y: py,
      w: clamp(Number(p.w) || 140, 40, 520),
      h: clamp(Number(p.h) || 20, 12, 80),
      angle: Number(p.angle) || 0,
      kind,
      boostPower: kind === "boost" ? (Number(p.boostPower) || 240) : 0,
      bouncePower: kind === "bounce" ? (Number(p.bouncePower) || 540) : 0,
      baseX: kind === "moving" ? (Number.isFinite(Number(p.baseX)) ? Number(p.baseX) : px) : px,
      baseY: kind === "moving" ? (Number.isFinite(Number(p.baseY)) ? Number(p.baseY) : py) : py,
      moveAmpX: kind === "moving" ? (Number(p.moveAmpX) || 0) : 0,
      moveAmpY: kind === "moving" ? (Number(p.moveAmpY) || 0) : 0,
      moveFreq: kind === "moving" ? (Number(p.moveFreq) || 1.0) : 0,
      movePhase: Number(p.movePhase) || 0
    };
  });
  const crates = (Array.isArray(src.crates) ? src.crates : []).map((c) => ({
    x: Number(c.x) || 400,
    y: Number(c.y) || 40,
    w: clamp(Number(c.w) || 34, 22, 64),
    h: clamp(Number(c.h) || 34, 22, 64),
    kind: c.kind === "tnt" ? "tnt" : "wood"
  }));
  const boulders = (Array.isArray(src.boulders) ? src.boulders : []).map((b) => ({
    x: Number(b.x) || 600,
    y: Number(b.y) || 80,
    r: clamp(Number(b.r) || 25, 16, 48)
  }));
  const spikes = (Array.isArray(src.spikes) ? src.spikes : []).map((s) => ({
    x: Number(s.x) || 600,
    y: Number(s.y) || 10,
    w: clamp(Number(s.w) || 72, 36, 220),
    h: clamp(Number(s.h) || 18, 12, 32),
    angle: Number(s.angle) || 0
  }));
  const spinners = (Array.isArray(src.spinners) ? src.spinners : []).map((sp) => ({
    x: Number(sp.x) || 700,
    y: Number(sp.y) || 140,
    len: clamp(Number(sp.len) || 126, 60, 240),
    thickness: clamp(Number(sp.thickness) || 16, 12, 26),
    speed: clamp(Number(sp.speed) || 1.8, -4.5, 4.5),
    angle: Number(sp.angle) || 0
  }));
  const checkpoints = (Array.isArray(src.checkpoints) ? src.checkpoints : []).map((cp) => ({
    x: Number(cp.x) || 800,
    y: Number(cp.y) || 20
  })).sort((a, b) => a.x - b.x);
  const hazardLabel = biome === "volcano" ? "Lava" : biome === "alpine" ? "Ice Water" : "Water";
  return {
    id: src.id || "custom",
    name: String(src.name || "Custom Obby").slice(0, 42),
    subtitle: String(src.subtitle || "Custom Vex X3M motorcycle obby").slice(0, 90),
    authorName: String(src.authorName || "Builder").slice(0, 28),
    biome,
    vehicle,
    parTime: Number(src.parTime) || Math.max(10, Math.round(Math.max(400, finishX - startX) / 115)),
    waterY: Number.isFinite(Number(src.waterY)) ? Number(src.waterY) : -135,
    hazardLabel: src.hazardLabel || hazardLabel,
    startX,
    startY,
    finishX,
    finishY,
    terrain,
    planks,
    seesaws,
    platforms,
    crates,
    boulders,
    spikes,
    spinners,
    checkpoints
  };
}

function makeCreatorPreset(key = "canyon") {
  if (key === "flat") {
    return {
      name: "Starter Moto Jump",
      authorName: "Builder",
      subtitle: "Flat runway with flip ramp, checkpoint & TNT barricade",
      biome: "meadow",
      vehicle: "mx250",
      waterY: -130,
      startX: 110,
      startY: 56,
      finishX: 2050,
      finishY: 0,
      terrain: [
        { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 760, y: 0 },
        { x: 930, y: 66 }, { x: 960, y: -185 }, { x: 1180, y: -185 },
        { x: 1210, y: 0 }, { x: 2300, y: 0 }, { x: 2460, y: 180 }
      ],
      bridges: [],
      seesaws: [],
      platforms: [
        { x: 870, y: 44, w: 120, h: 16, angle: 0.41, kind: "boost", boostPower: 255 }
      ],
      crates: [
        { x: 1560, y: 20, w: 34, h: 34, kind: "tnt" },
        { x: 1560, y: 56, w: 34, h: 34, kind: "wood" }
      ],
      boulders: [],
      spikes: [],
      spinners: [],
      checkpoints: [{ x: 1320, y: 0 }]
    };
  }
  if (key === "stunt") {
    return {
      name: "Vex X3M Playground",
      authorName: "Builder",
      subtitle: "Bounce past spikes, tip the seesaw, and dodge the sawblade",
      biome: "dusk",
      vehicle: "apex_x3m",
      waterY: -140,
      startX: 110,
      startY: 56,
      finishX: 2440,
      finishY: 20,
      terrain: [
        { x: -240, y: 150 }, { x: -40, y: 0 }, { x: 460, y: 0 },
        { x: 500, y: -195 }, { x: 960, y: -195 }, { x: 995, y: 20 },
        { x: 1680, y: 20 }, { x: 1920, y: 92 }, { x: 2120, y: 20 },
        { x: 2700, y: 20 }, { x: 2860, y: 190 }
      ],
      bridges: [],
      seesaws: [
        { pivotX: 730, pivotY: 16, halfLen: 220, thickness: 18, angle: 0.04, maxAngle: 0.24 }
      ],
      platforms: [
        { x: 1160, y: 30, w: 110, h: 18, angle: 0.14, kind: "bounce", bouncePower: 590 }
      ],
      crates: [],
      boulders: [
        { x: 2240, y: 46, r: 24 }
      ],
      spikes: [
        { x: 1295, y: 28, w: 72, h: 16, angle: 0 }
      ],
      spinners: [
        { x: 1520, y: 164, len: 116, thickness: 16, speed: -1.65, angle: 0.55 }
      ],
      checkpoints: [{ x: 1030, y: 20 }]
    };
  }
  // Default "canyon" preset
  return {
    name: "Canyon Moto Gap",
    authorName: "Builder",
    subtitle: "Suspension bridge over deep canyon with checkpoint & TNT",
    biome: "canyon",
    vehicle: "mx250",
    waterY: -135,
    startX: 110,
    startY: 56,
    finishX: 2280,
    finishY: 20,
    terrain: [
      { x: -240, y: 140 }, { x: -40, y: 0 }, { x: 560, y: 0 },
      { x: 600, y: -190 }, { x: 1030, y: -190 }, { x: 1070, y: 20 },
      { x: 1860, y: 20 }, { x: 2540, y: 20 }, { x: 2700, y: 180 }
    ],
    bridges: [
      { xStart: 556, xEnd: 1074, y: -2, yEnd: 16, count: 8, kind: "bridge", delay: 0.44 }
    ],
    seesaws: [],
    platforms: [
      { x: 1360, y: 29, w: 112, h: 18, angle: 0.12, kind: "bounce", bouncePower: 575 }
    ],
    crates: [
      { x: 1740, y: 38, w: 34, h: 34, kind: "tnt" },
      { x: 1740, y: 74, w: 34, h: 34, kind: "wood" }
    ],
    boulders: [],
    spikes: [
      { x: 1490, y: 27, w: 72, h: 16, angle: 0 }
    ],
    spinners: [],
    checkpoints: [{ x: 1140, y: 20 }]
  };
}

function compileDraftToLevel(draft) {
  const bridges = Array.isArray(draft.bridges) ? draft.bridges : [];
  const planks = [];
  for (const br of bridges) {
    const x1 = Math.min(Number(br.xStart) || 0, Number(br.xEnd) || 200);
    const x2 = Math.max(x1 + 120, Number(br.xEnd) || x1 + 360);
    const cnt = clamp(Math.round(Number(br.count) || 7), 3, 16);
    const y1 = Number(br.y) || 0;
    const y2 = Number.isFinite(Number(br.yEnd)) ? Number(br.yEnd) : y1;
    if (br.kind === "crumble") {
      planks.push(...makeCrumbleBridge(x1, x2, y1, cnt, clamp(Number(br.delay) || 0.44, 0.15, 1.5), y2));
    } else {
      const span = makeSuspensionBridge(x1, x2, (y1 + y2) * 0.5, cnt);
      planks.push(...span);
    }
  }
  return normalizePlayableLevel({
    ...draft,
    planks
  });
}

function draftFromLevel(raw) {
  const norm = normalizePlayableLevel(raw);
  const bridges = [];
  const rawPlanks = norm.planks || [];
  let i = 0;
  while (i < rawPlanks.length) {
    const startP = rawPlanks[i];
    const kind = startP.kind === "crumble" ? "crumble" : "bridge";
    let j = i;
    while (j + 1 < rawPlanks.length && rawPlanks[j + 1].kind === startP.kind && Math.abs((rawPlanks[j + 1].restX - rawPlanks[j].restX) - startP.w) < 28) {
      j++;
    }
    const endP = rawPlanks[j];
    const halfStart = startP.w * 0.5;
    const halfEnd = endP.w * 0.5;
    bridges.push({
      xStart: Math.round((startP.anchorLx !== undefined ? startP.anchorLx : startP.restX - halfStart)),
      xEnd: Math.round((endP.anchorRx !== undefined ? endP.anchorRx : endP.restX + halfEnd)),
      y: Math.round(startP.restY),
      yEnd: Math.round(endP.restY),
      count: j - i + 1,
      kind,
      delay: startP.crumbleDelay || 0.44
    });
    i = j + 1;
  }
  return {
    name: norm.name === "Custom Level" ? "My Remixed Level" : `${norm.name} Remix`.slice(0, 42),
    authorName: loadCreatorDraft().authorName || "Builder",
    subtitle: norm.subtitle,
    biome: norm.biome,
    vehicle: norm.vehicle,
    waterY: norm.waterY,
    startX: norm.startX,
    startY: norm.startY,
    finishX: norm.finishX,
    finishY: norm.finishY,
    terrain: norm.terrain.map((pt) => ({ ...pt })),
    bridges,
    seesaws: norm.seesaws.map((s) => ({
      pivotX: s.pivotX,
      pivotY: s.pivotY,
      halfLen: s.halfLen,
      thickness: s.thickness,
      angle: s.angle,
      maxAngle: s.maxAngle
    })),
    platforms: norm.platforms.map((p) => ({ ...p })),
    crates: norm.crates.map((c) => ({ ...c })),
    boulders: norm.boulders.map((b) => ({ ...b })),
    spikes: norm.spikes.map((s) => ({ ...s })),
    spinners: norm.spinners.map((sp) => ({ ...sp })),
    checkpoints: (norm.checkpoints || []).map((cp) => ({ ...cp }))
  };
}

function loadCreatorDraft() {
  try {
    const raw = localStorage.getItem(CREATOR_DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.terrain) && parsed.terrain.length >= 2) {
        return parsed;
      }
    }
  } catch {}
  return makeCreatorPreset("canyon");
}

function saveCreatorDraft(draft) {
  try {
    localStorage.setItem(CREATOR_DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}

const isDcStaticHost = typeof window !== "undefined" && /\.github\.io$/i.test(window.location?.hostname || "");
let dcApiUnavailable = isDcStaticHost;

async function fetchUploadedLevels({ sort = "newest", q = "" } = {}) {
  const token = getCreatorToken();
  const params = new URLSearchParams({ sort, q });
  if (!dcApiUnavailable) {
    try {
      const res = await fetch(`/api/dc-levels?${params.toString()}`, {
        headers: { "x-creator-token": token }
      });
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (res.ok && ct.includes("application/json")) {
        const payload = await res.json();
        if (Array.isArray(payload?.data)) {
          writeUploadedCache(payload.data);
          return payload.data;
        }
      } else if (res.status === 404 || !ct.includes("application/json")) {
        dcApiUnavailable = true;
      }
    } catch {}
  }
  let list = readUploadedCache();
  const ql = String(q || "").trim().toLowerCase();
  if (ql) {
    list = list.filter((l) =>
      String(l.name || "").toLowerCase().includes(ql) ||
      String(l.authorName || "").toLowerCase().includes(ql) ||
      String(l.biome || "").toLowerCase().includes(ql)
    );
  }
  if (sort === "likes") list.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  else if (sort === "plays") list.sort((a, b) => (b.plays || 0) - (a.plays || 0));
  else list.sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0));
  return list;
}

async function uploadDcLevel(compiledLevel) {
  const token = getCreatorToken();
  if (!dcApiUnavailable) {
    try {
      const res = await fetch("/api/dc-levels", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-creator-token": token
        },
        body: JSON.stringify({ level: compiledLevel, creatorToken: token })
      });
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (res.ok && ct.includes("application/json")) {
        const payload = await res.json();
        if (payload?.data) {
          const cached = readUploadedCache().filter((x) => x.id !== payload.data.id);
          writeUploadedCache([payload.data, ...cached]);
          return { data: payload.data, error: null };
        }
      } else if (res.status === 404 || !ct.includes("application/json")) {
        dcApiUnavailable = true;
      } else {
        const errBody = await res.json().catch(() => null);
        return { data: null, error: errBody?.error?.message || "Failed to upload level." };
      }
    } catch {}
  }
  // Local fallback if backend route is unavailable
  const fallbackRecord = {
    ...compiledLevel,
    id: "local-" + Date.now().toString(36),
    plays: 0,
    likes: 0,
    canDelete: true,
    createdAt: new Date().toISOString()
  };
  const cached = readUploadedCache();
  writeUploadedCache([fallbackRecord, ...cached]);
  return { data: fallbackRecord, error: null };
}

async function likeDcLevel(id, delta = 1) {
  if (!dcApiUnavailable) {
    try {
      const res = await fetch(`/api/dc-levels/${encodeURIComponent(id)}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta })
      });
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (res.ok && ct.includes("application/json")) {
        const payload = await res.json();
        if (payload?.data) return payload.data;
      } else if (res.status === 404 || !ct.includes("application/json")) {
        dcApiUnavailable = true;
      }
    } catch {}
  }
  return null;
}

async function recordPlayDcLevel(id) {
  if (dcApiUnavailable) return;
  try {
    const res = await fetch(`/api/dc-levels/${encodeURIComponent(id)}/play`, { method: "POST" });
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (res.status === 404 || !ct.includes("application/json")) dcApiUnavailable = true;
  } catch {}
}

async function deleteDcLevel(id) {
  const token = getCreatorToken();
  if (!dcApiUnavailable) {
    try {
      const res = await fetch(`/api/dc-levels/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-creator-token": token
        },
        body: JSON.stringify({ creatorToken: token })
      });
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (res.ok && ct.includes("application/json")) {
        const cached = readUploadedCache().filter((x) => x.id !== id);
        writeUploadedCache(cached);
        return { ok: true, error: null };
      }
      if (res.status === 404 || !ct.includes("application/json")) {
        dcApiUnavailable = true;
      } else {
        const errBody = await res.json().catch(() => null);
        return { ok: false, error: errBody?.error?.message || "Delete failed." };
      }
    } catch {}
  }
  const cached = readUploadedCache().filter((x) => x.id !== id);
  writeUploadedCache(cached);
  return { ok: true, error: null };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

class DriveCrazyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.7;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensureCtx() {
    if (this.muted || this.volume <= 0.001) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.engineOsc && this.ctx) {
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 54;
      flt.type = "lowpass";
      flt.frequency.value = 260;
      g.gain.value = 0;
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = g;
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.engineGain && this.ctx && this.muted) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
  }

  setVolume(v) {
    const next = Number(v);
    this.volume = Number.isFinite(next) ? clamp(next, 0, 1) : 0.7;
    if (this.engineGain && this.ctx && (this.muted || this.volume <= 0.001)) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
  }

  updateEngine(active, speedRatio, throttle) {
    if (!this.ctx || !this.engineGain || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    if (!active || this.muted || this.volume <= 0.001) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.04);
      return;
    }
    const freq = 66 + Math.min(1.5, Math.abs(speedRatio)) * 105 + (throttle ? 34 : 0);
    const vol = (0.028 + (throttle ? 0.028 : 0.007)) * this.volume;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.04);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.04);
  }

  playTone(freq, endFreq, dur, type = "triangle", gainVal = 0.14) {
    const ctx = this.ensureCtx();
    if (!ctx || this.muted || this.volume <= 0.001) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const scaledGain = Math.max(0.002, gainVal * this.volume);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(scaledGain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playLand(strength = 0.6) {
    this.playTone(125, 48, 0.11, "sine", Math.min(0.16, 0.05 + strength * 0.1));
  }

  playBoost() {
    this.playTone(250, 680, 0.24, "sawtooth", 0.09);
  }

  playFlip() {
    this.playTone(392, 784, 0.18, "triangle", 0.12);
    setTimeout(() => this.playTone(587.3, 1046.5, 0.16, "triangle", 0.10), 60);
  }

  playCheckpoint() {
    this.playTone(523.25, 659.25, 0.14, "triangle", 0.11);
    setTimeout(() => this.playTone(783.99, 987.77, 0.18, "triangle", 0.10), 75);
  }

  playBounce() {
    this.playTone(170, 520, 0.19, "triangle", 0.13);
  }

  playCrate() {
    this.playTone(190, 72, 0.14, "square", 0.08);
  }

  playExplosion() {
    this.playTone(130, 28, 0.36, "sawtooth", 0.22);
    setTimeout(() => this.playTone(88, 22, 0.30, "square", 0.16), 35);
  }

  playCrash(isWater = false) {
    if (isWater) {
      this.playTone(320, 95, 0.34, "sine", 0.18);
    } else {
      this.playTone(150, 34, 0.32, "sawtooth", 0.18);
      setTimeout(() => this.playTone(95, 28, 0.24, "square", 0.12), 55);
    }
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.01, 0.22, "triangle", 0.12), idx * 85);
    });
  }
}

export function createDriveCrazyApp(hostEl, options = {}) {
  const onExitGames = typeof options.onExitGames === "function" ? options.onExitGames : () => {};
  const onMuteChange = typeof options.onMuteChange === "function" ? options.onMuteChange : null;
  let progress = loadProgress();
  const audio = new DriveCrazyAudio();
  if (typeof options.volume === "number") {
    audio.setVolume(options.volume);
    progress.volume = audio.volume;
  } else if (typeof progress.volume === "number") {
    audio.setVolume(progress.volume);
  }
  if (typeof options.muted === "boolean") {
    audio.setMuted(options.muted);
    progress.muted = audio.muted;
  } else if (typeof progress.muted === "boolean") {
    audio.setMuted(progress.muted);
  }
  let active = false;
  let rafId = 0;
  let lastTs = 0;

  let currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, (progress.lastLevel || 1) - 1));
  let simState = null;
  let overlayView = "none"; // "none" | "levels" | "uploaded" | "creator"
  let playContext = { mode: "campaign", uploadedId: null, uploadedMeta: null };
  let touchQuery = false;

  // Uploaded Levels browser state
  let uploadedList = [];
  let uploadedLoading = false;
  let uploadedSort = "newest";
  let uploadedQuery = "";
  let uploadedError = "";
  let uploadedDeleteArmedId = null;

  // Interactive Level Creator state
  let creatorDraft = loadCreatorDraft();
  let creatorUndoStack = [];
  let creatorTool = "select"; // "select" | "terrain" | "start" | "checkpoint" | "finish" | "bridge" | "crumble" | "seesaw" | "boost" | "bounce" | "steel" | "moving" | "crate" | "tnt" | "boulder" | "spikes" | "spinner"
  let creatorSnap = true;
  let creatorSelected = null; // { kind: "terrain"|"checkpoint"|"bridge"|"seesaw"|"platform"|"crate"|"boulder"|"spikes"|"spinner"|"start"|"finish", idx: number }
  let creatorCamX = (creatorDraft.startX || 110) + 340;
  let creatorCamY = (creatorDraft.startY || 56) + 20;
  let creatorCamZoom = 0.72;
  let creatorHoverWorld = null;
  let creatorStatusMsg = "";
  let creatorStatusErr = false;
  let creatorUploading = false;

  const input = {
    gas: false,
    brake: false,
    leanBack: false,
    leanFwd: false
  };
  const keyFlags = {
    gas: new Set(),
    brake: new Set(),
    leanBack: new Set(),
    leanFwd: new Set()
  };

  let canvas = null;
  let ctx = null;
  let viewW = 1280;
  let viewH = 720;
  let dpr = 1;

  // Reusable scratch object to avoid per-frame allocations on surface queries
  const _surfHit = { hit: false, len: 9999, cx: 0, cy: 0, nx: 0, ny: 1, surfaceKind: "terrain", obj: null, boost: 0 };

  function detectTouchCapable() {
    return (navigator.maxTouchPoints || 0) > 0 || ("ontouchstart" in window) || window.innerWidth <= 920;
  }

  function cloneLevelRuntime(lvl) {
    const planks = (lvl.planks || []).map((p, idx) => ({ ...p, id: idx }));
    const seesaws = (lvl.seesaws || []).map((s, idx) => ({ ...s, id: idx }));
    const platforms = (lvl.platforms || []).map((p, idx) => ({ ...p, id: idx, vx: 0, vy: 0, bounceAnim: 0 }));
    const crates = (lvl.crates || []).map((c, idx) => ({
      ...c,
      kind: c.kind === "tnt" ? "tnt" : "wood",
      id: idx,
      angle: 0,
      vx: 0,
      vy: 0,
      va: 0,
      broken: false
    }));
    const boulders = (lvl.boulders || []).map((b, idx) => ({
      ...b,
      id: idx,
      vx: 0,
      vy: 0,
      angle: 0,
      va: 0
    }));
    const spikes = (lvl.spikes || []).map((s, idx) => ({ ...s, id: idx }));
    const spinners = (lvl.spinners || []).map((sp, idx) => ({ ...sp, id: idx }));
    const checkpoints = (lvl.checkpoints || []).map((cp, idx) => ({ ...cp, id: idx, passed: false, pulse: 0 }));
    const vSpec = VEHICLES[resolveVehicleId(lvl.vehicle)] || VEHICLES.mx250;
    return {
      level: lvl,
      vSpec,
      phase: "playing", // "playing" | "crashed" | "won"
      crashReason: "",
      crashTimer: 0,
      elapsed: 0,
      worldTime: 0,
      activeCheckpointIdx: -1,
      checkpointX: lvl.startX,
      checkpointY: lvl.startY,
      respawns: 0,
      flipsDone: 0,
      tricksDone: 0,
      flipTimeSaved: 0,
      car: {
        x: lvl.startX,
        y: lvl.startY,
        vx: 0,
        vy: 0,
        angle: 0,
        va: 0,
        rearComp: 0,
        frontComp: 0,
        rearSpin: 0,
        frontSpin: 0,
        rearGrounded: false,
        frontGrounded: false,
        boostCool: 0,
        bounceCool: 0,
        prevVx: 0,
        prevGas: false,
        wheeliePopT: 0,
        recentBrakeHeat: 0,
        airAngleAccum: 0,
        airTime: 0,
        wasAirborne: false,
        wheelieTime: 0,
        wheelieCool: 0,
        stoppieTime: 0,
        stoppieCool: 0,
        nitroTimer: 0,
        leanVisual: 0
      },
      shatterParts: [],
      particles: [],
      confetti: [],
      popups: [],
      planks,
      seesaws,
      platforms,
      crates,
      boulders,
      spikes,
      spinners,
      checkpoints,
      camX: lvl.startX + 180,
      camY: lvl.startY + 40,
      camZoom: 1,
      shake: 0,
      earnedStars: 0,
      isNewBest: false
    };
  }

  function addPopup(st, text, x, y, color = "#FACC15") {
    if (!st.popups || st.popups.length > 10) return;
    st.popups.push({ text, x, y, vy: 58, life: 1.05, maxLife: 1.05, color });
  }

  function detonateTnt(st, tntCrate, depth = 0) {
    if (!tntCrate || tntCrate.broken) return;
    tntCrate.broken = true;
    const { car } = st;
    if (depth === 0) {
      audio.playExplosion();
      st.shake = Math.max(st.shake, 14);
    }
    spawnParticles(st.particles, tntCrate.x, tntCrate.y, 26, "#EF4444", 110, 390, 4, 9, -420);
    spawnParticles(st.particles, tntCrate.x, tntCrate.y, 18, "#FACC15", 80, 320, 3, 7, -360);
    spawnParticles(st.particles, tntCrate.x, tntCrate.y, 12, "#1E293B", 50, 220, 5, 10, -240);

    // Blast impulse on motorcycle if nearby
    const dx = car.x - tntCrate.x;
    const dy = (car.y + 8) - tntCrate.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 175) {
      const falloff = clamp(1 - dist / 175, 0.15, 1.0);
      const nx = dist > 1 ? dx / dist : -0.3;
      const ny = Math.max(0.45, dist > 1 ? dy / dist : 0.9);
      const nLen = Math.hypot(nx, ny) || 1;
      const kick = 310 * falloff;
      car.vx += (nx / nLen) * kick;
      car.vy += (ny / nLen) * kick * 1.15;
      car.va = clamp(car.va + (dx >= 0 ? -2.2 : 2.2) * falloff, -5.2, 5.2);
    }

    // Blast nearby boulders
    for (let i = 0; i < st.boulders.length; i++) {
      const bo = st.boulders[i];
      const bdx = bo.x - tntCrate.x;
      const bdy = bo.y - tntCrate.y;
      const bd = Math.hypot(bdx, bdy);
      if (bd < 185 && bd > 1) {
        const bf = (1 - bd / 185) * 320;
        bo.vx += (bdx / bd) * bf;
        bo.vy += Math.max(0.3, bdy / bd) * bf;
      }
    }

    // Chain-break nearby crates & chain-detonate adjacent TNT
    if (depth < 3) {
      for (let i = 0; i < st.crates.length; i++) {
        const other = st.crates[i];
        if (other.broken || other === tntCrate) continue;
        const cd = Math.hypot(other.x - tntCrate.x, other.y - tntCrate.y);
        if (cd < 135) {
          if (other.kind === "tnt") {
            detonateTnt(st, other, depth + 1);
          } else {
            other.broken = true;
            spawnParticles(st.particles, other.x, other.y, 8, "#D97706", 60, 200, 3, 6, -460);
          }
        }
      }
    }
  }

  function spawnParticles(list, x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, grav = -480) {
    for (let i = 0; i < count; i++) {
      if (list.length > 160) break;
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      list.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + speedMax * 0.25,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.75,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        grav
      });
    }
  }

  function sampleTerrainAtX(terrain, x) {
    if (x <= terrain[0].x) return { y: terrain[0].y, nx: 0, ny: 1 };
    for (let i = 0; i < terrain.length - 1; i++) {
      const a = terrain[i];
      const b = terrain[i + 1];
      if (x >= a.x && x <= b.x) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = dx > 0.0001 ? (x - a.x) / dx : 0;
        const y = a.y + dy * t;
        const len = Math.hypot(dx, dy) || 1;
        return { y, nx: -dy / len, ny: dx / len };
      }
    }
    const last = terrain[terrain.length - 1];
    return { y: last.y, nx: 0, ny: 1 };
  }

  function queryWheelStrut(st, hubX, hubY, downX, downY, restLen, wheelR, outHit) {
    outHit.hit = false;
    outHit.len = restLen + 1;
    outHit.cx = 0;
    outHit.cy = 0;
    outHit.nx = 0;
    outHit.ny = 1;
    outHit.surfaceKind = "terrain";
    outHit.obj = null;
    outHit.boost = 0;

    const minStrutLen = -(wheelR * 2.2 + 16);
    const minExtent = restLen + wheelR + 18;

    const tryRecord = (len, cx, cy, nx, ny, kind, objRef, boostPow) => {
      if (len < minStrutLen || len > restLen) return;
      if (ny < 0.22) return;
      if (!outHit.hit || len < outHit.len) {
        outHit.hit = true;
        outHit.len = len;
        outHit.cx = cx;
        outHit.cy = cy;
        outHit.nx = nx;
        outHit.ny = ny;
        outHit.surfaceKind = kind;
        outHit.obj = objRef;
        outHit.boost = boostPow;
      }
    };

    const testCorner = (vx, vy, kind, objRef, boostPow) => {
      const mx = hubX - vx;
      const my = hubY - vy;
      const b = mx * downX + my * downY;
      const c = mx * mx + my * my - wheelR * wheelR;
      const disc = b * b - c;
      if (disc < 0) return;
      const len = -b - Math.sqrt(disc);
      if (len < minStrutLen || len > restLen) return;
      const wcx = hubX + len * downX;
      const wcy = hubY + len * downY;
      const nx = (wcx - vx) / wheelR;
      const ny = (wcy - vy) / wheelR;
      tryRecord(len, vx, vy, nx, ny, kind, objRef, boostPow);
    };

    // 1. Polyline terrain (exact strut circle-sweep against top face + corners)
    const ter = st.level.terrain;
    for (let i = 0; i < ter.length - 1; i++) {
      const ax = ter[i].x;
      const ay = ter[i].y;
      const bx = ter[i + 1].x;
      const by = ter[i + 1].y;
      if (bx < hubX - minExtent || ax > hubX + minExtent) continue;
      const abx = bx - ax;
      const aby = by - ay;
      const segLenSq = abx * abx + aby * aby;
      if (segLenSq < 1e-4) continue;
      const segLen = Math.sqrt(segLenSq);
      const nx = -aby / segLen;
      const ny = abx / segLen;
      if (ny <= 0.22) continue;

      const denom = downX * nx + downY * ny;
      if (denom >= -0.12) continue;

      const distHubToPlane = (hubX - ax) * nx + (hubY - ay) * ny;
      if (distHubToPlane < -(wheelR * 2.2 + 24)) continue;

      const len = (wheelR - distHubToPlane) / denom;
      const wcx = hubX + len * downX;
      const wcy = hubY + len * downY;
      const cx = wcx - wheelR * nx;
      const cy = wcy - wheelR * ny;
      const t = ((cx - ax) * abx + (cy - ay) * aby) / segLenSq;

      if (t >= 0 && t <= 1) {
        tryRecord(len, cx, cy, nx, ny, "terrain", null, 0);
      } else if (t < 0) {
        testCorner(ax, ay, "terrain", null, 0);
      } else {
        testCorner(bx, by, "terrain", null, 0);
      }
    }

    // 2. Oriented boxes (platforms, suspension/crumble planks, seesaws)
    const testObb = (cxBox, cyBox, halfW, halfH, ang, kind, objRef, boostPow) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const dx = hubX - cxBox;
      const dy = hubY - cyBox;
      const hx = dx * ca + dy * sa;
      const hy = -dx * sa + dy * ca;
      if (Math.abs(hx) > halfW + minExtent) return;
      if (hy < -halfH - wheelR - 18 || hy > halfH + minExtent) return;

      const ldx = downX * ca + downY * sa;
      const ldy = -downX * sa + downY * ca;
      if (ldy >= -0.12) return;

      const len = (halfH + wheelR - hy) / ldy;
      const lx = hx + len * ldx;

      if (Math.abs(lx) <= halfW) {
        const wpx = cxBox + lx * ca - halfH * sa;
        const wpy = cyBox + lx * sa + halfH * ca;
        tryRecord(len, wpx, wpy, -sa, ca, kind, objRef, boostPow);
      } else if (Math.abs(lx) <= halfW + wheelR + 4) {
        const cLocalX = lx < 0 ? -halfW : halfW;
        const cWorldX = cxBox + cLocalX * ca - halfH * sa;
        const cWorldY = cyBox + cLocalX * sa + halfH * ca;
        testCorner(cWorldX, cWorldY, kind, objRef, boostPow);
      }
    };

    for (let i = 0; i < st.platforms.length; i++) {
      const p = st.platforms[i];
      testObb(p.x, p.y, p.w * 0.5, p.h * 0.5, p.angle, p.kind, p, p.boostPower || 0);
    }
    for (let i = 0; i < st.planks.length; i++) {
      const p = st.planks[i];
      if (p.y < st.level.waterY - 60) continue;
      testObb(p.x, p.y, p.w * 0.5, p.h * 0.5, p.angle, p.kind, p, 0);
    }
    for (let i = 0; i < st.seesaws.length; i++) {
      const s = st.seesaws[i];
      testObb(s.pivotX, s.pivotY, s.halfLen, s.thickness * 0.5, s.angle, "seesaw", s, 0);
    }
  }

  function pointPenetratesStatic(st, px, py, radius = 0) {
    let best = null;
    const ter = st.level.terrain;
    // Check if below continuous terrain surface first, then resolve along nearest terrain edge
    const terSample = sampleTerrainAtX(ter, px);
    if (py - radius < terSample.y - 1.5) {
      let bestDistSq = Infinity;
      let bestNx = terSample.nx;
      let bestNy = terSample.ny;
      let bestDepth = terSample.y - (py - radius);
      for (let i = 0; i < ter.length - 1; i++) {
        const ax = ter[i].x;
        const ay = ter[i].y;
        const bx = ter[i + 1].x;
        const by = ter[i + 1].y;
        if (Math.max(ax, bx) < px - 90 || Math.min(ax, bx) > px + 90) continue;
        const abx = bx - ax;
        const aby = by - ay;
        const lenSq = abx * abx + aby * aby;
        if (lenSq < 1e-4) continue;
        const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
        const qx = ax + abx * t;
        const qy = ay + aby * t;
        const dx = px - qx;
        const dy = py - qy;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          const len = Math.sqrt(lenSq);
          bestNx = -aby / len;
          bestNy = abx / len;
          bestDepth = Math.sqrt(dSq) + radius;
        }
      }
      best = { hit: true, depth: Math.min(48, Math.max(0.5, bestDepth)), nx: bestNx, ny: bestNy };
    }

    const checkBox = (bx, by, hw, hh, ang, isBoostPad = false) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const dx = px - bx;
      const dy = py - by;
      const lx = dx * ca + dy * sa;
      const ly = -dx * sa + dy * ca;
      if (Math.abs(lx) < hw + radius && Math.abs(ly) < hh + radius) {
        const cx = clamp(lx, -hw, hw);
        const cy = clamp(ly, -hh, hh);
        let lnx = lx - cx;
        let lny = ly - cy;
        let d = Math.hypot(lnx, lny);
        let depth = 0;
        if (d > 1e-4) {
          lnx /= d;
          lny /= d;
          depth = radius - d;
          if (depth <= 0) return null;
        } else {
          // Point center is strictly inside box — pick shallowest exit face
          const penTop = hh - ly + radius;
          const penBot = hh + ly + radius;
          const penRight = hw - lx + radius;
          const penLeft = hw + lx + radius;
          depth = penTop;
          lnx = 0;
          lny = 1;
          if (penLeft < depth) { depth = penLeft; lnx = -1; lny = 0; }
          if (penRight < depth) { depth = penRight; lnx = 1; lny = 0; }
          if (penBot < depth) { depth = penBot; lnx = 0; lny = -1; }
        }
        // Embedded boost pads should lift smoothly onto the pad rather than acting like a brick wall
        if (isBoostPad && ly > -hh * 0.6) {
          lnx = 0;
          lny = 1;
          depth = Math.max(0.5, hh + radius - ly);
        }
        return {
          hit: true,
          depth,
          nx: lnx * ca - lny * sa,
          ny: lnx * sa + lny * ca
        };
      }
      return null;
    };

    const consider = (h) => {
      if (h && (!best || h.depth > best.depth)) best = h;
    };
    for (let i = 0; i < st.platforms.length; i++) {
      const p = st.platforms[i];
      consider(checkBox(p.x, p.y, p.w * 0.5, p.h * 0.5, p.angle, p.kind === "boost" || p.kind === "bounce"));
    }
    for (let i = 0; i < st.seesaws.length; i++) {
      const s = st.seesaws[i];
      consider(checkBox(s.pivotX, s.pivotY, s.halfLen, s.thickness * 0.5, s.angle));
    }
    for (let i = 0; i < st.planks.length; i++) {
      const pl = st.planks[i];
      if (pl.y < st.level.waterY - 40) continue;
      consider(checkBox(pl.x, pl.y, pl.w * 0.5, pl.h * 0.5, pl.angle));
    }
    for (let i = 0; i < st.spinners.length; i++) {
      const sp = st.spinners[i];
      const spHit = checkBox(sp.x, sp.y, sp.len * 0.5, sp.thickness * 0.5, sp.angle);
      if (spHit) {
        spHit.isSpinner = true;
        consider(spHit);
      }
    }
    return best;
  }

  function resolveWheelSolidCircles(st, car, vSpec) {
    const ca = Math.cos(car.angle);
    const sa = Math.sin(car.angle);
    const halfWB = vSpec.wheelBase * 0.5;
    const mountY = -vSpec.chassisH * 0.35;
    const downX = sa;
    const downY = -ca;
    const r = vSpec.wheelR;
    const ter = st.level.terrain;

    const pushOut = (nx, ny, depth, cancelHoriz = true) => {
      if (depth <= 0.1) return;
      const step = Math.min(18, depth);
      car.x += nx * step;
      car.y += ny * step;
      if (cancelHoriz) {
        const vn = car.vx * nx + car.vy * ny;
        if (vn < 0) {
          car.vx -= nx * vn;
          car.vy -= ny * vn;
        }
      } else if (car.vy < 0 && ny > 0.2) {
        // Gentle vertical arrest on drivable slope/seam roll-ups without killing forward speed
        car.vy *= 0.6;
      }
    };

    const wheels = [
      { lx: -halfWB, ext: Math.max(0, vSpec.restLen - car.rearComp) },
      { lx: halfWB, ext: Math.max(0, vSpec.restLen - car.frontComp) }
    ];

    for (const w of wheels) {
      const hubX = car.x + w.lx * ca - mountY * sa;
      const hubY = car.y + w.lx * sa + mountY * ca;
      const wcx = hubX + downX * w.ext;
      const wcy = hubY + downY * w.ext;

      // Terrain segments (solid cliff/wall block + deep bottom-out safety without snagging drivable slopes)
      for (let i = 0; i < ter.length - 1; i++) {
        const ax = ter[i].x;
        const ay = ter[i].y;
        const bx = ter[i + 1].x;
        const by = ter[i + 1].y;
        if (Math.max(ax, bx) < wcx - r - 4 || Math.min(ax, bx) > wcx + r + 4) continue;
        const abx = bx - ax;
        const aby = by - ay;
        const lenSq = abx * abx + aby * aby;
        if (lenSq < 1e-4) continue;
        const t = clamp(((wcx - ax) * abx + (wcy - ay) * aby) / lenSq, 0, 1);
        const qx = ax + abx * t;
        const qy = ay + aby * t;
        const dx = wcx - qx;
        const dy = wcy - qy;
        const dist = Math.hypot(dx, dy);
        const segLen = Math.sqrt(lenSq);
        const segNx = -aby / segLen;
        const segNy = abx / segLen;
        const nx = dist > 1e-3 ? dx / dist : segNx;
        const ny = dist > 1e-3 ? dy / dist : segNy;
        const drivableSlope = segNy > 0.35 && ny > 0.35;
        const minPen = drivableSlope ? 4.5 : 0.5;
        if (dist < r - minPen && nx * segNx + ny * segNy >= -0.25) {
          const depth = drivableSlope ? (r - dist - 4.0) : (r - dist);
          pushOut(nx, ny, depth, !drivableSlope);
        }
      }

      // OBBs (sides, undersides, and deep-compression catches on platforms, planks, seesaws)
      const checkObbWheel = (bx, by, hw, hh, ang, isBoostPad = false) => {
        const cb = Math.cos(ang);
        const sb = Math.sin(ang);
        const dx = wcx - bx;
        const dy = wcy - by;
        const lx = dx * cb + dy * sb;
        const ly = -dx * sb + dy * cb;
        if (Math.abs(lx) >= hw + r || Math.abs(ly) >= hh + r) return;
        const cx = clamp(lx, -hw, hw);
        const cy = clamp(ly, -hh, hh);
        let lnx = lx - cx;
        let lny = ly - cy;
        const dist = Math.hypot(lnx, lny);
        let depth = 0;
        if (dist > 1e-4) {
          lnx /= dist;
          lny /= dist;
          depth = r - dist;
        } else {
          const pTop = hh - ly + r;
          const pBot = hh + ly + r;
          const pLeft = hw + lx + r;
          const pRight = hw - lx + r;
          depth = pTop;
          lnx = 0;
          lny = 1;
          if (pLeft < depth) { depth = pLeft; lnx = -1; lny = 0; }
          if (pRight < depth) { depth = pRight; lnx = 1; lny = 0; }
          if (pBot < depth) { depth = pBot; lnx = 0; lny = -1; }
        }
        // Let the suspension spring handle top-surface & top-corner roll-ons while catching side/underside/bottomed-out hits
        const isUpperEdge = ly > 0 && lny > -0.15;
        const isTopOrCorner = (lny > 0.05 && ly > -hh * 0.35) || isUpperEdge || (isBoostPad && ly > -hh * 0.6);
        if (!isTopOrCorner || depth > 4.5) {
          let nx = lnx * cb - lny * sb;
          let ny = lnx * sb + lny * cb;
          if (isUpperEdge && ny < 0.35) {
            ny = 0.35;
          }
          pushOut(nx, ny, isTopOrCorner ? depth - 4.0 : depth, !isTopOrCorner);
        }
      };

      for (let i = 0; i < st.platforms.length; i++) {
        const p = st.platforms[i];
        checkObbWheel(p.x, p.y, p.w * 0.5, p.h * 0.5, p.angle, p.kind === "boost" || p.kind === "bounce");
      }
      for (let i = 0; i < st.seesaws.length; i++) {
        const s = st.seesaws[i];
        checkObbWheel(s.pivotX, s.pivotY, s.halfLen, s.thickness * 0.5, s.angle, false);
      }
      for (let i = 0; i < st.planks.length; i++) {
        const pl = st.planks[i];
        if (pl.y < st.level.waterY - 40) continue;
        checkObbWheel(pl.x, pl.y, pl.w * 0.5, pl.h * 0.5, pl.angle, false);
      }
    }
  }

  function triggerCrash(st, reason, isWater = false) {
    if (st.phase !== "playing") return;
    st.phase = "crashed";
    st.crashReason = reason;
    st.crashTimer = 0;
    st.shake = 16;
    audio.playCrash(isWater);

    const { car, vSpec } = st;
    // Shatter motorcycle + rider into tumbling debris, wheels, and helmet
    const parts = [
      { x: car.x, y: car.y + 4, vx: car.vx * 0.65 - 60, vy: car.vy * 0.5 + 175, angle: car.angle, va: -5.8, w: vSpec.chassisW * 0.58, h: 12, color: vSpec.bodyColor },
      { x: car.x + 14, y: car.y + 10, vx: car.vx * 0.72 + 80, vy: car.vy * 0.5 + 215, angle: car.angle + 0.4, va: 7.2, w: 28, h: 8, color: vSpec.cabColor },
      { x: car.x - 4, y: car.y + 24, vx: car.vx * 0.58 - 30, vy: car.vy * 0.55 + 260, angle: car.angle, va: -8.5, w: 14, h: 20, color: "#111827" },
      { x: car.x - 2, y: car.y + 36, vx: car.vx * 0.75 + 45, vy: car.vy * 0.6 + 305, angle: car.angle, va: 11, r: 9.5, isHelmet: true, color: vSpec.helmetColor || "#F8FAFC", visorColor: vSpec.visorColor || vSpec.bodyColor },
      { x: car.x - vSpec.wheelBase * 0.5, y: car.y - 10, vx: car.vx * 0.5 - 120, vy: 210, angle: car.rearSpin, va: -9.5, r: vSpec.wheelR, color: "#1E293B" },
      { x: car.x + vSpec.wheelBase * 0.5, y: car.y - 10, vx: car.vx * 0.8 + 130, vy: 250, angle: car.frontSpin, va: 10.5, r: vSpec.wheelR, color: "#1E293B" }
    ];
    st.shatterParts = parts;

    if (isWater) {
      const splashCol = st.level.biome === "volcano" ? "#FB923C" : "#7DD3FC";
      spawnParticles(st.particles, car.x, st.level.waterY + 4, 34, splashCol, 90, 320, 4, 9, -620);
    } else {
      spawnParticles(st.particles, car.x, car.y, 26, "#FACC15", 80, 290, 3, 7, -520);
      spawnParticles(st.particles, car.x, car.y, 16, vSpec.bodyColor, 60, 240, 4, 8, -560);
    }
    syncOverlayUi();
  }

  function triggerWin(st) {
    if (st.phase !== "playing") return;
    st.phase = "won";
    st.shake = 6;
    audio.playWin();

    const lvl = st.level;
    const t = st.elapsed;
    const stars = t <= lvl.parTime ? 3 : t <= lvl.parTime * 1.45 ? 2 : 1;
    st.earnedStars = stars;

    if (playContext.mode === "campaign") {
      const prevStars = Number(progress.stars[lvl.id]) || 0;
      const prevBest = Number(progress.bestTimes[lvl.id]) || Infinity;
      if (stars > prevStars) progress.stars[lvl.id] = stars;
      if (t < prevBest) {
        progress.bestTimes[lvl.id] = Number(t.toFixed(2));
        st.isNewBest = true;
      }
      progress.lastLevel = Math.min(LEVELS.length, lvl.id + 1);
      saveProgress(progress);
    } else if (playContext.mode === "uploaded" && playContext.uploadedId) {
      progress.uploadedWins[playContext.uploadedId] = true;
      saveProgress(progress);
    }

    const colors = ["#FACC15", "#EF4444", "#22C55E", "#38BDF8", "#F97316"];
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 340;
      st.confetti.push({
        x: st.car.x,
        y: st.car.y + 45,
        vx: Math.cos(a) * spd,
        vy: Math.abs(Math.sin(a)) * spd + 140,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 12,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: colors[i % colors.length]
      });
    }
    syncOverlayUi();
  }

  function stepSimulation(rawDt) {
    if (!simState) return;
    const st = simState;
    const dt = Math.min(rawDt, 0.033);
    st.worldTime += dt;
    st.shake = Math.max(0, st.shake - dt * 28);

    // Update particles, popups & confetti
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const p = st.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        st.particles.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = (st.popups?.length || 0) - 1; i >= 0; i--) {
      const pop = st.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        st.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
    for (let i = 0; i < st.confetti.length; i++) {
      const c = st.confetti[i];
      c.vy -= 420 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 0.99;
      c.rot += c.vr * dt;
    }
    for (let i = 0; i < (st.checkpoints?.length || 0); i++) {
      const cp = st.checkpoints[i];
      if (cp.pulse > 0) cp.pulse = Math.max(0, cp.pulse - dt * 2.2);
    }

    if (st.phase === "crashed") {
      st.crashTimer += dt;
      for (const sp of st.shatterParts) {
        sp.vy -= 760 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.angle += sp.va * dt;
        const ter = sampleTerrainAtX(st.level.terrain, sp.x);
        const rad = sp.r || 10;
        if (sp.y - rad < ter.y) {
          sp.y = ter.y + rad;
          if (sp.vy < -40) sp.vy = -sp.vy * 0.42;
          else sp.vy = 0;
          sp.vx *= 0.85;
          sp.va *= 0.85;
        }
      }
      audio.updateEngine(false, 0, false);
      return;
    }

    if (st.phase === "won") {
      st.car.vx *= Math.pow(0.25, dt);
      st.car.x += st.car.vx * dt;
      const ter = sampleTerrainAtX(st.level.terrain, st.car.x);
      st.car.y = Math.max(st.car.y, ter.y + st.vSpec.wheelR + 12);
      st.car.angle *= Math.pow(0.1, dt);
      audio.updateEngine(false, 0, false);
      return;
    }

    st.elapsed += dt;
    const { car, vSpec } = st;
    car.boostCool = Math.max(0, car.boostCool - dt);
    car.bounceCool = Math.max(0, car.bounceCool - dt);
    car.nitroTimer = Math.max(0, (car.nitroTimer || 0) - dt);
    car.prevGas = input.gas;

    const targetLean = input.leanFwd ? 1 : input.leanBack ? -1 : input.gas ? 0.25 : input.brake ? -0.25 : 0;
    car.leanVisual += (targetLean - (car.leanVisual || 0)) * Math.min(1, dt * 12);

    // Exhaust flame particles during Nitro boost
    if (car.nitroTimer > 0 && Math.random() < 0.65) {
      const caN = Math.cos(car.angle);
      const saN = Math.sin(car.angle);
      const ex = car.x - 36 * caN - 2 * saN;
      const ey = car.y - 36 * saN + 2 * caN;
      spawnParticles(st.particles, ex, ey, 1, Math.random() < 0.45 ? "#38BDF8" : "#F97316", 35, 95, 2.5, 5.5, 40);
    }

    const G = 1040;
    const substeps = 12;
    const h = dt / substeps;
    const inertia = vSpec.mass * (vSpec.chassisW * vSpec.chassisW + vSpec.chassisH * vSpec.chassisH) / 7.5;
    const nitroActive = car.nitroTimer > 0;
    const effMaxSpeed = vSpec.maxSpeed + (nitroActive ? 115 : 0);
    const effDriveForce = vSpec.driveForce * (nitroActive ? 1.24 : 1.0);

    let anyHardLand = false;

    for (let step = 0; step < substeps; step++) {
      const subWorldTime = st.worldTime - dt + (step + 1) * h;
      car.prevVx = car.vx;

      // 1. Update moving & bounce platforms + rotating sawblades
      for (let i = 0; i < st.platforms.length; i++) {
        const p = st.platforms[i];
        if (p.bounceAnim > 0) {
          p.bounceAnim = Math.max(0, p.bounceAnim - h * 4.5);
        }
        if (p.kind === "moving") {
          const prevX = p.x;
          const prevY = p.y;
          const ph = subWorldTime * p.moveFreq + (p.movePhase || 0);
          p.x = p.baseX + Math.sin(ph) * (p.moveAmpX || 0);
          p.y = p.baseY + Math.sin(ph) * (p.moveAmpY || 0);
          p.vx = (p.x - prevX) / h;
          p.vy = (p.y - prevY) / h;
        }
      }
      for (let i = 0; i < st.spinners.length; i++) {
        const sp = st.spinners[i];
        sp.angle = wrapAngle(sp.angle + sp.speed * h);
      }

      // 2. Update dynamic bridge planks (suspension & crumbling)
      for (let i = 0; i < st.planks.length; i++) {
        const p = st.planks[i];
        if (p.kind === "crumble") {
          if (p.touchedT >= 0 && !p.fallen) {
            p.touchedT += h;
            if (p.touchedT >= p.crumbleDelay) {
              p.fallen = true;
              p.vy -= 40;
              p.va += (Math.random() - 0.5) * 3.5;
            }
          }
          if (p.fallen) {
            p.vy -= G * h;
            p.x += p.vx * h;
            p.y += p.vy * h;
            p.angle += p.va * h;
          }
        } else {
          const kSpring = 14;
          const kDamp = 4.4;
          p.vy += ((p.restY - p.y) * kSpring - p.vy * kDamp) * h;
          p.vx += ((p.restX - p.x) * 28 - p.vx * 7.2) * h;
          p.va += (-p.angle * 20 - p.va * 5.2) * h;
          p.x += p.vx * h;
          p.y += p.vy * h;
          p.angle = clamp(p.angle + p.va * h, -0.52, 0.52);
        }
      }
      for (let i = 0; i < st.planks.length - 1; i++) {
        const a = st.planks[i];
        const b = st.planks[i + 1];
        if (a.kind === "bridge" && b.kind === "bridge") {
          const avgY = (a.y + b.y) * 0.5;
          a.y += (avgY - a.y) * 0.14;
          b.y += (avgY - b.y) * 0.14;
        }
      }

      // 3. Update seesaws
      for (let i = 0; i < st.seesaws.length; i++) {
        const s = st.seesaws[i];
        s.va += (-s.angle * 0.35 - s.va * 1.45) * h;
        s.angle += s.va * h;
        if (s.angle > s.maxAngle) {
          s.angle = s.maxAngle;
          if (s.va > 0) s.va = -s.va * 0.15;
        } else if (s.angle < -s.maxAngle) {
          s.angle = -s.maxAngle;
          if (s.va < 0) s.va = -s.va * 0.15;
        }
      }

      // 4. Motorcycle chassis forces & suspension forks/swingarm
      let fx = 0;
      let fy = -vSpec.mass * G;
      let torque = 0;

      const ca = Math.cos(car.angle);
      const sa = Math.sin(car.angle);
      const halfWB = vSpec.wheelBase * 0.5;
      const mountY = -vSpec.chassisH * 0.35;

      let groundedCount = 0;
      const wheels = [
        { lx: -halfWB, ly: mountY, isFront: false },
        { lx: halfWB, ly: mountY, isFront: true }
      ];

      for (const wInfo of wheels) {
        const hubX = car.x + wInfo.lx * ca - wInfo.ly * sa;
        const hubY = car.y + wInfo.lx * sa + wInfo.ly * ca;
        const downX = sa;
        const downY = -ca;

        queryWheelStrut(st, hubX, hubY, downX, downY, vSpec.restLen, vSpec.wheelR, _surfHit);

        let comp = 0;
        let grounded = false;

        if (_surfHit.hit) {
          const reqLen = _surfHit.len;
          grounded = true;
          groundedCount++;
          comp = clamp(vSpec.restLen - reqLen, 0, vSpec.restLen + 8);

          const rx = _surfHit.cx - car.x;
          const ry = _surfHit.cy - car.y;
          const pvx = car.vx - car.va * ry;
          const pvy = car.vy + car.va * rx;
          let surfVx = _surfHit.obj?.vx || 0;
          let surfVy = _surfHit.obj?.vy || 0;
          if (_surfHit.surfaceKind === "spinner" && _surfHit.obj) {
            const sp = _surfHit.obj;
            surfVx = -sp.speed * (_surfHit.cy - sp.y);
            surfVy = sp.speed * (_surfHit.cx - sp.x);
          }

          const relVx = pvx - surfVx;
          const relVy = pvy - surfVy;
          const vn = relVx * _surfHit.nx + relVy * _surfHit.ny;

          if (vn < -260 && comp > 8) anyHardLand = true;

          let fn = comp * vSpec.stiffness - vn * vSpec.damping;
          if (reqLen < 0) {
            fn += (-reqLen) * vSpec.stiffness * 3.4 - Math.min(0, vn) * vSpec.damping * 1.4;
          }
          fn = Math.max(0, fn);

          const nFx = fn * _surfHit.nx;
          const nFy = fn * _surfHit.ny;
          fx += nFx;
          fy += nFy;
          const bounceTorqueScale = _surfHit.surfaceKind === "bounce" ? 0.22 : 1.0;
          torque += (rx * nFy - ry * nFx) * bounceTorqueScale;

          const tx = _surfHit.ny;
          const ty = -_surfHit.nx;
          const vt = relVx * tx + relVy * ty;

          let drive = 0;
          let onBoost = false;
          if (_surfHit.surfaceKind === "bounce" && _surfHit.obj && car.bounceCool <= 0) {
            const bp = _surfHit.obj;
            const pow = Math.min(760, (bp.bouncePower || 520) * 1.18);
            const fwdSign = car.vx >= -20 ? 1 : -1;
            const bNx = Math.max(0.14, Math.abs(Math.sin(bp.angle))) * fwdSign;
            const bNy = Math.cos(bp.angle);
            car.bounceCool = 0.22;
            bp.bounceAnim = 1.0;
            car.vx += bNx * pow * 0.30;
            car.vy = Math.max(car.vy * 0.2, 0) + bNy * pow;
            car.va = clamp(car.va * 0.55 + (wInfo.isFront ? 0.95 : -0.75), -3.2, 3.2);
            st.shake = Math.max(st.shake, 3.6);
            audio.playBounce();
            spawnParticles(st.particles, _surfHit.cx, _surfHit.cy, 14, "#84CC16", 90, 260, 3, 6, -320);
          } else if (_surfHit.surfaceKind === "boost" && _surfHit.boost > 0) {
            onBoost = true;
            const boostTarget = Math.max(710, effMaxSpeed + _surfHit.boost + 65);
            drive = clamp((boostTarget - vt) * 4.6, 0, 1100);
            const rampAng = _surfHit.obj?.angle || 0;
            if (rampAng > 0.14) {
              fy += vSpec.mass * (320 + _surfHit.boost * 0.55) * Math.sin(rampAng);
            }
            if (car.boostCool <= 0) {
              car.boostCool = 0.35;
              audio.playBoost();
              spawnParticles(st.particles, _surfHit.cx, _surfHit.cy, 14, "#FACC15", 80, 240, 3, 6, -240);
            }
          } else if (input.gas) {
            const err = effMaxSpeed - vt;
            drive = clamp(err * (effDriveForce / 54), -effDriveForce * 0.25, effDriveForce * 1.24);
          } else if (input.brake) {
            if (vt > 18) {
              drive = -effDriveForce * 2.30;
            } else {
              const revErr = -vSpec.revSpeed - vt;
              drive = clamp(revErr * (effDriveForce / 60), -effDriveForce * 1.12, effDriveForce * 0.35);
            }
          } else {
            drive = clamp(-vt * 1.05, -effDriveForce * 0.40, effDriveForce * 0.40);
          }

          if (!onBoost) {
            const maxTraction = fn * 1.56 + 170;
            drive = clamp(drive, -maxTraction, maxTraction);
          }
          const tFx = drive * tx;
          const tFy = drive * ty;
          fx += tFx;
          fy += tFy;

          // Weight transfer torque on moto chassis
          const tractionTorqueScale = (input.brake && vt > 25) ? 0.20 : (input.gas && vt < 200 ? 0.22 : 0.16);
          torque += (rx * tFy - ry * tFx) * tractionTorqueScale;

          if (_surfHit.surfaceKind === "bridge" && _surfHit.obj) {
            const pl = _surfHit.obj;
            pl.vy -= (fn * 0.24) * h;
            pl.va -= ((_surfHit.cx - pl.x) * fn * 0.00090) * h;
          } else if (_surfHit.surfaceKind === "crumble" && _surfHit.obj) {
            const pl = _surfHit.obj;
            if (pl.touchedT < 0) pl.touchedT = 0;
          } else if (_surfHit.surfaceKind === "seesaw" && _surfHit.obj) {
            const ss = _surfHit.obj;
            const lever = _surfHit.cx - ss.pivotX;
            ss.va -= (lever * (fn + vSpec.mass * 280) * 0.000046) * h;
          }

          if (wInfo.isFront) car.frontSpin += (vt / vSpec.wheelR) * h;
          else car.rearSpin += (vt / vSpec.wheelR) * h;

          if (!wInfo.isFront && input.gas && Math.random() < 0.08 && Math.abs(vt) > 40) {
            spawnParticles(st.particles, _surfHit.cx - 8, _surfHit.cy + 2, 1, "rgba(214, 211, 209, 0.72)", 20, 65, 3, 6, -80);
          }
        }

        if (wInfo.isFront) {
          car.frontComp = comp;
          car.frontGrounded = grounded;
          if (!grounded && input.gas) car.frontSpin += 16 * h;
          else if (!grounded && input.brake) car.frontSpin -= 11 * h;
        } else {
          car.rearComp = comp;
          car.rearGrounded = grounded;
          if (!grounded && input.gas) car.rearSpin += 18 * h;
          else if (!grounded && input.brake) car.rearSpin -= 11 * h;
        }
      }

      // 5. Vex X3M Mid-Air Flip Control & Ground Rider Tricks (Wheelie / Stoppie / Big Air)
      const weightTorque = vSpec.mass * G * halfWB;
      car.wheelieCool = Math.max(0, (car.wheelieCool || 0) - h);
      car.stoppieCool = Math.max(0, (car.stoppieCool || 0) - h);
      if (groundedCount === 0) {
        car.wasAirborne = true;
        car.airTime = (car.airTime || 0) + h;
        car.airAngleAccum = (car.airAngleAccum || 0) + car.va * h;

        if (input.leanBack && car.va < 6.4) torque += vSpec.airTorque * 1.48 * inertia;
        if (input.leanFwd && car.va > -6.4) torque -= vSpec.airTorque * 1.48 * inertia;
        const airDamp = (input.leanBack || input.leanFwd) ? 0.76 : 0.42;
        car.va *= Math.pow(airDamp, h);
        car.wheeliePopT = Math.max(0, car.wheeliePopT - h);
        car.recentBrakeHeat = Math.max(0, car.recentBrakeHeat - h * 1.4);
      } else {
        // Check for completed clean mid-air flips & big-air tricks on touchdown!
        if (car.wasAirborne) {
          const flips = Math.floor((Math.abs(car.airAngleAccum || 0) + 0.56) / (Math.PI * 2));
          if (flips >= 1 && Math.abs(car.angle) < 1.24) {
            const isBackflip = car.airAngleAccum > 0;
            const bonusSec = Number((0.8 * flips + Math.max(0, flips - 1) * 0.3).toFixed(2));
            st.flipsDone += flips;
            st.tricksDone = (st.tricksDone || 0) + flips;
            st.flipTimeSaved = (st.flipTimeSaved || 0) + bonusSec;
            st.elapsed = Math.max(0.10, st.elapsed - bonusSec);
            car.nitroTimer = Math.min(2.8, (car.nitroTimer || 0) + 1.25 * flips);
            const flipWord = flips >= 2 ? `${flips}x ` : "";
            const flipName = isBackflip ? "BACKFLIP" : "FRONTFLIP";
            addPopup(st, `${flipWord}${flipName}! -${bonusSec.toFixed(1)}s`, car.x, car.y + 58, "#38BDF8");
            audio.playFlip();
            spawnParticles(st.particles, car.x, car.y - 6, 14, "#38BDF8", 65, 220, 3, 6, -180);
          } else if ((car.airTime || 0) >= 0.72 && Math.abs(car.angle) < 0.78) {
            const bonusSec = 0.4;
            st.tricksDone = (st.tricksDone || 0) + 1;
            st.flipTimeSaved = (st.flipTimeSaved || 0) + bonusSec;
            st.elapsed = Math.max(0.10, st.elapsed - bonusSec);
            car.nitroTimer = Math.min(2.8, (car.nitroTimer || 0) + 0.65);
            addPopup(st, `BIG AIR! -${bonusSec.toFixed(1)}s`, car.x, car.y + 56, "#A855F7");
            audio.playFlip();
            spawnParticles(st.particles, car.x, car.y - 4, 10, "#A855F7", 55, 190, 3, 5.5, -180);
          }
          car.airAngleAccum = 0;
          car.airTime = 0;
          car.wasAirborne = false;
        }

        // Track sustained ground tricks (Wheelie & Stoppie) to subtract time
        if (car.rearGrounded && !car.frontGrounded && car.angle > 0.18 && car.angle < 1.25 && car.vx > 65 && car.wheelieCool <= 0) {
          car.wheelieTime = (car.wheelieTime || 0) + h;
          if (car.wheelieTime >= 0.42) {
            const bonusSec = 0.4;
            st.tricksDone = (st.tricksDone || 0) + 1;
            st.flipTimeSaved = (st.flipTimeSaved || 0) + bonusSec;
            st.elapsed = Math.max(0.10, st.elapsed - bonusSec);
            car.wheelieTime = 0;
            car.wheelieCool = 1.45;
            addPopup(st, `WHEELIE! -${bonusSec.toFixed(1)}s`, car.x, car.y + 54, "#FACC15");
            audio.playFlip();
            spawnParticles(st.particles, car.x - 24, car.y - 6, 10, "#FACC15", 50, 175, 2.5, 5, -180);
          }
        } else if (!car.rearGrounded || car.angle < 0.12) {
          car.wheelieTime = Math.max(0, (car.wheelieTime || 0) - h * 2.5);
        }

        if (car.frontGrounded && !car.rearGrounded && car.angle < -0.18 && car.angle > -1.12 && Math.abs(car.vx) > 65 && car.stoppieCool <= 0) {
          car.stoppieTime = (car.stoppieTime || 0) + h;
          if (car.stoppieTime >= 0.36) {
            const bonusSec = 0.4;
            st.tricksDone = (st.tricksDone || 0) + 1;
            st.flipTimeSaved = (st.flipTimeSaved || 0) + bonusSec;
            st.elapsed = Math.max(0.10, st.elapsed - bonusSec);
            car.stoppieTime = 0;
            car.stoppieCool = 1.45;
            addPopup(st, `STOPPIE! -${bonusSec.toFixed(1)}s`, car.x, car.y + 54, "#FB923C");
            audio.playFlip();
            spawnParticles(st.particles, car.x + 24, car.y - 6, 10, "#FB923C", 50, 175, 2.5, 5, -180);
          }
        } else if (!car.frontGrounded || car.angle > -0.10) {
          car.stoppieTime = Math.max(0, (car.stoppieTime || 0) - h * 2.5);
        }

        // Rider lean back/forward on ground pops effortless moto wheelies or plants nose on slopes
        if (input.leanBack && car.va < 3.6 && car.angle < 0.85) {
          torque += weightTorque * 1.72;
        }
        if (input.leanFwd && car.va > -3.6 && car.angle > -0.85) {
          torque -= weightTorque * 1.72;
        }

        // Trigger snappy wheelie launch / rebound on sudden throttle
        if (car.vx < -22 && (input.gas || !input.brake)) {
          const revImpulse = clamp((-car.vx) / 155, 0.24, 0.42);
          car.wheeliePopT = Math.max(car.wheeliePopT, revImpulse);
        } else if (input.gas && car.vx >= 0 && car.vx < 75 && groundedCount === 2 && !input.leanFwd) {
          torque += weightTorque * 0.34 * (1 - car.vx / 75);
        }

        // Hard braking dives the front fork
        if (input.brake && car.vx > 32 && !input.leanBack) {
          car.recentBrakeHeat = clamp(Math.max(car.recentBrakeHeat, (car.vx - 20) / 195), 0, 1.0);
          const targetStoppie = -0.32;
          const stoppieHeadroom = clamp((car.angle - targetStoppie) / 0.34, 0, 1.0);
          const brakeScale = clamp(car.vx / 180, 0.55, 1.30);
          if (car.angle > targetStoppie && car.va > -2.6) {
            torque -= weightTorque * 1.38 * brakeScale * stoppieHeadroom;
          }
        } else {
          car.recentBrakeHeat = Math.max(0, car.recentBrakeHeat - h * 2.1);
        }

        if (car.wheeliePopT > 0 && car.angle > -0.95) {
          const targetAng = (vSpec.wheelieAng || 0.52) * 0.62;
          const angProgress = clamp(car.angle / (targetAng + 0.08), -0.35, 1.0);
          if (car.angle < targetAng + 0.04) {
            torque += Math.max(0, weightTorque * (vSpec.wheelieGain || 1.68) * 0.85 * (1 - angProgress));
          }
          car.wheeliePopT = Math.max(0, car.wheeliePopT - h);
        }

        const pitchDamp = (input.leanBack || input.leanFwd || input.gas || input.brake) ? 0.44 : 0.24;
        car.va *= Math.pow(pitchDamp, h);
      }

      // Integrate chassis
      car.vx += (fx / vSpec.mass) * h;
      car.vy += (fy / vSpec.mass) * h;
      car.va = clamp(car.va + (torque / inertia) * h, -7.2, 7.2);

      const decelImpulse = (car.prevVx - car.vx) / Math.max(1e-4, h);
      if (groundedCount > 0 && decelImpulse > 950 && car.prevVx > 90) {
        car.va -= clamp(decelImpulse / 1600, 0.35, 1.25) * h * 8;
      }

      car.vx = clamp(car.vx, -680, 860);
      car.vy = clamp(car.vy, -860, 780);

      car.x += car.vx * h;
      car.y += car.vy * h;
      car.angle = wrapAngle(car.angle + car.va * h);

      // 5b. Solid wheel circle safety pass
      resolveWheelSolidCircles(st, car, vSpec);

      // 6. Crate collisions (stacking + solid car push / smash / TNT blast)
      for (let i = 0; i < st.crates.length; i++) {
        const cr = st.crates[i];
        if (cr.broken) continue;
        cr.vy -= G * h;
        cr.x += cr.vx * h;
        cr.y += cr.vy * h;
        cr.angle += cr.va * h;
        const cTer = sampleTerrainAtX(st.level.terrain, cr.x);
        if (cr.y - cr.h * 0.5 < cTer.y) {
          cr.y = cTer.y + cr.h * 0.5;
          cr.vy = 0;
          cr.vx *= 0.84;
          cr.va *= 0.84;
        }
        const cPen = pointPenetratesStatic(st, cr.x, cr.y, cr.h * 0.48);
        if (cPen && cPen.ny > 0.35) {
          cr.x += cPen.nx * cPen.depth;
          cr.y += cPen.ny * cPen.depth;
          if (cr.vy < 0) cr.vy = 0;
          cr.vx *= 0.86;
          cr.va *= 0.86;
        }
      }
      for (let i = 0; i < st.crates.length; i++) {
        const a = st.crates[i];
        if (a.broken) continue;
        for (let j = i + 1; j < st.crates.length; j++) {
          const b = st.crates[j];
          if (b.broken) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minX = (a.w + b.w) * 0.5;
          const minY = (a.h + b.h) * 0.5;
          const ox = minX - Math.abs(dx);
          const oy = minY - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (oy <= ox) {
              const sy = dy >= 0 ? 1 : -1;
              if (sy > 0) {
                b.y += oy;
                if (b.vy < a.vy) b.vy = a.vy;
                b.vx = b.vx * 0.92 + a.vx * 0.08;
              } else {
                a.y += oy;
                if (a.vy < b.vy) a.vy = b.vy;
                a.vx = a.vx * 0.92 + b.vx * 0.08;
              }
            } else {
              const sx = dx >= 0 ? 1 : -1;
              a.x -= sx * ox * 0.5;
              b.x += sx * ox * 0.5;
              const avgVx = (a.vx + b.vx) * 0.5;
              a.vx = avgVx;
              b.vx = avgVx;
            }
          }
        }
      }

      const caCr = Math.cos(car.angle);
      const saCr = Math.sin(car.angle);
      const halfCW = vSpec.chassisW * 0.5;
      const halfCH = vSpec.chassisH * 0.5;
      for (let i = 0; i < st.crates.length; i++) {
        const cr = st.crates[i];
        if (cr.broken) continue;
        const cRad = cr.w * 0.5;
        const dx = cr.x - car.x;
        const dy = cr.y - car.y;
        const lx = dx * caCr + dy * saCr;
        const ly = -dx * saCr + dy * caCr;
        const qx = clamp(lx, -halfCW, halfCW);
        const qy = clamp(ly, -halfCH, halfCH + 14);
        let lnx = lx - qx;
        let lny = ly - qy;
        let d = Math.hypot(lnx, lny);
        let overlap = 0;
        let nx = 1;
        let ny = 0;
        if (d < cRad) {
          if (d > 1e-3) {
            lnx /= d;
            lny /= d;
            overlap = cRad - d;
          } else {
            overlap = cRad;
            lnx = lx >= 0 ? 1 : -1;
            lny = 0;
          }
          nx = lnx * caCr - lny * saCr;
          ny = lnx * saCr + lny * caCr;
        }
        if (overlap <= 0) {
          const rwX = car.x - halfWB * caCr - (mountY - (vSpec.restLen - car.rearComp)) * saCr;
          const rwY = car.y - halfWB * saCr + (mountY - (vSpec.restLen - car.rearComp)) * caCr;
          const fwX = car.x + halfWB * caCr - (mountY - (vSpec.restLen - car.frontComp)) * saCr;
          const fwY = car.y + halfWB * saCr + (mountY - (vSpec.restLen - car.frontComp)) * caCr;
          for (const wx of [[rwX, rwY], [fwX, fwY]]) {
            const wdx = cr.x - wx[0];
            const wdy = cr.y - wx[1];
            const wd = Math.hypot(wdx, wdy);
            const sumR = vSpec.wheelR + cRad;
            if (wd < sumR) {
              overlap = sumR - wd;
              nx = wd > 1e-3 ? wdx / wd : 1;
              ny = wd > 1e-3 ? wdy / wd : 0;
              break;
            }
          }
        }
        if (overlap > 0) {
          if (cr.kind === "tnt") {
            detonateTnt(st, cr, 0);
            continue;
          }
          const impactSpd = Math.hypot(car.vx - cr.vx, car.vy - cr.vy);
          if (impactSpd > 155 || overlap > cr.w * 0.42) {
            cr.broken = true;
            audio.playCrate();
            st.shake = Math.max(st.shake, 5);
            spawnParticles(st.particles, cr.x, cr.y, 12, "#D97706", 70, 240, 3, 7, -480);
          } else {
            cr.x += nx * overlap * 0.72;
            cr.y += ny * overlap * 0.72;
            car.x -= nx * overlap * 0.28;
            car.y -= ny * overlap * 0.28;
            cr.vx = car.vx * 1.1 + nx * 95;
            cr.vy += 38 + Math.abs(ny) * 36;
            cr.va += nx * 4;
            const vn = (car.vx - cr.vx) * nx + (car.vy - cr.vy) * ny;
            if (vn > 0) {
              car.vx -= nx * vn * 0.35;
              car.vy -= ny * vn * 0.35;
            }
          }
        }
      }

      // 6b. Rolling boulders physics & solid car collision
      for (let i = 0; i < st.boulders.length; i++) {
        const bo = st.boulders[i];
        if (bo.y < st.level.waterY - 120) continue;
        bo.vy -= G * h;
        bo.x += bo.vx * h;
        bo.y += bo.vy * h;
        bo.angle += bo.va * h;

        const ter = st.level.terrain;
        for (let tIdx = 0; tIdx < ter.length - 1; tIdx++) {
          const ax = ter[tIdx].x;
          const ay = ter[tIdx].y;
          const bx = ter[tIdx + 1].x;
          const by = ter[tIdx + 1].y;
          if (Math.max(ax, bx) < bo.x - bo.r - 4 || Math.min(ax, bx) > bo.x + bo.r + 4) continue;
          const abx = bx - ax;
          const aby = by - ay;
          const lenSq = abx * abx + aby * aby;
          if (lenSq < 1e-4) continue;
          const t = clamp(((bo.x - ax) * abx + (bo.y - ay) * aby) / lenSq, 0, 1);
          const qx = ax + abx * t;
          const qy = ay + aby * t;
          const dx = bo.x - qx;
          const dy = bo.y - qy;
          const dist = Math.hypot(dx, dy);
          if (dist < bo.r) {
            const segLen = Math.sqrt(lenSq);
            const nx = dist > 1e-3 ? dx / dist : -aby / segLen;
            const ny = dist > 1e-3 ? dy / dist : abx / segLen;
            bo.x += nx * (bo.r - dist);
            bo.y += ny * (bo.r - dist);
            const vn = bo.vx * nx + bo.vy * ny;
            if (vn < 0) {
              bo.vx -= nx * vn * 1.18;
              bo.vy -= ny * vn * 1.18;
            }
            const tx = ny;
            const ty = -nx;
            const vt = bo.vx * tx + bo.vy * ty;
            bo.va = -vt / Math.max(8, bo.r);
            bo.vx *= 0.996;
          }
        }
        const bPen = pointPenetratesStatic(st, bo.x, bo.y, bo.r);
        if (bPen) {
          bo.x += bPen.nx * bPen.depth;
          bo.y += bPen.ny * bPen.depth;
          const vn = bo.vx * bPen.nx + bo.vy * bPen.ny;
          if (vn < 0) {
            bo.vx -= bPen.nx * vn * 1.18;
            bo.vy -= bPen.ny * vn * 1.18;
          }
          const vt = bo.vx * bPen.ny - bo.vy * bPen.nx;
          bo.va = -vt / Math.max(8, bo.r);
        }
      }
      for (let i = 0; i < st.boulders.length; i++) {
        const bo = st.boulders[i];
        if (bo.y < st.level.waterY - 120) continue;
        let overlap = 0;
        let nx = 1;
        let ny = 0;
        const dx = bo.x - car.x;
        const dy = bo.y - car.y;
        const lx = dx * caCr + dy * saCr;
        const ly = -dx * saCr + dy * caCr;
        const qx = clamp(lx, -halfCW, halfCW);
        const qy = clamp(ly, -halfCH, halfCH + 14);
        let lnx = lx - qx;
        let lny = ly - qy;
        const d = Math.hypot(lnx, lny);
        if (d < bo.r) {
          if (d > 1e-3) {
            lnx /= d;
            lny /= d;
            overlap = bo.r - d;
          } else {
            overlap = bo.r;
            lnx = lx >= 0 ? 1 : -1;
            lny = 0;
          }
          nx = lnx * caCr - lny * saCr;
          ny = lnx * saCr + lny * caCr;
        }
        const rwX = car.x - halfWB * caCr - (mountY - (vSpec.restLen - car.rearComp)) * saCr;
        const rwY = car.y - halfWB * saCr + (mountY - (vSpec.restLen - car.rearComp)) * caCr;
        const fwX = car.x + halfWB * caCr - (mountY - (vSpec.restLen - car.frontComp)) * saCr;
        const fwY = car.y + halfWB * saCr + (mountY - (vSpec.restLen - car.frontComp)) * caCr;
        for (const wx of [[rwX, rwY], [fwX, fwY]]) {
          const wdx = bo.x - wx[0];
          const wdy = bo.y - wx[1];
          const wd = Math.hypot(wdx, wdy);
          const sumR = vSpec.wheelR + bo.r;
          if (wd < sumR && sumR - wd > overlap) {
            overlap = sumR - wd;
            nx = wd > 1e-3 ? wdx / wd : 1;
            ny = wd > 1e-3 ? wdy / wd : 0;
          }
        }
        if (overlap > 0) {
          bo.x += nx * overlap * 0.45;
          bo.y += ny * overlap * 0.45;
          car.x -= nx * overlap * 0.55;
          car.y -= ny * overlap * 0.55;
          const rvx = bo.vx - car.vx;
          const rvy = bo.vy - car.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const j = -vn * 1.22;
            bo.vx += nx * j * 0.50;
            bo.vy += ny * j * 0.50;
            car.vx -= nx * j * 0.58;
            car.vy -= ny * j * 0.58;
            bo.va += (car.vx - bo.vx) * 0.03;
            st.shake = Math.max(st.shake, Math.min(8, Math.abs(vn) * 0.025));
          }
        }
      }

      // 6c. Spikes & Vex circular sawblades hazard checks (wheels, chassis & helmeted rider)
      if (st.spikes.length > 0 || st.spinners.length > 0) {
        const rwX = car.x - halfWB * caCr - (mountY - (vSpec.restLen - car.rearComp)) * saCr;
        const rwY = car.y - halfWB * saCr + (mountY - (vSpec.restLen - car.rearComp)) * caCr;
        const fwX = car.x + halfWB * caCr - (mountY - (vSpec.restLen - car.frontComp)) * saCr;
        const fwY = car.y + halfWB * saCr + (mountY - (vSpec.restLen - car.frontComp)) * caCr;
        const helmetX = car.x + (-4 + (car.leanVisual || 0) * 5) * caCr - 31 * saCr;
        const helmetY = car.y + (-4 + (car.leanVisual || 0) * 5) * saCr + 31 * caCr;
        const torsoX = car.x - 6 * caCr - 17 * saCr;
        const torsoY = car.y - 6 * saCr + 17 * caCr;

        for (let i = 0; i < st.spikes.length; i++) {
          const sp = st.spikes[i];
          const sc = Math.cos(sp.angle);
          const ss = Math.sin(sp.angle);
          const hw = sp.w * 0.46;
          const hh = sp.h * 0.46;
          const hitsSpike = (px, py, rad) => {
            const dx = px - sp.x;
            const dy = py - sp.y;
            const lx = dx * sc + dy * ss;
            const ly = -dx * ss + dy * sc;
            return Math.abs(lx) < hw + rad && Math.abs(ly) < hh + rad;
          };
          if (
            hitsSpike(rwX, rwY, vSpec.wheelR * 0.85) ||
            hitsSpike(fwX, fwY, vSpec.wheelR * 0.85) ||
            hitsSpike(car.x, car.y, vSpec.chassisH * 0.42) ||
            hitsSpike(helmetX, helmetY, 8)
          ) {
            triggerCrash(st, "Punctured on Spikes!", false);
            return;
          }
        }
        for (let i = 0; i < st.spinners.length; i++) {
          const sp = st.spinners[i];
          const sc = Math.cos(sp.angle);
          const ss = Math.sin(sp.angle);
          const hw = sp.len * 0.46;
          const hh = sp.thickness * 0.42;
          const sawTipR = Math.max(11, sp.thickness * 0.85);
          const hitsSaw = (px, py, rad) => {
            const dx = px - sp.x;
            const dy = py - sp.y;
            const lx = dx * sc + dy * ss;
            const ly = -dx * ss + dy * sc;
            if (Math.abs(lx) < hw + rad && Math.abs(ly) < hh + rad) return true;
            // Also check circular saw disks at both arm ends
            const tipOffset = sp.len * 0.42;
            const dL = Math.hypot(lx + tipOffset, ly);
            const dR = Math.hypot(lx - tipOffset, ly);
            return dL < sawTipR + rad || dR < sawTipR + rad;
          };
          const noseX = car.x + vSpec.chassisW * 0.36 * caCr;
          const noseY = car.y + vSpec.chassisW * 0.36 * saCr;
          const tailX = car.x - vSpec.chassisW * 0.36 * caCr;
          const tailY = car.y - vSpec.chassisW * 0.36 * saCr;
          if (
            hitsSaw(rwX, rwY, vSpec.wheelR * 0.78) ||
            hitsSaw(fwX, fwY, vSpec.wheelR * 0.78) ||
            hitsSaw(car.x, car.y, vSpec.chassisH * 0.40) ||
            hitsSaw(torsoX, torsoY, 8) ||
            hitsSaw(helmetX, helmetY, 8.5) ||
            hitsSaw(noseX, noseY, 8) ||
            hitsSaw(tailX, tailY, 8)
          ) {
            triggerCrash(st, "Hit Spinning Sawblade!", false);
            return;
          }
        }
      }

      // 7. Motorcycle frame & Rider Helmet collision check
      const leanOff = (car.leanVisual || 0) * 5;
      const hullPts = [
        { lx: -4 + leanOff, ly: 32, isHelmet: true, rad: 8.5 },
        { lx: -6 + leanOff * 0.5, ly: 19, isHelmet: true, rad: 6.5 },
        { lx: 12, ly: 13, isTank: true, rad: 4 },
        { lx: vSpec.chassisW * 0.44, ly: 4, isHelmet: false, rad: 3 },
        { lx: vSpec.chassisW * 0.42, ly: -8, isHelmet: false, rad: 3 },
        { lx: 0, ly: -10, isHelmet: false, rad: 3 },
        { lx: -vSpec.chassisW * 0.42, ly: -8, isHelmet: false, rad: 3 },
        { lx: -vSpec.chassisW * 0.44, ly: 5, isHelmet: false, rad: 3 }
      ];
      const ca2 = Math.cos(car.angle);
      const sa2 = Math.sin(car.angle);
      for (const hp of hullPts) {
        const px = car.x + hp.lx * ca2 - hp.ly * sa2;
        const py = car.y + hp.lx * sa2 + hp.ly * ca2;
        const pen = pointPenetratesStatic(st, px, py, hp.rad);
        if (pen) {
          if (pen.isSpinner) {
            triggerCrash(st, "Hit Spinning Sawblade!", false);
            return;
          }
          if (hp.isHelmet) {
            const crushed = pen.ny < -0.35 && Math.abs(car.angle) < 1.25;
            triggerCrash(st, crushed ? "Low Ceiling Impact!" : "Helmet Impact!", false);
            return;
          }
          if (hp.isTank && Math.abs(car.angle) > 1.56) {
            triggerCrash(st, "Wiped Out!", false);
            return;
          }
          const push = Math.min(14, pen.depth);
          car.x += pen.nx * push;
          car.y += pen.ny * push;
          const vn = car.vx * pen.nx + car.vy * pen.ny;
          if (vn < 0) {
            car.vx -= pen.nx * vn * 1.04;
            car.vy -= pen.ny * vn * 1.04;
          }
        }
      }

      // 8. Water / Lava hazard check
      if (car.y < st.level.waterY + 4) {
        triggerCrash(st, st.level.hazardLabel === "Lava" ? "Fell in Lava!" : "Submerged!", true);
        return;
      }

      // 8b. Vex Checkpoint activation check
      for (let i = 0; i < (st.checkpoints?.length || 0); i++) {
        if (i <= st.activeCheckpointIdx) continue;
        const cp = st.checkpoints[i];
        if (car.x >= cp.x - 26 && Math.abs(car.y - (cp.y + 32)) < 165) {
          cp.passed = true;
          cp.pulse = 1.0;
          st.activeCheckpointIdx = i;
          st.checkpointX = cp.x;
          st.checkpointY = cp.y;
          addPopup(st, "CHECKPOINT!", cp.x, cp.y + 82, "#4ADE80");
          audio.playCheckpoint();
          spawnParticles(st.particles, cp.x, cp.y + 42, 16, "#4ADE80", 50, 190, 3, 6, -240);
        }
      }

      // 9. Left boundary clamp
      if (car.x < -20) {
        car.x = -20;
        if (car.vx < 0) car.vx = 0;
      }

      // 10. Finish line check
      if (car.x >= st.level.finishX && Math.abs(car.angle) < 1.50) {
        triggerWin(st);
        return;
      }
    }

    if (anyHardLand) {
      st.shake = Math.max(st.shake, 5.5);
      audio.playLand(0.8);
    }

    // Engine audio
    const speedRatio = Math.hypot(car.vx, car.vy) / Math.max(1, effMaxSpeed);
    audio.updateEngine(true, speedRatio, input.gas || input.brake);
  }

  function renderScene(overrideSt = null, overrideCtx = null, overrideW = 0, overrideH = 0, overrideDpr = 1, staticCam = false) {
    const drawCtx = overrideCtx || ctx;
    const st = overrideSt || simState;
    if (!drawCtx || !st) return;
    const w = overrideW > 0 ? overrideW : viewW;
    const h = overrideH > 0 ? overrideH : viewH;
    const useDpr = overrideCtx ? overrideDpr : dpr;
    const lvl = st.level;
    const biome = BIOMES[lvl.biome] || BIOMES.meadow;
    const { car, vSpec } = st;
    const vTones = VEHICLE_TONES[vSpec.id] || VEHICLE_TONES.mx250;
    const tex = getSurfaceTextures(drawCtx);

    if (!staticCam) {
      const targetCamX = car.x + clamp(car.vx * 0.28, -90, 210) + 70;
      const targetCamY = car.y + 42 + clamp(car.vy * 0.08, -40, 80);
      st.camX += (targetCamX - st.camX) * 0.12;
      st.camY += (targetCamY - st.camY) * 0.10;

      const baseScale = clamp(Math.min(w / 960, h / 560), 0.58, 1.35);
      const speedZoom = 1 - clamp((Math.hypot(car.vx, car.vy) - 320) / 1400, 0, 0.14);
      st.camZoom += (baseScale * speedZoom - st.camZoom) * 0.08;
    }

    drawCtx.setTransform(useDpr, 0, 0, useDpr, 0, 0);

    const pathRoundRect = (x, y, rw, rh, rad) => {
      const r = Math.min(rad, rw * 0.5, rh * 0.5);
      drawCtx.beginPath();
      drawCtx.moveTo(x + r, y);
      drawCtx.lineTo(x + rw - r, y);
      drawCtx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      drawCtx.lineTo(x + rw, y + rh - r);
      drawCtx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      drawCtx.lineTo(x + r, y + rh);
      drawCtx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      drawCtx.lineTo(x, y + r);
      drawCtx.quadraticCurveTo(x, y, x + r, y);
      drawCtx.closePath();
    };

    // 1. Atmospheric Sky, Soft Radial Sun Bloom, Feathered Stratus Clouds & Rugged Multi-Ridge Mountains
    const skyGrad = drawCtx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, biome.skyTop);
    skyGrad.addColorStop(0.58, biome.skyMid || biome.skyBot);
    skyGrad.addColorStop(1, biome.skyBot);
    drawCtx.fillStyle = skyGrad;
    drawCtx.fillRect(0, 0, w, h);

    const sunX = w * 0.78;
    const sunY = h * 0.21;
    const sunR = Math.min(w, h) * 0.16;
    const sunGrad = drawCtx.createRadialGradient(sunX, sunY, sunR * 0.08, sunX, sunY, sunR * 1.45);
    sunGrad.addColorStop(0, biome.sun);
    sunGrad.addColorStop(0.28, biome.sunGlow || "rgba(255,255,255,0.28)");
    sunGrad.addColorStop(1, "rgba(255,255,255,0)");
    drawCtx.fillStyle = sunGrad;
    drawCtx.beginPath();
    drawCtx.arc(sunX, sunY, sunR * 1.45, 0, Math.PI * 2);
    drawCtx.fill();

    // Feathered multi-ribbon stratus clouds (soft translucent bands, no solid oval blobs)
    const cloudSpan = w + 420;
    for (let i = 0; i < 6; i++) {
      const seed = i * 241 + 31;
      const cxRaw = (seed * 1.9 - st.camX * (0.032 + (i % 2) * 0.016)) % cloudSpan;
      const cx = (cxRaw < -200 ? cxRaw + cloudSpan : cxRaw) - 20;
      const cy = h * (0.12 + (i % 3) * 0.075);
      const cw = 110 + (i % 3) * 38;
      const ch = 10 + (i % 2) * 5;
      drawCtx.fillStyle = biome.cloudColor || "rgba(244,247,250,0.34)";
      drawCtx.globalAlpha = 0.42;
      drawCtx.beginPath();
      drawCtx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.globalAlpha = 0.56;
      drawCtx.beginPath();
      drawCtx.ellipse(cx + cw * 0.18, cy - ch * 0.4, cw * 0.62, ch * 0.65, 0, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.globalAlpha = 0.28;
      drawCtx.beginPath();
      drawCtx.ellipse(cx - cw * 0.24, cy + ch * 0.35, cw * 0.72, ch * 0.55, 0, 0, Math.PI * 2);
      drawCtx.fill();
    }
    drawCtx.globalAlpha = 1;

    // Rugged multi-ridge mountain silhouettes with eroded crags & shaded valleys
    const drawSculptedMountains = (factor, baseH, amp, stepPx, litCol, shadeCol) => {
      const scroll = st.camX * factor;
      const startIdx = Math.floor(scroll / stepPx) - 1;
      const count = Math.ceil(w / stepPx) + 4;
      const ridgeY = (wx) => {
        const s1 = Math.sin(wx * 0.013 + factor * 19);
        const s2 = Math.cos(wx * 0.029 - factor * 7);
        const s3 = Math.sin(wx * 0.067 + factor * 31) * 0.32;
        return h * baseH - Math.abs(s1 * 0.58 + s2 * 0.32 + s3 * 0.24) * amp;
      };
      for (let i = 0; i < count; i++) {
        const idx = startIdx + i;
        const x0 = idx * stepPx - scroll;
        const subSteps = 3;
        const subW = stepPx / subSteps;
        for (let k = 0; k < subSteps; k++) {
          const ax = x0 + k * subW;
          const bx = ax + subW;
          const worldA = (idx + k / subSteps) * stepPx;
          const worldB = (idx + (k + 1) / subSteps) * stepPx;
          const worldMid = (worldA + worldB) * 0.5 + Math.sin(worldA * 0.05) * (subW * 0.12);
          const mx = (ax + bx) * 0.5 + Math.sin(worldA * 0.05) * (subW * 0.12);
          const ya = ridgeY(worldA);
          const ym = ridgeY(worldMid) - amp * (0.14 + Math.abs(Math.sin(worldMid * 0.04)) * 0.24);
          const yb = ridgeY(worldB);

          drawCtx.fillStyle = litCol;
          drawCtx.beginPath();
          drawCtx.moveTo(ax - 0.5, h);
          drawCtx.lineTo(ax - 0.5, ya);
          drawCtx.lineTo(mx, ym);
          drawCtx.lineTo(mx, h);
          drawCtx.closePath();
          drawCtx.fill();

          drawCtx.fillStyle = shadeCol;
          drawCtx.beginPath();
          drawCtx.moveTo(mx - 0.5, h);
          drawCtx.lineTo(mx - 0.5, ym);
          drawCtx.lineTo(bx + 0.5, yb);
          drawCtx.lineTo(bx + 0.5, h);
          drawCtx.closePath();
          drawCtx.fill();
        }
      }
    };
    drawSculptedMountains(0.08, 0.72, 76, 165, biome.mountainFarLit || biome.hillFar, biome.mountainFarShade || biome.hillFar);
    drawSculptedMountains(0.18, 0.80, 54, 124, biome.mountainNearLit || biome.hillNear, biome.mountainNearShade || biome.hillNear);

    // Horizon atmospheric haze
    const hazeGrad = drawCtx.createLinearGradient(0, h * 0.56, 0, h);
    hazeGrad.addColorStop(0, "rgba(255,255,255,0)");
    hazeGrad.addColorStop(1, biome.horizonHaze || "rgba(255,255,255,0.32)");
    drawCtx.fillStyle = hazeGrad;
    drawCtx.fillRect(0, h * 0.56, w, h * 0.44);

    // Camera transform into World space (+y UP -> invert y)
    const shakeX = !staticCam && st.shake > 0.2 ? (Math.random() - 0.5) * st.shake : 0;
    const shakeY = !staticCam && st.shake > 0.2 ? (Math.random() - 0.5) * st.shake : 0;
    drawCtx.save();
    drawCtx.translate(w * 0.5 + shakeX, h * 0.56 + shakeY);
    drawCtx.scale(st.camZoom, st.camZoom);
    drawCtx.translate(-st.camX, st.camY);

    // Consistent 2.5D oblique depth vectors
    const TER_DX = 28;
    const TER_DY = -18;
    const OBJ_DX = 16;
    const OBJ_DY = -11;

    const halfVisW = (w / Math.max(0.25, st.camZoom)) * 0.68 + 180;
    const visMinX = st.camX - halfVisW;
    const visMaxX = st.camX + halfVisW;

    // Matte weathered 3D extruded box (brushed grain/rock micro-texture, subtle dark creases, ZERO plastic white edge sheen)
    const draw3dBox = (cx, cy, rw, rh, ang, dx, dy, frontCol, topCol, sideCol, seamCol = "rgba(0,0,0,0.34)", lineW = 1.0, topRimCol = null, frontPat = tex.grainPat) => {
      const ca = Math.cos(-ang);
      const sa = Math.sin(-ang);
      const hw = rw * 0.5;
      const hh = rh * 0.5;
      const rcy = -cy;

      const x0 = cx + (-hw) * ca - (-hh) * sa;
      const y0 = rcy + (-hw) * sa + (-hh) * ca;
      const x1 = cx + hw * ca - (-hh) * sa;
      const y1 = rcy + hw * sa + (-hh) * ca;
      const x2 = cx + hw * ca - hh * sa;
      const y2 = rcy + hw * sa + hh * ca;
      const x3 = cx + (-hw) * ca - hh * sa;
      const y3 = rcy + (-hw) * sa + hh * ca;

      const xs = [x0, x1, x2, x3];
      const ys = [y0, y1, y2, y3];

      for (let i = 0; i < 4; i++) {
        const j = (i + 1) & 3;
        const ex = xs[j] - xs[i];
        const ey = ys[j] - ys[i];
        const nx = ey;
        const ny = -ex;
        if (nx * dx + ny * dy > 0.5) {
          const nLen = Math.hypot(nx, ny) || 1;
          const upness = -ny / nLen;
          drawCtx.fillStyle = upness > 0.36 ? topCol : sideCol;
          drawCtx.beginPath();
          drawCtx.moveTo(xs[i], ys[i]);
          drawCtx.lineTo(xs[j], ys[j]);
          drawCtx.lineTo(xs[j] + dx, ys[j] + dy);
          drawCtx.lineTo(xs[i] + dx, ys[i] + dy);
          drawCtx.closePath();
          drawCtx.fill();
          if (frontPat) {
            drawCtx.fillStyle = frontPat;
            drawCtx.fill();
          }
          if (seamCol) {
            drawCtx.strokeStyle = seamCol;
            drawCtx.lineWidth = lineW;
            drawCtx.lineJoin = "round";
            drawCtx.stroke();
          }
        }
      }

      drawCtx.fillStyle = frontCol;
      drawCtx.beginPath();
      drawCtx.moveTo(x0, y0);
      drawCtx.lineTo(x1, y1);
      drawCtx.lineTo(x2, y2);
      drawCtx.lineTo(x3, y3);
      drawCtx.closePath();
      drawCtx.fill();
      if (frontPat) {
        drawCtx.fillStyle = frontPat;
        drawCtx.fill();
      }
      if (topRimCol) {
        drawCtx.strokeStyle = topRimCol;
        drawCtx.lineWidth = 1.0;
        drawCtx.beginPath();
        drawCtx.moveTo(x0, y0);
        drawCtx.lineTo(x1, y1);
        drawCtx.stroke();
      }
      if (seamCol) {
        drawCtx.strokeStyle = seamCol;
        drawCtx.lineWidth = lineW;
        drawCtx.lineJoin = "round";
        drawCtx.beginPath();
        drawCtx.moveTo(x0, y0);
        drawCtx.lineTo(x1, y1);
        drawCtx.lineTo(x2, y2);
        drawCtx.lineTo(x3, y3);
        drawCtx.closePath();
        drawCtx.stroke();
      }
    };

    const drawWorldRect = (rx, ry, rw, rh, ang, fill, stroke, lineW = 1.0) => {
      drawCtx.save();
      drawCtx.translate(rx, -ry);
      drawCtx.rotate(-ang);
      drawCtx.fillStyle = fill;
      drawCtx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
      if (stroke) {
        drawCtx.strokeStyle = stroke;
        drawCtx.lineWidth = lineW;
        drawCtx.strokeRect(-rw * 0.5, -rh * 0.5, rw, rh);
      }
      drawCtx.restore();
    };

    const ter = lvl.terrain || [];

    // 2. Back Diorama Silhouette + Weathered Distant Biome Props
    if (ter.length >= 2) {
      for (let i = 0; i < ter.length - 1; i++) {
        const a = ter[i];
        const b = ter[i + 1];
        if (b.x < visMinX - 120 || a.x > visMaxX + 120) continue;
        if (a.y < lvl.waterY + 25 || b.y < lvl.waterY + 25) continue;
        const segW = b.x - a.x;
        const slope = Math.abs(b.y - a.y) / Math.max(1, segW);
        if (segW < 70 || slope > 0.36) continue;
        const propSteps = Math.min(3, Math.floor(segW / 185));
        for (let k = 0; k < propSteps; k++) {
          const t = (k + 0.5) / Math.max(1, propSteps);
          const px = a.x + segW * t + TER_DX * 0.82;
          const py = -(a.y + (b.y - a.y) * t) + TER_DY * 0.82;
          const sz = 0.88 + ((i * 7 + k * 3) % 4) * 0.14;
          if (lvl.biome === "meadow" || lvl.biome === "alpine") {
            drawCtx.fillStyle = "#3A2C22";
            drawCtx.fillRect(px - 2.6 * sz, py - 15 * sz, 5.2 * sz, 16 * sz);
            for (let tier = 0; tier < 3; tier++) {
              const tw = (16 - tier * 3.8) * sz;
              const yb = py - (11 + tier * 13) * sz;
              const yt = yb - (22 - tier * 2) * sz;
              drawCtx.fillStyle = biome.propAccent;
              drawCtx.beginPath();
              drawCtx.moveTo(px - tw, yb);
              drawCtx.lineTo(px, yt);
              drawCtx.lineTo(px, yb);
              drawCtx.closePath();
              drawCtx.fill();
              drawCtx.fillStyle = biome.propMain;
              drawCtx.beginPath();
              drawCtx.moveTo(px, yt);
              drawCtx.lineTo(px + tw, yb);
              drawCtx.lineTo(px, yb);
              drawCtx.closePath();
              drawCtx.fill();
            }
          } else if (lvl.biome === "canyon") {
            drawCtx.fillStyle = biome.propMain;
            drawCtx.beginPath();
            drawCtx.moveTo(px - 18 * sz, py);
            drawCtx.lineTo(px - 12 * sz, py - 34 * sz);
            drawCtx.lineTo(px + 9 * sz, py - 38 * sz);
            drawCtx.lineTo(px + 18 * sz, py);
            drawCtx.closePath();
            drawCtx.fill();
            if (tex.rockPat) {
              drawCtx.fillStyle = tex.rockPat;
              drawCtx.fill();
            }
            drawCtx.fillStyle = "rgba(0,0,0,0.22)";
            drawCtx.beginPath();
            drawCtx.moveTo(px + 1 * sz, py - 36 * sz);
            drawCtx.lineTo(px + 9 * sz, py - 38 * sz);
            drawCtx.lineTo(px + 18 * sz, py);
            drawCtx.lineTo(px + 3 * sz, py);
            drawCtx.closePath();
            drawCtx.fill();
          } else {
            drawCtx.fillStyle = biome.propMain;
            drawCtx.beginPath();
            drawCtx.moveTo(px - 13 * sz, py);
            drawCtx.lineTo(px - 4 * sz, py - 44 * sz);
            drawCtx.lineTo(px + 6 * sz, py - 30 * sz);
            drawCtx.lineTo(px + 14 * sz, py);
            drawCtx.closePath();
            drawCtx.fill();
            if (tex.rockPat) {
              drawCtx.fillStyle = tex.rockPat;
              drawCtx.fill();
            }
            drawCtx.fillStyle = biome.propAccent;
            drawCtx.globalAlpha = 0.42;
            drawCtx.beginPath();
            drawCtx.moveTo(px - 4 * sz, py - 44 * sz);
            drawCtx.lineTo(px + 1 * sz, py - 12 * sz);
            drawCtx.lineTo(px + 5 * sz, py - 30 * sz);
            drawCtx.closePath();
            drawCtx.fill();
            drawCtx.globalAlpha = 1;
          }
        }
      }

      // Back extruded terrain wall
      drawCtx.fillStyle = biome.groundBack;
      drawCtx.beginPath();
      drawCtx.moveTo(ter[0].x + TER_DX, -ter[0].y + TER_DY);
      for (let i = 1; i < ter.length; i++) {
        drawCtx.lineTo(ter[i].x + TER_DX, -ter[i].y + TER_DY);
      }
      drawCtx.lineTo(ter[ter.length - 1].x + TER_DX, 620);
      drawCtx.lineTo(ter[0].x + TER_DX, 620);
      drawCtx.closePath();
      drawCtx.fill();
    }

    // 3. Reflective 3D Water / Lava Surface Plane + Depth Volume
    const waterTopY = -lvl.waterY;
    const waterLeft = st.camX - w / Math.max(0.25, st.camZoom) - 80;
    const waterW = (w * 2) / Math.max(0.25, st.camZoom) + 180;

    const wSurfGrad = drawCtx.createLinearGradient(0, waterTopY + TER_DY, 0, waterTopY);
    wSurfGrad.addColorStop(0, biome.waterFar || biome.waterTop);
    wSurfGrad.addColorStop(1, biome.waterTop);
    drawCtx.fillStyle = wSurfGrad;
    drawCtx.beginPath();
    drawCtx.moveTo(waterLeft, waterTopY);
    drawCtx.lineTo(waterLeft + TER_DX, waterTopY + TER_DY);
    drawCtx.lineTo(waterLeft + waterW + TER_DX, waterTopY + TER_DY);
    drawCtx.lineTo(waterLeft + waterW, waterTopY);
    drawCtx.closePath();
    drawCtx.fill();

    drawCtx.strokeStyle = biome.waterFoam || "rgba(255,255,255,0.34)";
    drawCtx.lineWidth = 1.1;
    drawCtx.globalAlpha = 0.36;
    for (let row = 0; row < 2; row++) {
      const f = row === 0 ? 0.34 : 0.72;
      const rxOff = TER_DX * f;
      const ryBase = waterTopY + TER_DY * f;
      const xStart = Math.floor((waterLeft + rxOff) / 68) * 68;
      drawCtx.beginPath();
      for (let x = xStart; x <= waterLeft + waterW; x += 72) {
        const shift = Math.sin(st.worldTime * 1.9 + row * 1.7 + x * 0.018) * 10;
        drawCtx.moveTo(x + shift, ryBase);
        drawCtx.lineTo(x + shift + 28, ryBase);
      }
      drawCtx.stroke();
    }
    drawCtx.globalAlpha = 1;

    const wGrad = drawCtx.createLinearGradient(0, waterTopY, 0, waterTopY + 340);
    wGrad.addColorStop(0, biome.waterTop);
    wGrad.addColorStop(1, biome.waterBot);
    drawCtx.fillStyle = wGrad;
    drawCtx.fillRect(waterLeft, waterTopY, waterW, 440);

    drawCtx.strokeStyle = lvl.biome === "volcano" ? "rgba(253, 212, 120, 0.72)" : (biome.waterFoam || "rgba(255,255,255,0.38)");
    drawCtx.lineWidth = 1.5;
    drawCtx.beginPath();
    for (let x = waterLeft; x <= waterLeft + waterW; x += 28) {
      const wy = waterTopY + Math.sin(x * 0.035 + st.worldTime * 3.1) * 1.8;
      if (x === waterLeft) drawCtx.moveTo(x, wy);
      else drawCtx.lineTo(x, wy);
    }
    drawCtx.stroke();

    // 4. Textured 3D Terrain Top Deck + Stratified Cut-Away Earth/Rock Block + Organic Eroded Crust
    if (ter.length >= 2) {
      // 4a. 3D top deck & cliff side depth quads with mineral grit overlay
      for (let i = 0; i < ter.length - 1; i++) {
        const a = ter[i];
        const b = ter[i + 1];
        if (b.x < visMinX - 240 || a.x > visMaxX + 240) continue;
        if (a.y < lvl.waterY - 10 && b.y < lvl.waterY - 10) continue;
        const dx = b.x - a.x;
        const dy = (-b.y) - (-a.y);
        const len = Math.hypot(dx, dy) || 1;
        const nx = dy / len;
        const ny = -dx / len;
        const isTopSurface = ny < -0.32;
        drawCtx.fillStyle = isTopSurface
          ? (nx <= 0.15 ? biome.groundTopLit : biome.groundTopShade)
          : (nx * TER_DX + ny * TER_DY > 0 ? biome.groundSide : biome.groundBack);
        drawCtx.beginPath();
        drawCtx.moveTo(a.x, -a.y);
        drawCtx.lineTo(b.x, -b.y);
        drawCtx.lineTo(b.x + TER_DX, -b.y + TER_DY);
        drawCtx.lineTo(a.x + TER_DX, -a.y + TER_DY);
        drawCtx.closePath();
        drawCtx.fill();
        if (tex.rockPat) {
          drawCtx.fillStyle = tex.rockPat;
          drawCtx.fill();
        }

        if (isTopSurface && len > 24) {
          drawCtx.strokeStyle = "rgba(0, 0, 0, 0.16)";
          drawCtx.lineWidth = 2.0;
          drawCtx.beginPath();
          drawCtx.moveTo(a.x + TER_DX * 0.42, -a.y + TER_DY * 0.42);
          drawCtx.lineTo(b.x + TER_DX * 0.42, -b.y + TER_DY * 0.42);
          drawCtx.moveTo(a.x + TER_DX * 0.66, -a.y + TER_DY * 0.66);
          drawCtx.lineTo(b.x + TER_DX * 0.66, -b.y + TER_DY * 0.66);
          drawCtx.stroke();

          drawCtx.strokeStyle = biome.groundBackCap || "rgba(0,0,0,0.34)";
          drawCtx.lineWidth = 1.4;
          drawCtx.beginPath();
          drawCtx.moveTo(a.x + TER_DX, -a.y + TER_DY);
          drawCtx.lineTo(b.x + TER_DX, -b.y + TER_DY);
          drawCtx.stroke();
        }
      }

      // 4b. Front terrain cross-section rock & soil strata with full mineral pitting & striations
      drawCtx.save();
      drawCtx.beginPath();
      drawCtx.moveTo(ter[0].x, -ter[0].y);
      for (let i = 1; i < ter.length; i++) {
        drawCtx.lineTo(ter[i].x, -ter[i].y);
      }
      drawCtx.lineTo(ter[ter.length - 1].x, 620);
      drawCtx.lineTo(ter[0].x, 620);
      drawCtx.closePath();

      const gGrad = drawCtx.createLinearGradient(0, -180, 0, 380);
      gGrad.addColorStop(0, biome.groundFill);
      gGrad.addColorStop(0.45, biome.groundSide);
      gGrad.addColorStop(1, biome.groundDeep || biome.groundFill);
      drawCtx.fillStyle = gGrad;
      drawCtx.fill();

      drawCtx.clip();
      const facetStart = Math.floor(Math.max(ter[0].x, visMinX) / 140) * 140;
      const facetEnd = Math.min(ter[ter.length - 1].x, visMaxX);

      // Horizontal geological strata bands & fractures
      for (let sy = -220; sy <= 360; sy += 48) {
        drawCtx.fillStyle = sy % 96 === 0 ? "rgba(0, 0, 0, 0.10)" : "rgba(255, 240, 220, 0.03)";
        drawCtx.fillRect(facetStart - 160, sy, (facetEnd - facetStart) + 320, 14);
      }

      for (let fx = facetStart; fx < facetEnd; fx += 140) {
        const yOff = ((Math.abs(Math.floor(fx / 140)) * 37) % 60) - 20;
        drawCtx.fillStyle = "rgba(0, 0, 0, 0.16)";
        drawCtx.beginPath();
        drawCtx.moveTo(fx, -40 + yOff);
        drawCtx.lineTo(fx + 88, 45 + yOff);
        drawCtx.lineTo(fx + 22, 185 + yOff);
        drawCtx.lineTo(fx - 38, 95 + yOff);
        drawCtx.closePath();
        drawCtx.fill();

        drawCtx.fillStyle = "rgba(255, 244, 224, 0.035)";
        drawCtx.beginPath();
        drawCtx.moveTo(fx + 35, -70 + yOff);
        drawCtx.lineTo(fx + 125, -20 + yOff);
        drawCtx.lineTo(fx + 80, 75 + yOff);
        drawCtx.closePath();
        drawCtx.fill();

        // Embedded rock cracks & pebbles
        drawCtx.strokeStyle = "rgba(0, 0, 0, 0.22)";
        drawCtx.lineWidth = 1.1;
        drawCtx.beginPath();
        drawCtx.moveTo(fx + 12, 10 + yOff);
        drawCtx.lineTo(fx + 36, 26 + yOff);
        drawCtx.lineTo(fx + 52, 19 + yOff);
        drawCtx.stroke();
      }

      if (tex.rockPat) {
        drawCtx.fillStyle = tex.rockPat;
        drawCtx.fillRect(facetStart - 160, -480, (facetEnd - facetStart) + 340, 1120);
      }
      drawCtx.restore();

      // 4c. Organic irregular turf / sandstone / frost / basalt overhang (replaces smooth tube stroke!)
      for (let i = 0; i < ter.length - 1; i++) {
        const a = ter[i];
        const b = ter[i + 1];
        if (b.x < visMinX - 240 || a.x > visMaxX + 240) continue;
        if (a.y < lvl.waterY + 10 && b.y < lvl.waterY + 10) continue;
        const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const steps = Math.max(1, Math.min(22, Math.ceil(segLen / 20)));

        // Soft irregular AO shadow directly beneath crust
        drawCtx.strokeStyle = "rgba(0, 0, 0, 0.36)";
        drawCtx.lineWidth = 7.2;
        drawCtx.lineCap = "butt";
        drawCtx.beginPath();
        drawCtx.moveTo(a.x, -a.y + 4.2);
        drawCtx.lineTo(b.x, -b.y + 4.2);
        drawCtx.stroke();

        // Irregular organic overhang ribbon
        drawCtx.fillStyle = biome.groundCap;
        drawCtx.beginPath();
        drawCtx.moveTo(a.x, -a.y - 2.2);
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const wx = a.x + (b.x - a.x) * t;
          const wy = -(a.y + (b.y - a.y) * t);
          const jitterTop = Math.sin(wx * 0.14) * 0.9 + Math.cos(wx * 0.37) * 0.6;
          drawCtx.lineTo(wx, wy - 2.0 + jitterTop);
        }
        for (let s = steps; s >= 0; s--) {
          const t = s / steps;
          const wx = a.x + (b.x - a.x) * t;
          const wy = -(a.y + (b.y - a.y) * t);
          const jitterBot = Math.sin(wx * 0.19 + 1.4) * 1.9 + Math.cos(wx * 0.43) * 1.1;
          drawCtx.lineTo(wx, wy + 4.4 + jitterBot);
        }
        drawCtx.closePath();
        drawCtx.fill();
        if (tex.rockPat) {
          drawCtx.fillStyle = tex.rockPat;
          drawCtx.fill();
        }

        // Small deterministic root/erosion notches & turf/pebble flecks on gentle slopes
        const slope = Math.abs(b.y - a.y) / Math.max(1, b.x - a.x);
        if (slope < 0.65 && steps >= 2) {
          drawCtx.fillStyle = "rgba(0, 0, 0, 0.24)";
          for (let s = 1; s < steps; s += 2) {
            const t = s / steps;
            const wx = a.x + (b.x - a.x) * t;
            const wy = -(a.y + (b.y - a.y) * t);
            const drop = 5.5 + Math.abs(Math.sin(wx * 0.23)) * 5.0;
            drawCtx.fillRect(wx - 1.0, wy + 3.5, 2.0, drop);
          }
        }
      }
    }

    // 4d. Guide Rails for Moving Platforms
    for (const p of st.platforms) {
      if (p.kind !== "moving") continue;
      const bx = p.baseX ?? p.x;
      const by = p.baseY ?? p.y;
      const ax = p.moveAmpX || 0;
      const ay = p.moveAmpY || 0;
      drawCtx.save();
      drawCtx.strokeStyle = "rgba(24, 32, 44, 0.60)";
      drawCtx.lineWidth = 4.5;
      drawCtx.lineCap = "round";
      drawCtx.beginPath();
      drawCtx.moveTo(bx - ax + OBJ_DX * 0.55, -(by - ay) + OBJ_DY * 0.55);
      drawCtx.lineTo(bx + ax + OBJ_DX * 0.55, -(by + ay) + OBJ_DY * 0.55);
      drawCtx.stroke();
      drawCtx.strokeStyle = "rgba(148, 163, 184, 0.36)";
      drawCtx.lineWidth = 1.4;
      drawCtx.setLineDash([6, 6]);
      drawCtx.stroke();
      drawCtx.restore();
    }

    // 5. Weathered Industrial Steel Finish Truss Archway
    {
      const fx = lvl.finishX;
      const fy = -lvl.finishY;
      draw3dBox(fx + TER_DX * 0.82, lvl.finishY + 62 - TER_DY * 0.82, 8, 124, 0, 5, -3.5, "#333D4A", "#465364", "#1D242E", "rgba(0,0,0,0.34)", 0.9);

      drawCtx.fillStyle = "#2E3744";
      drawCtx.beginPath();
      drawCtx.moveTo(fx - 5, fy - 124);
      drawCtx.lineTo(fx - 4 + TER_DX * 0.82, fy - 124 + TER_DY * 0.82);
      drawCtx.lineTo(fx + 5 + TER_DX * 0.82, fy - 124 + TER_DY * 0.82);
      drawCtx.lineTo(fx + 5, fy - 124);
      drawCtx.closePath();
      drawCtx.fill();

      draw3dBox(fx + 14, lvl.finishY + 3, 54, 7, 0, TER_DX * 0.78, TER_DY * 0.78, "#5A6572", "#748190", "#3D4652", "rgba(0,0,0,0.32)", 0.9, null, tex.rockPat);
      draw3dBox(fx, lvl.finishY + 62, 10, 124, 0, 6, -4, "#546070", "#717E8F", "#2D3540", "rgba(0,0,0,0.34)", 0.9);

      drawCtx.strokeStyle = "#1A2029";
      drawCtx.lineWidth = 1.2;
      for (let yy = fy - 110; yy < fy - 12; yy += 18) {
        drawCtx.beginPath();
        drawCtx.moveTo(fx - 4, yy);
        drawCtx.lineTo(fx + 4, yy + 14);
        drawCtx.stroke();
      }

      draw3dBox(fx + 39, lvl.finishY + 102, 66, 33, 0, 6, -4, "#1E2530", "#323C4B", "#11161D", "rgba(0,0,0,0.34)", 0.9);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          drawCtx.fillStyle = (r + c) % 2 === 0 ? "#1C1F26" : "#D6D8DC";
          drawCtx.fillRect(fx + 6 + c * 11, fy - 118 + r * 11, 11, 11);
        }
      }
      if (tex.grainPat) {
        drawCtx.fillStyle = tex.grainPat;
        drawCtx.fillRect(fx + 6, fy - 118, 66, 33);
      }

      const bGlow = drawCtx.createRadialGradient(fx, fy - 127, 1, fx, fy - 127, 10);
      bGlow.addColorStop(0, "#FCD34D");
      bGlow.addColorStop(0.4, "rgba(217, 119, 6, 0.38)");
      bGlow.addColorStop(1, "rgba(217, 119, 6, 0)");
      drawCtx.fillStyle = bGlow;
      drawCtx.beginPath();
      drawCtx.arc(fx, fy - 127, 10, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#D97706";
      drawCtx.beginPath();
      drawCtx.arc(fx, fy - 127, 3.2, 0, Math.PI * 2);
      drawCtx.fill();
    }

    // 5b. Vex Checkpoints (Red/Amber idle flag -> Emerald glowing flag when passed)
    for (const cp of st.checkpoints || []) {
      if (cp.x + 60 < visMinX || cp.x - 60 > visMaxX) continue;
      const cpx = cp.x;
      const cpy = -cp.y;
      const isPassed = Boolean(cp.passed);
      const wave = Math.sin(st.worldTime * (isPassed ? 7.5 : 3.2) + cpx * 0.02) * 3.5;

      // Ground plinth
      draw3dBox(cpx, cp.y + 4, 24, 8, 0, 5, -3.5, "#333D4A", "#475569", "#1E2530", "rgba(0,0,0,0.34)", 0.9);
      // Pole (depth shadow + front steel post)
      draw3dBox(cpx, cp.y + 44, 5, 80, 0, 4, -3, "#4B5563", "#64748B", "#1F2937", "rgba(0,0,0,0.34)", 0.8);

      // Flag pennant
      const flagMain = isPassed ? "#16A34A" : "#B91C1C";
      const flagDark = isPassed ? "#14532D" : "#7F1D1D";
      const flagTrim = isPassed ? "#86EFAC" : "#FCA5A5";
      drawCtx.fillStyle = flagDark;
      drawCtx.beginPath();
      drawCtx.moveTo(cpx + 5, cpy - 80);
      drawCtx.lineTo(cpx + 42, cpy - 68 + wave);
      drawCtx.lineTo(cpx + 5, cpy - 54);
      drawCtx.closePath();
      drawCtx.fill();

      drawCtx.fillStyle = flagMain;
      drawCtx.beginPath();
      drawCtx.moveTo(cpx + 2.5, cpy - 82);
      drawCtx.lineTo(cpx + 39, cpy - 70 + wave);
      drawCtx.lineTo(cpx + 2.5, cpy - 56);
      drawCtx.closePath();
      drawCtx.fill();
      drawCtx.strokeStyle = "rgba(0,0,0,0.38)";
      drawCtx.lineWidth = 1.0;
      drawCtx.stroke();

      // Vex chevron on flag
      drawCtx.strokeStyle = flagTrim;
      drawCtx.lineWidth = 1.8;
      drawCtx.beginPath();
      drawCtx.moveTo(cpx + 10, cpy - 74);
      drawCtx.lineTo(cpx + 19, cpy - 69 + wave * 0.35);
      drawCtx.lineTo(cpx + 10, cpy - 64);
      drawCtx.stroke();

      // Beacon orb & activation pulse ring
      const orbCol = isPassed ? "#4ADE80" : "#EF4444";
      drawCtx.fillStyle = orbCol;
      drawCtx.beginPath();
      drawCtx.arc(cpx, cpy - 85, 4.2, 0, Math.PI * 2);
      drawCtx.fill();
      if (isPassed) {
        const gGrad = drawCtx.createRadialGradient(cpx, cpy - 85, 1, cpx, cpy - 85, 15);
        gGrad.addColorStop(0, "rgba(74, 222, 128, 0.55)");
        gGrad.addColorStop(1, "rgba(74, 222, 128, 0)");
        drawCtx.fillStyle = gGrad;
        drawCtx.beginPath();
        drawCtx.arc(cpx, cpy - 85, 15, 0, Math.PI * 2);
        drawCtx.fill();
      }
      if (cp.pulse > 0) {
        drawCtx.save();
        drawCtx.globalAlpha = clamp(cp.pulse, 0, 1) * 0.75;
        drawCtx.strokeStyle = "#4ADE80";
        drawCtx.lineWidth = 2.6;
        drawCtx.beginPath();
        drawCtx.arc(cpx, cpy - 46, 18 + (1 - cp.pulse) * 56, 0, Math.PI * 2);
        drawCtx.stroke();
        drawCtx.restore();
      }
    }

    // 6. Matte Weathered Steel & Rubber 3D Platforms
    for (const p of st.platforms) {
      if (p.x + p.w * 0.6 < visMinX || p.x - p.w * 0.6 > visMaxX) continue;
      if (p.kind === "boost") {
        draw3dBox(p.x, p.y, p.w, p.h, p.angle, OBJ_DX, OBJ_DY, "#2B323D", "#3D4756", "#181D24", "rgba(0,0,0,0.38)", 1.0);
        drawCtx.save();
        drawCtx.translate(p.x, -p.y);
        drawCtx.rotate(-p.angle);
        drawCtx.fillStyle = "#1B2028";
        drawCtx.fillRect(-p.w * 0.44, -p.h * 0.28, p.w * 0.88, p.h * 0.56);
        drawCtx.strokeStyle = "#D97706";
        drawCtx.lineWidth = 2.2;
        drawCtx.lineCap = "butt";
        for (let off = -28; off <= 28; off += 28) {
          drawCtx.beginPath();
          drawCtx.moveTo(off - 6, -4);
          drawCtx.lineTo(off + 4, 0);
          drawCtx.lineTo(off - 6, 4);
          drawCtx.stroke();
        }
        drawCtx.restore();
      } else if (p.kind === "bounce") {
        const squash = (p.bounceAnim || 0) * 5;
        draw3dBox(p.x, p.y - 3, p.w * 0.92, Math.max(8, p.h * 0.55), p.angle, OBJ_DX, OBJ_DY, "#252D38", "#35404F", "#171D24", "rgba(0,0,0,0.36)", 1.0);
        drawCtx.save();
        drawCtx.translate(p.x, -p.y);
        drawCtx.rotate(-p.angle);
        drawCtx.strokeStyle = "#7D8A99";
        drawCtx.lineWidth = 2.4;
        for (const sx of [-p.w * 0.28, p.w * 0.28]) {
          drawCtx.beginPath();
          drawCtx.moveTo(sx - 5, 3);
          drawCtx.lineTo(sx + 5, -1 + squash * 0.5);
          drawCtx.lineTo(sx - 5, -5 + squash);
          drawCtx.stroke();
        }
        drawCtx.restore();

        // Matte treaded olive-rubber bounce deck
        draw3dBox(p.x, p.y + 5 - squash, p.w, Math.max(8, p.h * 0.62), p.angle, OBJ_DX, OBJ_DY, "#3E5433", "#526B44", "#283821", "rgba(0,0,0,0.38)", 1.0, null, tex.rockPat);
        drawCtx.save();
        drawCtx.translate(p.x, -(p.y + 5 - squash));
        drawCtx.rotate(-p.angle);
        drawCtx.strokeStyle = "rgba(0,0,0,0.34)";
        drawCtx.lineWidth = 2.0;
        for (let off = -20; off <= 20; off += 20) {
          drawCtx.beginPath();
          drawCtx.moveTo(off - 5, 2);
          drawCtx.lineTo(off, -2.5);
          drawCtx.lineTo(off + 5, 2);
          drawCtx.stroke();
        }
        drawCtx.restore();
      } else if (p.kind === "moving") {
        drawCtx.save();
        drawCtx.translate(p.x, -p.y);
        drawCtx.rotate(-p.angle);
        drawCtx.fillStyle = "#1A222E";
        drawCtx.fillRect(-p.w * 0.36, p.h * 0.45, 16, 7);
        drawCtx.fillRect(p.w * 0.36 - 16, p.h * 0.45, 16, 7);
        drawCtx.fillStyle = "rgba(14, 165, 233, 0.58)";
        drawCtx.fillRect(-p.w * 0.36 + 3, p.h * 0.45 + 6, 10, 2.5);
        drawCtx.fillRect(p.w * 0.36 - 13, p.h * 0.45 + 6, 10, 2.5);
        drawCtx.restore();

        draw3dBox(p.x, p.y, p.w, p.h, p.angle, OBJ_DX, OBJ_DY, "#354454", "#4B6075", "#202A35", "rgba(0,0,0,0.38)", 1.0);
        drawWorldRect(p.x, p.y, p.w * 0.72, 3.0, p.angle, "#B47B1B", null);
      } else {
        // Matte weathered steel I-beam girder with recessed web, stiffener ribs & rivets
        draw3dBox(p.x, p.y, p.w, p.h, p.angle, OBJ_DX, OBJ_DY, "#465160", "#5F6D80", "#2A323D", "rgba(0,0,0,0.36)", 1.0);
        if (p.w >= 48) {
          drawCtx.save();
          drawCtx.translate(p.x, -p.y);
          drawCtx.rotate(-p.angle);
          drawCtx.fillStyle = "#2E3642";
          drawCtx.fillRect(-p.w * 0.44, -p.h * 0.24, p.w * 0.88, p.h * 0.48);
          drawCtx.fillStyle = "#4F5B6B";
          for (let rx = -p.w * 0.32; rx <= p.w * 0.32; rx += 54) {
            drawCtx.fillRect(rx - 2, -p.h * 0.24, 4, p.h * 0.48);
          }
          drawCtx.fillStyle = "rgba(0,0,0,0.32)";
          for (let rx = -p.w * 0.40; rx <= p.w * 0.40; rx += 26) {
            drawCtx.fillRect(rx - 1, -p.h * 0.40, 2, 2);
            drawCtx.fillRect(rx - 1, p.h * 0.32, 2, 2);
          }
          drawCtx.restore();
        }
      }
    }

    // 7. Heavy Weathered Steel & Timber Seesaws
    for (const s of st.seesaws) {
      if (s.pivotX + s.halfLen < visMinX || s.pivotX - s.halfLen > visMaxX) continue;
      drawCtx.fillStyle = "#212833";
      drawCtx.beginPath();
      drawCtx.moveTo(s.pivotX, -s.pivotY);
      drawCtx.lineTo(s.pivotX + OBJ_DX, -s.pivotY + OBJ_DY);
      drawCtx.lineTo(s.pivotX + 20 + OBJ_DX, -s.pivotY + 230 + OBJ_DY);
      drawCtx.lineTo(s.pivotX + 20, -s.pivotY + 230);
      drawCtx.closePath();
      drawCtx.fill();

      drawCtx.fillStyle = "#36404F";
      drawCtx.beginPath();
      drawCtx.moveTo(s.pivotX - 20, -s.pivotY + 230);
      drawCtx.lineTo(s.pivotX, -s.pivotY);
      drawCtx.lineTo(s.pivotX + 20, -s.pivotY + 230);
      drawCtx.closePath();
      drawCtx.fill();
      if (tex.grainPat) {
        drawCtx.fillStyle = tex.grainPat;
        drawCtx.fill();
      }

      drawCtx.fillStyle = "#191E26";
      drawCtx.beginPath();
      drawCtx.moveTo(s.pivotX - 9, -s.pivotY + 125);
      drawCtx.lineTo(s.pivotX, -s.pivotY + 32);
      drawCtx.lineTo(s.pivotX + 9, -s.pivotY + 125);
      drawCtx.closePath();
      drawCtx.fill();

      // Rough-sawn weathered heavy timber beam
      draw3dBox(s.pivotX, s.pivotY, s.halfLen * 2, s.thickness, s.angle, OBJ_DX, OBJ_DY, "#6A482A", "#855C37", "#452E1A", "rgba(0,0,0,0.38)", 1.0);

      drawCtx.fillStyle = "#2A3442";
      drawCtx.beginPath();
      drawCtx.arc(s.pivotX + 3.5, -s.pivotY - 2.5, 9, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#7D8A99";
      drawCtx.beginPath();
      drawCtx.arc(s.pivotX, -s.pivotY, 8.5, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#8C6B3F";
      drawCtx.beginPath();
      drawCtx.arc(s.pivotX, -s.pivotY, 4.5, 0, Math.PI * 2);
      drawCtx.fill();
    }

    // 8. Suspension Bridges & Crumbling Timber Spans
    {
      let spanStartIdx = -1;
      for (let i = 0; i <= st.planks.length; i++) {
        const cur = i < st.planks.length ? st.planks[i] : null;
        const prev = i > 0 ? st.planks[i - 1] : null;
        const isBridge = cur && cur.kind !== "crumble";
        const cont = isBridge && prev && prev.kind !== "crumble" && Math.abs(cur.restX - prev.restX) <= 70;
        if (isBridge && !cont) {
          if (spanStartIdx >= 0) {
            const p0 = st.planks[spanStartIdx];
            const p1 = st.planks[i - 1];
            const sx0 = p0.restX - p0.w * 0.5;
            const sy0 = -p0.restY;
            const sx1 = p1.restX + p1.w * 0.5;
            const sy1 = -p1.restY;
            const midX = (sx0 + sx1) * 0.5;
            const sagY = Math.max(sy0, sy1) + Math.min(34, (sx1 - sx0) * 0.08);
            drawCtx.strokeStyle = "rgba(26, 34, 46, 0.72)";
            drawCtx.lineWidth = 2;
            drawCtx.beginPath();
            drawCtx.moveTo(sx0 + OBJ_DX * 0.9, sy0 - 44 + OBJ_DY * 0.9);
            drawCtx.quadraticCurveTo(midX + OBJ_DX * 0.9, sagY - 14 + OBJ_DY * 0.9, sx1 + OBJ_DX * 0.9, sy1 - 44 + OBJ_DY * 0.9);
            drawCtx.stroke();
          }
          spanStartIdx = i;
        } else if (!isBridge && spanStartIdx >= 0) {
          const p0 = st.planks[spanStartIdx];
          const p1 = st.planks[i - 1];
          const sx0 = p0.restX - p0.w * 0.5;
          const sy0 = -p0.restY;
          const sx1 = p1.restX + p1.w * 0.5;
          const sy1 = -p1.restY;
          const midX = (sx0 + sx1) * 0.5;
          const sagY = Math.max(sy0, sy1) + Math.min(34, (sx1 - sx0) * 0.08);
          drawCtx.strokeStyle = "rgba(26, 34, 46, 0.72)";
          drawCtx.lineWidth = 2;
          drawCtx.beginPath();
          drawCtx.moveTo(sx0 + OBJ_DX * 0.9, sy0 - 44 + OBJ_DY * 0.9);
          drawCtx.quadraticCurveTo(midX + OBJ_DX * 0.9, sagY - 14 + OBJ_DY * 0.9, sx1 + OBJ_DX * 0.9, sy1 - 44 + OBJ_DY * 0.9);
          drawCtx.stroke();
          spanStartIdx = -1;
        }
      }

      for (let i = 0; i < st.planks.length; i++) {
        const p = st.planks[i];
        if (p.x + p.w < visMinX || p.x - p.w > visMaxX) continue;
        const isCrumble = p.kind === "crumble";
        const jitterX = isCrumble && p.touchedT >= 0 ? Math.sin(st.worldTime * 48 + i) * 1.4 : 0;
        const frontCol = isCrumble ? (p.touchedT >= 0 ? "#8C392B" : "#6E432F") : "#694629";
        const topCol = isCrumble ? (p.touchedT >= 0 ? "#AE523F" : "#8A5941") : "#825A38";
        const sideCol = isCrumble ? "#522119" : "#432B18";
        draw3dBox(p.x + jitterX, p.y, p.w, p.h, p.angle, OBJ_DX * 0.9, OBJ_DY * 0.9, frontCol, topCol, sideCol, "rgba(0,0,0,0.38)", 0.9);

        if (!isCrumble) {
          const prev = i > 0 ? st.planks[i - 1] : null;
          const next = i < st.planks.length - 1 ? st.planks[i + 1] : null;
          if (!prev || prev.kind === "crumble" || Math.abs(p.restX - prev.restX) > 70) {
            draw3dBox(p.restX - p.w * 0.5, p.restY + 22, 7, 46, 0, OBJ_DX * 0.85, OBJ_DY * 0.85, "#424D5C", "#5B687A", "#252D38", "rgba(0,0,0,0.34)", 0.9);
          }
          if (!next || next.kind === "crumble" || Math.abs(next.restX - p.restX) > 70) {
            draw3dBox(p.restX + p.w * 0.5, p.restY + 22, 7, 46, 0, OBJ_DX * 0.85, OBJ_DY * 0.85, "#424D5C", "#5B687A", "#252D38", "rgba(0,0,0,0.34)", 0.9);
          }
        }
      }

      spanStartIdx = -1;
      for (let i = 0; i <= st.planks.length; i++) {
        const cur = i < st.planks.length ? st.planks[i] : null;
        const prev = i > 0 ? st.planks[i - 1] : null;
        const isBridge = cur && cur.kind !== "crumble";
        const cont = isBridge && prev && prev.kind !== "crumble" && Math.abs(cur.restX - prev.restX) <= 70;
        if (isBridge && !cont) {
          if (spanStartIdx >= 0) {
            const p0 = st.planks[spanStartIdx];
            const p1 = st.planks[i - 1];
            const sx0 = p0.restX - p0.w * 0.5;
            const sy0 = -p0.restY;
            const sx1 = p1.restX + p1.w * 0.5;
            const sy1 = -p1.restY;
            const midX = (sx0 + sx1) * 0.5;
            const sagY = Math.max(sy0, sy1) + Math.min(34, (sx1 - sx0) * 0.08);
            drawCtx.strokeStyle = "#2E3847";
            drawCtx.lineWidth = 2.2;
            drawCtx.beginPath();
            drawCtx.moveTo(sx0, sy0 - 44);
            drawCtx.quadraticCurveTo(midX, sagY - 14, sx1, sy1 - 44);
            drawCtx.stroke();
          }
          spanStartIdx = i;
        } else if (!isBridge && spanStartIdx >= 0) {
          const p0 = st.planks[spanStartIdx];
          const p1 = st.planks[i - 1];
          const sx0 = p0.restX - p0.w * 0.5;
          const sy0 = -p0.restY;
          const sx1 = p1.restX + p1.w * 0.5;
          const sy1 = -p1.restY;
          const midX = (sx0 + sx1) * 0.5;
          const sagY = Math.max(sy0, sy1) + Math.min(34, (sx1 - sx0) * 0.08);
          drawCtx.strokeStyle = "#2E3847";
          drawCtx.lineWidth = 2.2;
          drawCtx.beginPath();
          drawCtx.moveTo(sx0, sy0 - 44);
          drawCtx.quadraticCurveTo(midX, sagY - 14, sx1, sy1 - 44);
          drawCtx.stroke();
          spanStartIdx = -1;
        }
      }
    }

    // 9. Rough-Sawn Timber Crates & Explosive Vex TNT Crates
    for (const cr of st.crates) {
      if (cr.broken) continue;
      if (cr.x + cr.w < visMinX || cr.x - cr.w > visMaxX) continue;
      if (cr.kind === "tnt") {
        draw3dBox(cr.x, cr.y, cr.w, cr.h, cr.angle, OBJ_DX * 0.88, OBJ_DY * 0.88, "#991B1B", "#B91C1C", "#5C1010", "rgba(0,0,0,0.42)", 1.1);
        drawCtx.save();
        drawCtx.translate(cr.x, -cr.y);
        drawCtx.rotate(-cr.angle);
        // Dark steel corner frame & caution band
        drawCtx.fillStyle = "#1E2530";
        drawCtx.fillRect(-cr.w * 0.48, -cr.h * 0.24, cr.w * 0.96, cr.h * 0.48);
        drawCtx.fillStyle = "#FACC15";
        drawCtx.fillRect(-cr.w * 0.44, -cr.h * 0.21, cr.w * 0.88, 3);
        drawCtx.fillRect(-cr.w * 0.44, cr.h * 0.14, cr.w * 0.88, 3);
        drawCtx.fillStyle = "#FEF08A";
        drawCtx.font = `800 ${Math.max(9, Math.round(cr.h * 0.30))}px "Space Grotesk", sans-serif`;
        drawCtx.textAlign = "center";
        drawCtx.textBaseline = "middle";
        drawCtx.fillText("TNT", 0, 1);
        // Blinking detonator LED
        if (Math.sin(st.worldTime * 9 + cr.x * 0.1) > -0.2) {
          drawCtx.fillStyle = "#FCA5A5";
          drawCtx.beginPath();
          drawCtx.arc(cr.w * 0.32, -cr.h * 0.34, 2.5, 0, Math.PI * 2);
          drawCtx.fill();
        }
        drawCtx.strokeStyle = "#11161D";
        drawCtx.lineWidth = 2;
        drawCtx.strokeRect(-cr.w * 0.45, -cr.h * 0.45, cr.w * 0.9, cr.h * 0.9);
        drawCtx.restore();
      } else {
        draw3dBox(cr.x, cr.y, cr.w, cr.h, cr.angle, OBJ_DX * 0.88, OBJ_DY * 0.88, "#7B5732", "#946B40", "#52381E", "rgba(0,0,0,0.38)", 1.0);
        drawCtx.save();
        drawCtx.translate(cr.x, -cr.y);
        drawCtx.rotate(-cr.angle);
        drawCtx.strokeStyle = "rgba(32, 20, 10, 0.56)";
        drawCtx.lineWidth = 1.4;
        drawCtx.beginPath();
        drawCtx.moveTo(-cr.w * 0.44, -cr.h * 0.14);
        drawCtx.lineTo(cr.w * 0.44, -cr.h * 0.14);
        drawCtx.moveTo(-cr.w * 0.44, cr.h * 0.14);
        drawCtx.lineTo(cr.w * 0.44, cr.h * 0.14);
        drawCtx.moveTo(-cr.w * 0.34, -cr.h * 0.34);
        drawCtx.lineTo(cr.w * 0.34, cr.h * 0.34);
        drawCtx.stroke();
        drawCtx.strokeStyle = "#2B3440";
        drawCtx.lineWidth = 2;
        drawCtx.strokeRect(-cr.w * 0.44, -cr.h * 0.44, cr.w * 0.88, cr.h * 0.88);
        drawCtx.restore();
      }
    }

    // 9b. Natural Fractured Granite Boulders (Jagged matte facets + pitted rock texture)
    for (const bo of st.boulders) {
      if (bo.y < lvl.waterY - 120) continue;
      if (bo.x + bo.r * 2 < visMinX || bo.x - bo.r * 2 > visMaxX) continue;
      const verts = 13;
      const rockShape = (scaleX = 1) => {
        drawCtx.beginPath();
        for (let k = 0; k < verts; k++) {
          const a = (k / verts) * Math.PI * 2;
          const jag = 0.86 + ((k * 37 + Math.round(bo.r)) % 5) * 0.042;
          const rad = bo.r * jag * scaleX;
          if (k === 0) drawCtx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else drawCtx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        drawCtx.closePath();
      };

      drawCtx.save();
      drawCtx.translate(bo.x + 8, -bo.y - 5.5);
      drawCtx.rotate(-bo.angle);
      drawCtx.fillStyle = "#34312E";
      rockShape();
      drawCtx.fill();
      drawCtx.restore();

      drawCtx.save();
      drawCtx.translate(bo.x, -bo.y);
      drawCtx.rotate(-bo.angle);
      drawCtx.fillStyle = "#69635D";
      rockShape();
      drawCtx.fill();
      drawCtx.clip();

      // Matte upper cleavage facet
      drawCtx.fillStyle = "rgba(182, 174, 165, 0.22)";
      drawCtx.beginPath();
      drawCtx.moveTo(-bo.r * 0.86, -bo.r * 0.30);
      drawCtx.lineTo(-bo.r * 0.08, -bo.r * 0.96);
      drawCtx.lineTo(bo.r * 0.56, -bo.r * 0.40);
      drawCtx.lineTo(-bo.r * 0.05, bo.r * 0.06);
      drawCtx.closePath();
      drawCtx.fill();

      // Shaded lower stone plane
      drawCtx.fillStyle = "rgba(24, 21, 19, 0.38)";
      drawCtx.beginPath();
      drawCtx.moveTo(-bo.r * 0.05, bo.r * 0.06);
      drawCtx.lineTo(bo.r * 0.92, bo.r * 0.18);
      drawCtx.lineTo(bo.r * 0.36, bo.r * 0.92);
      drawCtx.lineTo(-bo.r * 0.48, bo.r * 0.68);
      drawCtx.closePath();
      drawCtx.fill();

      if (tex.rockPat) {
        drawCtx.fillStyle = tex.rockPat;
        drawCtx.fillRect(-bo.r * 1.1, -bo.r * 1.1, bo.r * 2.2, bo.r * 2.2);
      }

      drawCtx.strokeStyle = "rgba(0,0,0,0.34)";
      drawCtx.lineWidth = 1.2;
      drawCtx.beginPath();
      drawCtx.moveTo(-bo.r * 0.52, -bo.r * 0.16);
      drawCtx.lineTo(-bo.r * 0.05, bo.r * 0.06);
      drawCtx.lineTo(bo.r * 0.42, -bo.r * 0.28);
      drawCtx.stroke();
      drawCtx.restore();
    }

    // 9c. Forged Matte Iron Spike Barricades
    for (const sp of st.spikes) {
      if (sp.x + sp.w < visMinX || sp.x - sp.w > visMaxX) continue;
      draw3dBox(sp.x, sp.y - sp.h * 0.34, sp.w, sp.h * 0.34, sp.angle, OBJ_DX * 0.75, OBJ_DY * 0.75, "#282F3B", "#3E4859", "#171C24", "rgba(0,0,0,0.38)", 0.9);

      drawCtx.save();
      drawCtx.translate(sp.x, -sp.y);
      drawCtx.rotate(-sp.angle);
      const count = Math.max(3, Math.floor(sp.w / 14));
      const stepW = sp.w / count;
      const bOffX = OBJ_DX * 0.48;
      const bOffY = OBJ_DY * 0.48;
      for (let i = 0; i < count; i++) {
        const x0 = -sp.w * 0.5 + i * stepW + bOffX;
        drawCtx.fillStyle = "#3B4454";
        drawCtx.beginPath();
        drawCtx.moveTo(x0, sp.h * 0.20 + bOffY);
        drawCtx.lineTo(x0 + stepW * 0.5, -sp.h * 0.50 + bOffY);
        drawCtx.lineTo(x0 + stepW, sp.h * 0.20 + bOffY);
        drawCtx.closePath();
        drawCtx.fill();
      }
      for (let i = 0; i < count; i++) {
        const x0 = -sp.w * 0.5 + i * stepW;
        drawCtx.fillStyle = "#7D8A99";
        drawCtx.beginPath();
        drawCtx.moveTo(x0, sp.h * 0.24);
        drawCtx.lineTo(x0 + stepW * 0.5, -sp.h * 0.52);
        drawCtx.lineTo(x0 + stepW * 0.5, sp.h * 0.24);
        drawCtx.closePath();
        drawCtx.fill();

        drawCtx.fillStyle = "#2E3746";
        drawCtx.beginPath();
        drawCtx.moveTo(x0 + stepW * 0.5, -sp.h * 0.52);
        drawCtx.lineTo(x0 + stepW, sp.h * 0.24);
        drawCtx.lineTo(x0 + stepW * 0.5, sp.h * 0.24);
        drawCtx.closePath();
        drawCtx.fill();

        drawCtx.fillStyle = "#7F1D1D";
        drawCtx.beginPath();
        drawCtx.moveTo(x0 + stepW * 0.34, -sp.h * 0.22);
        drawCtx.lineTo(x0 + stepW * 0.5, -sp.h * 0.52);
        drawCtx.lineTo(x0 + stepW * 0.66, -sp.h * 0.22);
        drawCtx.closePath();
        drawCtx.fill();
      }
      drawCtx.restore();
    }

    // 9d. Vex Industrial Buzzsaws (Steel Sweeper Arm + Dual Serrated Circular Saw Disks)
    const drawSawDisk = (sx, sy, rad, spinAng) => {
      // Back 3D disk thickness
      drawCtx.save();
      drawCtx.translate(sx + 5, -sy - 3.5);
      drawCtx.fillStyle = "#1E2530";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, rad * 0.88, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.restore();

      drawCtx.save();
      drawCtx.translate(sx, -sy);
      drawCtx.rotate(spinAng);
      const teeth = 14;
      drawCtx.fillStyle = "#94A3B8";
      drawCtx.beginPath();
      for (let t = 0; t < teeth; t++) {
        const a0 = (t / teeth) * Math.PI * 2;
        const a1 = ((t + 0.55) / teeth) * Math.PI * 2;
        const rIn = rad * 0.72;
        const rOut = rad * 1.05;
        if (t === 0) drawCtx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        else drawCtx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        drawCtx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      }
      drawCtx.closePath();
      drawCtx.fill();
      drawCtx.strokeStyle = "#1F2937";
      drawCtx.lineWidth = 1.0;
      drawCtx.stroke();

      // Recessed inner blade disc & hazard crimson core
      drawCtx.fillStyle = "#334155";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, rad * 0.52, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#991B1B";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, rad * 0.28, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#F87171";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, rad * 0.12, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.restore();
    };

    for (const sp of st.spinners) {
      if (sp.x + sp.len + 24 < visMinX || sp.x - sp.len - 24 > visMaxX) continue;
      // Central steel sweeper beam
      draw3dBox(sp.x, sp.y, sp.len * 0.86, sp.thickness * 0.78, sp.angle, OBJ_DX * 0.72, OBJ_DY * 0.72, "#374151", "#4B5563", "#1F2937", "rgba(0,0,0,0.38)", 0.9);
      drawWorldRect(sp.x, sp.y, sp.len * 0.62, sp.thickness * 0.34, sp.angle, "#B45309", null);

      // Dual circular sawblades at arm ends
      const sawR = Math.max(13, sp.thickness * 0.92);
      const armReach = sp.len * 0.42;
      const caSp = Math.cos(sp.angle);
      const saSp = Math.sin(sp.angle);
      const bladeSpin = st.worldTime * 14 * (sp.speed >= 0 ? 1 : -1);
      drawSawDisk(sp.x - armReach * caSp, sp.y - armReach * saSp, sawR, bladeSpin);
      drawSawDisk(sp.x + armReach * caSp, sp.y + armReach * saSp, sawR, bladeSpin + 0.4);

      // Center axle mount
      drawCtx.fillStyle = "#191E26";
      drawCtx.beginPath();
      drawCtx.arc(sp.x + 4.5, -sp.y - 3, 10.5, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#475569";
      drawCtx.beginPath();
      drawCtx.arc(sp.x, -sp.y, 10, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#991B1B";
      drawCtx.beginPath();
      drawCtx.arc(sp.x, -sp.y, 4.5, 0, Math.PI * 2);
      drawCtx.fill();
    }

    // 10. Ground Contact Shadow beneath Vehicle
    if (st.phase !== "crashed" && ter.length >= 2) {
      const tHit = sampleTerrainAtX(ter, car.x);
      let shadowY = tHit.y;
      let shadowAng = Math.atan2(tHit.nx, tHit.ny);
      for (const p of st.platforms) {
        if (Math.abs(car.x - p.x) <= p.w * 0.52) {
          const py = p.y + p.h * 0.5 + (car.x - p.x) * Math.tan(p.angle);
          if (py <= car.y + 6 && py > shadowY) {
            shadowY = py;
            shadowAng = -p.angle;
          }
        }
      }
      for (const s of st.seesaws) {
        if (Math.abs(car.x - s.pivotX) <= s.halfLen) {
          const sy = s.pivotY + s.thickness * 0.5 + (car.x - s.pivotX) * Math.tan(s.angle);
          if (sy <= car.y + 6 && sy > shadowY) {
            shadowY = sy;
            shadowAng = -s.angle;
          }
        }
      }
      for (const pl of st.planks) {
        if (Math.abs(car.x - pl.x) <= pl.w * 0.55) {
          const ply = pl.y + pl.h * 0.5;
          if (ply <= car.y + 6 && ply > shadowY) {
            shadowY = ply;
            shadowAng = -pl.angle;
          }
        }
      }
      const heightAbove = Math.max(0, car.y - (shadowY + vSpec.wheelR));
      if (heightAbove < 280 && shadowY > lvl.waterY - 12) {
        const sFactor = clamp(1 - heightAbove / 290, 0.25, 1);
        drawCtx.save();
        drawCtx.translate(car.x + 6, -shadowY - 1.5);
        drawCtx.rotate(shadowAng);
        drawCtx.fillStyle = "rgba(6, 10, 18, 0.38)";
        drawCtx.globalAlpha = 0.88 * sFactor;
        drawCtx.beginPath();
        drawCtx.ellipse(0, 0, vSpec.chassisW * 0.60 * sFactor, 7.5 * sFactor, 0, 0, Math.PI * 2);
        drawCtx.fill();
        drawCtx.restore();
        drawCtx.globalAlpha = 1;
      }
    }

    // 11. Rugged Off-Road 3D Vehicle (Knobby tires, matte weathered panels, mud wear, rollcage)
    const drawWheel3d = (wx, wy, r, spin, isFar) => {
      if (isFar) {
        drawCtx.save();
        drawCtx.translate(wx, -wy);
        drawCtx.fillStyle = "#101114";
        drawCtx.beginPath();
        drawCtx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
        drawCtx.fill();
        drawCtx.restore();
        return;
      }

      // Extruded tire barrel depth
      drawCtx.save();
      drawCtx.translate(wx + 6.5, -wy - 4);
      drawCtx.fillStyle = "#101114";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 1.02, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.restore();

      drawCtx.save();
      drawCtx.translate(wx, -wy);
      drawCtx.rotate(spin);

      // Protruding knobby off-road tread lugs
      drawCtx.fillStyle = "#141518";
      const lugCount = 12;
      for (let k = 0; k < lugCount; k++) {
        const a = (k / lugCount) * Math.PI * 2;
        const lugW = Math.max(3, r * 0.25);
        drawCtx.save();
        drawCtx.rotate(a);
        drawCtx.fillRect(r * 0.86, -lugW * 0.5, r * 0.22, lugW);
        drawCtx.restore();
      }

      // Matte dusty rubber tire carcass (no glossy radial dome)
      drawCtx.fillStyle = "#1C1D20";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      drawCtx.fill();

      // Dust/mud ring on tire sidewall
      drawCtx.strokeStyle = "rgba(128, 112, 92, 0.24)";
      drawCtx.lineWidth = Math.max(2, r * 0.14);
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      drawCtx.stroke();

      // Matte steel brake disc
      drawCtx.fillStyle = "#4B5563";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      drawCtx.fill();

      // Matte beadlock wheel rim & dark steel spokes
      drawCtx.strokeStyle = vTones.accentDark || vSpec.accentColor;
      drawCtx.lineWidth = Math.max(2.4, r * 0.13);
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
      drawCtx.stroke();

      drawCtx.strokeStyle = "#8C96A5";
      drawCtx.lineWidth = Math.max(1.8, r * 0.09);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        drawCtx.beginPath();
        drawCtx.moveTo(0, 0);
        drawCtx.lineTo(Math.cos(a) * (r * 0.42), Math.sin(a) * (r * 0.42));
        drawCtx.stroke();
      }

      drawCtx.fillStyle = "#1B2028";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 0.20, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.fillStyle = "#7D8896";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.restore();
    };

    if (st.phase === "crashed") {
      for (const sp of st.shatterParts) {
        if (sp.isHelmet) {
          drawCtx.save();
          drawCtx.translate(sp.x, -sp.y);
          drawCtx.rotate(-sp.angle);
          drawCtx.fillStyle = sp.color || "#F8FAFC";
          drawCtx.beginPath();
          drawCtx.arc(0, 0, sp.r || 9.5, 0, Math.PI * 2);
          drawCtx.fill();
          drawCtx.strokeStyle = "rgba(0,0,0,0.45)";
          drawCtx.lineWidth = 1.2;
          drawCtx.stroke();
          // Visor slit
          drawCtx.fillStyle = "#0F172A";
          drawCtx.fillRect(1, -4, 8, 5);
          drawCtx.fillStyle = sp.visorColor || vSpec.bodyColor;
          drawCtx.fillRect(2.5, -3, 5.5, 2.2);
          drawCtx.restore();
        } else if (sp.r) {
          drawWheel3d(sp.x, sp.y, sp.r, sp.angle, false);
        } else {
          draw3dBox(sp.x, sp.y, sp.w, sp.h, sp.angle, 9, -6, sp.color, shadeHex(sp.color, 0.08), shadeHex(sp.color, -0.38), "rgba(0,0,0,0.36)", 0.9);
        }
      }
    } else {
      const ca = Math.cos(car.angle);
      const sa = Math.sin(car.angle);
      const halfWB = vSpec.wheelBase * 0.5;
      const mountY = -vSpec.chassisH * 0.35;
      const downX = sa;
      const downY = -ca;

      const rearHubX = car.x + (-halfWB) * ca - mountY * sa;
      const rearHubY = car.y + (-halfWB) * sa + mountY * ca;
      const frontHubX = car.x + halfWB * ca - mountY * sa;
      const frontHubY = car.y + halfWB * sa + mountY * ca;

      const rearExt = Math.max(2, vSpec.restLen - car.rearComp);
      const frontExt = Math.max(2, vSpec.restLen - car.frontComp);

      const rwX = rearHubX + downX * rearExt;
      const rwY = rearHubY + downY * rearExt;
      const fwX = frontHubX + downX * frontExt;
      const fwY = frontHubY + downY * frontExt;

      // Subtle 3D tire thickness offset behind motorcycle wheels
      const VX = 6.5;
      const VY = -4.2;
      drawWheel3d(rwX + VX, rwY - VY, vSpec.wheelR, car.rearSpin, true);
      drawWheel3d(fwX + VX, fwY - VY, vSpec.wheelR, car.frontSpin, true);

      // Motorcycle frame world mounts for swingarm & USD forks
      const pivotWorldX = car.x - 10 * ca - (-2) * sa;
      const pivotWorldY = car.y - 10 * sa + (-2) * ca;
      const crownWorldX = car.x + 17 * ca - 10 * sa;
      const crownWorldY = car.y + 17 * sa + 10 * ca;
      const shockTopX = car.x - 14 * ca - 6 * sa;
      const shockTopY = car.y - 14 * sa + 6 * ca;

      // Rear steel swingarm & monoshock spring
      drawCtx.strokeStyle = "#475569";
      drawCtx.lineWidth = 4.5;
      drawCtx.lineCap = "round";
      drawCtx.beginPath();
      drawCtx.moveTo(pivotWorldX, -pivotWorldY);
      drawCtx.lineTo(rwX, -rwY);
      drawCtx.stroke();

      drawCtx.strokeStyle = vTones.accentLit || vSpec.accentColor;
      drawCtx.lineWidth = 2.4;
      drawCtx.beginPath();
      drawCtx.moveTo(shockTopX, -shockTopY);
      drawCtx.lineTo((pivotWorldX + rwX) * 0.5, -((pivotWorldY + rwY) * 0.5));
      drawCtx.stroke();

      // USD inverted front fork tubes (anodized gold/accent upper + chrome stanchion)
      drawCtx.strokeStyle = "#CBD5E1";
      drawCtx.lineWidth = 3.2;
      drawCtx.beginPath();
      drawCtx.moveTo((crownWorldX + fwX) * 0.5, -((crownWorldY + fwY) * 0.5));
      drawCtx.lineTo(fwX, -fwY);
      drawCtx.stroke();

      drawCtx.strokeStyle = vTones.accentLit || vSpec.accentColor;
      drawCtx.lineWidth = 4.4;
      drawCtx.beginPath();
      drawCtx.moveTo(crownWorldX, -crownWorldY);
      drawCtx.lineTo((crownWorldX + fwX) * 0.54, -((crownWorldY + fwY) * 0.54));
      drawCtx.stroke();

      // Near knobby moto wheels
      drawWheel3d(rwX, rwY, vSpec.wheelR, car.rearSpin, false);
      drawWheel3d(fwX, fwY, vSpec.wheelR, car.frontSpin, false);

      // 3D Matte Dirtbike Chassis & Animated Vex Rider
      drawCtx.save();
      drawCtx.translate(car.x, -car.y);
      drawCtx.rotate(-car.angle);

      // Subtle LED headlight cone
      const beamGrad = drawCtx.createLinearGradient(22, -10, 140, 6);
      beamGrad.addColorStop(0, car.nitroTimer > 0 ? "rgba(56, 189, 248, 0.34)" : "rgba(254, 243, 199, 0.24)");
      beamGrad.addColorStop(1, "rgba(254, 243, 199, 0)");
      drawCtx.fillStyle = beamGrad;
      drawCtx.beginPath();
      drawCtx.moveTo(22, -10);
      drawCtx.lineTo(140, -24);
      drawCtx.lineTo(140, 22);
      drawCtx.lineTo(22, -2);
      drawCtx.closePath();
      drawCtx.fill();

      // Nitro exhaust afterburner flame
      if (car.nitroTimer > 0) {
        const flLen = 18 + Math.sin(st.worldTime * 48) * 6;
        drawCtx.fillStyle = "#38BDF8";
        drawCtx.beginPath();
        drawCtx.moveTo(-34, -4);
        drawCtx.lineTo(-34 - flLen, -1);
        drawCtx.lineTo(-34, 3);
        drawCtx.closePath();
        drawCtx.fill();
        drawCtx.fillStyle = "#FACC15";
        drawCtx.beginPath();
        drawCtx.moveTo(-34, -2.5);
        drawCtx.lineTo(-34 - flLen * 0.55, -0.5);
        drawCtx.lineTo(-34, 1.5);
        drawCtx.closePath();
        drawCtx.fill();
      }

      // Chrome muffler pipe & dark engine crankcase
      drawCtx.fillStyle = "#1E2530";
      drawCtx.fillRect(-13, -4, 22, 13);
      drawCtx.fillStyle = "#64748B";
      drawCtx.fillRect(-8, 1, 12, 7);
      drawCtx.strokeStyle = "#94A3B8";
      drawCtx.lineWidth = 3.2;
      drawCtx.lineCap = "round";
      drawCtx.beginPath();
      drawCtx.moveTo(-4, 5);
      drawCtx.lineTo(-22, 2);
      drawCtx.lineTo(-34, -2);
      drawCtx.stroke();
      drawCtx.fillStyle = "#334155";
      drawCtx.fillRect(-35, -5, 11, 6);

      // Steel trellis frame tubes
      drawCtx.strokeStyle = "#334155";
      drawCtx.lineWidth = 3.0;
      drawCtx.beginPath();
      drawCtx.moveTo(-14, 1);
      drawCtx.lineTo(14, -9);
      drawCtx.lineTo(8, 5);
      drawCtx.closePath();
      drawCtx.stroke();

      // Rear fender & tail plastics (extruded matte color)
      drawCtx.fillStyle = vTones.bodyTop;
      drawCtx.beginPath();
      drawCtx.moveTo(-32, -8);
      drawCtx.lineTo(-10, -10);
      drawCtx.lineTo(-14, -4);
      drawCtx.lineTo(-30, -3);
      drawCtx.closePath();
      drawCtx.fill();

      // Sculpted matte fuel tank & front shroud
      drawCtx.fillStyle = vSpec.bodyColor;
      drawCtx.beginPath();
      drawCtx.moveTo(-12, -9);
      drawCtx.lineTo(6, -15);
      drawCtx.lineTo(20, -10);
      drawCtx.lineTo(14, 1);
      drawCtx.lineTo(-6, 1);
      drawCtx.closePath();
      drawCtx.fill();
      if (tex.grainPat) {
        drawCtx.fillStyle = tex.grainPat;
        drawCtx.fill();
      }
      drawCtx.strokeStyle = "rgba(0,0,0,0.42)";
      drawCtx.lineWidth = 1.0;
      drawCtx.stroke();

      // Racing tank stripe & number plate
      drawCtx.fillStyle = vSpec.accentColor;
      drawCtx.beginPath();
      drawCtx.moveTo(4, -12);
      drawCtx.lineTo(17, -9);
      drawCtx.lineTo(12, -4);
      drawCtx.lineTo(2, -6);
      drawCtx.closePath();
      drawCtx.fill();

      // Gripper saddle seat
      drawCtx.fillStyle = vSpec.cabColor;
      drawCtx.beginPath();
      drawCtx.moveTo(-21, -9);
      drawCtx.lineTo(-2, -9);
      drawCtx.lineTo(4, -13);
      drawCtx.lineTo(-19, -12);
      drawCtx.closePath();
      drawCtx.fill();

      // Front mudguard & handlebar
      drawCtx.fillStyle = vSpec.bodyColor;
      drawCtx.beginPath();
      drawCtx.moveTo(18, -7);
      drawCtx.lineTo(31, -4);
      drawCtx.lineTo(29, 0);
      drawCtx.lineTo(17, -2);
      drawCtx.closePath();
      drawCtx.fill();

      drawCtx.fillStyle = "#F8FAFC";
      drawCtx.fillRect(18, -15, 5, 7);
      drawCtx.fillStyle = "#FEF08A";
      drawCtx.fillRect(21.5, -13, 2.5, 4);

      drawCtx.strokeStyle = "#CBD5E1";
      drawCtx.lineWidth = 2.6;
      drawCtx.beginPath();
      drawCtx.moveTo(17, -11);
      drawCtx.lineTo(13, -18);
      drawCtx.lineTo(9, -18);
      drawCtx.stroke();

      // Animated Helmeted Vex Rider (posture shifts smoothly with leanBack / leanFwd)
      const lean = clamp(car.leanVisual || 0, -1, 1);
      const hipX = -9 + lean * 3.5;
      const hipY = -12 + Math.abs(lean) * 1.5;
      const pegX = -5;
      const pegY = 5;
      const kneeX = hipX + 10 + lean * 2;
      const kneeY = hipY + 7;
      const shX = hipX + 5 + lean * 7.5;
      const shY = hipY - 12 + Math.abs(lean) * 2;
      const gripX = 11;
      const gripY = -18;
      const elbowX = (shX + gripX) * 0.5 - 2;
      const elbowY = (shY + gripY) * 0.5 + 3.5;
      const headX = shX + 1.5 + lean * 2.5;
      const headY = shY - 8.5;

      // Trailing rider cloth scarf
      const scarfFlap = Math.sin(st.worldTime * 18) * 3 + clamp(car.vx * 0.02, -4, 8);
      drawCtx.strokeStyle = vSpec.visorColor || vSpec.bodyColor;
      drawCtx.lineWidth = 3.2;
      drawCtx.lineCap = "round";
      drawCtx.beginPath();
      drawCtx.moveTo(shX - 1, shY - 1);
      drawCtx.quadraticCurveTo(shX - 10, shY - 2 - scarfFlap * 0.4, shX - 19 - scarfFlap * 0.5, shY + 2 - scarfFlap);
      drawCtx.stroke();

      // Leg & motocross boot on footpeg
      drawCtx.strokeStyle = "#1E293B";
      drawCtx.lineWidth = 5.4;
      drawCtx.lineJoin = "round";
      drawCtx.beginPath();
      drawCtx.moveTo(hipX, hipY);
      drawCtx.lineTo(kneeX, kneeY);
      drawCtx.lineTo(pegX, pegY);
      drawCtx.stroke();
      drawCtx.fillStyle = "#0F172A";
      drawCtx.fillRect(pegX - 3, pegY - 1.5, 9, 4.5);

      // Rider armored torso
      drawCtx.strokeStyle = "#111827";
      drawCtx.lineWidth = 7.2;
      drawCtx.beginPath();
      drawCtx.moveTo(hipX, hipY);
      drawCtx.lineTo(shX, shY);
      drawCtx.stroke();
      drawCtx.strokeStyle = vSpec.bodyColor;
      drawCtx.lineWidth = 3.2;
      drawCtx.beginPath();
      drawCtx.moveTo(hipX + 1.5, hipY - 2);
      drawCtx.lineTo(shX + 1.5, shY + 1);
      drawCtx.stroke();

      // Rider arm gripping handlebars
      drawCtx.strokeStyle = "#1E293B";
      drawCtx.lineWidth = 4.4;
      drawCtx.beginPath();
      drawCtx.moveTo(shX, shY + 1);
      drawCtx.lineTo(elbowX, elbowY);
      drawCtx.lineTo(gripX, gripY);
      drawCtx.stroke();
      drawCtx.fillStyle = "#0F172A";
      drawCtx.beginPath();
      drawCtx.arc(gripX, gripY, 2.8, 0, Math.PI * 2);
      drawCtx.fill();

      // Full-face matte motocross helmet + peak visor + tinted goggles
      drawCtx.save();
      drawCtx.translate(headX, headY);
      drawCtx.rotate(lean * 0.16);
      drawCtx.fillStyle = vSpec.helmetColor || "#F8FAFC";
      drawCtx.beginPath();
      drawCtx.arc(0, 0, 8.2, 0, Math.PI * 2);
      drawCtx.fill();
      drawCtx.strokeStyle = "rgba(0,0,0,0.45)";
      drawCtx.lineWidth = 1.0;
      drawCtx.stroke();

      // Helmet chin guard & visor peak
      drawCtx.fillStyle = "#1E293B";
      drawCtx.beginPath();
      drawCtx.moveTo(1, -2.5);
      drawCtx.lineTo(8.5, -1.5);
      drawCtx.lineTo(7.2, 3.8);
      drawCtx.lineTo(0.5, 3.2);
      drawCtx.closePath();
      drawCtx.fill();

      drawCtx.fillStyle = vSpec.visorColor || vSpec.bodyColor;
      drawCtx.fillRect(1.5, -2.2, 6.2, 2.5);

      drawCtx.fillStyle = vSpec.bodyColor;
      drawCtx.beginPath();
      drawCtx.moveTo(0, -7.2);
      drawCtx.lineTo(10.5, -5.2);
      drawCtx.lineTo(10.0, -3.5);
      drawCtx.lineTo(0, -5.2);
      drawCtx.closePath();
      drawCtx.fill();
      drawCtx.restore();

      drawCtx.restore();
    }

    // 12. Dust, Sparks, Confetti & Floating Flip/Checkpoint Callouts
    for (const p of st.particles) {
      drawCtx.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * 0.85;
      drawCtx.fillStyle = p.color;
      drawCtx.beginPath();
      drawCtx.arc(p.x, -p.y, p.size, 0, Math.PI * 2);
      drawCtx.fill();
    }
    drawCtx.globalAlpha = 1;
    for (const c of st.confetti) {
      drawCtx.save();
      drawCtx.translate(c.x, -c.y);
      drawCtx.rotate(c.rot);
      drawCtx.fillStyle = c.color;
      drawCtx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      drawCtx.restore();
    }
    for (const pop of st.popups || []) {
      const alpha = clamp(pop.life / (pop.maxLife * 0.45), 0, 1);
      drawCtx.save();
      drawCtx.globalAlpha = alpha;
      drawCtx.font = `800 15px "Space Grotesk", sans-serif`;
      drawCtx.textAlign = "center";
      drawCtx.textBaseline = "middle";
      drawCtx.lineWidth = 3.5;
      drawCtx.strokeStyle = "rgba(9, 13, 22, 0.85)";
      drawCtx.strokeText(pop.text, pop.x, -pop.y);
      drawCtx.fillStyle = pop.color || "#38BDF8";
      drawCtx.fillText(pop.text, pop.x, -pop.y);
      drawCtx.restore();
    }

    drawCtx.restore();
  }

  function pushCreatorUndo() {
    creatorUndoStack.push(JSON.stringify(creatorDraft));
    if (creatorUndoStack.length > 35) creatorUndoStack.shift();
  }

  function undoCreator() {
    if (creatorUndoStack.length === 0) return;
    try {
      creatorDraft = JSON.parse(creatorUndoStack.pop());
      saveCreatorDraft(creatorDraft);
      creatorSelected = null;
      syncOverlayUi();
    } catch {}
  }

  function snapVal(v) {
    return creatorSnap ? Math.round(v / 20) * 20 : Math.round(v);
  }

  function getSelectedItem() {
    if (!creatorSelected) return null;
    const { kind, idx } = creatorSelected;
    if (kind === "terrain") return creatorDraft.terrain[idx] || null;
    if (kind === "checkpoint") return (creatorDraft.checkpoints || [])[idx] || null;
    if (kind === "bridge") return creatorDraft.bridges[idx] || null;
    if (kind === "seesaw") return creatorDraft.seesaws[idx] || null;
    if (kind === "platform") return creatorDraft.platforms[idx] || null;
    if (kind === "crate") return creatorDraft.crates[idx] || null;
    if (kind === "boulder") return creatorDraft.boulders[idx] || null;
    if (kind === "spikes") return creatorDraft.spikes[idx] || null;
    if (kind === "spinner") return creatorDraft.spinners[idx] || null;
    return null;
  }

  function deleteSelectedCreatorItem() {
    if (!creatorSelected) return false;
    const { kind, idx } = creatorSelected;
    if (kind === "start" || kind === "finish") return false;
    if (kind === "terrain" && creatorDraft.terrain.length <= 2) return false;
    pushCreatorUndo();
    if (kind === "terrain") creatorDraft.terrain.splice(idx, 1);
    else if (kind === "checkpoint" && Array.isArray(creatorDraft.checkpoints)) creatorDraft.checkpoints.splice(idx, 1);
    else if (kind === "bridge") creatorDraft.bridges.splice(idx, 1);
    else if (kind === "seesaw") creatorDraft.seesaws.splice(idx, 1);
    else if (kind === "platform") creatorDraft.platforms.splice(idx, 1);
    else if (kind === "crate") creatorDraft.crates.splice(idx, 1);
    else if (kind === "boulder") creatorDraft.boulders.splice(idx, 1);
    else if (kind === "spikes") creatorDraft.spikes.splice(idx, 1);
    else if (kind === "spinner") creatorDraft.spinners.splice(idx, 1);
    creatorSelected = null;
    saveCreatorDraft(creatorDraft);
    return true;
  }

  async function refreshUploadedBrowser() {
    uploadedLoading = true;
    uploadedError = "";
    syncOverlayUi();
    try {
      uploadedList = await fetchUploadedLevels({ sort: uploadedSort, q: uploadedQuery });
    } catch {
      uploadedError = "Could not load community levels.";
    } finally {
      uploadedLoading = false;
      if (overlayView === "uploaded") syncOverlayUi();
    }
  }

  function openOverlay(viewName) {
    overlayView = viewName;
    audio.updateEngine(false, 0, false);
    if (viewName === "uploaded") {
      refreshUploadedBrowser();
      return;
    }
    syncOverlayUi();
  }

  function clearAllInputs() {
    input.gas = false;
    input.brake = false;
    input.leanBack = false;
    input.leanFwd = false;
    keyFlags.gas.clear();
    keyFlags.brake.clear();
    keyFlags.leanBack.clear();
    keyFlags.leanFwd.clear();
  }

  function startTestDrive() {
    const compiled = compileDraftToLevel(creatorDraft);
    playContext = { mode: "test", uploadedId: null, uploadedMeta: null };
    overlayView = "none";
    clearAllInputs();
    simState = cloneLevelRuntime(compiled);
    renderShell();
  }

  function loadUploadedLevel(lvlRecord, skipCount = false) {
    const playable = normalizePlayableLevel(lvlRecord);
    playContext = {
      mode: "uploaded",
      uploadedId: lvlRecord.id || playable.id,
      uploadedMeta: lvlRecord
    };
    overlayView = "none";
    clearAllInputs();
    simState = cloneLevelRuntime(playable);
    if (!skipCount && lvlRecord.id) {
      recordPlayDcLevel(lvlRecord.id);
      lvlRecord.plays = (Number(lvlRecord.plays) || 0) + 1;
    }
    renderShell();
  }

  function renderModalTabsHtml(activeTab) {
    return `
      <div class="dc-modal-tabs" role="tablist">
        <button type="button" class="dc-tab-btn ${activeTab === "levels" ? "active" : ""}" data-dc-tab="levels">Campaign (${LEVELS.length})</button>
        <button type="button" class="dc-tab-btn ${activeTab === "uploaded" ? "active" : ""}" data-dc-tab="uploaded">Uploaded Levels</button>
        <button type="button" class="dc-tab-btn ${activeTab === "creator" ? "active" : ""}" data-dc-tab="creator">Level Creator</button>
      </div>`;
  }

  function wireModalTabs(modalWrap) {
    modalWrap.querySelectorAll("[data-dc-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextTab = btn.dataset.dcTab;
        if (nextTab === "levels" || nextTab === "uploaded" || nextTab === "creator") {
          openOverlay(nextTab);
        }
      });
    });
  }

  function renderCreatorCanvas(cCanvas) {
    if (!cCanvas) return;
    const rect = cCanvas.getBoundingClientRect();
    const cw = Math.max(260, Math.round(rect.width || cCanvas.clientWidth || 720));
    const ch = Math.max(200, Math.round(rect.height || cCanvas.clientHeight || 420));
    const cDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cCanvas.width !== Math.round(cw * cDpr) || cCanvas.height !== Math.round(ch * cDpr)) {
      cCanvas.width = Math.round(cw * cDpr);
      cCanvas.height = Math.round(ch * cDpr);
    }
    const cCtx = cCanvas.getContext("2d");
    if (!cCtx) return;

    const previewLvl = compileDraftToLevel(creatorDraft);
    const previewSt = cloneLevelRuntime(previewLvl);
    previewSt.camX = creatorCamX;
    previewSt.camY = creatorCamY;
    previewSt.camZoom = creatorCamZoom;
    renderScene(previewSt, cCtx, cw, ch, cDpr, true);

    // Draw editor grid & gizmos over the live scene
    cCtx.save();
    cCtx.setTransform(cDpr, 0, 0, cDpr, 0, 0);
    cCtx.translate(cw * 0.5, ch * 0.56);
    cCtx.scale(creatorCamZoom, creatorCamZoom);
    cCtx.translate(-creatorCamX, creatorCamY);

    const halfW = cw / (2 * creatorCamZoom) + 120;
    const halfH = ch / (2 * creatorCamZoom) + 120;
    const xMin = Math.floor((creatorCamX - halfW) / 100) * 100;
    const xMax = Math.ceil((creatorCamX + halfW) / 100) * 100;
    const yMin = Math.floor((creatorCamY - halfH) / 100) * 100;
    const yMax = Math.ceil((creatorCamY + halfH) / 100) * 100;

    cCtx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    cCtx.lineWidth = 1 / creatorCamZoom;
    cCtx.beginPath();
    for (let gx = xMin; gx <= xMax; gx += 100) {
      cCtx.moveTo(gx, -yMax);
      cCtx.lineTo(gx, -yMin);
    }
    for (let gy = yMin; gy <= yMax; gy += 100) {
      cCtx.moveTo(xMin, -gy);
      cCtx.lineTo(xMax, -gy);
    }
    cCtx.stroke();

    // Moving platform travel path preview
    for (const p of creatorDraft.platforms || []) {
      if (p.kind !== "moving") continue;
      const ax = p.moveAmpX || 0;
      const ay = p.moveAmpY || 0;
      cCtx.save();
      cCtx.strokeStyle = "#38BDF8";
      cCtx.lineWidth = 2 / creatorCamZoom;
      cCtx.setLineDash([7 / creatorCamZoom, 5 / creatorCamZoom]);
      cCtx.beginPath();
      cCtx.moveTo(p.x - ax, -(p.y - ay));
      cCtx.lineTo(p.x + ax, -(p.y + ay));
      cCtx.stroke();
      cCtx.restore();
    }

    // Terrain vertices
    const ter = creatorDraft.terrain || [];
    for (let i = 0; i < ter.length; i++) {
      const pt = ter[i];
      const isSel = creatorSelected?.kind === "terrain" && creatorSelected.idx === i;
      cCtx.fillStyle = isSel ? "#F97316" : "#FFFFFF";
      cCtx.strokeStyle = "#0F172A";
      cCtx.lineWidth = 2.5 / creatorCamZoom;
      cCtx.beginPath();
      cCtx.arc(pt.x, -pt.y, (isSel ? 8 : 6) / creatorCamZoom, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.stroke();
    }

    // Bridge span handles
    for (let i = 0; i < (creatorDraft.bridges || []).length; i++) {
      const br = creatorDraft.bridges[i];
      const cx = (br.xStart + br.xEnd) * 0.5;
      const cy = (br.y + (br.yEnd ?? br.y)) * 0.5;
      const isSel = creatorSelected?.kind === "bridge" && creatorSelected.idx === i;
      cCtx.fillStyle = isSel ? "#F97316" : (br.kind === "crumble" ? "#FB7185" : "#F59E0B");
      cCtx.strokeStyle = "#0F172A";
      cCtx.lineWidth = 2 / creatorCamZoom;
      cCtx.beginPath();
      cCtx.arc(cx, -cy, 8 / creatorCamZoom, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.stroke();
    }

    // Start handle
    {
      const isSel = creatorSelected?.kind === "start";
      cCtx.strokeStyle = isSel ? "#F97316" : "#22C55E";
      cCtx.lineWidth = 2.5 / creatorCamZoom;
      cCtx.beginPath();
      cCtx.arc(creatorDraft.startX, -creatorDraft.startY, 16 / creatorCamZoom, 0, Math.PI * 2);
      cCtx.stroke();
    }

    // Checkpoint handles
    for (let i = 0; i < (creatorDraft.checkpoints || []).length; i++) {
      const cp = creatorDraft.checkpoints[i];
      const isSel = creatorSelected?.kind === "checkpoint" && creatorSelected.idx === i;
      cCtx.strokeStyle = isSel ? "#F97316" : "#4ADE80";
      cCtx.lineWidth = 2.5 / creatorCamZoom;
      cCtx.beginPath();
      cCtx.arc(cp.x, -(cp.y + 42), 14 / creatorCamZoom, 0, Math.PI * 2);
      cCtx.stroke();
    }

    // Selected object highlight ring
    if (creatorSelected && creatorSelected.kind !== "terrain" && creatorSelected.kind !== "start") {
      let hx = 0;
      let hy = 0;
      let hr = 38;
      if (creatorSelected.kind === "finish") {
        hx = creatorDraft.finishX;
        hy = creatorDraft.finishY + 45;
        hr = 46;
      } else {
        const it = getSelectedItem();
        if (it) {
          hx = it.pivotX ?? it.x ?? ((it.xStart + it.xEnd) * 0.5) ?? 0;
          hy = creatorSelected.kind === "checkpoint" ? (it.y + 42) : (it.pivotY ?? it.y ?? 0);
          hr = Math.max(30, (it.w ? it.w * 0.55 : it.halfLen || it.len * 0.55 || it.r || 30));
        }
      }
      cCtx.save();
      cCtx.strokeStyle = "#F97316";
      cCtx.lineWidth = 2.5 / creatorCamZoom;
      cCtx.setLineDash([6 / creatorCamZoom, 4 / creatorCamZoom]);
      cCtx.beginPath();
      cCtx.arc(hx, -hy, hr, 0, Math.PI * 2);
      cCtx.stroke();
      cCtx.restore();
    }

    // Placement ghost cursor
    if (creatorHoverWorld && creatorTool !== "select") {
      cCtx.save();
      cCtx.globalAlpha = 0.65;
      cCtx.strokeStyle = "#FACC15";
      cCtx.fillStyle = "rgba(250, 204, 21, 0.25)";
      cCtx.lineWidth = 2 / creatorCamZoom;
      cCtx.beginPath();
      cCtx.arc(creatorHoverWorld.x, -creatorHoverWorld.y, 14 / creatorCamZoom, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.stroke();
      cCtx.restore();
    }

    cCtx.restore();
  }

  function screenToCreatorWorld(cCanvas, clientX, clientY) {
    const rect = cCanvas.getBoundingClientRect();
    const cw = Math.max(1, rect.width);
    const ch = Math.max(1, rect.height);
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = creatorCamX + (sx - cw * 0.5) / creatorCamZoom;
    const wy = creatorCamY - (sy - ch * 0.56) / creatorCamZoom;
    return { x: wx, y: wy };
  }

  function hitTestCreator(wx, wy) {
    const hitTol = 22 / creatorCamZoom;
    // Start & Finish
    if (Math.hypot(wx - creatorDraft.startX, wy - creatorDraft.startY) <= 44) return { kind: "start", idx: 0 };
    if (Math.hypot(wx - creatorDraft.finishX, wy - (creatorDraft.finishY + 45)) <= 56) return { kind: "finish", idx: 0 };
    // Checkpoints
    for (let i = (creatorDraft.checkpoints || []).length - 1; i >= 0; i--) {
      const cp = creatorDraft.checkpoints[i];
      if (Math.hypot(wx - cp.x, wy - (cp.y + 42)) <= 36) return { kind: "checkpoint", idx: i };
    }
    // Terrain points
    for (let i = creatorDraft.terrain.length - 1; i >= 0; i--) {
      const pt = creatorDraft.terrain[i];
      if (Math.hypot(wx - pt.x, wy - pt.y) <= Math.max(18, hitTol)) return { kind: "terrain", idx: i };
    }
    // Crates, boulders, spinners, spikes, platforms, seesaws, bridges
    for (let i = creatorDraft.crates.length - 1; i >= 0; i--) {
      const c = creatorDraft.crates[i];
      if (Math.abs(wx - c.x) <= c.w * 0.6 + 8 && Math.abs(wy - c.y) <= c.h * 0.6 + 8) return { kind: "crate", idx: i };
    }
    for (let i = creatorDraft.boulders.length - 1; i >= 0; i--) {
      const b = creatorDraft.boulders[i];
      if (Math.hypot(wx - b.x, wy - b.y) <= b.r + 12) return { kind: "boulder", idx: i };
    }
    for (let i = creatorDraft.spinners.length - 1; i >= 0; i--) {
      const sp = creatorDraft.spinners[i];
      if (Math.hypot(wx - sp.x, wy - sp.y) <= Math.max(32, sp.len * 0.5 + 10)) return { kind: "spinner", idx: i };
    }
    for (let i = creatorDraft.spikes.length - 1; i >= 0; i--) {
      const sp = creatorDraft.spikes[i];
      if (Math.abs(wx - sp.x) <= sp.w * 0.55 + 10 && Math.abs(wy - sp.y) <= 26) return { kind: "spikes", idx: i };
    }
    for (let i = creatorDraft.platforms.length - 1; i >= 0; i--) {
      const p = creatorDraft.platforms[i];
      if (Math.abs(wx - p.x) <= p.w * 0.55 + 12 && Math.abs(wy - p.y) <= Math.max(24, p.h * 0.8 + 14)) return { kind: "platform", idx: i };
    }
    for (let i = creatorDraft.seesaws.length - 1; i >= 0; i--) {
      const s = creatorDraft.seesaws[i];
      if (Math.abs(wx - s.pivotX) <= s.halfLen + 14 && Math.abs(wy - s.pivotY) <= 36) return { kind: "seesaw", idx: i };
    }
    for (let i = creatorDraft.bridges.length - 1; i >= 0; i--) {
      const br = creatorDraft.bridges[i];
      const cx = (br.xStart + br.xEnd) * 0.5;
      const cy = (br.y + (br.yEnd ?? br.y)) * 0.5;
      if (Math.hypot(wx - cx, wy - cy) <= 34 || (wx >= br.xStart && wx <= br.xEnd && Math.abs(wy - cy) <= 24)) {
        return { kind: "bridge", idx: i };
      }
    }
    return null;
  }

  function insertCreatorObjectAt(tool, rawX, rawY) {
    const x = snapVal(rawX);
    const y = snapVal(rawY);
    pushCreatorUndo();
    if (tool === "start") {
      creatorDraft.startX = x;
      creatorDraft.startY = y;
      creatorSelected = { kind: "start", idx: 0 };
    } else if (tool === "checkpoint") {
      if (!Array.isArray(creatorDraft.checkpoints)) creatorDraft.checkpoints = [];
      creatorDraft.checkpoints.push({ x, y });
      creatorDraft.checkpoints.sort((a, b) => a.x - b.x);
      const cpIdx = creatorDraft.checkpoints.findIndex((p) => p.x === x && p.y === y);
      creatorSelected = { kind: "checkpoint", idx: Math.max(0, cpIdx) };
    } else if (tool === "finish") {
      creatorDraft.finishX = x;
      creatorDraft.finishY = y;
      creatorSelected = { kind: "finish", idx: 0 };
    } else if (tool === "terrain") {
      creatorDraft.terrain.push({ x, y });
      creatorDraft.terrain.sort((a, b) => a.x - b.x);
      const newIdx = creatorDraft.terrain.findIndex((p) => p.x === x && p.y === y);
      creatorSelected = { kind: "terrain", idx: Math.max(0, newIdx) };
    } else if (tool === "bridge" || tool === "crumble") {
      creatorDraft.bridges.push({
        xStart: x - 200,
        xEnd: x + 200,
        y,
        yEnd: y,
        count: 7,
        kind: tool,
        delay: 0.44
      });
      creatorSelected = { kind: "bridge", idx: creatorDraft.bridges.length - 1 };
    } else if (tool === "seesaw") {
      creatorDraft.seesaws.push({
        pivotX: x,
        pivotY: y,
        halfLen: 210,
        thickness: 18,
        angle: 0,
        maxAngle: 0.32
      });
      creatorSelected = { kind: "seesaw", idx: creatorDraft.seesaws.length - 1 };
    } else if (tool === "boost" || tool === "bounce" || tool === "steel" || tool === "moving") {
      creatorDraft.platforms.push({
        x,
        y,
        w: tool === "moving" ? 230 : tool === "steel" ? 180 : 120,
        h: tool === "moving" ? 20 : 18,
        angle: tool === "boost" ? 0.35 : tool === "bounce" ? 0.1 : 0,
        kind: tool,
        boostPower: tool === "boost" ? 245 : 0,
        bouncePower: tool === "bounce" ? 540 : 0,
        baseX: x,
        baseY: y,
        moveAmpX: tool === "moving" ? 120 : 0,
        moveAmpY: 0,
        moveFreq: tool === "moving" ? 0.9 : 0,
        movePhase: 0
      });
      creatorSelected = { kind: "platform", idx: creatorDraft.platforms.length - 1 };
    } else if (tool === "crate" || tool === "tnt") {
      creatorDraft.crates.push({ x, y, w: 34, h: 34, kind: tool === "tnt" ? "tnt" : "wood" });
      creatorSelected = { kind: "crate", idx: creatorDraft.crates.length - 1 };
    } else if (tool === "boulder") {
      creatorDraft.boulders.push({ x, y, r: 24 });
      creatorSelected = { kind: "boulder", idx: creatorDraft.boulders.length - 1 };
    } else if (tool === "spikes") {
      creatorDraft.spikes.push({ x, y, w: 72, h: 16, angle: 0 });
      creatorSelected = { kind: "spikes", idx: creatorDraft.spikes.length - 1 };
    } else if (tool === "spinner") {
      creatorDraft.spinners.push({ x, y, len: 126, thickness: 16, speed: 1.8, angle: 0 });
      creatorSelected = { kind: "spinner", idx: creatorDraft.spinners.length - 1 };
    }
    saveCreatorDraft(creatorDraft);
  }

  function renderCreatorInspectorHtml() {
    const sel = creatorSelected;
    const item = getSelectedItem();
    const quickTerrain = `
      <div class="dc-insp-group">
        <button type="button" class="dc-mini-btn" data-dc-ter-act="flat">+ Flat Segment</button>
        <button type="button" class="dc-mini-btn" data-dc-ter-act="gap">+ Pit Gap</button>
        <button type="button" class="dc-mini-btn" data-dc-ter-act="ramp">+ Ramp Hill</button>
        <button type="button" class="dc-mini-btn" data-dc-zoom="-">-</button>
        <button type="button" class="dc-mini-btn" data-dc-zoom="fit">Fit</button>
        <button type="button" class="dc-mini-btn" data-dc-zoom="+">+</button>
      </div>`;

    if (!sel || (!item && sel.kind !== "start" && sel.kind !== "finish")) {
      return `
        ${quickTerrain}
        <div class="dc-insp-group" style="color:#9CA3AF">
          Click any object or vertex to edit · Drag empty space to pan · Wheel to zoom
        </div>`;
    }

    const controls = [];
    if (sel.kind === "start") {
      controls.push(`<span>Start (${Math.round(creatorDraft.startX)}, ${Math.round(creatorDraft.startY)})</span>`);
    } else if (sel.kind === "checkpoint") {
      controls.push(`<span>Checkpoint #${sel.idx + 1} (${Math.round(item.x)}, ${Math.round(item.y)})</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="y:-20">Y -20</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="y:20">Y +20</button>`);
    } else if (sel.kind === "finish") {
      controls.push(`<span>Finish (${Math.round(creatorDraft.finishX)}, ${Math.round(creatorDraft.finishY)})</span>`);
    } else if (sel.kind === "terrain") {
      controls.push(`<span>Vertex #${sel.idx + 1} (${Math.round(item.x)}, ${Math.round(item.y)})</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="y:-20">Y -20</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="y:20">Y +20</button>`);
    } else if (sel.kind === "bridge") {
      const wSpan = Math.round(item.xEnd - item.xStart);
      controls.push(`<span>${item.kind === "crumble" ? "Crumble" : "Bridge"} · ${wSpan}px · ${item.count} planks</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="span:-40">W -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="span:40">W +</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="count:-1">Planks -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="count:1">Planks +</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="flipBridgeKind">Switch ${item.kind === "crumble" ? "Suspension" : "Crumble"}</button>`);
    } else if (sel.kind === "seesaw") {
      controls.push(`<span>Seesaw · Half ${Math.round(item.halfLen)}px</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="halfLen:-20">Len -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="halfLen:20">Len +</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="angle:-0.05">Tilt -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="angle:0.05">Tilt +</button>`);
    } else if (sel.kind === "platform") {
      controls.push(`<span>${item.kind.toUpperCase()} (${Math.round(item.w)}px)</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="w:-20">W -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="w:20">W +</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="angle:-0.08">Rot -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="angle:0.08">Rot +</button>`);
      if (item.kind === "moving") {
        const isVert = Math.abs(item.moveAmpY || 0) > Math.abs(item.moveAmpX || 0);
        controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="toggleLiftAxis">${isVert ? "Axis: Vertical" : "Axis: Horiz"}</button>`);
        controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="amp:-25">Range -</button>`);
        controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="amp:25">Range +</button>`);
      } else if (item.kind === "boost" || item.kind === "bounce") {
        controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="power:-30">Power -</button>`);
        controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="power:30">Power +</button>`);
      }
    } else if (sel.kind === "crate") {
      controls.push(`<span>${item.kind === "tnt" ? "TNT Crate" : "Wood Crate"} ${Math.round(item.w)}px</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="toggleCrateKind">Switch ${item.kind === "tnt" ? "Wood" : "TNT"}</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="size:-4">Size -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="size:4">Size +</button>`);
    } else if (sel.kind === "boulder") {
      controls.push(`<span>Boulder r=${Math.round(item.r)}</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="r:-4">Size -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="r:4">Size +</button>`);
    } else if (sel.kind === "spikes") {
      controls.push(`<span>Spikes ${Math.round(item.w)}px</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="w:-16">W -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="w:16">W +</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="angle:-0.1">Rot -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="angle:0.1">Rot +</button>`);
    } else if (sel.kind === "spinner") {
      controls.push(`<span>Sawblade ${Math.round(item.len)}px (${item.speed > 0 ? "CW" : "CCW"})</span>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="len:-14">Len -</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="len:14">Len +</button>`);
      controls.push(`<button type="button" class="dc-mini-btn" data-dc-prop="flipSpin">Flip Spin</button>`);
    }

    if (sel.kind !== "start" && sel.kind !== "finish") {
      if (sel.kind !== "terrain") {
        controls.push(`<button type="button" class="dc-mini-btn" data-dc-duplicate>Duplicate</button>`);
      }
      if (sel.kind !== "terrain" || creatorDraft.terrain.length > 2) {
        controls.push(`<button type="button" class="dc-mini-btn danger" data-dc-delete-sel>Delete</button>`);
      }
    }

    return `${quickTerrain}<div class="dc-insp-group">${controls.join("")}</div>`;
  }

  function updateHudMeters() {
    if (!simState || !hostEl) return;
    const st = simState;
    const pctEl = hostEl.querySelector("[data-dc-progress]");
    const barEl = hostEl.querySelector("[data-dc-bar]");
    const timeEl = hostEl.querySelector("[data-dc-time]");
    const flipsEl = hostEl.querySelector("[data-dc-flips]");
    const cpEl = hostEl.querySelector("[data-dc-cp]");
    const pct = Math.round(clamp((st.car.x - st.level.startX) / Math.max(1, st.level.finishX - st.level.startX), 0, 1) * 100);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (timeEl) timeEl.textContent = `${st.elapsed.toFixed(2)}s`;
    if (flipsEl) {
      const tricks = st.tricksDone ?? st.flipsDone ?? 0;
      const saved = st.flipTimeSaved || 0;
      flipsEl.textContent = saved > 0 ? `${tricks} Tricks (-${saved.toFixed(1)}s)` : `${tricks} Tricks`;
    }
    if (cpEl) {
      const totalCp = st.checkpoints?.length || 0;
      const doneCp = Math.max(0, (st.activeCheckpointIdx || -1) + 1);
      cpEl.textContent = totalCp > 0 ? `CP ${doneCp}/${totalCp}` : "No CP";
    }
  }

  function syncOverlayUi() {
    if (!hostEl || !simState) return;
    const modalWrap = hostEl.querySelector("[data-dc-modal]");
    if (!modalWrap) return;

    const st = simState;
    const lvl = st.level;

    if (overlayView === "levels") {
      const totalStars = Object.values(progress.stars).reduce((acc, s) => acc + (Number(s) || 0), 0);
      modalWrap.style.display = "flex";
      modalWrap.innerHTML = `
        <div class="dc-modal-card">
          <div class="dc-modal-head">
            <div>
              <h2 class="font-disp dc-modal-title">Drive Crazy</h2>
              <div class="dc-modal-sub">${totalStars} / ${LEVELS.length * 3} Stars earned · Choose any stage or build your own</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              ${renderModalTabsHtml("levels")}
              <button type="button" class="btn-secondary" data-dc-close-modal>Close</button>
            </div>
          </div>
          <div class="dc-level-grid">
            ${LEVELS.map((l, idx) => {
              const stars = Number(progress.stars[l.id]) || 0;
              const best = progress.bestTimes[l.id];
              const isCur = playContext.mode === "campaign" && idx === currentLevelIdx;
              const starStr = "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));
              return `
                <button type="button" class="dc-level-tile ${isCur ? "active" : ""}" data-dc-pick-level="${idx}">
                  <div class="dc-level-top">
                    <span class="font-disp dc-level-num">Level ${l.id}</span>
                    <span class="dc-level-stars" aria-label="${stars} of 3 stars">${starStr}</span>
                  </div>
                  <div class="dc-level-name">${l.name}</div>
                  <div class="dc-level-meta">${VEHICLES[l.vehicle].name} · ${best ? `Best ${Number(best).toFixed(2)}s` : `Par ${l.parTime}s`}</div>
                </button>`;
            }).join("")}
          </div>
        </div>`;

      wireModalTabs(modalWrap);
      modalWrap.querySelector("[data-dc-close-modal]").addEventListener("click", () => {
        overlayView = "none";
        syncOverlayUi();
      });
      modalWrap.querySelectorAll("[data-dc-pick-level]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.dcPickLevel);
          if (Number.isFinite(idx)) loadLevel(idx);
        });
      });
      return;
    }

    if (overlayView === "uploaded") {
      modalWrap.style.display = "flex";
      modalWrap.innerHTML = `
        <div class="dc-modal-card">
          <div class="dc-modal-head">
            <div>
              <h2 class="font-disp dc-modal-title">Uploaded Levels</h2>
              <div class="dc-modal-sub">${uploadedList.length} community stage${uploadedList.length === 1 ? "" : "s"} · Play, like, or remix in Creator</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              ${renderModalTabsHtml("uploaded")}
              <button type="button" class="btn-secondary" data-dc-close-modal>Close</button>
            </div>
          </div>
          <div class="dc-uploaded-toolbar">
            <input type="search" class="dc-field" style="flex:1 1 200px" placeholder="Search name, author, biome..." value="${escapeHtml(uploadedQuery)}" data-dc-up-search />
            <select class="dc-select" data-dc-up-sort>
              <option value="newest" ${uploadedSort === "newest" ? "selected" : ""}>Newest</option>
              <option value="likes" ${uploadedSort === "likes" ? "selected" : ""}>Top Liked</option>
              <option value="plays" ${uploadedSort === "plays" ? "selected" : ""}>Most Played</option>
            </select>
            <button type="button" class="dc-mini-btn" data-dc-up-refresh>${uploadedLoading ? "Loading..." : "Refresh"}</button>
            <button type="button" class="dc-mini-btn primary" data-dc-open-creator>+ New Level</button>
          </div>
          ${uploadedError ? `<p style="color:#FCA5A5;font-size:13px;margin-top:12px">${escapeHtml(uploadedError)}</p>` : ""}
          ${uploadedLoading && uploadedList.length === 0 ? `<div class="dc-empty-state">Loading community levels...</div>` : uploadedList.length === 0 ? `
            <div class="dc-empty-state">
              No uploaded levels yet. Open Level Creator to build and upload the first track!
            </div>` : `
            <div class="dc-uploaded-grid">
              ${uploadedList.map((ul) => {
                const isLiked = Boolean(progress.likedIds[ul.id]);
                const isCleared = Boolean(progress.uploadedWins[ul.id]);
                const objCount = (ul.planks?.length || 0) + (ul.seesaws?.length || 0) + (ul.platforms?.length || 0) + (ul.crates?.length || 0) + (ul.boulders?.length || 0) + (ul.spikes?.length || 0) + (ul.spinners?.length || 0);
                const armed = uploadedDeleteArmedId === ul.id;
                const vehName = VEHICLES[resolveVehicleId(ul.vehicle)]?.name || ul.vehicle || "Moto";
                return `
                  <article class="dc-uploaded-card">
                    <div class="dc-uploaded-top">
                      <h3 class="dc-uploaded-title" style="margin:0">${escapeHtml(ul.name)}</h3>
                      ${isCleared ? `<span class="dc-uploaded-cleared">Cleared</span>` : ""}
                    </div>
                    <div class="dc-level-meta">by ${escapeHtml(ul.authorName || "Builder")} · ${escapeHtml(ul.biome || "meadow")} · ${escapeHtml(vehName)} · ${objCount} Objects · ${Number(ul.plays) || 0} Plays</div>
                    ${ul.subtitle ? `<div class="dc-uploaded-sub">${escapeHtml(ul.subtitle)}</div>` : ""}
                    <div class="dc-uploaded-actions">
                      <button type="button" class="dc-mini-btn primary" data-dc-up-play="${escapeHtml(ul.id)}">Play</button>
                      <button type="button" class="dc-mini-btn ${isLiked ? "liked" : ""}" data-dc-up-like="${escapeHtml(ul.id)}">♥ ${Number(ul.likes) || 0}</button>
                      <button type="button" class="dc-mini-btn" data-dc-up-remix="${escapeHtml(ul.id)}">Remix</button>
                      ${ul.canDelete ? `<button type="button" class="dc-mini-btn ${armed ? "danger" : ""}" data-dc-up-del="${escapeHtml(ul.id)}">${armed ? "Confirm Delete" : "Delete"}</button>` : ""}
                    </div>
                  </article>`;
              }).join("")}
            </div>`}
        </div>`;

      wireModalTabs(modalWrap);
      modalWrap.querySelector("[data-dc-close-modal]").addEventListener("click", () => {
        overlayView = "none";
        syncOverlayUi();
      });
      modalWrap.querySelector("[data-dc-open-creator]").addEventListener("click", () => openOverlay("creator"));
      modalWrap.querySelector("[data-dc-up-refresh]").addEventListener("click", () => refreshUploadedBrowser());
      const searchInput = modalWrap.querySelector("[data-dc-up-search]");
      if (searchInput) {
        let searchTimer = 0;
        searchInput.addEventListener("input", () => {
          uploadedQuery = searchInput.value;
          clearTimeout(searchTimer);
          searchTimer = setTimeout(() => refreshUploadedBrowser(), 220);
        });
      }
      const sortSel = modalWrap.querySelector("[data-dc-up-sort]");
      if (sortSel) {
        sortSel.addEventListener("change", () => {
          uploadedSort = sortSel.value;
          refreshUploadedBrowser();
        });
      }
      modalWrap.querySelectorAll("[data-dc-up-play]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = uploadedList.find((x) => x.id === btn.dataset.dcUpPlay);
          if (item) loadUploadedLevel(item);
        });
      });
      modalWrap.querySelectorAll("[data-dc-up-like]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.dcUpLike;
          const item = uploadedList.find((x) => x.id === id);
          if (!item) return;
          const wasLiked = Boolean(progress.likedIds[id]);
          const delta = wasLiked ? -1 : 1;
          progress.likedIds[id] = !wasLiked;
          if (!progress.likedIds[id]) delete progress.likedIds[id];
          saveProgress(progress);
          item.likes = Math.max(0, (Number(item.likes) || 0) + delta);
          syncOverlayUi();
          const serverRes = await likeDcLevel(id, delta);
          if (serverRes && Number.isFinite(serverRes.likes)) {
            item.likes = serverRes.likes;
            if (overlayView === "uploaded") syncOverlayUi();
          }
        });
      });
      modalWrap.querySelectorAll("[data-dc-up-remix]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = uploadedList.find((x) => x.id === btn.dataset.dcUpRemix);
          if (!item) return;
          pushCreatorUndo();
          creatorDraft = draftFromLevel(item);
          saveCreatorDraft(creatorDraft);
          creatorSelected = null;
          creatorCamX = (creatorDraft.startX || 130) + 340;
          creatorCamY = (creatorDraft.startY || 56) + 20;
          creatorStatusMsg = `Remixed "${item.name}" into Creator.`;
          creatorStatusErr = false;
          openOverlay("creator");
        });
      });
      modalWrap.querySelectorAll("[data-dc-up-del]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.dcUpDel;
          if (uploadedDeleteArmedId !== id) {
            uploadedDeleteArmedId = id;
            syncOverlayUi();
            return;
          }
          uploadedDeleteArmedId = null;
          const res = await deleteDcLevel(id);
          if (res.ok) {
            uploadedList = uploadedList.filter((x) => x.id !== id);
            syncOverlayUi();
          } else {
            uploadedError = res.error || "Could not delete level.";
            syncOverlayUi();
          }
        });
      });
      return;
    }

    if (overlayView === "creator") {
      const tools = [
        { id: "select", label: "Select / Move", color: "#94A3B8" },
        { id: "terrain", label: "Terrain Pt", color: "#22C55E" },
        { id: "start", label: "Start Spawn", color: "#4ADE80" },
        { id: "checkpoint", label: "Checkpoint", color: "#10B981" },
        { id: "finish", label: "Finish Gate", color: "#F8FAFC" },
        { id: "bridge", label: "Bridge", color: "#D97706" },
        { id: "crumble", label: "Crumble Span", color: "#F97316" },
        { id: "seesaw", label: "Seesaw", color: "#F59E0B" },
        { id: "boost", label: "Boost Ramp", color: "#FACC15" },
        { id: "bounce", label: "Bounce Pad", color: "#84CC16" },
        { id: "steel", label: "Steel Beam", color: "#64748B" },
        { id: "moving", label: "Moving Lift", color: "#38BDF8" },
        { id: "crate", label: "Wood Crate", color: "#B45309" },
        { id: "tnt", label: "TNT Crate", color: "#DC2626" },
        { id: "boulder", label: "Boulder", color: "#78716C" },
        { id: "spikes", label: "Spikes", color: "#EF4444" },
        { id: "spinner", label: "Sawblade", color: "#EAB308" }
      ];

      modalWrap.style.display = "flex";
      modalWrap.innerHTML = `
        <div class="dc-modal-card creator">
          <div class="dc-modal-head" style="padding-bottom:8px">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <h2 class="font-disp dc-modal-title" style="font-size:20px">Level Creator</h2>
              ${renderModalTabsHtml("creator")}
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <select class="dc-select" style="height:30px;font-size:12px" data-dc-cr-preset aria-label="Starter Template">
                <option value="">Template...</option>
                <option value="flat">Starter Flat</option>
                <option value="canyon">Canyon Bridge</option>
                <option value="stunt">Stunt Playground</option>
              </select>
              <button type="button" class="dc-mini-btn" data-dc-cr-undo ${creatorUndoStack.length === 0 ? "disabled" : ""}>Undo</button>
              <button type="button" class="dc-mini-btn ${creatorSnap ? "primary" : ""}" data-dc-cr-snap>Snap: ${creatorSnap ? "On" : "Off"}</button>
              <button type="button" class="dc-mini-btn" style="background:#2563EB;border-color:#1D4ED8;color:#FFF" data-dc-cr-test>Test Drive</button>
              <button type="button" class="dc-mini-btn primary" data-dc-cr-upload ${creatorUploading ? "disabled" : ""}>${creatorUploading ? "Uploading..." : "Upload Level"}</button>
              <button type="button" class="dc-mini-btn" data-dc-close-modal>Close</button>
            </div>
          </div>

          <div class="dc-creator-meta">
            <label>Name <input type="text" class="dc-field" style="width:165px;height:30px" maxlength="42" value="${escapeHtml(creatorDraft.name)}" data-dc-cr-field="name" /></label>
            <label>Author <input type="text" class="dc-field" style="width:115px;height:30px" maxlength="28" value="${escapeHtml(creatorDraft.authorName || "Builder")}" data-dc-cr-field="authorName" /></label>
            <label>Vehicle
              <select class="dc-select" style="height:30px" data-dc-cr-field="vehicle">
                ${Object.values(VEHICLES).map((v) => `<option value="${v.id}" ${creatorDraft.vehicle === v.id ? "selected" : ""}>${v.name}</option>`).join("")}
              </select>
            </label>
            <label>Biome
              <select class="dc-select" style="height:30px" data-dc-cr-field="biome">
                ${Object.keys(BIOMES).map((bKey) => `<option value="${bKey}" ${creatorDraft.biome === bKey ? "selected" : ""}>${bKey.charAt(0).toUpperCase() + bKey.slice(1)}</option>`).join("")}
              </select>
            </label>
            <label>Hazard Y:
              <button type="button" class="dc-mini-btn" style="height:26px;padding:0 7px" data-dc-cr-water="-15">-</button>
              <span class="tabular" style="color:#FFF;min-width:34px;text-align:center">${Math.round(creatorDraft.waterY)}</span>
              <button type="button" class="dc-mini-btn" style="height:26px;padding:0 7px" data-dc-cr-water="15">+</button>
            </label>
            ${creatorStatusMsg ? `<span class="dc-creator-status ${creatorStatusErr ? "err" : ""}">${escapeHtml(creatorStatusMsg)}</span>` : ""}
          </div>

          <div class="dc-creator-body">
            <div class="dc-creator-palette">
              ${tools.map((t) => `
                <button type="button" class="dc-tool-btn ${creatorTool === t.id ? "active" : ""}" data-dc-cr-tool="${t.id}">
                  <span>${t.label}</span>
                  <span class="dc-tool-dot" style="background:${t.color}"></span>
                </button>`).join("")}
            </div>
            <div class="dc-creator-stage">
              <canvas class="dc-creator-canvas" data-dc-creator-canvas></canvas>
              <div class="dc-creator-overlay-tip">
                ${creatorTool === "select" ? "Drag object or vertex to move · Drag background to pan · Wheel to zoom" : `Click canvas to place ${tools.find((t) => t.id === creatorTool)?.label || "object"} · Right-drag to pan`}
              </div>
            </div>
          </div>

          <div class="dc-creator-inspector">
            ${renderCreatorInspectorHtml()}
          </div>
        </div>`;

      wireModalTabs(modalWrap);
      modalWrap.querySelector("[data-dc-close-modal]").addEventListener("click", () => {
        overlayView = "none";
        syncOverlayUi();
      });

      const cCanvas = modalWrap.querySelector("[data-dc-creator-canvas]");
      renderCreatorCanvas(cCanvas);

      // Tool buttons
      modalWrap.querySelectorAll("[data-dc-cr-tool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          creatorTool = btn.dataset.dcCrTool;
          syncOverlayUi();
        });
      });

      // Top actions
      modalWrap.querySelector("[data-dc-cr-undo]").addEventListener("click", undoCreator);
      modalWrap.querySelector("[data-dc-cr-snap]").addEventListener("click", () => {
        creatorSnap = !creatorSnap;
        syncOverlayUi();
      });
      modalWrap.querySelector("[data-dc-cr-test]").addEventListener("click", startTestDrive);
      modalWrap.querySelector("[data-dc-cr-preset]").addEventListener("change", (ev) => {
        const val = ev.target.value;
        if (!val) return;
        pushCreatorUndo();
        creatorDraft = makeCreatorPreset(val);
        saveCreatorDraft(creatorDraft);
        creatorSelected = null;
        creatorCamX = (creatorDraft.startX || 130) + 340;
        creatorCamY = (creatorDraft.startY || 56) + 20;
        creatorStatusMsg = "";
        syncOverlayUi();
      });
      modalWrap.querySelector("[data-dc-cr-upload]").addEventListener("click", async () => {
        const cleanName = String(creatorDraft.name || "").trim();
        if (cleanName.length < 2) {
          creatorStatusMsg = "Enter a level name (2+ characters).";
          creatorStatusErr = true;
          syncOverlayUi();
          return;
        }
        creatorUploading = true;
        creatorStatusMsg = "Uploading...";
        creatorStatusErr = false;
        syncOverlayUi();
        const compiled = compileDraftToLevel(creatorDraft);
        const res = await uploadDcLevel(compiled);
        creatorUploading = false;
        if (res.error) {
          creatorStatusMsg = res.error;
          creatorStatusErr = true;
          syncOverlayUi();
        } else {
          creatorStatusMsg = "Uploaded! Opening Uploaded Levels...";
          creatorStatusErr = false;
          openOverlay("uploaded");
        }
      });

      // Meta inputs
      modalWrap.querySelectorAll("[data-dc-cr-field]").forEach((el) => {
        const key = el.dataset.dcCrField;
        const handler = () => {
          creatorDraft[key] = el.value;
          saveCreatorDraft(creatorDraft);
          if (key === "biome" || key === "vehicle") renderCreatorCanvas(cCanvas);
        };
        el.addEventListener("input", handler);
        el.addEventListener("change", handler);
      });
      modalWrap.querySelectorAll("[data-dc-cr-water]").forEach((btn) => {
        btn.addEventListener("click", () => {
          pushCreatorUndo();
          creatorDraft.waterY = clamp(creatorDraft.waterY + Number(btn.dataset.dcCrWater), -260, -45);
          saveCreatorDraft(creatorDraft);
          syncOverlayUi();
        });
      });

      // Quick terrain buttons
      modalWrap.querySelectorAll("[data-dc-ter-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.dataset.dcTerAct;
          const ter = creatorDraft.terrain;
          const tail = ter[ter.length - 1] || { x: 1800, y: 0 };
          const base = ter.length >= 2 ? ter[ter.length - 2] : tail;
          const endX = Math.max(base.x, tail.x - 160);
          const endY = base.y;
          pushCreatorUndo();
          ter.pop(); // remove far-right wall cap temporarily
          if (act === "flat") {
            ter.push({ x: endX + 360, y: endY });
          } else if (act === "gap") {
            const pitY = creatorDraft.waterY - 55;
            ter.push({ x: endX + 40, y: endY }, { x: endX + 75, y: pitY }, { x: endX + 380, y: pitY }, { x: endX + 415, y: endY }, { x: endX + 740, y: endY });
          } else if (act === "ramp") {
            ter.push({ x: endX + 180, y: endY + 75 }, { x: endX + 360, y: endY });
          }
          const newLast = ter[ter.length - 1];
          ter.push({ x: newLast.x + 160, y: newLast.y + 180 });
          creatorDraft.finishX = Math.max(creatorDraft.finishX, newLast.x - 140);
          creatorDraft.finishY = newLast.y;
          creatorCamX = newLast.x - 180;
          saveCreatorDraft(creatorDraft);
          syncOverlayUi();
        });
      });

      modalWrap.querySelectorAll("[data-dc-zoom]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.dataset.dcZoom;
          if (act === "+") creatorCamZoom = clamp(creatorCamZoom * 1.2, 0.32, 1.5);
          else if (act === "-") creatorCamZoom = clamp(creatorCamZoom / 1.2, 0.32, 1.5);
          else {
            creatorCamX = (creatorDraft.startX + creatorDraft.finishX) * 0.45;
            creatorCamY = (creatorDraft.startY + creatorDraft.finishY) * 0.5;
            creatorCamZoom = 0.52;
          }
          renderCreatorCanvas(cCanvas);
        });
      });

      // Inspector property edits
      modalWrap.querySelectorAll("[data-dc-prop]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = getSelectedItem();
          if (!item) return;
          pushCreatorUndo();
          const [prop, rawArg] = btn.dataset.dcProp.split(":");
          const delta = Number(rawArg) || 0;
          if (prop === "y") item.y += delta;
          else if (prop === "span") {
            const cx = (item.xStart + item.xEnd) * 0.5;
            const half = Math.max(70, (item.xEnd - item.xStart) * 0.5 + delta * 0.5);
            item.xStart = Math.round(cx - half);
            item.xEnd = Math.round(cx + half);
          } else if (prop === "count") item.count = clamp((item.count || 7) + delta, 3, 16);
          else if (prop === "flipBridgeKind") item.kind = item.kind === "crumble" ? "bridge" : "crumble";
          else if (prop === "halfLen") item.halfLen = clamp((item.halfLen || 200) + delta, 70, 340);
          else if (prop === "w") item.w = clamp((item.w || 120) + delta, 36, 520);
          else if (prop === "angle") item.angle = clamp(Number(((item.angle || 0) + delta).toFixed(2)), -1.1, 1.1);
          else if (prop === "toggleLiftAxis") {
            if (Math.abs(item.moveAmpY || 0) > Math.abs(item.moveAmpX || 0)) {
              item.moveAmpX = Math.max(80, Math.abs(item.moveAmpY || 120));
              item.moveAmpY = 0;
            } else {
              item.moveAmpY = Math.max(50, Math.abs(item.moveAmpX || 90));
              item.moveAmpX = 0;
            }
          } else if (prop === "amp") {
            if (Math.abs(item.moveAmpY || 0) > Math.abs(item.moveAmpX || 0)) item.moveAmpY = clamp((item.moveAmpY || 60) + delta, 20, 320);
            else item.moveAmpX = clamp((item.moveAmpX || 100) + delta, 20, 420);
          } else if (prop === "power") {
            if (item.kind === "boost") item.boostPower = clamp((item.boostPower || 240) + delta, 100, 420);
            else item.bouncePower = clamp((item.bouncePower || 540) + delta, 280, 820);
          } else if (prop === "toggleCrateKind") {
            item.kind = item.kind === "tnt" ? "wood" : "tnt";
          } else if (prop === "size") {
            item.w = clamp((item.w || 34) + delta, 22, 64);
            item.h = item.w;
          } else if (prop === "r") item.r = clamp((item.r || 24) + delta, 16, 48);
          else if (prop === "len") item.len = clamp((item.len || 126) + delta, 60, 240);
          else if (prop === "flipSpin") item.speed = -(item.speed || 1.8);
          saveCreatorDraft(creatorDraft);
          syncOverlayUi();
        });
      });

      const dupBtn = modalWrap.querySelector("[data-dc-duplicate]");
      if (dupBtn) {
        dupBtn.addEventListener("click", () => {
          const item = getSelectedItem();
          if (!item || !creatorSelected) return;
          pushCreatorUndo();
          const clone = JSON.parse(JSON.stringify(item));
          if (clone.pivotX !== undefined) clone.pivotX += 80;
          else if (clone.xStart !== undefined) { clone.xStart += 120; clone.xEnd += 120; }
          else if (clone.x !== undefined) clone.x += 70;
          if (clone.baseX !== undefined) clone.baseX = clone.x;
          if (creatorSelected.kind === "checkpoint" && !Array.isArray(creatorDraft.checkpoints)) creatorDraft.checkpoints = [];
          const mapArr = {
            checkpoint: creatorDraft.checkpoints, bridge: creatorDraft.bridges, seesaw: creatorDraft.seesaws,
            platform: creatorDraft.platforms, crate: creatorDraft.crates, boulder: creatorDraft.boulders,
            spikes: creatorDraft.spikes, spinner: creatorDraft.spinners
          };
          const arr = mapArr[creatorSelected.kind];
          if (arr) {
            arr.push(clone);
            creatorSelected = { kind: creatorSelected.kind, idx: arr.length - 1 };
          }
          saveCreatorDraft(creatorDraft);
          syncOverlayUi();
        });
      }

      const delBtn = modalWrap.querySelector("[data-dc-delete-sel]");
      if (delBtn) {
        delBtn.addEventListener("click", () => {
          if (deleteSelectedCreatorItem()) syncOverlayUi();
        });
      }

      // Canvas pointer interactions (drag object / pan / zoom / click place)
      if (cCanvas) {
        let dragState = null; // { mode: "pan"|"obj", startScreenX, startScreenY, startCamX, startCamY, undoPushed, offsetX, offsetY }
        cCanvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
        cCanvas.addEventListener("wheel", (ev) => {
          ev.preventDefault();
          const factor = ev.deltaY < 0 ? 1.12 : 0.89;
          creatorCamZoom = clamp(creatorCamZoom * factor, 0.32, 1.5);
          renderCreatorCanvas(cCanvas);
        }, { passive: false });

        cCanvas.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          cCanvas.setPointerCapture(ev.pointerId);
          const world = screenToCreatorWorld(cCanvas, ev.clientX, ev.clientY);
          const isPanBtn = ev.button === 1 || ev.button === 2 || ev.shiftKey;
          if (isPanBtn) {
            dragState = { mode: "pan", sx: ev.clientX, sy: ev.clientY, cx: creatorCamX, cy: creatorCamY };
            return;
          }
          if (creatorTool === "select") {
            const hit = hitTestCreator(world.x, world.y);
            if (hit) {
              creatorSelected = hit;
              let ox = 0;
              let oy = 0;
              if (hit.kind === "start") { ox = creatorDraft.startX - world.x; oy = creatorDraft.startY - world.y; }
              else if (hit.kind === "finish") { ox = creatorDraft.finishX - world.x; oy = creatorDraft.finishY - world.y; }
              else {
                const it = getSelectedItem();
                const ix = it.pivotX ?? it.x ?? ((it.xStart + it.xEnd) * 0.5);
                const iy = it.pivotY ?? it.y;
                ox = ix - world.x;
                oy = iy - world.y;
              }
              dragState = { mode: "obj", undoPushed: false, ox, oy };
              renderCreatorCanvas(cCanvas);
            } else {
              creatorSelected = null;
              dragState = { mode: "pan", sx: ev.clientX, sy: ev.clientY, cx: creatorCamX, cy: creatorCamY };
              renderCreatorCanvas(cCanvas);
            }
          } else {
            insertCreatorObjectAt(creatorTool, world.x, world.y);
            creatorTool = "select";
            syncOverlayUi();
          }
        });

        cCanvas.addEventListener("pointermove", (ev) => {
          const world = screenToCreatorWorld(cCanvas, ev.clientX, ev.clientY);
          creatorHoverWorld = { x: snapVal(world.x), y: snapVal(world.y) };
          if (!dragState) {
            if (creatorTool !== "select") renderCreatorCanvas(cCanvas);
            return;
          }
          if (dragState.mode === "pan") {
            creatorCamX = dragState.cx - (ev.clientX - dragState.sx) / creatorCamZoom;
            creatorCamY = dragState.cy + (ev.clientY - dragState.sy) / creatorCamZoom;
            renderCreatorCanvas(cCanvas);
            return;
          }
          if (dragState.mode === "obj" && creatorSelected) {
            if (!dragState.undoPushed) {
              pushCreatorUndo();
              dragState.undoPushed = true;
            }
            const nx = snapVal(world.x + dragState.ox);
            const ny = snapVal(world.y + dragState.oy);
            const { kind, idx } = creatorSelected;
            if (kind === "start") {
              creatorDraft.startX = nx;
              creatorDraft.startY = ny;
            } else if (kind === "finish") {
              creatorDraft.finishX = nx;
              creatorDraft.finishY = ny;
            } else if (kind === "terrain") {
              const pt = creatorDraft.terrain[idx];
              if (pt) {
                pt.x = nx;
                pt.y = ny;
                creatorDraft.terrain.sort((a, b) => a.x - b.x);
                creatorSelected.idx = creatorDraft.terrain.indexOf(pt);
              }
            } else if (kind === "bridge") {
              const br = creatorDraft.bridges[idx];
              if (br) {
                const halfSpan = (br.xEnd - br.xStart) * 0.5;
                const dy = ny - br.y;
                br.xStart = Math.round(nx - halfSpan);
                br.xEnd = Math.round(nx + halfSpan);
                br.y = ny;
                if (br.yEnd !== undefined) br.yEnd = Math.round(br.yEnd + dy);
              }
            } else if (kind === "seesaw") {
              const ss = creatorDraft.seesaws[idx];
              if (ss) { ss.pivotX = nx; ss.pivotY = ny; }
            } else {
              const it = getSelectedItem();
              if (it) {
                it.x = nx;
                it.y = ny;
                if (it.baseX !== undefined) it.baseX = nx;
                if (it.baseY !== undefined) it.baseY = ny;
              }
            }
            saveCreatorDraft(creatorDraft);
            renderCreatorCanvas(cCanvas);
          }
        });

        const endDrag = () => {
          if (dragState?.mode === "obj") {
            syncOverlayUi();
          }
          dragState = null;
        };
        cCanvas.addEventListener("pointerup", endDrag);
        cCanvas.addEventListener("pointercancel", endDrag);
      }
      return;
    }

    if (st.phase === "crashed") {
      modalWrap.style.display = "flex";
      const hasCp = st.activeCheckpointIdx >= 0;
      const crashSubtitle = hasCp
        ? `Press R or Space to respawn at Checkpoint #${st.activeCheckpointIdx + 1} (Shift+R for full restart).`
        : playContext.mode === "campaign"
          ? `Press R or Space to try Level ${lvl.id} again.`
          : `Press R or Space to try "${escapeHtml(lvl.name)}" again.`;
      modalWrap.innerHTML = `
        <div class="dc-modal-card compact">
          <h2 class="font-disp dc-modal-title" style="color:#FCA5A5">${st.crashReason || "Crashed"}</h2>
          <p class="dc-modal-sub" style="margin-top:6px">${crashSubtitle}</p>
          <div class="dc-modal-actions">
            ${playContext.mode === "test"
              ? `<button type="button" class="btn-secondary" data-dc-back-creator>Back to Creator</button>`
              : playContext.mode === "uploaded"
                ? `<button type="button" class="btn-secondary" data-dc-open-uploaded>Uploaded Levels</button>`
                : `<button type="button" class="btn-secondary" data-dc-open-levels>Levels</button>`}
            ${hasCp ? `<button type="button" class="btn-secondary" data-dc-full-restart>Restart Stage</button>` : ""}
            <button type="button" class="btn-primary dc-btn-primary" data-dc-retry>${hasCp ? "Checkpoint Respawn" : "Try Again"}</button>
          </div>
        </div>`;
      modalWrap.querySelector("[data-dc-retry]").addEventListener("click", () => {
        if (hasCp) respawnAtCheckpoint();
        else restartLevel(true);
      });
      const fullBtn = modalWrap.querySelector("[data-dc-full-restart]");
      if (fullBtn) fullBtn.addEventListener("click", () => restartLevel(true));
      const openLvls = modalWrap.querySelector("[data-dc-open-levels]");
      if (openLvls) openLvls.addEventListener("click", () => openOverlay("levels"));
      const openUp = modalWrap.querySelector("[data-dc-open-uploaded]");
      if (openUp) openUp.addEventListener("click", () => openOverlay("uploaded"));
      const backCr = modalWrap.querySelector("[data-dc-back-creator]");
      if (backCr) backCr.addEventListener("click", () => openOverlay("creator"));
      return;
    }

    if (st.phase === "won") {
      const hasNext = playContext.mode === "campaign" && currentLevelIdx < LEVELS.length - 1;
      const starStr = "★".repeat(st.earnedStars) + "☆".repeat(3 - st.earnedStars);
      const winTitle = playContext.mode === "test"
        ? "Test Drive Cleared!"
        : playContext.mode === "uploaded"
          ? `${escapeHtml(lvl.name)} Complete`
          : `Level ${lvl.id} Complete`;
      const totalTricks = st.tricksDone ?? st.flipsDone ?? 0;
      const flipStat = totalTricks > 0
        ? ` · ${totalTricks} Trick${totalTricks === 1 ? "" : "s"}${st.flipsDone > 0 ? ` (${st.flipsDone} Flip${st.flipsDone === 1 ? "" : "s"})` : ""} (-${(st.flipTimeSaved || 0).toFixed(1)}s)`
        : "";
      const cpStat = (st.respawns || 0) > 0 ? ` · ${st.respawns} Respawn${st.respawns === 1 ? "" : "s"}` : "";
      modalWrap.style.display = "flex";
      modalWrap.innerHTML = `
        <div class="dc-modal-card compact">
          <div class="dc-win-stars" aria-label="${st.earnedStars} stars">${starStr}</div>
          <h2 class="font-disp dc-modal-title">${winTitle}</h2>
          <p class="dc-modal-sub" style="margin-top:6px">
            Time: <strong class="tabular font-mono" style="color:#FFF">${st.elapsed.toFixed(2)}s</strong> · Par ${lvl.parTime}s${flipStat}${cpStat}${st.isNewBest ? " · New Best!" : ""}
          </p>
          <div class="dc-modal-actions">
            ${playContext.mode === "test" ? `
              <button type="button" class="btn-secondary" data-dc-back-creator>Back to Creator</button>
              <button type="button" class="btn-secondary" data-dc-retry>Replay</button>
              <button type="button" class="btn-primary dc-btn-primary" data-dc-win-upload>Upload Level</button>
            ` : playContext.mode === "uploaded" ? `
              <button type="button" class="btn-secondary" data-dc-open-uploaded>Uploaded Levels</button>
              <button type="button" class="btn-secondary" data-dc-retry>Replay</button>
              <button type="button" class="btn-primary dc-btn-primary" data-dc-win-like>${progress.likedIds[playContext.uploadedId] ? "♥ Liked" : "♥ Like Level"}</button>
            ` : `
              <button type="button" class="btn-secondary" data-dc-open-levels>Levels</button>
              <button type="button" class="btn-secondary" data-dc-retry>Replay</button>
              ${hasNext ? `<button type="button" class="btn-primary dc-btn-primary" data-dc-next>Next Level</button>` : `<button type="button" class="btn-primary dc-btn-primary" data-dc-finish-home>All Levels Complete</button>`}
            `}
          </div>
        </div>`;
      modalWrap.querySelector("[data-dc-retry]").addEventListener("click", () => restartLevel(true));
      const openLvls = modalWrap.querySelector("[data-dc-open-levels]");
      if (openLvls) openLvls.addEventListener("click", () => openOverlay("levels"));
      const openUp = modalWrap.querySelector("[data-dc-open-uploaded]");
      if (openUp) openUp.addEventListener("click", () => openOverlay("uploaded"));
      const backCr = modalWrap.querySelector("[data-dc-back-creator]");
      if (backCr) backCr.addEventListener("click", () => openOverlay("creator"));
      const winUpload = modalWrap.querySelector("[data-dc-win-upload]");
      if (winUpload) {
        winUpload.addEventListener("click", async () => {
          winUpload.disabled = true;
          winUpload.textContent = "Uploading...";
          const compiled = compileDraftToLevel(creatorDraft);
          const res = await uploadDcLevel(compiled);
          if (res.error) {
            creatorStatusMsg = res.error;
            creatorStatusErr = true;
            openOverlay("creator");
          } else {
            openOverlay("uploaded");
          }
        });
      }
      const winLike = modalWrap.querySelector("[data-dc-win-like]");
      if (winLike && playContext.uploadedId) {
        winLike.addEventListener("click", async () => {
          const id = playContext.uploadedId;
          const wasLiked = Boolean(progress.likedIds[id]);
          const delta = wasLiked ? -1 : 1;
          progress.likedIds[id] = !wasLiked;
          if (!progress.likedIds[id]) delete progress.likedIds[id];
          saveProgress(progress);
          winLike.textContent = progress.likedIds[id] ? "♥ Liked" : "♥ Like Level";
          await likeDcLevel(id, delta);
        });
      }
      const nextBtn = modalWrap.querySelector("[data-dc-next]");
      if (nextBtn) nextBtn.addEventListener("click", () => loadLevel(currentLevelIdx + 1));
      const homeBtn = modalWrap.querySelector("[data-dc-finish-home]");
      if (homeBtn) homeBtn.addEventListener("click", () => openOverlay("levels"));
      return;
    }

    modalWrap.style.display = "none";
    modalWrap.innerHTML = "";
  }

  function arePedalsVisible() {
    if (progress.pedalsMode === "on") return true;
    if (progress.pedalsMode === "off") return false;
    return touchQuery;
  }

  function formatPedalsLabel() {
    return progress.pedalsMode === "on" ? "Pedals: On" : progress.pedalsMode === "off" ? "Pedals: Off" : "Pedals";
  }

  function syncMuteButtonUi() {
    if (!hostEl) return;
    const muteBtn = hostEl.querySelector("[data-dc-mute]");
    if (!muteBtn) return;
    muteBtn.classList.toggle("is-muted", audio.muted);
    const lbl = muteBtn.querySelector("[data-dc-mute-label]");
    if (lbl) lbl.textContent = audio.muted ? "Muted" : "Audio";
  }

  function toggleDcMute(fromHost = false) {
    audio.setMuted(!audio.muted);
    progress.muted = audio.muted;
    saveProgress(progress);
    syncMuteButtonUi();
    if (!fromHost && onMuteChange) onMuteChange(audio.muted);
  }

  function renderShell() {
    if (!hostEl) return;
    const st = simState;
    const lvl = st.level;
    touchQuery = detectTouchCapable();
    const showPedals = arePedalsVisible();
    const hudTitle = playContext.mode === "test"
      ? `Test Drive: ${escapeHtml(lvl.name)}`
      : playContext.mode === "uploaded"
        ? `Community: ${escapeHtml(lvl.name)}`
        : `Level ${lvl.id} / ${LEVELS.length}: ${lvl.name}`;

    hostEl.innerHTML = `
      <div class="dc-shell">
        <canvas id="drive-crazy-canvas" class="dc-canvas"></canvas>
        <div class="dc-hud-top">
          <div class="dc-hud-group">
            <button type="button" class="dc-hud-btn" data-dc-home>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5"/><path d="M5 8h7.5"/></svg>
              <span>Games</span>
            </button>
            <button type="button" class="dc-hud-btn" data-dc-levels>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/></svg>
              <span>Levels</span>
            </button>
            <button type="button" class="dc-hud-btn" data-dc-uploaded>
              <span>Uploaded</span>
            </button>
            <button type="button" class="dc-hud-btn ${playContext.mode === "test" ? "highlight" : ""}" data-dc-creator>
              <span>${playContext.mode === "test" ? "Back to Creator" : "Creator"}</span>
            </button>
          </div>
          <div class="dc-hud-center">
            <div class="dc-hud-title-row">
              <span class="font-disp dc-hud-level">${hudTitle}</span>
              <span class="dc-hud-sep" aria-hidden="true">·</span>
              <span class="dc-hud-veh">${st.vSpec.name}</span>
            </div>
            <div class="dc-progress-row">
              <div class="dc-progress-track"><div class="dc-progress-fill" data-dc-bar style="width:0%"></div></div>
              <span class="tabular font-mono dc-progress-num" data-dc-progress>0%</span>
              <span class="dc-hud-sep" aria-hidden="true">·</span>
              <span class="tabular font-mono dc-progress-num" data-dc-time>0.00s</span>
              <span class="dc-hud-sep" aria-hidden="true">·</span>
              <span class="tabular font-mono dc-progress-num" style="color:#38BDF8" data-dc-flips>0 Tricks</span>
              <span class="dc-hud-sep" aria-hidden="true">·</span>
              <span class="tabular font-mono dc-progress-num" style="color:#4ADE80" data-dc-cp>CP 0/${lvl.checkpoints?.length || 0}</span>
            </div>
          </div>
          <div class="dc-hud-group">
            <button type="button" class="dc-hud-btn ${progress.pedalsMode === "on" ? "active" : ""}" data-dc-pedals title="Toggle On-Screen Moto Controls">
              <span data-dc-pedals-label>${formatPedalsLabel()}</span>
            </button>
            <button type="button" class="dc-hud-btn" data-dc-restart title="Respawn at Checkpoint (R) · Shift+Click/Shift+R Full Restart">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.46-3.54"/><path d="M13 2.5v3h-3"/></svg>
              <span>Respawn</span>
            </button>
            <button type="button" class="dc-hud-btn ${audio.muted ? "is-muted" : ""}" data-dc-mute>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.6l3.4-2.8v9.2L5.6 9.8H3z"/><path d="M11.6 5.6a3.4 3.4 0 0 1 0 4.8"/></svg>
              <span data-dc-mute-label>${audio.muted ? "Muted" : "Audio"}</span>
            </button>
          </div>
        </div>
        <div class="dc-hint-bar">W / ↑: Gas · S / ↓: Brake · A / ←: Backflip / Wheelie · D / →: Frontflip / Tuck · R: Checkpoint (Shift+R: Restart)</div>
        <div class="dc-pedals" style="display:${showPedals ? "flex" : "none"}">
          <div class="dc-pedal-cluster">
            <button type="button" class="dc-pedal dc-pedal-lean" data-dc-pedal="leanBack">
              <span class="dc-pedal-top">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>
                <span class="font-disp dc-pedal-main">BACK</span>
              </span>
              <span class="dc-pedal-sub">Backflip</span>
            </button>
            <button type="button" class="dc-pedal dc-pedal-lean" data-dc-pedal="leanFwd">
              <span class="dc-pedal-top">
                <span class="font-disp dc-pedal-main">FWD</span>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>
              </span>
              <span class="dc-pedal-sub">Frontflip</span>
            </button>
          </div>
          <div class="dc-pedal-cluster">
            <button type="button" class="dc-pedal dc-pedal-brake" data-dc-pedal="brake">
              <span class="dc-pedal-top">
                <span class="font-disp dc-pedal-main">BRAKE</span>
              </span>
              <span class="dc-pedal-sub">Stop / Rev</span>
            </button>
            <button type="button" class="dc-pedal dc-pedal-gas" data-dc-pedal="gas">
              <span class="dc-pedal-top">
                <span class="font-disp dc-pedal-main">GAS</span>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>
              </span>
              <span class="dc-pedal-sub">Throttle</span>
            </button>
          </div>
        </div>
        <div class="dc-modal-backdrop" data-dc-modal style="display:none"></div>
      </div>`;

    canvas = hostEl.querySelector("#drive-crazy-canvas");
    ctx = canvas ? canvas.getContext("2d") : null;
    resize();

    hostEl.querySelector("[data-dc-home]").addEventListener("click", () => {
      stop();
      onExitGames();
    });
    hostEl.querySelector("[data-dc-levels]").addEventListener("click", (e) => {
      e.currentTarget.blur();
      openOverlay(overlayView === "levels" ? "none" : "levels");
    });
    hostEl.querySelector("[data-dc-uploaded]").addEventListener("click", (e) => {
      e.currentTarget.blur();
      openOverlay(overlayView === "uploaded" ? "none" : "uploaded");
    });
    hostEl.querySelector("[data-dc-creator]").addEventListener("click", (e) => {
      e.currentTarget.blur();
      openOverlay(overlayView === "creator" ? "none" : "creator");
    });
    hostEl.querySelector("[data-dc-pedals]").addEventListener("click", (e) => {
      const order = ["auto", "on", "off"];
      progress.pedalsMode = order[(order.indexOf(progress.pedalsMode || "auto") + 1) % order.length];
      saveProgress(progress);
      e.currentTarget.classList.toggle("active", progress.pedalsMode === "on");
      const lbl = e.currentTarget.querySelector("[data-dc-pedals-label]");
      if (lbl) lbl.textContent = formatPedalsLabel();
      const pedalsWrap = hostEl.querySelector(".dc-pedals");
      if (pedalsWrap) pedalsWrap.style.display = arePedalsVisible() ? "flex" : "none";
      e.currentTarget.blur();
    });
    hostEl.querySelector("[data-dc-restart]").addEventListener("click", (e) => {
      e.currentTarget.blur();
      restartLevel(e.shiftKey);
    });
    hostEl.querySelector("[data-dc-mute]").addEventListener("click", (e) => {
      e.currentTarget.blur();
      toggleDcMute(false);
    });

    const wirePedal = (selector, prop) => {
      const btn = hostEl.querySelector(selector);
      if (!btn) return;
      const down = (ev) => {
        ev.preventDefault();
        audio.ensureCtx();
        input[prop] = true;
        btn.classList.add("pressed");
      };
      const up = (ev) => {
        ev.preventDefault();
        input[prop] = keyFlags[prop].size > 0;
        btn.classList.remove("pressed");
      };
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("lostpointercapture", up);
    };
    wirePedal('[data-dc-pedal="leanBack"]', "leanBack");
    wirePedal('[data-dc-pedal="leanFwd"]', "leanFwd");
    wirePedal('[data-dc-pedal="brake"]', "brake");
    wirePedal('[data-dc-pedal="gas"]', "gas");

    syncOverlayUi();
  }

  function respawnAtCheckpoint() {
    if (!simState || simState.activeCheckpointIdx < 0) {
      restartLevel(true);
      return;
    }
    const st = simState;
    const base = normalizePlayableLevel(st.level);
    clearAllInputs();
    st.phase = "playing";
    st.crashReason = "";
    st.crashTimer = 0;
    st.respawns = (st.respawns || 0) + 1;

    const cpX = st.checkpointX ?? st.level.startX;
    const cpY = st.checkpointY ?? st.level.startY;
    Object.assign(st.car, {
      x: cpX,
      y: cpY + 26,
      vx: 0,
      vy: 0,
      angle: 0,
      va: 0,
      rearComp: 0,
      frontComp: 0,
      rearGrounded: false,
      frontGrounded: false,
      boostCool: 0,
      bounceCool: 0,
      prevVx: 0,
      prevGas: false,
      wheeliePopT: 0,
      recentBrakeHeat: 0,
      airAngleAccum: 0,
      airTime: 0,
      wasAirborne: false,
      wheelieTime: 0,
      wheelieCool: 0,
      stoppieTime: 0,
      stoppieCool: 0,
      nitroTimer: 0,
      leanVisual: 0
    });
    st.shatterParts = [];
    st.shake = 0;
    st.camX = cpX + 160;
    st.camY = cpY + 42;

    // Restore ahead-of-checkpoint crumble bridges, planks, crates & boulders
    for (let i = 0; i < st.planks.length; i++) {
      const p = st.planks[i];
      if ((p.restX ?? p.x) > cpX - 80 && base.planks[i]) {
        Object.assign(st.planks[i], { ...base.planks[i], id: i });
      }
    }
    for (let i = 0; i < st.crates.length; i++) {
      const orig = base.crates[i];
      if (orig && orig.x > cpX - 80) {
        Object.assign(st.crates[i], {
          ...orig,
          kind: orig.kind === "tnt" ? "tnt" : "wood",
          id: i,
          angle: 0,
          vx: 0,
          vy: 0,
          va: 0,
          broken: false
        });
      }
    }
    for (let i = 0; i < st.boulders.length; i++) {
      const orig = base.boulders[i];
      if (orig && orig.x > cpX - 80) {
        Object.assign(st.boulders[i], {
          ...orig,
          id: i,
          vx: 0,
          vy: 0,
          angle: 0,
          va: 0
        });
      }
    }
    for (let i = 0; i < st.seesaws.length; i++) {
      const orig = base.seesaws[i];
      if (orig && orig.pivotX > cpX - 180) {
        Object.assign(st.seesaws[i], { ...orig, id: i });
      }
    }

    spawnParticles(st.particles, cpX, cpY + 38, 16, "#4ADE80", 45, 175, 3, 6, -180);
    addPopup(st, "RESPAWN!", cpX, cpY + 76, "#4ADE80");
    syncOverlayUi();
  }

  function loadLevel(idx) {
    currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    playContext = { mode: "campaign", uploadedId: null, uploadedMeta: null };
    overlayView = "none";
    clearAllInputs();
    simState = cloneLevelRuntime(LEVELS[currentLevelIdx]);
    progress.lastLevel = LEVELS[currentLevelIdx].id;
    saveProgress(progress);
    renderShell();
  }

  function restartLevel(forceFull = false) {
    if (!forceFull && simState && simState.activeCheckpointIdx >= 0 && simState.phase !== "won") {
      respawnAtCheckpoint();
      return;
    }
    if (playContext.mode === "test") {
      startTestDrive();
      return;
    }
    if (playContext.mode === "uploaded" && playContext.uploadedMeta) {
      loadUploadedLevel(playContext.uploadedMeta, true);
      return;
    }
    loadLevel(currentLevelIdx);
  }

  function resize() {
    if (!canvas || !hostEl) return;
    viewW = Math.max(320, hostEl.clientWidth || window.innerWidth || 1280);
    viewH = Math.max(240, hostEl.clientHeight || window.innerHeight || 720);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    if (overlayView === "creator") {
      const cCanvas = hostEl.querySelector("[data-dc-creator-canvas]");
      if (cCanvas) renderCreatorCanvas(cCanvas);
    }
  }

  function loop(ts) {
    if (!active) return;
    rafId = requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const rawDt = Math.max(0.001, (ts - lastTs) / 1000);
    lastTs = ts;
    if (overlayView === "none") {
      stepSimulation(rawDt);
    }
    renderScene();
    updateHudMeters();
  }

  function start(levelNum) {
    active = true;
    const targetIdx = Number.isFinite(Number(levelNum))
      ? Math.max(0, Math.min(LEVELS.length - 1, Number(levelNum) - 1))
      : Math.max(0, Math.min(LEVELS.length - 1, (progress.lastLevel || 1) - 1));
    loadLevel(targetIdx);
    lastTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    active = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearAllInputs();
    audio.updateEngine(false, 0, false);
  }

  function handleKeyDown(e) {
    if (!active) return false;
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      if (e.code === "Escape") e.target.blur();
      return false;
    }
    const c = e.code;
    if (overlayView === "creator" && (c === "Delete" || c === "Backspace")) {
      if (deleteSelectedCreatorItem()) {
        e.preventDefault();
        syncOverlayUi();
        return true;
      }
    }
    if (overlayView !== "none") {
      if (c === "Escape") {
        e.preventDefault();
        overlayView = "none";
        syncOverlayUi();
        return true;
      }
      return false;
    }
    if (c === "KeyW" || c === "ArrowUp") {
      audio.ensureCtx();
      keyFlags.gas.add(c);
      input.gas = true;
      e.preventDefault();
      return true;
    }
    if (c === "KeyS" || c === "ArrowDown") {
      audio.ensureCtx();
      keyFlags.brake.add(c);
      input.brake = true;
      e.preventDefault();
      return true;
    }
    if (c === "KeyA" || c === "ArrowLeft") {
      audio.ensureCtx();
      keyFlags.leanBack.add(c);
      input.leanBack = true;
      e.preventDefault();
      return true;
    }
    if (c === "KeyD" || c === "ArrowRight") {
      audio.ensureCtx();
      keyFlags.leanFwd.add(c);
      input.leanFwd = true;
      e.preventDefault();
      return true;
    }
    if (c === "KeyR") {
      e.preventDefault();
      restartLevel(Boolean(e.shiftKey));
      return true;
    }
    if (c === "Space" || c === "Enter") {
      if (simState?.phase === "crashed") {
        e.preventDefault();
        restartLevel(false);
        return true;
      }
      if (simState?.phase === "won") {
        e.preventDefault();
        if (playContext.mode === "campaign" && currentLevelIdx < LEVELS.length - 1) loadLevel(currentLevelIdx + 1);
        else if (playContext.mode === "test") openOverlay("creator");
        else if (playContext.mode === "uploaded") openOverlay("uploaded");
        else openOverlay("levels");
        return true;
      }
    }
    if (c === "KeyM") {
      e.preventDefault();
      toggleDcMute(false);
      return true;
    }
    if (c === "Escape") {
      e.preventDefault();
      stop();
      onExitGames();
      return true;
    }
    return false;
  }

  function handleKeyUp(e) {
    if (!active) return;
    const c = e.code;
    if (keyFlags.gas.has(c)) {
      keyFlags.gas.delete(c);
      input.gas = keyFlags.gas.size > 0;
    }
    if (keyFlags.brake.has(c)) {
      keyFlags.brake.delete(c);
      input.brake = keyFlags.brake.size > 0;
    }
    if (keyFlags.leanBack.has(c)) {
      keyFlags.leanBack.delete(c);
      input.leanBack = keyFlags.leanBack.size > 0;
    }
    if (keyFlags.leanFwd.has(c)) {
      keyFlags.leanFwd.delete(c);
      input.leanFwd = keyFlags.leanFwd.size > 0;
    }
  }

  function getProgressSummary() {
    const completed = Object.keys(progress.stars).length;
    const totalStars = Object.values(progress.stars).reduce((acc, s) => acc + (Number(s) || 0), 0);
    return {
      completed,
      totalLevels: LEVELS.length,
      totalStars,
      maxStars: LEVELS.length * 3
    };
  }

  function renderPreview(targetCanvas) {
    if (!targetCanvas) return false;
    const pCtx = targetCanvas.getContext("2d");
    if (!pCtx) return false;
    const w = targetCanvas.width || 640;
    const h = targetCanvas.height || 360;
    const st = cloneLevelRuntime(LEVELS[0]);
    st.car.x = 760;
    st.car.y = 64;
    st.car.angle = 0.42;
    st.car.leanVisual = -0.6;
    st.car.nitroTimer = 1.0;
    st.car.rearComp = 6;
    st.car.frontComp = 1.5;
    st.car.rearSpin = 1.2;
    st.car.frontSpin = 1.9;
    if (st.checkpoints && st.checkpoints.length > 0) {
      st.checkpoints[0].passed = true;
    }
    st.particles.push(
      { x: 726, y: 46, size: 5.5, life: 0.72, maxLife: 1, color: "#38BDF8" },
      { x: 712, y: 38, size: 6.5, life: 0.52, maxLife: 1, color: "#F97316" },
      { x: 698, y: 30, size: 4.5, life: 0.34, maxLife: 1, color: "#CBD5E1" }
    );
    st.worldTime = 0.85;
    st.camX = 765;
    st.camY = 66;
    st.camZoom = clamp(Math.min(w / 580, h / 330), 0.65, 1.35);
    renderScene(st, pCtx, w, h, 1, true);
    return true;
  }

  return {
    start,
    stop,
    resize,
    renderPreview,
    handleKeyDown,
    handleKeyUp,
    getProgressSummary,
    setMuted: (m) => {
      audio.setMuted(m);
      progress.muted = audio.muted;
      saveProgress(progress);
      syncMuteButtonUi();
    },
    setVolume: (v) => {
      audio.setVolume(v);
      progress.volume = audio.volume;
      saveProgress(progress);
    }
  };
}
