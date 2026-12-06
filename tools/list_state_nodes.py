import json
import sys
import zipfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "figcraft" / "TanyaMateri.figcraft"
nodes = json.loads(zipfile.ZipFile(DOC).read("document.json"))["nodes"]
frames = sys.argv[1:] or [
    "quiz-result-desktop", "quiz-explain-desktop", "upload-loading-desktop",
    "chat-overlay-desktop", "quiz-result-mobile", "quiz-explain-mobile",
    "upload-loading-mobile", "chat-typed-desktop", "chat-reply-desktop",
    "chat-toggle-mobile", "summary-desktop",
]
for frame_name in frames:
    frame = next((n for n in nodes.values() if n.get("type") == "frame" and n.get("name") == frame_name), None)
    if not frame:
        print("MISSING", frame_name)
        continue
    print("\n==", frame_name, frame["id"])
    stack = list(reversed(frame.get("children", [])))
    while stack:
        cid = stack.pop()
        n = nodes.get(str(cid))
        if not n:
            continue
        transform = n.get("transform") or [1, 0, 0, 1, 0, 0]
        chars = (n.get("characters") or "")[:28].replace("\n", "\\n")
        print(f"{n['id']:5} {n.get('type','')[:10]:10} vis={n.get('visible',True)!s:5} x={transform[4]:7.1f} y={transform[5]:7.1f} {n.get('name','')[:32]:32} {chars}")
        stack.extend(reversed(n.get("children", [])))
