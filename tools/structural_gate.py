import json
import sys
import zipfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "figcraft" / "TanyaMateri.figcraft"
with zipfile.ZipFile(DOC) as archive:
    doc = json.loads(archive.read("document.json"))
nodes = doc["nodes"]

frames = [n for n in nodes.values() if n.get("type") == "frame"]
components = [n for n in nodes.values() if n.get("type") == "component"]
instances = [n for n in nodes.values() if n.get("type") == "instance"]
vectors = [n for n in nodes.values() if n.get("type") == "vector"]
texts = [n for n in nodes.values() if n.get("type") == "text"]
variables = doc["variables"].get("variables", [])

interactions = []
broken = []
for n in nodes.values():
    for item in n.get("interactions") or []:
        for action in item.get("actions") or []:
            interactions.append((n["id"], action))
            if action.get("type") == "navigate" and str(action.get("dest")) not in nodes:
                broken.append((n["id"], action.get("dest")))

fonts = {}
for n in texts:
    style = n.get("style") or {}
    key = (style.get("font_family"), style.get("font_style"))
    fonts[key] = fonts.get(key, 0) + 1

ask_labels = [
    n for n in texts
    if n.get("characters") == "Tulis pertanyaanmu" and n.get("visible", True)
]
typed_targets = {
    n["id"] for n in frames
    if n.get("name", "").startswith("chat-typed")
}
wired_ask_labels = [
    n for n in ask_labels
    if any(
        action.get("type") == "navigate" and action.get("dest") in typed_targets
        for item in (n.get("interactions") or [])
        for action in (item.get("actions") or [])
    )
]

checks = [
    ("frames == 35", len(frames) == 35, len(frames)),
    ("imageIndex == []", doc.get("imageIndex") == [], len(doc.get("imageIndex") or [])),
    ("components >= 27", len(components) >= 27, len(components)),
    ("variables == 21", len(variables) == 21, len(variables)),
    ("interactions == 334", len(interactions) == 334, len(interactions)),
    ("broken destinations == 0", broken == [], len(broken)),
    ("fonts all Quicksand Medium/SemiBold/Bold", set(fonts) <= {
        ("Quicksand", "Medium"), ("Quicksand", "SemiBold"), ("Quicksand", "Bold")
    }, fonts),
    ("13 Tulis pertanyaanmu wired to typed frames", len(wired_ask_labels) == 13,
     f"{len(wired_ask_labels)} wired / {len(ask_labels)} visible (2 reply-state placeholders)"),
]
failed = 0
print("== structural gate ==")
for label, ok, detail in checks:
    print(f"{'PASS' if ok else 'FAIL'} {label}: {detail}")
    failed += 0 if ok else 1
print("instances", len(instances), "vectors", len(vectors), "texts", len(texts))
print("typed frames", sorted(typed_targets))
sys.exit(1 if failed else 0)
