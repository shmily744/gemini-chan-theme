import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const spritesDir = path.join(__dirname, "sprites");

const spriteNames = [
  "chibi_hop",
  "typing_1",
  "typing_2",
  "typing_3",
  "smile",
  "calm",
  "surprised",
  "shy",
  "pout",
  "wink",
  "focused",
  "teary",
];

const spriteMap = {};
for (const name of spriteNames) {
  const buf = fs.readFileSync(path.join(spritesDir, `${name}.webp`));
  spriteMap[name] = `data:image/webp;base64,${buf.toString("base64")}`;
}

const built = await esbuild.build({
  entryPoints: [path.join(__dirname, "client.js")],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  write: false,
});

const bundledJs = built.outputFiles[0].text;
const spritesScript = `window.__HAJIMI_SPRITES__=${JSON.stringify(spriteMap)};`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>哈基米猫娘伴侣</title>
<style>
  :root {
    --bg: var(--color-background-primary, #0e1020);
    --bg-card: var(--color-background-secondary, #151930);
    --bg-soft: var(--color-background-tertiary, #1d2240);
    --fg: var(--color-text-primary, #ecefff);
    --fg-muted: var(--color-text-secondary, #a2accf);
    --border: var(--color-border-primary, rgba(148, 166, 255, 0.22));
    --accent: #8a9bff;
    --accent-pink: #ff75ab;
    --accent-gold: #f8c55e;
    --font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif);
  }
  [data-theme="light"] {
    --bg: var(--color-background-primary, #f1f5fc);
    --bg-card: var(--color-background-secondary, #ffffff);
    --bg-soft: var(--color-background-tertiary, #e7edf9);
    --fg: var(--color-text-primary, #1a2040);
    --fg-muted: var(--color-text-secondary, #5a658e);
    --border: var(--color-border-primary, rgba(78, 90, 224, 0.2));
    --accent: #4e5ae0;
    --accent-pink: #cf347a;
    --accent-gold: #c97b00;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    height: 100%;
    background: var(--bg);
    color: var(--fg);
    font-family: var(--font);
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .shell {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px 9px;
    max-width: 560px;
    margin: 0 auto;
  }
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    flex-shrink: 0;
  }
  .title-wrap { display: flex; align-items: center; gap: 7px; }
  .star-dot {
    width: 22px; height: 22px;
    display: inline-flex; align-items: center; justify-content: center;
    border-radius: 7px;
    background: linear-gradient(135deg, #5e8bff, #a36dff 60%, #ff78b4);
    color: #fff; font-size: 13px;
    box-shadow: 0 2px 10px rgba(138, 155, 255, 0.35);
  }
  .lv-badge {
    font-size: 11.5px; font-weight: 600;
    padding: 3px 9px; border-radius: 999px;
    background: var(--bg-card); border: 1px solid var(--border);
  }
  .stats-row { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--fg-muted); }
  .stat-chip {
    background: var(--bg-card); border: 1px solid var(--border);
    border-radius: 8px; padding: 2px 7px;
    display: inline-flex; align-items: center; gap: 3px;
  }
  .stat-chip b { color: var(--fg); font-weight: 600; }

  /* Unified interactive world containing open stage + composer so chibi hops right ON TOP of composer! */
  .world-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 310px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 0;
    user-select: none;
  }
  .sky-arena {
    position: relative;
    flex: 1 1 auto;
    min-height: 200px;
    border-radius: 18px 18px 0 0;
    border: 1px solid var(--border);
    border-bottom: none;
    background:
      radial-gradient(circle at 72% 62%, rgba(138, 155, 255, 0.22), transparent 56%),
      radial-gradient(circle at 26% 32%, rgba(248, 197, 94, 0.10), transparent 44%),
      radial-gradient(circle at 82% 24%, rgba(255, 117, 171, 0.14), transparent 45%),
      var(--bg-card);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding: 10px 12px 0;
    overflow: hidden;
  }
  .stage-header {
    width: 100%;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    z-index: 6;
  }
  .speech-bubble {
    flex: 1 1 auto;
    padding: 7px 12px;
    border-radius: 13px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--fg);
    font-size: 12px;
    line-height: 1.45;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
    transition: border-color 0.22s ease;
  }
  .speech-bubble.bubble-hype { border-color: rgba(138, 155, 255, 0.65); }
  .bubble-pop { animation: bPop 0.22s cubic-bezier(0.22, 1.4, 0.36, 1); }
  @keyframes bPop {
    0% { transform: scale(0.95); opacity: 0.72; }
    100% { transform: scale(1); opacity: 1; }
  }
  .combo-pill {
    position: absolute;
    top: 56px;
    left: 12px;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 999px;
    background: linear-gradient(135deg, rgba(102, 126, 255, 0.92), rgba(226, 94, 166, 0.92));
    color: #fff;
    box-shadow: 0 4px 14px rgba(138, 155, 255, 0.32);
    opacity: 0;
    transform: translateY(-4px) scale(0.94);
    transition: opacity 0.2s ease, transform 0.2s ease;
    pointer-events: none;
    z-index: 8;
  }
  .combo-pill.visible { opacity: 1; transform: translateY(0) scale(1); }

  /* Right-side typing desk character (appears smoothly when she leaps off composer rim!) */
  .desk-wrap {
    position: absolute;
    right: 6px;
    bottom: -4px;
    width: min(255px, 66%);
    aspect-ratio: 1 / 1;
    opacity: 0;
    transform: scale(0.84, 1.12) translateY(14px);
    transform-origin: 55% 90%;
    transition: opacity 0.2s ease, transform 0.26s cubic-bezier(0.22, 1.45, 0.36, 1);
    pointer-events: none;
    z-index: 5;
  }
  .desk-wrap.visible {
    opacity: 1;
    transform: scale(1, 1) translateY(0);
    pointer-events: auto;
  }
  .desk-wrap img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: right bottom;
    pointer-events: none;
    filter: drop-shadow(0 6px 16px rgba(72, 86, 210, 0.24));
  }
  .anim-pat { animation: aPat 0.34s cubic-bezier(0.22, 1.5, 0.36, 1) !important; }
  .anim-poke { animation: aPoke 0.32s ease-in-out !important; }
  .anim-type-l { animation: aTypeL 0.16s ease-out !important; }
  .anim-type-r { animation: aTypeR 0.16s ease-out !important; }
  .anim-burst { animation: aBurst 0.34s cubic-bezier(0.22, 1.6, 0.36, 1) !important; }
  @keyframes aPat {
    0% { transform: scale(1, 1); }
    35% { transform: scale(1.05, 0.94) translateY(3px); }
    75% { transform: scale(0.98, 1.03) translateY(-4px); }
    100% { transform: scale(1, 1); }
  }
  @keyframes aPoke {
    0%, 100% { transform: translateX(0) rotate(0deg); }
    25% { transform: translateX(-6px) rotate(-2.5deg); }
    65% { transform: translateX(6px) rotate(2.5deg); }
  }
  @keyframes aTypeL {
    0% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(3px) rotate(-1.3deg); }
    100% { transform: translateY(0) rotate(0deg); }
  }
  @keyframes aTypeR {
    0% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(3px) rotate(1.3deg); }
    100% { transform: translateY(0) rotate(0deg); }
  }
  @keyframes aBurst {
    0% { transform: scale(1); }
    42% { transform: scale(1.06) translateY(-6px); }
    100% { transform: scale(1) translateY(0); }
  }

  .hitbox {
    position: absolute; background: transparent; border: none;
    cursor: pointer; z-index: 6; border-radius: 50%;
  }
  .hb-head { left: 32%; top: 8%; width: 36%; height: 22%; }
  .hb-ear-l { left: 18%; top: 4%; width: 20%; height: 22%; }
  .hb-ear-r { right: 18%; top: 4%; width: 20%; height: 22%; }
  .hb-cheek { left: 28%; top: 30%; width: 44%; height: 34%; }

  /* Physics-driven hopping Chibi perched directly ON TOP OF composer rim! */
  .chibi-shadow {
    position: absolute;
    width: 66px;
    height: 11px;
    border-radius: 50%;
    background: rgba(18, 22, 54, 0.52);
    filter: blur(3px);
    pointer-events: none;
    z-index: 9;
    transition: opacity 0.16s ease;
  }
  [data-theme="light"] .chibi-shadow {
    background: rgba(78, 90, 180, 0.28);
  }
  .chibi-actor {
    position: absolute;
    width: 118px;
    height: 118px;
    cursor: pointer;
    z-index: 10;
    transform-origin: 50% 94%;
    transition: opacity 0.15s ease;
    will-change: left, top, transform;
  }
  .chibi-actor img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
    filter: drop-shadow(0 4px 10px rgba(72, 86, 210, 0.28));
  }

  .particles {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 12;
    overflow: hidden;
  }
  .particle {
    position: absolute;
    font-weight: 700;
    color: var(--accent-pink);
    text-shadow: 0 0 10px rgba(138, 155, 255, 0.72);
    animation: pFly 0.9s cubic-bezier(0.16, 0.88, 0.34, 1) forwards;
  }
  @keyframes pFly {
    0% { opacity: 1; transform: translate(0, 0) scale(0.75); }
    65% { opacity: 1; }
    100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1.25); }
  }

  /* Composer docked seamlessly right under the sky-arena rim where chibi hops! */
  .composer-box {
    position: relative;
    z-index: 7;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 10px 8px;
    border-radius: 0 0 16px 16px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-top: 2px solid rgba(138, 155, 255, 0.42);
    box-shadow: 0 -2px 16px rgba(138, 155, 255, 0.12);
  }
  .composer-box:focus-within {
    border-color: var(--accent);
    border-top-color: var(--accent);
  }
  textarea {
    width: 100%;
    min-height: 40px;
    max-height: 96px;
    resize: none;
    border: none;
    outline: none;
    background: transparent;
    color: var(--fg);
    font-family: var(--font);
    font-size: 13px;
    line-height: 1.45;
  }
  textarea::placeholder { color: var(--fg-muted); opacity: 0.86; }
  .composer-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
  }
  .pomo-group {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: var(--fg-muted);
  }
  .pomo-clock { font-variant-numeric: tabular-nums; font-weight: 600; color: var(--fg); }
  .btn-group { display: inline-flex; align-items: center; gap: 5px; }
  .btn {
    appearance: none;
    border: 1px solid var(--border);
    background: var(--bg-soft);
    color: var(--fg);
    font-size: 11.5px;
    font-weight: 500;
    padding: 5px 9px;
    border-radius: 9px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: all 0.15s ease;
  }
  .btn:hover { border-color: var(--accent); }
  .btn-sm { padding: 3px 7px; font-size: 10.5px; }
  .btn-sm.running { border-color: var(--accent-pink); color: var(--accent-pink); }
  .btn-primary {
    border: none;
    background: linear-gradient(135deg, #5d74ff, #9b6dff 58%, #e866a8);
    color: #fff;
    font-weight: 600;
    box-shadow: 0 2px 10px rgba(114, 134, 255, 0.35);
  }
  .btn-primary:hover { filter: brightness(1.08); }

  .mood-bar {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    justify-content: center;
    flex-shrink: 0;
  }
  .mood-btn {
    appearance: none;
    border: 1px solid var(--border);
    background: var(--bg-card);
    color: var(--fg-muted);
    font-size: 11px;
    padding: 3.5px 7.5px;
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    transition: all 0.15s ease;
  }
  .mood-btn:hover { color: var(--fg); border-color: var(--accent); }
  .mood-btn.active {
    background: linear-gradient(135deg, rgba(114, 134, 255, 0.26), rgba(255, 117, 171, 0.22));
    border-color: var(--accent);
    color: var(--fg);
    font-weight: 600;
  }
  .credit {
    text-align: center;
    font-size: 10px;
    color: var(--fg-muted);
    opacity: 0.72;
    flex-shrink: 0;
  }
</style>
</head>
<body>
  <div class="shell">
    <div class="topbar">
      <div class="title-wrap">
        <span class="star-dot">✦</span>
        <span class="lv-badge" id="lvBadge">Lv.1 初遇星光猫</span>
      </div>
      <div class="stats-row">
        <span class="stat-chip">♡ <b id="affectionVal">12</b></span>
        <span class="stat-chip">✋ <b id="patVal">0</b></span>
        <span class="stat-chip">⌨️ <b id="keyVal">0</b></span>
      </div>
    </div>

    <div class="world-stage" id="worldStage">
      <div class="sky-arena">
        <div class="stage-header">
          <div class="speech-bubble" id="speechBubble">蹦哒蹦哒~ 快在聊天框里跟我说话，我立刻跳去右边敲键盘✦</div>
          <button class="btn btn-sm" id="leapDemoBtn" type="button">⚡ 蹦去右边敲键盘</button>
        </div>
        <div class="combo-pill" id="comboPill">✦ 0 连击</div>

        <div class="desk-wrap" id="deskWrap">
          <img id="deskImg" alt="哈基米猫娘敲键盘" />
          <button class="hitbox hb-head" id="zoneHead" type="button" title="摸摸头"></button>
          <button class="hitbox hb-ear-l" id="zoneEarL" type="button" title="戳左猫耳"></button>
          <button class="hitbox hb-ear-r" id="zoneEarR" type="button" title="戳右猫耳"></button>
          <button class="hitbox hb-cheek" id="zoneCheek" type="button" title="戳脸颊 / 打气"></button>
        </div>
      </div>

      <!-- Chibi perched directly ON TOP OF the composer border! -->
      <div class="chibi-shadow" id="chibiShadow"></div>
      <div class="chibi-actor" id="chibiActor" title="点我半空摸头！">
        <img id="chibiImg" alt="Q版哈基米蹦跳" />
      </div>

      <div class="particles" id="particles"></div>

      <div class="composer-box" id="composerBox">
        <textarea id="typingInput" rows="2" placeholder="跟哈基米说话（按 Enter 发出，她立刻丝滑蹦去右边敲键盘！）"></textarea>
        <div class="composer-actions">
          <div class="pomo-group">
            <span>⏱</span>
            <span class="pomo-clock" id="pomoClock">25:00</span>
            <button class="btn btn-sm" id="pomoToggle" type="button">专注</button>
            <button class="btn btn-sm" id="pomoReset" type="button" title="重置">↺</button>
          </div>
          <div class="btn-group">
            <button class="btn" id="ctxBtn" type="button" style="display:none">附为上下文</button>
            <button class="btn btn-primary" id="sendBtn" type="button" style="display:none">说话并发送 ↵</button>
          </div>
        </div>
      </div>
    </div>

    <div class="mood-bar" id="moodBar"></div>
    <div class="credit">角色原设 © ZipZipPipe (胖次狐) · 切片整理 lmy414/ai-chan-sheets · 非商用个人主题</div>
  </div>
  <script>${spritesScript}</script>
  <script>${bundledJs}</script>
</body>
</html>`;

const outPath = path.join(__dirname, "companion.html");
fs.writeFileSync(outPath, html, "utf8");
console.log(`Built ${outPath}: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB`);
