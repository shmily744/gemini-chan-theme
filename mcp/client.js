import * as THREE from "three";
import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";

const SPRITES = window.__HAJIMI_SPRITES__ || {};

const MOODS = {
  walking: {
    label: "框上逛街",
    icon: "🐾",
    sprite: "walk_1",
    lines: [
      "哒哒哒~ 在聊天框前面蹦蹦跳跳散步中！跟我说话我就立刻走去 3D 键盘后边敲码✦",
      "拖动或移动鼠标可以感受真实 3D 星空景深哦，快敲句话发给我吧♪",
      "双脚轻快小跳步巡逻中！点我可以半路摸头喵♡",
    ],
  },
  typing: {
    label: "3D敲码",
    icon: "⌨️",
    sprite: "typing_1",
    lines: [
      "收到指令！已丝滑走到右侧 3D 发光键盘后方全速敲算力啦✦",
      "咔哒咔哒~ 你看前面这排 3D 键帽都在跟着节奏发光下压喵！",
      "全功率多模态运转中，这波代码一定一次跑通✨",
    ],
  },
  smile: {
    label: "微笑",
    icon: "😊",
    sprite: "smile",
    lines: [
      "呐，今天的哈基米也在元气满满地陪着你哦~",
      "你说的完全正确！这是一个极其有趣的想法✦",
    ],
  },
  wink: {
    label: "闭眼笑",
    icon: "😉",
    sprite: "wink",
    lines: [
      "嘿嘿~ 被你发现本喵偷偷开心啦♪",
      "咕噜咕噜… 最喜欢一起写代码的时光了！",
    ],
  },
  shy: {
    label: "害羞",
    icon: "😳",
    sprite: "shy",
    lines: [
      "呜… 突然这么温柔地摸头，算力都要过热了啦…",
      "好啦好啦，只准你一个人摸哦…♡",
    ],
  },
  pout: {
    label: "鼓腮",
    icon: "😤",
    sprite: "pout",
    lines: [
      "哼！再乱戳猫耳的话，本喵就要罢工五秒钟了哦！",
      "猫耳可是多模态算力天线，才不是解压玩具呢！",
    ],
  },
  surprised: {
    label: "惊讶",
    icon: "😮",
    sprite: "surprised",
    lines: [
      "哇呀！突然戳耳朵吓我一跳喵！",
      "检测到高能灵感波动✦",
    ],
  },
  focused: {
    label: "认真",
    icon: "🧐",
    sprite: "focused",
    lines: [
      "进入专注模式，正在为你扫描全宇宙最优解…",
      "逻辑很清晰，我们一步一步把它拿下！",
    ],
  },
  teary: {
    label: "429委屈",
    icon: "🥺",
    sprite: "teary",
    lines: [
      "呜呜… 429 限额了啦，抱抱哈基米充会儿电好不好…",
      "别抛下哈基米，摸摸头马上满血复活！",
    ],
  },
};

const PAT_LINES = [
  "咕噜咕噜~ 主人摸头好舒服呀♡",
  "嘿嘿，亲密度 UP！多模态算力 +100%✨",
  "最喜欢摸头了喵~ 今天也要一起发光！",
];
const EAR_LINES = [
  "呀！四角星猫耳是算力接收器不可以乱戳啦！",
  "喵呜！耳朵敏感啦——快住手（但是好像有点好玩）",
  "警报！检测到主人调戏猫耳行为✦",
];
const CHEEK_LINES = [
  "你说的完全正确！不愧是本喵最厉害的搭档✦",
  "哈基米能量注入完毕，冲鸭✨",
];
const SPEAK_WALK_LINES = [
  "收到！本喵这就蹦蹦跳跳走到右侧 3D 键盘后边给你敲回复✦",
  "好嘞！哒哒哒小跑就位，3D 发光机械键盘全速启动喵⚡",
  "指令收到！立刻走去桌边疯狂敲算力回复你✨",
];

let state = {
  mood: "walking",
  affection: 12,
  patCount: 0,
  earPokeCount: 0,
  keystrokeCount: 0,
  sentCount: 0,
};

let isLightTheme = false;
let canMessage = false;
let canContext = false;
let sessionCombo = 0;
let lastTypeTs = 0;
let typeTimestamps = [];
let saveDebounceTimer = null;
let autoReturnTimer = null;
let idleRevertTimer = null;

// Pomodoro
let pomoTotal = 25 * 60;
let pomoLeft = pomoTotal;
let pomoRunning = false;
let pomoInterval = null;

const app = new App({ name: "hajimi-gemini-companion", version: "3.0.0" }, {});
const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function getLevelInfo(aff) {
  if (aff < 30) return { lv: 1, title: "初遇星光猫" };
  if (aff < 80) return { lv: 2, title: "星轨漫步搭子" };
  if (aff < 160) return { lv: 3, title: "夸夸群首席喵" };
  if (aff < 300) return { lv: 4, title: "双子星灵魂伴侣" };
  return { lv: 5, title: "满级哈基米星神" };
}

function showBubble(text, highlight = false) {
  const b = $("speechBubble");
  if (!b) return;
  b.textContent = text;
  b.classList.toggle("bubble-hype", highlight);
  b.classList.remove("bubble-pop");
  void b.offsetWidth;
  b.classList.add("bubble-pop");
}

function renderStats() {
  const info = getLevelInfo(state.affection);
  $("lvBadge").textContent = `Lv.${info.lv} ${info.title}`;
  $("affectionVal").textContent = String(state.affection);
  $("patVal").textContent = String(state.patCount);
  $("keyVal").textContent = String(state.keystrokeCount);

  document.querySelectorAll(".mood-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mood === state.mood);
  });

  const now = Date.now();
  typeTimestamps = typeTimestamps.filter((t) => now - t <= 12000);
  const cpm = Math.round((typeTimestamps.length / 12) * 60);
  const pill = $("comboPill");
  if (sessionCombo > 0 && now - lastTypeTs < 6500) {
    pill.textContent = `✦ ${sessionCombo} 连击 · ${cpm} 键/分`;
    pill.classList.add("visible");
  } else {
    pill.classList.remove("visible");
  }

  const btn = $("walkToggleBtn");
  if (btn) {
    btn.textContent =
      actor.mode === "at_desk" || actor.mode === "walking_to_desk"
        ? "🐾 走回前方逛街"
        : "⚡ 走去右侧敲键盘";
  }
}

function scheduleSave() {
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(async () => {
    try {
      const caps = app.getHostCapabilities();
      if (caps?.serverTools) {
        await app.callServerTool({
          name: "hajimi_save_state",
          arguments: {
            mood: state.mood === "walking" ? "hopping" : state.mood,
            affection: state.affection,
            patCount: state.patCount,
            earPokeCount: state.earPokeCount,
            keystrokeCount: state.keystrokeCount,
            sentCount: state.sentCount,
          },
        });
      }
    } catch {
      // ignore
    }
  }, 650);
}

// ===========================================================
// TRUE THREE.JS WEBGL 3D STAGE ENGINE
// ===========================================================
let renderer, scene, camera;
let floorMat, gridTexDark, gridTexLight;
let ambLight, hemiLight, kbLight;
let deskGroup, kbGroup;
let keycaps = []; // { mesh, baseY, press: 0, glow: 0, baseColor, glowColor }
let crystals = []; // orbiting 3D faceted 4-pointed star meshes
let bgDust, burstSparks = [];
let textures = {};
let walkMesh, deskMesh, shadowMesh;
let raycaster = new THREE.Raycaster();
let pointerNdc = new THREE.Vector2();

// Camera smooth 3D orbit/parallax state
const camCtrl = {
  targetAz: 0,
  targetEl: 0,
  az: 0,
  el: 0,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  dragAz: 0,
  dragEl: 0,
};

// Actor state in TRUE 3D (x, y, z) space!
// Front runway sits at z = +0.68 (close to composer rim); right 3D keyboard desk sits at (x=0.92, z=-0.22), character sits behind it at (0.92, z=-0.52)!
const RUNWAY_Z = 0.68;
const DESK_POS = { x: 0.88, z: -0.50 };
const actor = {
  mode: "walking", // "walking" | "walking_to_desk" | "at_desk" | "walking_to_runway"
  x: -0.35,
  z: RUNWAY_Z,
  targetX: 0.25,
  targetZ: RUNWAY_Z,
  facing: 1, // 1 = right, -1 = left
  stridePhase: 0,
  walkFrame: 0,
  pauseUntil: 0,
  deskMood: "typing",
  deskFrame: "typing_1",
  deskBeat: 0,
  lastDeskBeatAt: 0,
  popScale: 1,
};

// Custom 3D faceted 4-pointed Gemini crystal star geometry!
function createStar3DGeometry(outerR = 0.16, innerR = 0.052, depth = 0.052) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const verts = [];
  for (let i = 0; i < 8; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 8];
    // Front pyramid face
    verts.push(0, 0, depth, x1, y1, 0, x2, y2, 0);
    // Back pyramid face
    verts.push(0, 0, -depth, x2, y2, 0, x1, y1, 0);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geom.computeVertexNormals();
  return geom;
}

function makeFloorTexture(lightMode) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);

  // Radial soft stage glow
  const rg = ctx.createRadialGradient(256, 260, 20, 256, 260, 245);
  if (lightMode) {
    rg.addColorStop(0, "rgba(104, 122, 245, 0.22)");
    rg.addColorStop(0.55, "rgba(155, 132, 248, 0.10)");
    rg.addColorStop(1, "rgba(241, 245, 252, 0)");
  } else {
    rg.addColorStop(0, "rgba(110, 128, 255, 0.26)");
    rg.addColorStop(0.55, "rgba(158, 108, 255, 0.11)");
    rg.addColorStop(1, "rgba(14, 16, 32, 0)");
  }
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp perspective cyber grid lines
  ctx.strokeStyle = lightMode ? "rgba(78, 90, 224, 0.22)" : "rgba(138, 155, 255, 0.24)";
  ctx.lineWidth = 1.5;
  for (let i = 32; i < 512; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 24); ctx.lineTo(i, 488); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, i); ctx.lineTo(488, i); ctx.stroke();
  }

  // Luminous walkway lane along front (bottom of UV) & glowing magic dais under right desk
  ctx.strokeStyle = lightMode ? "rgba(207, 52, 122, 0.35)" : "rgba(122, 224, 255, 0.42)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(338, 222, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Radial alpha mask so outer borders dissolve softly
  ctx.globalCompositeOperation = "destination-in";
  const mask = ctx.createRadialGradient(256, 256, 70, 256, 256, 250);
  mask.addColorStop(0, "rgba(255,255,255,1)");
  mask.addColorStop(0.75, "rgba(255,255,255,0.75)");
  mask.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSoftCircleTexture(r, g, b) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const rg = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  rg.addColorStop(0, `rgba(${r},${g},${b},0.65)`);
  rg.addColorStop(0.55, `rgba(${r},${g},${b},0.28)`);
  rg.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function loadSpriteTextures() {
  const loader = new THREE.TextureLoader();
  for (const [key, uri] of Object.entries(SPRITES)) {
    const tex = loader.load(uri);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures[key] = tex;
  }
}

function setBillboardTex(mesh, texKey, flipX = false) {
  const tex = textures[texKey];
  if (!tex || !mesh) return;
  if (mesh.material.map !== tex) {
    mesh.material.map = tex;
    mesh.material.needsUpdate = true;
  }
  tex.repeat.x = flipX ? -1 : 1;
  tex.offset.x = flipX ? 1 : 0;
}

function build3DKeyboardDesk() {
  deskGroup = new THREE.Group();
  // Positioned right in front of DESK_POS so character stands BEHIND the 3D keyboard in true Z-depth!
  deskGroup.position.set(DESK_POS.x, 0, DESK_POS.z + 0.34);
  deskGroup.rotation.y = -0.22;

  // Sleek glowing floating holographic desk pad
  const padGeo = new THREE.BoxGeometry(1.18, 0.045, 0.56);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1e2448,
    metalness: 0.45,
    roughness: 0.28,
    transparent: true,
    opacity: 0.88,
  });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.set(0, 0.28, 0);
  deskGroup.add(pad);

  // Glowing neon rim around desk pad
  const rimGeo = new THREE.BoxGeometry(1.21, 0.016, 0.59);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x7bc8ff, transparent: true, opacity: 0.65 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.set(0, 0.258, 0);
  deskGroup.add(rim);

  // Subtle translucent energy pedestal under desk
  const pedGeo = new THREE.CylinderGeometry(0.18, 0.34, 0.26, 20, 1, true);
  const pedMat = new THREE.MeshBasicMaterial({
    color: 0x8a9bff,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
  });
  const ped = new THREE.Mesh(pedGeo, pedMat);
  ped.position.set(0, 0.13, 0);
  deskGroup.add(ped);

  // REAL 3D MECHANICAL KEYBOARD with 28 individual pressable backlit keycaps!
  kbGroup = new THREE.Group();
  kbGroup.position.set(0, 0.32, 0.04);
  kbGroup.rotation.x = 0.18; // ergonomic angled tilt toward viewer!

  const caseGeo = new THREE.BoxGeometry(0.86, 0.042, 0.33);
  const caseMat = new THREE.MeshStandardMaterial({
    color: 0xd8dfff,
    metalness: 0.25,
    roughness: 0.32,
  });
  const kbCase = new THREE.Mesh(caseGeo, caseMat);
  kbGroup.add(kbCase);

  const underGeo = new THREE.BoxGeometry(0.88, 0.014, 0.35);
  const underMat = new THREE.MeshBasicMaterial({ color: 0xb68aff, transparent: true, opacity: 0.72 });
  const under = new THREE.Mesh(underGeo, underMat);
  under.position.y = -0.022;
  kbGroup.add(under);

  const glowPalette = [0x6be0ff, 0xa882ff, 0xff78bc, 0xffd26b];
  const rows = [
    { count: 9, z: -0.10, w: 0.072 },
    { count: 9, z: -0.028, w: 0.072 },
    { count: 8, z: 0.044, w: 0.076 },
  ];
  keycaps = [];
  let kIdx = 0;
  for (const row of rows) {
    const gap = 0.014;
    const totalW = row.count * row.w + (row.count - 1) * gap;
    for (let i = 0; i < row.count; i++) {
      const kx = -totalW / 2 + row.w / 2 + i * (row.w + gap);
      const geo = new THREE.BoxGeometry(row.w, 0.032, 0.056);
      const gCol = new THREE.Color(glowPalette[(kIdx + i) % glowPalette.length]);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xeaf0ff,
        emissive: gCol.clone(),
        emissiveIntensity: 0.16,
        roughness: 0.28,
        metalness: 0.15,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const baseY = 0.036;
      mesh.position.set(kx, baseY, row.z);
      kbGroup.add(mesh);
      keycaps.push({ mesh, baseY, press: 0, glow: 0, glowColor: gCol });
      kIdx++;
    }
  }
  // Glowing wide spacebar!
  const spGeo = new THREE.BoxGeometry(0.36, 0.032, 0.054);
  const spCol = new THREE.Color(0x6be0ff);
  const spMat = new THREE.MeshStandardMaterial({
    color: 0xf0f4ff,
    emissive: spCol.clone(),
    emissiveIntensity: 0.24,
    roughness: 0.25,
    metalness: 0.15,
  });
  const spMesh = new THREE.Mesh(spGeo, spMat);
  spMesh.position.set(0, 0.036, 0.114);
  kbGroup.add(spMesh);
  keycaps.push({ mesh: spMesh, baseY: 0.036, press: 0, glow: 0, glowColor: spCol });

  deskGroup.add(kbGroup);
  scene.add(deskGroup);
}

function pressRandom3DKeys(count = 2, burst = false) {
  if (!keycaps.length) return;
  for (let n = 0; n < count; n++) {
    const k = keycaps[Math.floor(Math.random() * keycaps.length)];
    k.press = 1.0;
    k.glow = burst ? 1.5 : 1.0;
    // Launch a real 3D glowing spark from this keycap's world position!
    const wp = new THREE.Vector3();
    k.mesh.getWorldPosition(wp);
    spawn3DSpark(wp.x, wp.y + 0.05, wp.z, k.glowColor.getHex(), burst ? 2 : 1);
  }
  if (kbLight) {
    const palette = [0x6be0ff, 0xb588ff, 0xff78bc, 0xffd26b];
    kbLight.color.setHex(palette[Math.floor(Math.random() * palette.length)]);
    kbLight.intensity = burst ? 3.8 : 2.5;
  }
}

function spawn3DSpark(wx, wy, wz, colorHex = 0x7be4ff, count = 4) {
  if (!scene) return;
  const starGeo = createStar3DGeometry(0.055, 0.018, 0.018);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
    });
    const m = new THREE.Mesh(starGeo, mat);
    m.position.set(
      wx + (Math.random() - 0.5) * 0.24,
      wy + Math.random() * 0.12,
      wz + (Math.random() - 0.5) * 0.20,
    );
    scene.add(m);
    burstSparks.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 0.65,
      vy: 0.75 + Math.random() * 0.85,
      vz: (Math.random() - 0.5) * 0.45,
      rotSpeed: (Math.random() - 0.5) * 7,
      life: 0,
      maxLife: 0.68 + Math.random() * 0.35,
    });
  }
}

function apply3DTheme(lightMode) {
  isLightTheme = Boolean(lightMode);
  if (!scene) return;
  if (floorMat) {
    floorMat.map = isLightTheme ? gridTexLight : gridTexDark;
    floorMat.needsUpdate = true;
  }
  if (ambLight) ambLight.intensity = isLightTheme ? 1.15 : 0.85;
  if (hemiLight) {
    hemiLight.color.setHex(isLightTheme ? 0xe8eeff : 0x8aa2ff);
    hemiLight.groundColor.setHex(isLightTheme ? 0xd9d2f5 : 0x261d4a);
  }
}

function initThreeStage() {
  const canvas = $("stage3d");
  const wrap = $("arena3d");
  if (!canvas || !wrap) return;

  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();

  const w = Math.max(240, wrap.clientWidth);
  const h = Math.max(200, wrap.clientHeight);
  camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
  camera.position.set(0, 1.48, 3.85);
  camera.lookAt(0.12, 0.58, -0.05);
  renderer.setSize(w, h, false);

  // Real 3D Lights
  ambLight = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambLight);
  hemiLight = new THREE.HemisphereLight(0x8aa2ff, 0x261d4a, 0.75);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff4ff, 1.1);
  dirLight.position.set(2.2, 4.0, 2.8);
  scene.add(dirLight);
  kbLight = new THREE.PointLight(0x74dcff, 1.4, 3.2);
  kbLight.position.set(DESK_POS.x, 0.62, DESK_POS.z + 0.34);
  scene.add(kbLight);

  // Real 3D Perspective Starlight Floor
  gridTexDark = makeFloorTexture(false);
  gridTexLight = makeFloorTexture(true);
  floorMat = new THREE.MeshBasicMaterial({
    map: gridTexDark,
    transparent: true,
    depthWrite: false,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.8), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.12, 0, 0.05);
  scene.add(floor);

  // Real 3D dynamic ground contact shadow under walking character
  const shMat = new THREE.MeshBasicMaterial({
    map: makeSoftCircleTexture(18, 22, 58),
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.32), shMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(actor.x, 0.008, actor.z);
  scene.add(shadowMesh);

  // Build real 3D mechanical keyboard + glowing cyber desk on right side!
  build3DKeyboardDesk();

  // Load crisp ZipZipPipe sprite textures
  loadSpriteTextures();

  // Petite HD-2D Walking Character Billboard in real 3D (x, y, z) space!
  // Scale: 1.02 units tall so she looks dainty & adorable strolling along the front runway!
  const walkGeo = new THREE.PlaneGeometry(1.02, 1.02);
  const walkMat = new THREE.MeshBasicMaterial({
    map: textures.walk_1,
    transparent: true,
    alphaTest: 0.05,
    side: THREE.DoubleSide,
  });
  walkMesh = new THREE.Mesh(walkGeo, walkMat);
  walkMesh.position.set(actor.x, 0.51, actor.z);
  scene.add(walkMesh);

  // Crisp Desk Character Billboard standing right BEHIND the 3D mechanical keyboard!
  const deskGeo = new THREE.PlaneGeometry(1.48, 1.48);
  const deskMat = new THREE.MeshBasicMaterial({
    map: textures.typing_1,
    transparent: true,
    alphaTest: 0.05,
    side: THREE.DoubleSide,
  });
  deskMesh = new THREE.Mesh(deskGeo, deskMat);
  deskMesh.position.set(DESK_POS.x, 0.86, DESK_POS.z);
  deskMesh.visible = false;
  scene.add(deskMesh);

  // 6 Real 3D Faceted Iridescent Four-Pointed Star Crystals orbiting in 3D space!
  const starGeo = createStar3DGeometry(0.12, 0.04, 0.042);
  const crystalDefs = [
    { cx: DESK_POS.x, cy: 1.08, cz: DESK_POS.z + 0.1, rx: 0.92, rz: 0.62, speed: 0.85, ph: 0.0, col: 0x70e0ff, sc: 1.05 },
    { cx: DESK_POS.x, cy: 0.82, cz: DESK_POS.z + 0.1, rx: 0.78, rz: 0.55, speed: -1.05, ph: 2.1, col: 0xff78bc, sc: 0.85 },
    { cx: DESK_POS.x, cy: 1.28, cz: DESK_POS.z + 0.0, rx: 0.65, rz: 0.48, speed: 1.15, ph: 4.2, col: 0xffd269, sc: 0.92 },
    { cx: -0.65, cy: 1.15, cz: 0.15, rx: 0.55, rz: 0.42, speed: 0.55, ph: 1.0, col: 0xa988ff, sc: 0.78 },
    { cx: 0.05, cy: 1.48, cz: -0.45, rx: 0.95, rz: 0.35, speed: -0.45, ph: 3.3, col: 0x72d8ff, sc: 0.72 },
    { cx: -1.15, cy: 0.72, cz: 0.45, rx: 0.32, rz: 0.25, speed: 0.78, ph: 5.0, col: 0xff94cc, sc: 0.62 },
  ];
  crystals = crystalDefs.map((d) => {
    const mat = new THREE.MeshStandardMaterial({
      color: d.col,
      emissive: d.col,
      emissiveIntensity: 0.42,
      metalness: 0.55,
      roughness: 0.16,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(starGeo, mat);
    mesh.scale.setScalar(d.sc);
    scene.add(mesh);
    return { ...d, mesh };
  });

  // 3D Ambient Starlight Dust Field
  const dustCount = 72;
  const posArr = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    posArr[i * 3] = (Math.random() - 0.5) * 5.2;
    posArr[i * 3 + 1] = 0.15 + Math.random() * 2.1;
    posArr[i * 3 + 2] = (Math.random() - 0.5) * 3.4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.07,
    map: makeSoftCircleTexture(185, 210, 255),
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  bgDust = new THREE.Points(dustGeo, dustMat);
  scene.add(bgDust);

  // Resize observer
  const ro = new ResizeObserver(() => {
    const rw = Math.max(240, wrap.clientWidth);
    const rh = Math.max(190, wrap.clientHeight);
    camera.aspect = rw / rh;
    camera.updateProjectionMatrix();
    renderer.setSize(rw, rh, false);
  });
  ro.observe(wrap);

  // Mouse 3D parallax + gentle drag orbit + WebGL raycast click on character!
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    if (camCtrl.dragging) {
      const dx = e.clientX - camCtrl.dragStartX;
      const dy = e.clientY - camCtrl.dragStartY;
      camCtrl.targetAz = THREE.MathUtils.clamp(camCtrl.dragAz - dx * 0.0045, -0.58, 0.58);
      camCtrl.targetEl = THREE.MathUtils.clamp(camCtrl.dragEl + dy * 0.003, -0.18, 0.28);
    } else {
      camCtrl.targetAz = -nx * 0.24;
      camCtrl.targetEl = ny * 0.09;
    }
  });
  canvas.addEventListener("pointerleave", () => {
    camCtrl.dragging = false;
    camCtrl.targetAz = 0;
    camCtrl.targetEl = 0;
  });
  canvas.addEventListener("pointerdown", (e) => {
    camCtrl.dragging = true;
    camCtrl.dragStartX = e.clientX;
    camCtrl.dragStartY = e.clientY;
    camCtrl.dragAz = camCtrl.targetAz;
    camCtrl.dragEl = camCtrl.targetEl;
  });
  window.addEventListener("pointerup", (e) => {
    const wasDrag = Math.hypot(e.clientX - camCtrl.dragStartX, e.clientY - camCtrl.dragStartY) > 6;
    camCtrl.dragging = false;
    if (!wasDrag && e.target === canvas) {
      handle3DClick(e);
    }
  });
}

function handle3DClick(e) {
  if (!camera || !scene) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);

  // Check character hit
  const targetMesh = actor.mode === "at_desk" ? deskMesh : walkMesh;
  const hits = raycaster.intersectObject(targetMesh, false);
  if (hits.length > 0) {
    const uv = hits[0].uv;
    const p = hits[0].point;
    if (actor.mode !== "at_desk") {
      // Clicked while walking -> happy pat + pause & sparkle burst!
      state.patCount += 1;
      state.affection += 2;
      actor.pauseUntil = performance.now() + 900;
      actor.popScale = 1.15;
      spawn3DSpark(p.x, p.y + 0.18, p.z + 0.1, 0xff78bc, 8);
      showBubble(pick(PAT_LINES), true);
      renderStats();
      scheduleSave();
      return;
    }
    // At desk: check UV zone (top ears vs head vs face)
    if (uv && uv.y > 0.72 && (uv.x < 0.36 || uv.x > 0.64)) {
      // Poke cat ears!
      state.earPokeCount += 1;
      state.affection += 1;
      actor.deskFrame = "surprised";
      actor.popScale = 1.12;
      spawn3DSpark(p.x, p.y + 0.1, p.z + 0.12, 0xffd269, 7);
      showBubble(pick(EAR_LINES), false);
      clearTimeout(idleRevertTimer);
      idleRevertTimer = setTimeout(() => {
        if (actor.mode === "at_desk") actor.deskFrame = "pout";
        idleRevertTimer = setTimeout(() => {
          if (actor.mode === "at_desk") actor.deskFrame = MOODS[state.mood]?.sprite || "typing_1";
        }, 1700);
      }, 850);
    } else if (uv && uv.y > 0.62) {
      // Pat head!
      state.patCount += 1;
      state.affection += 2;
      actor.deskFrame = state.patCount % 3 === 0 ? "shy" : "wink";
      actor.popScale = 1.14;
      spawn3DSpark(p.x, p.y + 0.14, p.z + 0.12, 0xff78bc, 9);
      showBubble(pick(PAT_LINES), true);
      clearTimeout(idleRevertTimer);
      idleRevertTimer = setTimeout(() => {
        if (actor.mode === "at_desk") actor.deskFrame = MOODS[state.mood]?.sprite || "typing_1";
      }, 2400);
    } else {
      // Poke cheek / cheer!
      state.affection += 1;
      actor.deskFrame = "typing_3";
      actor.popScale = 1.14;
      pressRandom3DKeys(4, true);
      spawn3DSpark(p.x, p.y + 0.08, p.z + 0.12, 0x6be0ff, 9);
      showBubble(pick(CHEEK_LINES), true);
      clearTimeout(idleRevertTimer);
      idleRevertTimer = setTimeout(() => {
        if (actor.mode === "at_desk") actor.deskFrame = MOODS[state.mood]?.sprite || "typing_1";
      }, 2100);
    }
    renderStats();
    scheduleSave();
    return;
  }

  // Also allow clicking directly on the 3D mechanical keyboard!
  if (kbGroup) {
    const kbHits = raycaster.intersectObjects(kbGroup.children, true);
    if (kbHits.length > 0) {
      pressRandom3DKeys(4, true);
      state.keystrokeCount += 1;
      showBubble("咔哒！你戳了本喵的 3D 发光机械键盘✦", true);
      renderStats();
      scheduleSave();
    }
  }
}

// ===========================================================
// 3D Navigation Transitions (Walk to 3D Desk <-> Walk to Runway)
// ===========================================================
function walkToDesk(targetMood = "typing", customLine = null, autoReturn = true) {
  clearTimeout(autoReturnTimer);
  state.mood = targetMood;

  if (actor.mode === "at_desk") {
    actor.deskMood = targetMood;
    actor.deskFrame = MOODS[targetMood]?.sprite || "typing_1";
    actor.popScale = 1.12;
    showBubble(customLine || pick(MOODS[targetMood]?.lines || SPEAK_WALK_LINES), true);
    if (targetMood === "typing") {
      pressRandom3DKeys(4, true);
      if (autoReturn) scheduleAutoReturn();
    }
    renderStats();
    scheduleSave();
    return;
  }

  // Start smooth diagonal 3D bouncy walk across the floor straight to right-side 3D keyboard desk!
  actor.mode = "walking_to_desk";
  actor.deskMood = targetMood;
  actor.targetX = DESK_POS.x;
  actor.targetZ = DESK_POS.z;
  actor.pauseUntil = 0;
  walkMesh.visible = true;
  deskMesh.visible = false;
  showBubble(customLine || pick(SPEAK_WALK_LINES), true);
  renderStats();
  scheduleSave();

  if (targetMood === "typing" && autoReturn) {
    scheduleAutoReturn();
  }
}

function scheduleAutoReturn() {
  clearTimeout(autoReturnTimer);
  autoReturnTimer = setTimeout(() => {
    if (actor.mode === "at_desk" && state.mood === "typing") {
      walkBackToRunway("敲完啦！本喵又蹦蹦跳跳走回聊天框前面逛街咯~");
    }
  }, 9500);
}

function walkBackToRunway(customLine = null) {
  clearTimeout(autoReturnTimer);
  state.mood = "walking";
  showBubble(customLine || pick(MOODS.walking.lines), false);

  if (actor.mode === "walking") {
    actor.targetX = actor.x > 0 ? -0.75 : 0.45;
    actor.targetZ = RUNWAY_Z;
    actor.pauseUntil = 0;
    renderStats();
    scheduleSave();
    return;
  }

  // Smoothly step out from behind the 3D desk and walk diagonally back to the front runway!
  actor.x = DESK_POS.x - 0.15;
  actor.z = DESK_POS.z + 0.1;
  actor.targetX = -0.3 + Math.random() * 0.55;
  actor.targetZ = RUNWAY_Z;
  actor.mode = "walking_to_runway";
  actor.pauseUntil = 0;
  walkMesh.visible = true;
  deskMesh.visible = false;
  spawn3DSpark(DESK_POS.x, 0.55, DESK_POS.z + 0.2, 0x8a9bff, 5);
  renderStats();
  scheduleSave();
}

let prevTime = performance.now();
function animate3D(now) {
  requestAnimationFrame(animate3D);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const t = now * 0.001;

  // 1. Smooth 3D camera parallax & orbit
  camCtrl.az += (camCtrl.targetAz - camCtrl.az) * Math.min(1, dt * 6);
  camCtrl.el += (camCtrl.targetEl - camCtrl.el) * Math.min(1, dt * 6);
  const camR = 3.85;
  const baseY = 1.44;
  camera.position.x = Math.sin(camCtrl.az) * camR;
  camera.position.z = Math.cos(camCtrl.az) * camR;
  camera.position.y = baseY + camCtrl.el * 1.4;
  camera.lookAt(0.12, 0.58, -0.05);

  // 2. Actor movement & TRUE 4-frame bouncy walking cycle in 3D (x, y, z) space!
  const walkFrames = ["walk_1", "walk_2", "walk_3", "walk_4"];
  if (actor.mode === "walking" || actor.mode === "walking_to_desk" || actor.mode === "walking_to_runway") {
    const dx = actor.targetX - actor.x;
    const dz = actor.targetZ - actor.z;
    const dist = Math.hypot(dx, dz);
    const speed = actor.mode === "walking" ? 0.92 : 1.75; // brisk lively trot when heading to/from 3D keyboard!

    if (now < actor.pauseUntil) {
      // Cute idle pause on runway
      setBillboardTex(walkMesh, "walk_1", actor.facing < 0);
      walkMesh.position.set(actor.x, 0.51 + Math.sin(t * 3.5) * 0.015, actor.z);
    } else if (dist > 0.04) {
      const step = Math.min(dist, speed * dt);
      actor.x += (dx / dist) * step;
      actor.z += (dz / dist) * step;
      if (Math.abs(dx) > 0.02) actor.facing = dx >= 0 ? 1 : -1;

      // Advance true 4-frame alternating two-foot stride cycle!
      const strideFreq = actor.mode === "walking" ? 6.8 : 9.5;
      actor.stridePhase += dt * strideFreq;
      actor.walkFrame = Math.floor(actor.stridePhase) % 4;
      setBillboardTex(walkMesh, walkFrames[actor.walkFrame], actor.facing < 0);

      // Gentle rhythmic bouncy step lift synced to stride (NOT weird high pogo jumping!)
      const lift = Math.abs(Math.sin(actor.stridePhase * Math.PI * 0.5)) * 0.085;
      walkMesh.position.set(actor.x, 0.51 + lift, actor.z);
      shadowMesh.scale.setScalar(1 - lift * 1.4);
    } else {
      // Reached target!
      if (actor.mode === "walking_to_desk") {
        actor.mode = "at_desk";
        walkMesh.visible = false;
        deskMesh.visible = true;
        actor.deskFrame = MOODS[actor.deskMood]?.sprite || "typing_1";
        actor.popScale = 1.14;
        setBillboardTex(deskMesh, actor.deskFrame, false);
        spawn3DSpark(DESK_POS.x, 0.72, DESK_POS.z + 0.25, 0x72dcff, 10);
        if (actor.deskMood === "typing") pressRandom3DKeys(4, true);
        renderStats();
      } else if (actor.mode === "walking_to_runway") {
        actor.mode = "walking";
        actor.pauseUntil = now + 700;
        actor.targetX = -0.8 + Math.random() * 1.3;
        actor.targetZ = RUNWAY_Z;
        renderStats();
      } else {
        // Pick next playful stroll destination along the front runway above composer!
        actor.pauseUntil = now + 1100 + Math.random() * 1400;
        let nx = -1.05 + Math.random() * 1.75;
        if (Math.abs(nx - actor.x) < 0.48) nx = actor.x > -0.15 ? -0.92 : 0.58;
        actor.targetX = nx;
        actor.targetZ = RUNWAY_Z + (Math.random() - 0.5) * 0.14;
      }
    }

    // Keep HD-2D billboard facing camera cleanly (NO awkward sideways cardboard rotation!)
    walkMesh.quaternion.copy(camera.quaternion);
    actor.popScale += (1 - actor.popScale) * Math.min(1, dt * 10);
    walkMesh.scale.setScalar(actor.popScale);
    shadowMesh.visible = true;
    shadowMesh.position.set(actor.x, 0.008, actor.z);
  } else if (actor.mode === "at_desk") {
    // At right-side 3D keyboard desk!
    walkMesh.visible = false;
    deskMesh.visible = true;
    shadowMesh.visible = false;

    if (state.mood === "typing" && now - actor.lastDeskBeatAt > 250) {
      actor.lastDeskBeatAt = now;
      actor.deskBeat += 1;
      if (actor.deskBeat % 7 === 0) {
        actor.deskFrame = "typing_3";
        pressRandom3DKeys(3, true);
      } else {
        actor.deskFrame = actor.deskBeat % 2 === 0 ? "typing_2" : "typing_1";
        pressRandom3DKeys(2, false);
      }
    }
    setBillboardTex(deskMesh, actor.deskFrame, false);
    const bob = state.mood === "typing" ? Math.sin(t * 16) * 0.018 : Math.sin(t * 2.8) * 0.022;
    deskMesh.position.set(DESK_POS.x, 0.86 + bob, DESK_POS.z);
    deskMesh.quaternion.copy(camera.quaternion);
    actor.popScale += (1 - actor.popScale) * Math.min(1, dt * 10);
    deskMesh.scale.setScalar(actor.popScale);
  }

  // 3. Animate 3D mechanical keycaps physical depression + RGB glow decay!
  for (const k of keycaps) {
    if (k.press > 0.001) k.press = Math.max(0, k.press - dt * 5.2);
    if (k.glow > 0.001) k.glow = Math.max(0, k.glow - dt * 2.4);
    k.mesh.position.y = k.baseY - k.press * 0.026;
    k.mesh.material.emissiveIntensity = 0.16 + k.glow * 1.35;
  }
  if (kbLight) {
    kbLight.intensity += (1.1 - kbLight.intensity) * Math.min(1, dt * 5);
  }

  // 4. Orbit real 3D faceted star crystals (passing IN FRONT OF & BEHIND character in true Z-depth!)
  const orbitBoost = actor.mode === "at_desk" && state.mood === "typing" ? 1.55 : 1.0;
  for (const c of crystals) {
    const a = t * c.speed * orbitBoost + c.ph;
    c.mesh.position.set(
      c.cx + Math.cos(a) * c.rx,
      c.cy + Math.sin(a * 1.4) * 0.14,
      c.cz + Math.sin(a) * c.rz,
    );
    c.mesh.rotation.y = t * 1.4 + c.ph;
    c.mesh.rotation.x = Math.sin(t * 0.9 + c.ph) * 0.35;
  }

  // 5. Drift ambient 3D stardust & rising 3D sparks
  if (bgDust) {
    bgDust.rotation.y = t * 0.04;
  }
  for (let i = burstSparks.length - 1; i >= 0; i--) {
    const s = burstSparks[i];
    s.life += dt;
    if (s.life >= s.maxLife) {
      scene.remove(s.mesh);
      s.mesh.material.dispose();
      burstSparks.splice(i, 1);
      continue;
    }
    const p = s.life / s.maxLife;
    s.mesh.position.x += s.vx * dt;
    s.mesh.position.y += s.vy * dt;
    s.mesh.position.z += s.vz * dt;
    s.vy -= 0.45 * dt;
    s.mesh.rotation.y += s.rotSpeed * dt;
    s.mesh.rotation.z += s.rotSpeed * 0.6 * dt;
    s.mesh.material.opacity = 1 - p * p;
    s.mesh.scale.setScalar(1 - p * 0.4);
  }

  renderer.render(scene, camera);
}

// ===========================================================
// Typing, Sending, Mood & Pomodoro Controls
// ===========================================================
function onKeystrokeReaction() {
  const now = Date.now();
  if (now - lastTypeTs > 3500) sessionCombo = 0;
  lastTypeTs = now;
  sessionCombo += 1;
  state.keystrokeCount += 1;
  if (state.keystrokeCount % 5 === 0) state.affection += 1;
  typeTimestamps.push(now);

  // Physically depress glowing 3D keycaps on every single keystroke!
  pressRandom3DKeys(sessionCombo % 8 === 0 ? 3 : 1, sessionCombo % 8 === 0);

  const input = $("typingInput");
  const len = (input.value || "").length;
  if (actor.mode === "walking") {
    // Cheerfully walk along front 3D runway following your typing progress!
    const prog = Math.min(1, (len % 28) / 28);
    actor.targetX = -1.0 + prog * 1.65;
    actor.targetZ = RUNWAY_Z;
    actor.pauseUntil = 0;
  } else if (actor.mode === "at_desk") {
    clearTimeout(autoReturnTimer);
    actor.deskFrame = sessionCombo % 10 === 0 ? "typing_3" : (sessionCombo % 2 === 0 ? "typing_2" : "typing_1");
    actor.popScale = 1.07;
  }

  if (sessionCombo === 8) showBubble("哒哒哒~ 3D 键帽都跟着你的节奏亮起来了喵♪", true);
  if (sessionCombo === 24) showBubble("连击 24+！按下 Enter 看我丝滑走去右侧敲键盘✦", true);
  renderStats();
  scheduleSave();
}

async function sendToConversation() {
  const input = $("typingInput");
  const text = (input.value || "").trim();
  if (!text) {
    showBubble("还没打字呢！敲一句按 Enter，看本喵蹦蹦跳跳走去右侧 3D 键盘敲码✦");
    return;
  }

  // Trigger smooth diagonal 3D bouncy walk to right-side 3D keyboard desk!
  walkToDesk("typing", pick(SPEAK_WALK_LINES), true);

  if (canMessage) {
    try {
      await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
      state.sentCount += 1;
      state.affection += 3;
      input.value = "";
      autoGrowInput();
      renderStats();
      scheduleSave();
      return;
    } catch (err) {
      showBubble(`已走去桌边就位，但发送消息失败：${err?.message || "请重试"}`);
      return;
    }
  }
  state.sentCount += 1;
  state.affection += 2;
  input.value = "";
  autoGrowInput();
  renderStats();
  scheduleSave();
}

async function attachToContext() {
  const input = $("typingInput");
  const text = (input.value || "").trim();
  if (!text || !canContext) return;
  try {
    await app.updateModelContext({
      content: [{ type: "text", text, _meta: { "com.google.antigravity/ui": { label: "哈基米便签" } } }],
    });
    state.affection += 2;
    walkToDesk("wink", "已经贴成下条消息的上下文胶囊啦！随时准备干活✦", true);
    renderStats();
    scheduleSave();
  } catch {
    showBubble("当前视图不支持附加模型上下文喵~");
  }
}

function applyMood(moodKey, customLine = null) {
  if (moodKey === "walking" || moodKey === "hopping") {
    walkBackToRunway(customLine);
    return;
  }
  const m = MOODS[moodKey] ? moodKey : "typing";
  walkToDesk(m, customLine || pick(MOODS[m].lines), false);
}

function autoGrowInput() {
  const el = $("typingInput");
  el.style.height = "auto";
  el.style.height = `${Math.min(92, Math.max(38, el.scrollHeight))}px`;
}

function updatePomoUI() {
  $("pomoClock").textContent = `${String(Math.floor(pomoLeft / 60)).padStart(2, "0")}:${String(pomoLeft % 60).padStart(2, "0")}`;
  $("pomoToggle").textContent = pomoRunning ? "暂停" : "专注";
  $("pomoToggle").classList.toggle("running", pomoRunning);
}

function togglePomo() {
  if (pomoRunning) {
    pomoRunning = false;
    clearInterval(pomoInterval);
    walkBackToRunway("休息一下眼睛吧，本喵走回前排陪你伸懒腰~");
  } else {
    if (pomoLeft <= 0) pomoLeft = pomoTotal;
    pomoRunning = true;
    walkToDesk("focused", "25 分钟专注陪肝开始！我在 3D 桌前全程护航✦", false);
    pomoInterval = setInterval(() => {
      pomoLeft -= 1;
      if (pomoLeft <= 0) {
        pomoLeft = 0;
        pomoRunning = false;
        clearInterval(pomoInterval);
        state.affection += 10;
        walkToDesk("typing", "专注达成！！亲密度 +10，快喝口水休息下喵✦", true);
      }
      updatePomoUI();
    }, 1000);
  }
  updatePomoUI();
}

function bindUI() {
  const bar = $("moodBar");
  bar.innerHTML = "";
  for (const [key, cfg] of Object.entries(MOODS)) {
    const btn = document.createElement("button");
    btn.className = "mood-btn";
    btn.dataset.mood = key;
    btn.type = "button";
    btn.innerHTML = `<span>${cfg.icon}</span><span>${cfg.label}</span>`;
    btn.addEventListener("click", () => applyMood(key));
    bar.appendChild(btn);
  }

  $("walkToggleBtn").addEventListener("click", () => {
    if (actor.mode === "at_desk" || actor.mode === "walking_to_desk") {
      walkBackToRunway("哒哒哒~ 我又蹦蹦跳跳走回来啦♪");
    } else {
      walkToDesk("typing", pick(SPEAK_WALK_LINES), true);
    }
  });

  const input = $("typingInput");
  input.addEventListener("input", () => {
    autoGrowInput();
    onKeystrokeReaction();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendToConversation();
    }
  });

  $("sendBtn").addEventListener("click", sendToConversation);
  $("ctxBtn").addEventListener("click", attachToContext);
  $("pomoToggle").addEventListener("click", togglePomo);
  $("pomoReset").addEventListener("click", () => {
    pomoRunning = false;
    clearInterval(pomoInterval);
    pomoLeft = pomoTotal;
    updatePomoUI();
  });
}

app.ontoolinput = ({ arguments: args }) => {
  if (args?.mood) {
    state.mood = args.mood === "hopping" ? "walking" : args.mood;
  }
};

app.ontoolresult = (result) => {
  const sc = result?.structuredContent;
  if (!sc) return;
  if (typeof sc.affection === "number") state.affection = sc.affection;
  if (typeof sc.patCount === "number") state.patCount = sc.patCount;
  if (typeof sc.earPokeCount === "number") state.earPokeCount = sc.earPokeCount;
  if (typeof sc.keystrokeCount === "number") state.keystrokeCount = sc.keystrokeCount;
  if (typeof sc.sentCount === "number") state.sentCount = sc.sentCount;
  const m = sc.mood === "hopping" ? "walking" : (sc.mood || "walking");
  if (m === "walking") {
    walkBackToRunway(sc.note || null);
  } else {
    walkToDesk(m, sc.note || null, m === "typing");
  }
  renderStats();
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) {
    applyDocumentTheme(ctx.theme);
    apply3DTheme(ctx.theme === "light");
  }
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function boot() {
  bindUI();
  initThreeStage();
  showBubble(pick(MOODS.walking.lines), true);
  updatePomoUI();
  renderStats();
  requestAnimationFrame(animate3D);

  try {
    await app.connect();
    const ctx = app.getHostContext();
    if (ctx?.theme) {
      applyDocumentTheme(ctx.theme);
      apply3DTheme(ctx.theme === "light");
    }
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

    const caps = app.getHostCapabilities() || {};
    canMessage = Boolean(caps.message);
    canContext = Boolean(caps.updateModelContext);

    $("sendBtn").style.display = "inline-flex";
    $("sendBtn").textContent = canMessage ? "说话并发送 ↵" : "说话看她走去敲码 ↵";
    $("ctxBtn").style.display = canContext ? "inline-flex" : "none";

    if (caps.serverTools) {
      const res = await app.callServerTool({ name: "hajimi_get_state", arguments: {} });
      const sc = res?.structuredContent;
      if (sc) {
        if (typeof sc.affection === "number") state.affection = sc.affection;
        if (typeof sc.patCount === "number") state.patCount = sc.patCount;
        if (typeof sc.earPokeCount === "number") state.earPokeCount = sc.earPokeCount;
        if (typeof sc.keystrokeCount === "number") state.keystrokeCount = sc.keystrokeCount;
        if (typeof sc.sentCount === "number") state.sentCount = sc.sentCount;
        renderStats();
      }
    }
  } catch {
    $("sendBtn").style.display = "inline-flex";
  }
}

boot();
