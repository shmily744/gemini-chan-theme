#!/usr/bin/env python3
"""DSH whale-musume inspired full Agent lifecycle theme state driver."""
import json
import os
import sys

PLUGIN_ROOT = os.environ.get("PLUGIN_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLUGIN_DATA = os.environ.get("PLUGIN_DATA") or os.path.join(PLUGIN_ROOT, ".state")
THEMES_DIR = os.path.join(PLUGIN_ROOT, "themes")
SESSION_FLAG = os.path.join(PLUGIN_DATA, "turn_state.json")

PRAISE_KW = (
    "棒", "厉害", "好看", "喜欢", "可爱", "谢谢", "不错", "赞", "爱你",
    "太好", "完美", "牛", "开心", "good", "great", "nice", "awesome", "love", "thanks", "cute",
)
POUT_KW = (
    "不对", "别扭", "太高", "太右", "太靠右", "太大", "有点大", "太小", "糊", "不清晰", "差", "奇怪",
    "丑", "不行", "烦", "慢", "笨", "wrong", "bad", "ugly", "blurry", "weird",
)
DEBUG_KW = (
    "报错", "错误", "失败", "排查", "异常", "崩溃", "挂了", "修复", "修一下",
    "bug", "error", "fail", "fix", "debug", "crash", "exception", "traceback", "429",
)
SURPRISE_KW = (
    "哇", "卧槽", "真的吗", "居然", "竟然", "怎么回事", "什么鬼", "wow", "wtf", "really",
)

READ_TOOLS = ("read_file", "view_file", "grep_search", "find_by_name", "search_web", "list_dir")
WORK_TOOLS = ("edit_file", "write_file", "run_command", "replace_file_content", "multi_replace_file_content")
EXCITE_TOOLS = ("invoke_subagent", "browser", "run_workflow", "call_mcp_tool")


def pick_pre_state(text: str) -> str:
    t = (text or "").lower()
    if any(k in t for k in POUT_KW):
        return "pout"
    if any(k in t for k in PRAISE_KW):
        return "shy"
    if any(k in t for k in DEBUG_KW):
        return "focused"
    if any(k in t for k in SURPRISE_KW):
        return "surprised"
    return "typing"


def save_turn_flag(did_work: bool) -> None:
    try:
        os.makedirs(PLUGIN_DATA, exist_ok=True)
        with open(SESSION_FLAG, "w", encoding="utf-8") as f:
            json.dump({"didWork": did_work}, f)
    except Exception:
        pass


def load_turn_flag() -> bool:
    try:
        with open(SESSION_FLAG, "r", encoding="utf-8") as f:
            return bool(json.load(f).get("didWork", False))
    except Exception:
        return False


def update_themes(state_name: str, walker_mode: str) -> None:
    """walker_mode: 'none' | 'walk' | 'celebrate'"""
    for mode in ("dark", "light"):
        path = os.path.join(THEMES_DIR, f"hajimi-gemini-{mode}.json")
        if not os.path.isfile(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)

        chat_src = f"assets/states/chat-{state_name}-{mode}.webp"
        if walker_mode == "celebrate":
            col_src = f"assets/chat-column-celebrate-{mode}.svg"
        elif walker_mode == "walk":
            col_src = f"assets/chat-column-{mode}.svg"
        else:
            col_src = "assets/chat-column-none.svg"

        wp = data.setdefault("wallpapers", {})
        if (wp.get("chat") or {}).get("src") == chat_src and (wp.get("chatColumn") or {}).get("src") == col_src:
            continue

        wp["chat"] = {"src": chat_src, "rendering": "auto", "opacity": 1}
        wp["chatColumn"] = {"src": col_src, "rendering": "auto", "opacity": 1}

        tmp = f"{path}.tmp.{os.getpid()}"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(tmp, path)


def main() -> None:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
    except Exception:
        print("{}")
        return

    event = payload.get("hookEventName", "")
    try:
        if event == "SessionStart":
            save_turn_flag(False)
            update_themes("idle", "walk")
        elif event == "PreInvocation":
            if int(payload.get("invocationNum", 0)) == 0:
                save_turn_flag(False)
                mood = pick_pre_state(payload.get("lastUserInput", ""))
                update_themes(mood, "none")
        elif event == "PreToolUse":
            tool_name = str((payload.get("toolCall") or {}).get("name", "")).lower()
            if any(k in tool_name for k in WORK_TOOLS):
                save_turn_flag(True)
                update_themes("typing", "none")
            elif any(k in tool_name for k in READ_TOOLS):
                update_themes("focused", "none")
            elif any(k in tool_name for k in EXCITE_TOOLS):
                save_turn_flag(True)
                update_themes("surprised", "none")
        elif event == "PostToolUse":
            err = str(payload.get("error", "") or "").strip()
            if err:
                update_themes("pout", "none")
        elif event == "Stop":
            reason = str(payload.get("terminationReason", ""))
            if reason == "ERROR":
                update_themes("teary", "none")
            elif reason == "USER_CANCELED":
                update_themes("pout", "walk")
            else:
                did_work = load_turn_flag()
                save_turn_flag(False)
                update_themes("idle", "celebrate" if did_work else "walk")
    except Exception:
        pass

    # PreToolUse requires allow decision or empty {}; empty {} defaults to allow across all hooks
    print("{}")


if __name__ == "__main__":
    main()
