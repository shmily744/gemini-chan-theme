import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const spritesDir = path.join(__dirname, "sprites");

const spriteNames = [
  "walk_1",
  "walk_2",
  "walk_3",
  "walk_4",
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
<title>哈基米猫娘 3D 伴侣</title>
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
    max-width: 580px;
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

  .world-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 310px;
    display: flex;
    flex-direction: column;
    user-select: none;
  }
  .arena-3d {
    position: relative;
    flex: 1 1 auto;
    min-height: 220px;
    border-radius: 18px 18px 0 0;
    border: 1px solid var(--border);
    border-bottom: none;
    background:
      radial-gradient(circle at 72% 58%, rgba(138, 155, 255, 0.22), transparent 56%),
      radial-gradient(circle at 24% 30%, rgba(248, 197, 94, 0.09), transparent 45%),
      radial-gradient(circle at 80% 20%, rgba(255, 117, 171, 0.14), transparent 44%),
      var(--bg-card);
    overflow: hidden;
  }
  #stage3d {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    cursor: grab;
  }
  #stage3d:active { cursor: grabbing; }

  .hud-top {
    position: absolute;
    top: 10px;
    left: 10px;
    right: 10px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    pointer-events: none;
    z-index: 5;
  }
  .hud-top button { pointer-events: auto; }
  .speech-bubble {
    flex: 1 1 auto;
    padding: 7px 11px;
    border-radius: 12px;
    background: var(--bg);
    opacity: 0.94;
    border: 1px solid var(--border);
    color: var(--fg);
    font-size: 12px;
    line-height: 1.45;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
  }
  .speech-bubble.bubble-hype { border-color: rgba(138, 155, 255, 0.68); }
  .bubble-pop { animation: bPop 0.22s cubic-bezier(0.22, 1.4, 0.36, 1); }
  @keyframes bPop {
    0% { transform: scale(0.95); opacity: 0.72; }
    100% { transform: scale(1); opacity: 0.94; }
  }
  .combo-pill {
    position: absolute;
    bottom: 8px;
    left: 10px;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 999px;
    background: linear-gradient(135deg, rgba(102, 126, 255, 0.92), rgba(226, 94, 166, 0.92));
    color: #fff;
    box-shadow: 0 4px 14px rgba(138, 155, 255, 0.32);
    opacity: 0;
    transform: translateY(4px) scale(0.94);
    transition: opacity 0.2s ease, transform 0.2s ease;
    pointer-events: none;
    z-index: 6;
  }
  .combo-pill.visible { opacity: 1; transform: translateY(0) scale(1); }
  .hint-3d {
    position: absolute;
    bottom: 8px;
    right: 10px;
    font-size: 10px;
    color: var(--fg-muted);
    background: var(--bg);
    opacity: 0.76;
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid var(--border);
    pointer-events: none;
    z-index: 6;
  }

  .composer-box {
    position: relative;
    z-index: 7;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 9px 10px 8px;
    border-radius: 0 0 16px 16px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-top: 2px solid rgba(138, 155, 255, 0.42);
  }
  .composer-box:focus-within {
    border-color: var(--accent);
    border-top-color: var(--accent);
  }
  textarea {
    width: 100%;
    min-height: 38px;
    max-height: 92px;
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

    <div class="world-stage">
      <div class="arena-3d" id="arena3d">
        <canvas id="stage3d"></canvas>
        <div class="hud-top">
          <div class="speech-bubble" id="speechBubble">哒哒哒~ 在聊天框前面蹦蹦跳跳散步中！跟我说话我就立刻走去 3D 键盘后边敲码✦</div>
          <button class="btn btn-sm" id="walkToggleBtn" type="button">⚡ 走去右侧敲键盘</button>
        </div>
        <div class="combo-pill" id="comboPill">✦ 0 连击</div>
        <div class="hint-3d">WebGL 3D · 拖拽旋转 · 点猫娘/键盘互动</div>
      </div>

      <div class="composer-box">
        <textarea id="typingInput" rows="2" placeholder="跟哈基米说话（按 Enter 发出，她会沿着 3D 地面蹦蹦跳跳走去右侧敲键盘！）"></textarea>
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
    <div class="credit">角色原设 © ZipZipPipe (胖次狐) · 切片整理 lmy414/ai-chan-sheets · Three.js 3D 舞台</div>
  </div>
  <script>${spritesScript}</script>
  <script>${bundledJs}</script>
</body>
</html>`;

const outPath = path.join(__dirname, "companion.html");
fs.writeFileSync(outPath, html, "utf8");
console.log(`Built ${outPath}: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB`);
