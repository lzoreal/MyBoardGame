#!/usr/bin/env python3
"""把卡牌 JSON 中的繁体中文统一转成简体。

用法：
  python tools/normalize-zh.py content/arkham/official-cards.json
  python tools/normalize-zh.py content/arkham/official-cards.json content/arkham/official-cards-all.json

依赖：pip install opencc-python-reimplemented
只转换文本字段，不改 id、类型、数值或英文标记。
"""

import json
import sys
from pathlib import Path

try:
    import opencc
except ImportError:
    raise SystemExit("缺少 opencc，请先运行：python -m pip install opencc-python-reimplemented")

FIELDS = ("name", "text", "flavor", "backText", "backFlavor", "subname", "traits")


def normalize(path: Path) -> int:
    data = json.loads(path.read_text(encoding="utf-8"))
    converter = opencc.OpenCC("t2s")
    changed = 0
    for card in data.get("cards", []):
        touched = False
        for key in FIELDS:
            value = card.get(key)
            if isinstance(value, str):
                converted = converter.convert(value)
                if converted != value:
                    card[key] = converted
                    touched = True
        if touched:
            changed += 1
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return changed


def main() -> int:
    if len(sys.argv) < 2:
        print("用法：python tools/normalize-zh.py <卡牌JSON> [更多JSON...]")
        return 2
    for arg in sys.argv[1:]:
        path = Path(arg)
        if not path.exists():
            print(f"跳过不存在的文件：{path}")
            continue
        print(f"{path}：转换 {normalize(path)} 条")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
