#!/usr/bin/env python3
"""Interactive CLI controller for Hajimi Gemini Theme v4.0 (/hajimi)."""
from __future__ import annotations

import argparse
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "hooks"))
import hajimi_core as core  # noqa: E402


def cmd_status(_args: argparse.Namespace) -> None:
    cfg = core.load_config()
    st = core.load_state()
    el, _, _ = core.resolve_element("", cfg, st)
    lvl, title, next_xp = core.compute_level(int(st.get("xp", 0)))
    focus_m = int((time.time() - float(st.get("session_start_ts", time.time()))) / 60.0)
    out = {
        "config": cfg,
        "bond": {
            "xp": st["xp"],
            "level": lvl,
            "title": title,
            "next_level_xp": next_xp,
            "streak_days": st["streak_days"],
        },
        "today": {
            "date": st["today_date"],
            "turns": st["today_turns"],
            "edits": st["today_edits"],
            "tests_passed": st["today_tests_passed"],
            "bugs_crushed": st["today_bugs_crushed"],
            "pats": st["today_pats"],
            "feeds": st["today_feeds"],
            "focus_minutes": focus_m,
        },
        "element": {
            "active": el,
            "seen": st.get("elements_seen", []),
            "all_mapped": core.ELEMENTS,
        },
        "time_bucket": core.resolve_time_bucket(cfg),
    }
    print(json.dumps(out, ensure_ascii=False, indent=2))


def parse_val(key: str, raw: str):
    if key in ("sound_enabled", "notify_enabled", "time_atmosphere", "periodic_hud", "bond_hud", "persona_chat"):
        return raw.strip().lower() in ("1", "true", "yes", "on", "开", "开启")
    if key in ("sound_volume",):
        return max(0.05, min(1.0, float(raw)))
    if key in ("notify_min_seconds", "sound_cooldown_seconds", "pomodoro_minutes"):
        return max(0, int(raw))
    if key == "personality":
        v = raw.strip().lower()
        if v not in core.PERSONALITY_LINES:
            raise ValueError(f"personality must be one of {list(core.PERSONALITY_LINES)}")
        return v
    if key == "time_override":
        v = raw.strip().lower()
        if v not in ("auto", "dawn", "day", "sunset", "night", "latenight"):
            raise ValueError("time_override must be auto|dawn|day|sunset|night|latenight")
        return v
    if key == "motion":
        v = raw.strip().lower()
        aliases = {"auto": "smart", "low": "smart", "default": "smart", "walk": "discrete", "full": "discrete", "static": "off", "none": "off", "false": "off"}
        v = aliases.get(v, v)
        if v not in ("smart", "discrete", "off"):
            raise ValueError("motion must be smart|discrete|off")
        return v
    if key == "element_override":
        v = raw.strip()
        if v.lower() == "auto":
            return "auto"
        if v.lower() == "claude":
            return "Claude"
        for sym in core.ELEMENTS:
            if sym.lower() == v.lower():
                return sym
        raise ValueError(f"element_override must be auto, Claude, or one of {list(core.ELEMENTS)}")
    raise ValueError(f"Unknown config key: {key}")


def cmd_set(args: argparse.Namespace) -> None:
    cfg = core.load_config()
    st = core.load_state()
    val = parse_val(args.key, args.value)
    cfg[args.key] = val
    core.save_config(cfg)
    el, _, _ = core.resolve_element("", cfg, st)
    core.apply_visual_state("claude-refuse" if el.get("is_claude") else "idle", "", el["dark"], el, st, cfg)
    core.save_state(st)
    print(json.dumps({"ok": True, "key": args.key, "value": val, "time_bucket": core.resolve_time_bucket(cfg), "element": el["sym"]}, ensure_ascii=False))


def cmd_pat(_args: argparse.Namespace) -> None:
    cfg = core.load_config()
    st = core.load_state()
    el, _, _ = core.resolve_element("", cfg, st)
    pers = core.PERSONALITY_LINES.get(cfg["personality"], core.PERSONALITY_LINES["sweet"])
    st["today_pats"] = int(st.get("today_pats", 0)) + 1
    leveled, lvl, title = core.add_xp(st, 6)
    core.apply_visual_state("shy", pers["pat"], "#FF78B4", el, st, cfg)
    core.save_state(st)
    core.play_sound("levelup" if leveled else "purr_chime", cfg, force=bool(cfg.get("sound_enabled", True)))
    print(json.dumps({"ok": True, "reaction": pers["pat"], "xp": st["xp"], "level": lvl, "title": title, "leveled_up": leveled}, ensure_ascii=False))


def cmd_feed(args: argparse.Namespace) -> None:
    cfg = core.load_config()
    st = core.load_state()
    el, _, _ = core.resolve_element("", cfg, st)
    pers = core.PERSONALITY_LINES.get(cfg["personality"], core.PERSONALITY_LINES["sweet"])
    snack = args.snack or "小鱼干"
    st["today_feeds"] = int(st.get("today_feeds", 0)) + 1
    leveled, lvl, title = core.add_xp(st, 8)
    core.apply_visual_state("surprised", pers["feed"], "#FFD476", el, st, cfg)
    core.save_state(st)
    core.play_sound("levelup" if leveled else "purr_chime", cfg, force=bool(cfg.get("sound_enabled", True)))
    print(json.dumps({"ok": True, "snack": snack, "reaction": pers["feed"], "xp": st["xp"], "level": lvl, "title": title, "leveled_up": leveled}, ensure_ascii=False))


def cmd_sound(args: argparse.Namespace) -> None:
    cfg = core.load_config()
    ok = core.play_sound(args.name, cfg, force=True)
    print(json.dumps({"ok": ok, "sound": args.name}, ensure_ascii=False))


def cmd_reset_idle(_args: argparse.Namespace) -> None:
    cfg = core.load_config()
    st = core.load_state()
    el, _, _ = core.resolve_element("", cfg, st)
    core.apply_visual_state("idle", "", el["dark"], el, st, cfg, use_static_idle=True)
    core.save_state(st)
    print(json.dumps({"ok": True, "state": "idle", "element": el["sym"]}, ensure_ascii=False))


def main() -> None:
    p = argparse.ArgumentParser(description="Hajimi Gemini Theme v4.0 interactive controller")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status").set_defaults(func=cmd_status)
    p_set = sub.add_parser("set")
    p_set.add_argument("key")
    p_set.add_argument("value")
    p_set.set_defaults(func=cmd_set)
    sub.add_parser("pat").set_defaults(func=cmd_pat)
    p_feed = sub.add_parser("feed")
    p_feed.add_argument("snack", nargs="?", default="小鱼干")
    p_feed.set_defaults(func=cmd_feed)
    p_snd = sub.add_parser("sound")
    p_snd.add_argument("name", choices=["done", "success", "alert", "purr_chime", "levelup"])
    p_snd.set_defaults(func=cmd_sound)
    sub.add_parser("reset-idle").set_defaults(func=cmd_reset_idle)
    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
