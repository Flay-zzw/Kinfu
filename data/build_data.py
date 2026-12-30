"""合并 raw/*.jsonl -> answers.json + 小程序模块 miniprogram/data/answers.js，并生成审核用 Markdown。
用法: python build_data.py [审核文档输出路径]
"""
import json, sys, glob, os
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
STYLES = {"eq": "😇 高情商", "funny": "😏 幽默", "savage": "🔥 毒舌", "dumb": "🫠 装傻", "crazy": "🤪 发疯"}
HOT = {1: "🌶️", 2: "🌶️🌶️", 3: "🌶️🌶️🌶️"}

def load(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(l) for l in f if l.strip()]

cats = load(os.path.join(RAW, "categories.jsonl"))
cat_ids = [c["id"] for c in cats]
answers = []
for p in sorted(glob.glob(os.path.join(RAW, "answers_*.jsonl"))):
    answers += load(p)

# 校验
errors = []
seen = set()
for a in answers:
    if a["cat"] not in cat_ids: errors.append(f"未知分类: {a}")
    if a["style"] not in STYLES: errors.append(f"未知风格: {a}")
    if a["text"] in seen: errors.append(f"重复: {a['text']}")
    seen.add(a["text"])
if errors:
    print("\n".join(errors)); sys.exit(1)

# 编号
by_cat = defaultdict(list)
for a in answers:
    by_cat[a["cat"]].append(a)
for cid in cat_ids:
    for i, a in enumerate(by_cat[cid], 1):
        a["id"] = f"{cid}-{i:02d}"

out = {"styles": STYLES, "categories": cats,
       "answers": [a for cid in cat_ids for a in by_cat[cid]]}
with open(os.path.join(HERE, "answers.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)

# 小程序里直接 require 的 JS 模块（小程序不支持 require .json）
MP_DATA = os.path.join(HERE, "..", "miniprogram", "data", "answers.js")
os.makedirs(os.path.dirname(MP_DATA), exist_ok=True)
with open(MP_DATA, "w", encoding="utf-8") as f:
    f.write("// 由 data/build_data.py 自动生成，请勿手改。修改回答请编辑 data/raw/*.jsonl\n")
    f.write("module.exports = ")
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    f.write("\n")

sc = Counter(a["style"] for a in answers)
hc = Counter(a["hot"] for a in answers)
print(f"分类 {len(cats)} 个，回答 {len(answers)} 条")
print("风格:", {STYLES[k]: v for k, v in sc.items()})
print("辣度:", dict(sorted(hc.items())))

if len(sys.argv) > 1:
    L = ["# 🧧 亲戚问答防御手册 · 回答库审核稿", "",
         f"共 **{len(cats)} 类问题 · {len(answers)} 条回答**。每类 10 条：高情商 2 / 幽默 2 / 毒舌 3 / 装傻 1 / 发疯 2。", "",
         "辣度：🌶️ 温和 · 🌶️🌶️ 有点冲 · 🌶️🌶️🌶️ 很毒，慎用（App 里可以做成“解锁”）", "",
         "> [!TIP]", "> 审核方式：直接回复要 **删除 / 修改 / 调辣度** 的编号即可，例如 `删 weight-07，改 age-10 为……`。也欢迎补充新的问题分类。", ""]
    for c in cats:
        L += [f"## {c['icon']} {c['name']}", "", "亲戚原话：" + " / ".join(f"「{q}」" for q in c["ask"]), "",
              "| 编号 | 风格 | 辣度 | 回答 |", "|---|---|---|---|"]
        for a in by_cat[c["id"]]:
            L.append(f"| `{a['id']}` | {STYLES[a['style']]} | {HOT[a['hot']]} | {a['text']} |")
        L.append("")
    with open(sys.argv[1], "w", encoding="utf-8") as f:
        f.write("\n".join(L))
    print("审核稿:", sys.argv[1])
