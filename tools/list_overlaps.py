import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tests import test_figcraft_icon_collision_cleanup as t  # noqa: E402

doc = t.load_document()
nodes = doc["nodes"]
parents = {}
for n in nodes.values():
    if n.get("type") != "text" or not n.get("characters"):
        continue
    if not t.is_visible(nodes, n):
        continue
    parents.setdefault(n.get("parent"), []).append(n)
findings = []
for parent_id, texts in parents.items():
    for i, a in enumerate(texts):
        for b in texts[i + 1 :]:
            ratio = t.overlap_ratio(a, b)
            if ratio > 0.05:
                parent = nodes.get(str(parent_id))
                findings.append((round(ratio, 3), parent_id, parent.get("name") if parent else "?", a["id"], a.get("name"), (a.get("characters") or "")[:30], b["id"], b.get("name"), (b.get("characters") or "")[:30]))
findings.sort(reverse=True)
print("total", len(findings))
for row in findings:
    print(row)
