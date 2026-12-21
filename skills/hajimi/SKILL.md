---
name: hajimi
description: >-
  Interactive control center, Starlight Periodic Table explorer, and pet companion
  panel for the 哈基米猫娘 (hajimi-gemini-theme) Antigravity theme plugin.
  Trigger on /hajimi or when the user asks to check Hajimi stats/bond/streak,
  explore the Periodic Table elements in the theme, switch personality
  (sweet/tsundere/architect/zen), toggle sound chimes, macOS notifications,
  time-of-day conservatory scenes (dawn/day/sunset/night/latenight), Pomodoro
  reminders, Periodic HUD, or optional chat persona, or pat/feed Gemini-chan.
---

# 哈基米猫娘交互控制中心 (`/hajimi`)

Use `~/.gemini/config/plugins/hajimi-gemini-theme/scripts/hajimi_ctl.py` to read
and update persistent settings, bond/XP/streak state, Periodic Table element
unlocks, time-of-day conservatory previews, and celesta chime previews.

## CLI Reference

```bash
CTL="python3 ~/.gemini/config/plugins/hajimi-gemini-theme/scripts/hajimi_ctl.py"

# 1. Inspect full status (config, bond Lv/XP/streak, today stats, unlocked Periodic Table elements, time bucket)
$CTL status

# 2. Update any setting (immediately re-renders live Dark & Light theme JSONs + composer HUD SVG)
$CTL set personality sweet|tsundere|architect|zen
$CTL set sound_enabled true|false
$CTL set sound_volume 0.42
$CTL set sound_cooldown_seconds 60
$CTL set notify_enabled true|false
$CTL set notify_min_seconds 45
$CTL set time_atmosphere true|false
$CTL set time_override auto|dawn|day|sunset|night|latenight
$CTL set periodic_hud true|false
$CTL set bond_hud true|false
$CTL set element_override auto|H|He|Li|C|Ne|Si|Ar|Ge|Kr|Xe|Pr|Au|Claude
$CTL set pomodoro_minutes 45   # 0 to disable
$CTL set persona_chat false|true
$CTL set motion smart|discrete|off   # smart=3.2K WebP anim + 0-timer SVG; discrete=SMIL discrete walk; off=100% static

# 3. Direct companion interactions & audio preview
$CTL pat
$CTL feed 小鱼干
$CTL sound done|success|alert|purr_chime|levelup
```

## Subcommand Routing

- **`/hajimi` (no args), `/hajimi stats`, `/hajimi elements`**:
  1. Run `$CTL status` to fetch live JSON telemetry.
  2. Present a rich, clean inline summary (or interactive HTML dashboard if the
     `generative_ui` skill is available) showing:
     - **Bond & Today's Activity**: Level, title, XP progress bar, daily streak
       (`🔥`), turns, edits, tests passed, bugs crushed, focus minutes.
     - **Starlight Periodic Table**: Active model element (`Z`, symbol, name,
       spectral hue) + unlocked elements (`H`, `He`, `C`, `Ne`, `Ar`, `Ge`, `Au`...).
     - **Live Configuration**: Current personality, time-of-day scene, sound,
       macOS notification, Pomodoro interval, Periodic/Bond HUD, dual-track
       persona toggle, with quick copyable `/hajimi` commands to change anything.
- **`/hajimi pat` / `摸摸头` / `/hajimi feed [snack]` / `投喂...`**:
  - Run `$CTL pat` or `$CTL feed <snack>` and respond briefly with her reaction,
    XP gained, and current bond level.
- **`/hajimi scene <auto|dawn|day|sunset|night|latenight>`**:
  - Run `$CTL set time_override <value>` so the user can immediately preview any
    time-of-day conservatory scene regardless of local clock.
- **`/hajimi element <auto|H|He|C|Ne|Ar|Kr|Xe|Ge|Au>`**:
  - Run `$CTL set element_override <value>` to preview any Periodic Table element
    tile & glow on the composer rim.
- **`/hajimi personality <sweet|tsundere|architect|zen>`**:
  - Run `$CTL set personality <value>`.
- **`/hajimi persona <on|off>`**:
  - Run `$CTL set persona_chat <true|false>`. Explain clearly that `off` keeps
    zero prompt pollution while `on` injects a light catgirl companion tone once
    per session without affecting technical rigor.
- **`/hajimi sound <on|off|done|success|alert|purr_chime|levelup>`**:
  - Toggle `sound_enabled` or preview a chime via `$CTL sound <name>`.
- **`/hajimi motion <smart|discrete|off>`**:
  - Run `$CTL set motion <value>`:
    - `smart` (default, ~0.5%–0.8% Renderer CPU): 3.2K animated WebP blink/typing background + zero-timer static SVG composer chibi & pill.
    - `discrete` (~3% Renderer / ~1% GPU): adds pure SMIL `calcMode="discrete"` chibi stroll, gentle bob, and 4-caption rotation with zero 60Hz `ease-in-out` repaints.
    - `off` (~0% CPU): 100% static single-frame wallpapers and SVG.
