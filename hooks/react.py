#!/usr/bin/env python3
"""Agent lifecycle theme state driver: syncs scenic right-side character + calm caption chibi on composer rim."""
import json
import os
import sys

PLUGIN_ROOT = os.environ.get("PLUGIN_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEMES_DIR = os.path.join(PLUGIN_ROOT, "themes")

PRAISE_KW = (
    "棒", "厉害", "好看", "喜欢", "可爱", "谢谢", "不错", "赞", "爱你",
    "太好", "完美", "牛", "开心", "和谐", "good", "great", "nice", "awesome", "love", "thanks", "cute",
)
POUT_KW = (
    "不对", "别扭", "太高", "太右", "太靠右", "太大", "有点大", "太小", "糊", "不清晰", "差", "奇怪",
    "丑", "不行", "烦", "慢", "笨", "没有", "不见", "一直蹦", "wrong", "bad", "ugly", "blurry", "weird",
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

# Map (right_state -> composer_caption_state)
STATE_TO_COL = {
    "idle": "idle",
    "typing": "working",
    "focused": "reading",
    "shy": "shy",
    "pout": "pout",
    "surprised": "surprised",
    "teary": "teary",
}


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


def update_state(right_state: str) -> None:
    col_state = STATE_TO_COL.get(right_state, "idle")
    for mode in ("dark", "light"):
        path = os.path.join(THEMES_DIR, f"hajimi-gemini-{mode}.json")
        if not os.path.isfile(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)

        chat_src = f"assets/states/chat-{right_state}-{mode}.webp"
        col_src = f"assets/cols/col-{col_state}-{mode}.svg"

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
            update_state("idle")
        elif event == "PreInvocation":
            if int(payload.get("invocationNum", 0)) == 0:
                update_state(pick_pre_state(payload.get("lastUserInput", "")))
        elif event == "PreToolUse":
            tool_name = str((payload.get("toolCall") or {}).get("name", "")).lower()
            if any(k in tool_name for k in WORK_TOOLS):
                update_state("typing")
            elif any(k in tool_name for k in READ_TOOLS):
                update_state("focused")
            elif any(k in tool_name for k in EXCITE_TOOLS):
                update_state("surprised")
        elif event == "PostToolUse":
            if str(payload.get("error", "") or "").strip():
                update_state("pout")
        elif event == "Stop":
            reason = str(payload.get("terminationReason", ""))
            if reason == "ERROR":
                update_state("teary")
            elif reason == "USER_CANCELED":
                update_state("pout")
            else:
                update_state("idle")
    except Exception:
        pass

    if event in ("PreToolUse", "Stop"):
        print('{"decision":"allow"}')
    else:
        print("{}")


if __name__ == "__main__":
    main()
