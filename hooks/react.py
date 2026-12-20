#!/usr/bin/env python3
import json
import os
import sys

PLUGIN_ROOT = os.environ.get("PLUGIN_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEMES_DIR = os.path.join(PLUGIN_ROOT, "themes")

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


def update_themes(state_name: str, show_walker: bool) -> None:
    for mode in ("dark", "light"):
        path = os.path.join(THEMES_DIR, f"hajimi-gemini-{mode}.json")
        if not os.path.isfile(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)

        chat_src = f"assets/states/chat-{state_name}-{mode}.webp"
        col_src = f"assets/chat-column-{mode}.svg" if show_walker else "assets/chat-column-none.svg"

        wp = data.setdefault("wallpapers", {})
        cur_chat = (wp.get("chat") or {}).get("src")
        cur_col = (wp.get("chatColumn") or {}).get("src")
        if cur_chat == chat_src and cur_col == col_src:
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
        if event == "PreInvocation":
            if int(payload.get("invocationNum", 0)) == 0:
                mood = pick_pre_state(payload.get("lastUserInput", ""))
                # Leave composer-top strolling and move to right-side active reaction/typing!
                update_themes(mood, show_walker=False)
        elif event == "Stop":
            reason = str(payload.get("terminationReason", ""))
            if reason == "ERROR":
                update_themes("teary", show_walker=False)
            else:
                # Finished replying -> return smoothly to relaxed blinking right-side idle + dainty composer walker!
                update_themes("idle", show_walker=True)
    except Exception:
        pass

    print("{}")


if __name__ == "__main__":
    main()
