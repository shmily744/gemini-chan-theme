import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";

const SPRITES = window.__HAJIMI_SPRITES__ || {};

const MOODS = {
  hopping: {
    label: "框上蹦跶",
    icon: "🐾",
    sprite: "chibi_hop",
    lines: [
      "蹦哒蹦哒~ 快在聊天框里跟我说话，我立刻跳去右边敲键盘✦",
      "哒哒哒在输入框上巡逻中！打字的时候本喵会盯着你哦♪",
      "随时准备起跳干活！点我还可以半空抓猫摸头喵♡",
    ],
  },
  typing: {
    label: "侧边敲码",
    icon: "⌨️",
    sprite: "typing_1",
    lines: [
      "收到指令！本喵已经丝滑蹦到右侧桌前全速敲算力啦✦",
      "咔哒咔哒~ 发光小键盘全功率运转中，灵感源源不断喵！",
      "一边敲键盘一边给你加油，这波绝对稳过✨",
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
  "半空被抓到摸头啦！呜哇好开心♡",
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

const SPEAK_LEAP_LINES = [
  "收到！咻——丝滑蹦到右边全速敲键盘回复你啦✦",
  "好嘞！看我一个优雅大跳去桌边疯狂输出算力喵⚡",
  "指令收到！这就蹦到侧边发光键盘上给你敲出神回复✨",
];

const TYPE_MILESTONES = [
  [6, "哇你在打字啦！本喵在框顶跟着你蹦跶加油♪"],
  [18, "手速起飞！快按下回车看我丝滑起跳去敲键盘✦"],
  [36, "连击 36+！本喵已经蓄力准备大跳啦🔥"],
];

let state = {
  mood: "hopping",
  affection: 12,
  patCount: 0,
  earPokeCount: 0,
  keystrokeCount: 0,
  sentCount: 0,
};

let canMessage = false;
let canContext = false;
let currentDeskSprite = "typing_1";
let sessionCombo = 0;
let lastTypeTs = 0;
let typeTimestamps = [];
let saveDebounceTimer = null;
let typingAnimTimer = null;
let autoReturnTimer = null;
let idleRevertTimer = null;

// Focus timer
let pomoTotal = 25 * 60;
let pomoLeft = pomoTotal;
let pomoRunning = false;
let pomoInterval = null;

// ===========================================================
// 60fps Physics Actor Engine (Chibi hopping on composer rim
// -> silky parabolic leap to right desk -> typing!)
// ===========================================================
// Modes: "hopping" | "leaping_to_desk" | "at_desk" | "leaping_to_rim"
let actorMode = "hopping";
const phys = {
  x: 110,        // px relative to stage-overlay left
  y: 0,          // px offset ABOVE composer top rim (0 = feet touching composer rim, negative = in air)
  facing: 1,     // 1 = right, -1 = left
  scaleX: 1,
  scaleY: 1,
  rot: 0,
  // active arc
  arcActive: false,
  arcStart: 0,
  arcDur: 520,
  fromX: 110,
  toX: 110,
  fromY: 0,
  toY: 0,
  peakH: 64,
  onArcEnd: null,
  // squash spring
  squashStart: 0,
  squashDur: 240,
  squashType: null, // "land" | "crouch"
  nextHopAt: 0,
  lastTrailAt: 0,
};

const app = new App({ name: "hajimi-gemini-companion", version: "2.0.0" }, {});
const $ = (id) => document.getElementById(id);

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getLevelInfo(aff) {
  if (aff < 30) return { lv: 1, title: "初遇星光猫" };
  if (aff < 80) return { lv: 2, title: "蹦跶敲码搭子" };
  if (aff < 160) return { lv: 3, title: "夸夸群首席喵" };
  if (aff < 300) return { lv: 4, title: "双子星灵魂伴侣" };
  return { lv: 5, title: "满级哈基米星神" };
}

function getBounds() {
  const world = $("worldStage");
  const comp = $("composerBox");
  const desk = $("deskWrap");
  if (!world || !comp) return { w: 340, rimY: 260, minX: 48, maxX: 290, deskX: 255, deskY: -34 };
  const wr = world.getBoundingClientRect();
  const cr = comp.getBoundingClientRect();
  const dr = desk ? desk.getBoundingClientRect() : null;
  const rimY = cr.top - wr.top + 8; // feet visually perched right onto composer top border!
  const minX = Math.max(46, cr.left - wr.left + 44);
  const maxX = Math.min(wr.width - 46, cr.right - wr.left - 44);
  const deskX = dr ? (dr.left + dr.width * 0.5 - wr.left) : wr.width * 0.72;
  const deskY = dr ? (dr.bottom - wr.top - rimY - 12) : -28;
  return { w: wr.width, h: wr.height, rimY, minX, maxX, deskX, deskY };
}

function spawnParticlesAtPx(px, py, glyphs, count = 5) {
  const layer = $("particles");
  if (!layer) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "particle";
    el.textContent = glyphs[i % glyphs.length];
    const ox = (Math.random() - 0.5) * 26;
    const oy = (Math.random() - 0.5) * 14;
    const dx = (Math.random() - 0.5) * 62;
    const dy = -(34 + Math.random() * 64);
    el.style.left = `${px + ox}px`;
    el.style.top = `${py + oy}px`;
    el.style.setProperty("--dx", `${dx}px`);
    el.style.setProperty("--dy", `${dy}px`);
    el.style.fontSize = `${12 + Math.floor(Math.random() * 8)}px`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }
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

function setDeskSprite(name, animClass = "") {
  const img = $("deskImg");
  if (!img || !SPRITES[name]) return;
  if (currentDeskSprite !== name) {
    currentDeskSprite = name;
    img.src = SPRITES[name];
  }
  const wrap = $("deskWrap");
  if (animClass && wrap) {
    wrap.classList.remove("anim-pat", "anim-poke", "anim-type-l", "anim-type-r", "anim-burst");
    void wrap.offsetWidth;
    wrap.classList.add(animClass);
  }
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

  const toggleBtn = $("leapDemoBtn");
  if (toggleBtn) {
    toggleBtn.textContent = actorMode === "at_desk" || actorMode === "leaping_to_desk"
      ? "🐾 跳回框上蹦跶"
      : "⚡ 蹦去右边敲键盘";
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
            mood: state.mood,
            affection: state.affection,
            patCount: state.patCount,
            earPokeCount: state.earPokeCount,
            keystrokeCount: state.keystrokeCount,
            sentCount: state.sentCount,
          },
        });
      }
    } catch {
      // ignore if closing
    }
  }, 650);
}

// Start a silky parabolic jump arc
function launchArc(toX, toY, peakH, durMs, onEnd = null) {
  const now = performance.now();
  phys.arcActive = true;
  phys.arcStart = now;
  phys.arcDur = durMs;
  phys.fromX = phys.x;
  phys.toX = toX;
  phys.fromY = phys.y;
  phys.toY = toY;
  phys.peakH = peakH;
  phys.onArcEnd = onEnd;
  if (Math.abs(toX - phys.x) > 8) {
    phys.facing = toX >= phys.x ? 1 : -1;
  }
}

function triggerSquash(type, durMs = 230) {
  phys.squashType = type;
  phys.squashStart = performance.now();
  phys.squashDur = durMs;
}

function setDeskVisible(visible) {
  const desk = $("deskWrap");
  const chibi = $("chibiActor");
  const shadow = $("chibiShadow");
  if (desk) {
    desk.classList.toggle("visible", visible);
  }
  if (chibi) {
    chibi.style.opacity = visible ? "0" : "1";
    chibi.style.pointerEvents = visible ? "none" : "auto";
  }
  if (shadow) {
    shadow.style.opacity = visible ? "0" : "";
  }
}

function startDeskTypingLoop(durationMs = 8500, autoReturn = true) {
  clearInterval(typingAnimTimer);
  clearTimeout(autoReturnTimer);
  let beat = 0;
  const step = () => {
    if (actorMode !== "at_desk" || state.mood !== "typing") return;
    beat += 1;
    const b = getBounds();
    if (beat % 7 === 0) {
      setDeskSprite("typing_3", "anim-burst");
      spawnParticlesAtPx(b.deskX, b.rimY + b.deskY - 58, ["✦", "✨", "♡", "★"], 6);
    } else if (beat % 2 === 0) {
      setDeskSprite("typing_2", "anim-type-l");
      spawnParticlesAtPx(b.deskX - 24, b.rimY + b.deskY - 38, ["✦", "♪"], 2);
    } else {
      setDeskSprite("typing_1", "anim-type-r");
      spawnParticlesAtPx(b.deskX + 24, b.rimY + b.deskY - 38, ["✦", "·"], 2);
    }
  };
  step();
  typingAnimTimer = setInterval(step, 260);

  if (autoReturn) {
    autoReturnTimer = setTimeout(() => {
      if (actorMode === "at_desk" && state.mood === "typing") {
        leapBackToRim("敲完啦！我又蹦回聊天框上陪你玩咯~");
      }
    }, durationMs);
  }
}

function leapToSideDesk(targetMood = "typing", customLine = null, autoReturn = true) {
  clearTimeout(autoReturnTimer);
  clearInterval(typingAnimTimer);
  state.mood = targetMood;
  const b = getBounds();

  if (actorMode === "at_desk") {
    setDeskVisible(true);
    setDeskSprite(MOODS[targetMood]?.sprite || "typing_1", "anim-burst");
    showBubble(customLine || pick(MOODS[targetMood]?.lines || SPEAK_LEAP_LINES), true);
    if (targetMood === "typing") startDeskTypingLoop(8500, autoReturn);
    renderStats();
    scheduleSave();
    return;
  }

  actorMode = "leaping_to_desk";
  setDeskVisible(false);
  showBubble(customLine || pick(SPEAK_LEAP_LINES), true);
  triggerSquash("crouch", 130);
  renderStats();

  setTimeout(() => {
    const b2 = getBounds();
    spawnParticlesAtPx(phys.x, b2.rimY - 12, ["✦", "✨", "⚡"], 6);
    launchArc(b2.deskX, b2.deskY, 108, 620, () => {
      actorMode = "at_desk";
      setDeskVisible(true);
      setDeskSprite(MOODS[targetMood]?.sprite || "typing_1", "anim-burst");
      spawnParticlesAtPx(b2.deskX, b2.rimY + b2.deskY - 56, ["✦", "✨", "♡", "★"], 9);
      if (targetMood === "typing") {
        startDeskTypingLoop(8500, autoReturn);
      }
      renderStats();
    });
  }, 115);
  scheduleSave();
}

function leapBackToRim(customLine = null) {
  clearTimeout(autoReturnTimer);
  clearInterval(typingAnimTimer);
  state.mood = "hopping";
  const b = getBounds();

  if (actorMode === "hopping") {
    showBubble(customLine || pick(MOODS.hopping.lines), true);
    const dest = phys.x > (b.minX + b.maxX) / 2 ? b.minX + 26 : b.maxX - 26;
    launchArc(dest, 0, 72, 480, () => {
      triggerSquash("land", 220);
      spawnParticlesAtPx(phys.x, b.rimY - 6, ["✦", "♡"], 4);
    });
    renderStats();
    scheduleSave();
    return;
  }

  actorMode = "leaping_to_rim";
  phys.x = b.deskX;
  phys.y = b.deskY;
  setDeskVisible(false);
  spawnParticlesAtPx(b.deskX, b.rimY + b.deskY - 40, ["✦", "✨"], 6);
  showBubble(customLine || pick(MOODS.hopping.lines), false);
  const landX = b.minX + (b.maxX - b.minX) * (0.28 + Math.random() * 0.36);
  launchArc(landX, 0, 96, 580, () => {
    actorMode = "hopping";
    triggerSquash("land", 240);
    spawnParticlesAtPx(phys.x, b.rimY - 6, ["✦", "✨", "♡"], 5);
    phys.nextHopAt = performance.now() + 1400;
    renderStats();
  });
  renderStats();
  scheduleSave();
}

function tickPhysics(now) {
  const b = getBounds();

  if (phys.arcActive) {
    const rawT = Math.min(1, (now - phys.arcStart) / phys.arcDur);
    // Smooth horizontal ease-in-out
    const tx = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
    phys.x = phys.fromX + (phys.toX - phys.fromX) * tx;
    // True parabolic gravity arc: linear baseline + -4 * peakH * t * (1 - t)
    const baseY = phys.fromY + (phys.toY - phys.fromY) * rawT;
    phys.y = baseY - 4 * phys.peakH * rawT * (1 - rawT);

    // Mid-air joyful stretch & directional tilt
    const airFactor = Math.sin(rawT * Math.PI);
    phys.scaleX = 1 - 0.08 * airFactor;
    phys.scaleY = 1 + 0.10 * airFactor;
    phys.rot = (0.5 - rawT) * -18 * phys.facing;

    // Emit starlight trail during big leaps!
    if ((actorMode === "leaping_to_desk" || actorMode === "leaping_to_rim") && now - phys.lastTrailAt > 58) {
      phys.lastTrailAt = now;
      spawnParticlesAtPx(phys.x, b.rimY + phys.y - 36, ["✦", "·", "✨"], 2);
    }

    if (rawT >= 1) {
      phys.arcActive = false;
      phys.x = phys.toX;
      phys.y = phys.toY;
      phys.scaleX = 1;
      phys.scaleY = 1;
      phys.rot = 0;
      const cb = phys.onArcEnd;
      phys.onArcEnd = null;
      if (cb) cb();
    }
  } else if (actorMode === "hopping") {
    // Clamp inside resized composer bounds
    phys.x = Math.max(b.minX, Math.min(b.maxX, phys.x));
    phys.y = 0;
    phys.rot = 0;

    // Apply elastic landing squash or takeoff crouch
    if (phys.squashType && now - phys.squashStart < phys.squashDur) {
      const st = (now - phys.squashStart) / phys.squashDur;
      if (phys.squashType === "land") {
        const w = Math.sin(st * Math.PI) * Math.exp(-st * 2.2);
        phys.scaleX = 1 + 0.22 * w;
        phys.scaleY = 1 - 0.20 * w;
      } else {
        const w = Math.sin(st * Math.PI);
        phys.scaleX = 1 + 0.16 * w;
        phys.scaleY = 1 - 0.18 * w;
      }
    } else {
      phys.squashType = null;
      // Gentle playful idle breathe bounce on the rim
      const breathe = Math.sin(now / 260) * 0.03;
      phys.scaleX = 1 - breathe * 0.5;
      phys.scaleY = 1 + breathe;
    }

    // Autonomous playful hopping left <-> right across the composer top edge!
    if (now >= phys.nextHopAt) {
      const span = Math.max(40, b.maxX - b.minX);
      // Pick a lively new spot at least 55px away along the composer rim
      let targetX = b.minX + Math.random() * span;
      if (Math.abs(targetX - phys.x) < 55) {
        targetX = phys.x > b.minX + span * 0.5 ? b.minX + span * 0.18 : b.minX + span * 0.82;
      }
      triggerSquash("crouch", 130);
      phys.nextHopAt = now + 1500 + Math.random() * 1400;
      setTimeout(() => {
        if (actorMode !== "hopping" || phys.arcActive) return;
        const dist = Math.abs(targetX - phys.x);
        const peak = 52 + Math.min(44, dist * 0.26);
        const dur = 430 + Math.min(200, dist * 0.7);
        launchArc(targetX, 0, peak, dur, () => {
          triggerSquash("land", 240);
          const bb = getBounds();
          spawnParticlesAtPx(phys.x, bb.rimY - 4, ["✦", "·"], 2);
        });
      }, 110);
    }
  }

  // Apply transforms to chibi DOM element
  const chibi = $("chibiActor");
  const shadow = $("chibiShadow");
  if (chibi) {
    chibi.style.left = `${phys.x}px`;
    chibi.style.top = `${b.rimY + phys.y}px`;
    chibi.style.transform = `translate(-50%, -94%) rotate(${phys.rot.toFixed(1)}deg) scale(${(phys.facing * phys.scaleX).toFixed(3)}, ${phys.scaleY.toFixed(3)})`;
  }
  if (shadow && actorMode !== "at_desk") {
    const heightRatio = Math.max(0.32, 1 - Math.abs(phys.y) / 145);
    shadow.style.left = `${phys.x}px`;
    shadow.style.top = `${b.rimY}px`;
    shadow.style.transform = `translate(-50%, -50%) scale(${heightRatio.toFixed(2)}, ${(heightRatio * 0.9).toFixed(2)})`;
    shadow.style.opacity = String((0.36 * heightRatio).toFixed(2));
  }

  requestAnimationFrame(tickPhysics);
}

// ===========================================================
// Interactions (Touch + Typing + Speak-to-Leap!)
// ===========================================================
function onClickChibi() {
  state.patCount += 1;
  state.affection += 2;
  const b = getBounds();
  spawnParticlesAtPx(phys.x, b.rimY + phys.y - 52, ["♡", "✦", "✨", "♥"], 8);
  showBubble(pick(PAT_LINES), true);
  if (!phys.arcActive && actorMode === "hopping") {
    // Happy little celebratory hop in place!
    launchArc(phys.x, 0, 74, 420, () => triggerSquash("land", 220));
  }
  renderStats();
  scheduleSave();
}

function onPatHead() {
  state.patCount += 1;
  state.affection += 2;
  const b = getBounds();
  const sp = state.patCount % 3 === 0 ? "shy" : "wink";
  setDeskSprite(sp, "anim-pat");
  spawnParticlesAtPx(b.deskX, b.rimY + b.deskY - 125, ["♡", "✦", "✨", "♥"], 7);
  showBubble(pick(PAT_LINES), true);
  renderStats();
  scheduleSave();
  clearTimeout(idleRevertTimer);
  idleRevertTimer = setTimeout(() => {
    if (actorMode === "at_desk") setDeskSprite(MOODS[state.mood]?.sprite || "typing_1");
  }, 2400);
}

function onPokeEar(side) {
  state.earPokeCount += 1;
  state.affection += 1;
  const b = getBounds();
  setDeskSprite("surprised", "anim-poke");
  spawnParticlesAtPx(b.deskX + (side === "left" ? -34 : 34), b.rimY + b.deskY - 140, ["⚡", "✦", "💢"], 6);
  showBubble(pick(EAR_LINES), false);
  renderStats();
  scheduleSave();
  clearTimeout(idleRevertTimer);
  idleRevertTimer = setTimeout(() => {
    if (actorMode === "at_desk") setDeskSprite("pout", "anim-pat");
    idleRevertTimer = setTimeout(() => {
      if (actorMode === "at_desk") setDeskSprite(MOODS[state.mood]?.sprite || "typing_1");
    }, 1800);
  }, 850);
}

function onPokeCheek() {
  state.affection += 1;
  const b = getBounds();
  setDeskSprite("typing_3", "anim-burst");
  spawnParticlesAtPx(b.deskX, b.rimY + b.deskY - 90, ["✦", "✨", "⭐", "♪"], 8);
  showBubble(pick(CHEEK_LINES), true);
  renderStats();
  scheduleSave();
  clearTimeout(idleRevertTimer);
  idleRevertTimer = setTimeout(() => {
    if (actorMode === "at_desk") setDeskSprite(MOODS[state.mood]?.sprite || "typing_1");
  }, 2200);
}

function onKeystrokeReaction() {
  const now = Date.now();
  if (now - lastTypeTs > 3500) sessionCombo = 0;
  lastTypeTs = now;
  sessionCombo += 1;
  state.keystrokeCount += 1;
  if (state.keystrokeCount % 5 === 0) state.affection += 1;
  typeTimestamps.push(now);

  const b = getBounds();
  const input = $("typingInput");
  const len = (input.value || "").length;

  if (actorMode === "hopping") {
    // Follow your typing right along the top edge of the composer with excited little hops!
    const progress = Math.min(1, (len % 28) / 28);
    const targetX = b.minX + (b.maxX - b.minX) * (0.12 + progress * 0.76);
    if (!phys.arcActive) {
      launchArc(targetX, 0, 42 + (sessionCombo % 3) * 10, 260, () => triggerSquash("land", 140));
    }
    spawnParticlesAtPx(phys.x, b.rimY - 18, ["✦", "♪", "·"], 2);
    phys.nextHopAt = performance.now() + 1800;
  } else if (actorMode === "at_desk") {
    // Also react instantly if she's already at her keyboard!
    clearTimeout(autoReturnTimer);
    if (sessionCombo % 10 === 0) {
      setDeskSprite("typing_3", "anim-burst");
      spawnParticlesAtPx(b.deskX, b.rimY + b.deskY - 56, ["✦", "✨", "★", "♡"], 7);
    } else {
      setDeskSprite(sessionCombo % 2 === 0 ? "typing_2" : "typing_1", sessionCombo % 2 === 0 ? "anim-type-l" : "anim-type-r");
      spawnParticlesAtPx(b.deskX + (sessionCombo % 2 === 0 ? -24 : 24), b.rimY + b.deskY - 38, ["✦", "·"], 2);
    }
  }

  for (const [threshold, line] of TYPE_MILESTONES) {
    if (sessionCombo === threshold) {
      showBubble(line, true);
      break;
    }
  }
  renderStats();
  scheduleSave();
}

async function sendToConversation() {
  const input = $("typingInput");
  const text = (input.value || "").trim();
  if (!text) {
    // Even if empty, let them test the cute leap animation if they tap Enter/Send? Better remind playfully!
    showBubble("还没打字呢！随便敲一句话按 Enter，看本喵丝滑蹦去右边敲键盘✦");
    if (actorMode === "hopping" && !phys.arcActive) {
      launchArc(phys.x, 0, 62, 360, () => triggerSquash("land", 180));
    }
    return;
  }

  // THE MAGIC MOMENT: User just spoke -> silky parabolic leap to right side & start vigorous keyboard typing!
  leapToSideDesk("typing", pick(SPEAK_LEAP_LINES), true);

  if (canMessage) {
    try {
      await app.sendMessage({
        role: "user",
        content: [{ type: "text", text }],
      });
      state.sentCount += 1;
      state.affection += 3;
      input.value = "";
      autoGrowInput();
      renderStats();
      scheduleSave();
      return;
    } catch (err) {
      showBubble(`已蹦到桌前待命，但消息发送失败：${err?.message || "请重试"}`);
      return;
    }
  }
  // Global preview fallback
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
      content: [
        {
          type: "text",
          text,
          _meta: { "com.google.antigravity/ui": { label: "哈基米便签" } },
        },
      ],
    });
    state.affection += 2;
    leapToSideDesk("wink", "已经贴成下条消息的上下文胶囊啦！本喵随时准备干活✦", true);
    renderStats();
    scheduleSave();
  } catch {
    showBubble("当前视图不支持附加模型上下文喵~");
  }
}

function applyMood(moodKey, customLine = null) {
  if (moodKey === "hopping") {
    leapBackToRim(customLine);
    return;
  }
  const m = MOODS[moodKey] ? moodKey : "typing";
  leapToSideDesk(m, customLine || pick(MOODS[m].lines), false);
}

function autoGrowInput() {
  const el = $("typingInput");
  el.style.height = "auto";
  el.style.height = `${Math.min(96, Math.max(40, el.scrollHeight))}px`;
}

function formatTime(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

function updatePomoUI() {
  $("pomoClock").textContent = formatTime(pomoLeft);
  $("pomoToggle").textContent = pomoRunning ? "暂停" : "专注";
  $("pomoToggle").classList.toggle("running", pomoRunning);
}

function togglePomo() {
  if (pomoRunning) {
    pomoRunning = false;
    clearInterval(pomoInterval);
    leapBackToRim("休息一下眼睛吧，哈基米跳回框上陪你伸懒腰~");
  } else {
    if (pomoLeft <= 0) pomoLeft = pomoTotal;
    pomoRunning = true;
    leapToSideDesk("focused", "25 分钟专注陪肝开始！期间本喵在右侧全程护航✦", false);
    pomoInterval = setInterval(() => {
      pomoLeft -= 1;
      if (pomoLeft <= 0) {
        pomoLeft = 0;
        pomoRunning = false;
        clearInterval(pomoInterval);
        state.affection += 10;
        leapToSideDesk("typing", "专注达成！！亲密度 +10，快喝口水休息下喵✦", true);
      }
      updatePomoUI();
    }, 1000);
  }
  updatePomoUI();
}

function resetPomo() {
  pomoRunning = false;
  clearInterval(pomoInterval);
  pomoLeft = pomoTotal;
  updatePomoUI();
}

function applyPayload(sc) {
  if (!sc || typeof sc !== "object") return;
  if (typeof sc.affection === "number") state.affection = sc.affection;
  if (typeof sc.patCount === "number") state.patCount = sc.patCount;
  if (typeof sc.earPokeCount === "number") state.earPokeCount = sc.earPokeCount;
  if (typeof sc.keystrokeCount === "number") state.keystrokeCount = sc.keystrokeCount;
  if (typeof sc.sentCount === "number") state.sentCount = sc.sentCount;
  const m = sc.mood && MOODS[sc.mood] ? sc.mood : "hopping";
  if (m === "hopping") {
    leapBackToRim(sc.note || null);
  } else {
    leapToSideDesk(m, sc.note || null, m === "typing");
  }
  renderStats();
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

  $("chibiImg").src = SPRITES.chibi_hop || "";
  $("deskImg").src = SPRITES.typing_1 || "";

  $("chibiActor").addEventListener("click", onClickChibi);
  $("zoneHead").addEventListener("click", onPatHead);
  $("zoneEarL").addEventListener("click", () => onPokeEar("left"));
  $("zoneEarR").addEventListener("click", () => onPokeEar("right"));
  $("zoneCheek").addEventListener("click", onPokeCheek);

  $("leapDemoBtn").addEventListener("click", () => {
    if (actorMode === "at_desk" || actorMode === "leaping_to_desk") {
      leapBackToRim("咻——我又蹦回聊天框顶上啦♪");
    } else {
      leapToSideDesk("typing", pick(SPEAK_LEAP_LINES), true);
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
  $("pomoReset").addEventListener("click", resetPomo);
}

app.ontoolinput = ({ arguments: args }) => {
  if (args?.mood && MOODS[args.mood]) {
    state.mood = args.mood;
  }
};

app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    applyPayload(result.structuredContent);
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function boot() {
  bindUI();
  setDeskVisible(false);
  const b = getBounds();
  phys.x = (b.minX + b.maxX) * 0.42;
  phys.y = 0;
  phys.nextHopAt = performance.now() + 900;
  showBubble(pick(MOODS.hopping.lines), true);
  updatePomoUI();
  renderStats();
  requestAnimationFrame(tickPhysics);

  try {
    await app.connect();
    const ctx = app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

    const caps = app.getHostCapabilities() || {};
    canMessage = Boolean(caps.message);
    canContext = Boolean(caps.updateModelContext);

    $("sendBtn").style.display = "inline-flex";
    $("sendBtn").textContent = canMessage ? "说话并发送 ↵" : "说话看她起跳 ↵";
    $("ctxBtn").style.display = canContext ? "inline-flex" : "none";
    $("typingInput").placeholder = canMessage
      ? "跟哈基米说话（按 Enter 发出，她立刻丝滑蹦去右边敲键盘！）"
      : "在这里敲一句按 Enter，看哈基米丝滑蹦到右侧敲键盘✦";

    if (caps.serverTools) {
      const res = await app.callServerTool({
        name: "hajimi_get_state",
        arguments: {},
      });
      if (res?.structuredContent) {
        // Default opening in lively hopping mode unless explicitly overridden by tool result!
        const sc = res.structuredContent;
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
