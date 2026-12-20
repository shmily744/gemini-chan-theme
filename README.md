# 哈基米猫娘 — Antigravity UI Theme Plugin

一套为 **Google Antigravity** 打造的深浅双色二次元动态主题插件（支持深色星夜 / 浅色晴空自动成对切换，以及基于官方生命周期钩子的多状态情绪联动）。

## 效果预览

### 浅色模式 · 晴空观景窗（Light Mode）
![Light Mode Demo](./docs/demo-light.gif)

### 深色模式 · 星夜观景窗（Dark Mode）
![Dark Mode Demo](./docs/demo-dark.gif)

### 首页昼夜联动壁纸（Home · Light / Dark）
![Home Day and Night Preview](./docs/home-day-night.png)

## 特性一览

- **深浅双色统一场景集（16:10 Retina 高清）**
  - **浅色模式（晴空观景窗）**：柔和晴空拱窗、白纱与窗台光影，左侧 55% 平滑融入 `#F1F5FC` 雾白阅读底色，右侧人物自然落座窗台不压正文。
  - **深色模式（星夜观景窗）**：同一扇窗的月夜星空与微光窗台，左侧平滑融入 `#0E1020` 深靛阅读底色。
  - 全部正文、按钮、状态色与 18 项 Prism 语法高亮均通过 **WCAG AA（>= 4.99:1）** 对比度校验。
- **输入框顶边安静陪伴小人**
  - 贴合输入框上沿、不遮正文，平时绝大部分时间安静站姿慢呼吸并轮换磨砂小文（`密切关注中…`、`在看什么呢~`、`慢慢写，我看着呢`、`随时待命喵`），偶尔轻快漫步换位。
- **官方 `hooks.json` 生命周期联动（零侧边栏、不修改客户端）**
  - 监听 `SessionStart`、`PreInvocation`、`PreToolUse`、`PostToolUse` 与 `Stop` 钩子：
    - 常规开发 / 写代码 / 跑命令 → 右侧切换 **5 帧动态敲发光键盘**（`正在帮你敲代码…`）
    - 读文件 / 查资料 / 排查报错 → 右侧切换 **认真查阅**（`认真查阅分析中…`）
    - 夸奖 / 感谢 → 右侧切换 **害羞脸红**（`嘿嘿，被夸啦~`）
    - 吐槽 / 工具报错 / 中途停止 → 右侧切换 **鼓腮卖萌**（`咦，马上调整！`）
    - 惊叹 / 调用子代理 → 右侧切换 **惊讶**（`哇，发现了什么！`）
    - 异常终止 → 右侧切换 **委屈猫**（`呜…刚才出错啦…`）
    - 回复完成 → 回到右侧 **2 帧自然眨眼微笑待机**＋框顶安静小人。

## 安装与启用

将本仓库克隆到 Antigravity 全局插件目录：

```bash
git clone git@github.com:xuhao1/hajimi-gemini-theme.git ~/.gemini/config/plugins/hajimi-gemini-theme
```

随后在 Antigravity 客户端中：
1. 打开 **Customizations / Plugins → 哈基米猫娘**，在 **Themes** 卡片点击 **Apply**；
2. 或随时在 **Settings > Appearance > Preset** 中选择 `哈基米猫娘`（切换系统深浅外观时自动联动），也可随时一键恢复 `Default`。

## 版本与致谢

- 详细署名与授权说明见 [CREDITS.md](./CREDITS.md)。
- 角色原设归 **ZipZipPipe（胖次狐）** 所有，表情切片整理自开源项目 `lmy414/ai-chan-sheets`（CC BY-NC-SA 4.0）。本仓库为个人非商用二次创作主题。
