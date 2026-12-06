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
    "quiz-result-mobile", "quiz-explain-mobile", "upload-loading-mobile",
]
for frame_name in frames:
    frame = next((n for n in nodes.values() if n.get("type") == "frame" and n.get("name") == frame_name), None)
    if not frame:
        print("MISSING", frame_name)
        continue
    print("\n==", frame_name, frame["id"])
    for cid in frame.get("children", []):
        n = nodes.get(str(cid))
        if not n:
            continue
        t = n.get("transform") or [1, 0, 0, 1, 0, 0]
        chars = (n.get("characters") or "")[:24].replace("\n", "\\n")
        print(
            f"{n['id']:5} {n.get('type','')[:9]:9} vis={str(n.get('visible',True)):5} "
            f"x={t[4]:7.1f} y={t[5]:7.1f} w={float(n.get('width') or 0):6.1f} h={float(n.get('height') or 0):6.1f} "
            f"{n.get('name','')[:34]:34} {chars}"
        )
