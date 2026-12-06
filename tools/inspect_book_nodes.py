import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "figcraft" / "TanyaMateri.figcraft"
nodes = json.loads(zipfile.ZipFile(DOC).read("document.json"))["nodes"]
out = []
for n in nodes.values():
    name = n.get("name", "")
    if n.get("type") == "instance" and (name.startswith("book card") or name.startswith("hero book")):
        kids = []
        for cid in n.get("children", []):
            k = nodes.get(str(cid))
            if not k:
                continue
            transform = k.get("transform") or [1, 0, 0, 1, 0, 0]
            kids.append((k["id"], k.get("name"), transform[4], transform[5], (k.get("style") or {}).get("line_height"), k.get("height")))
        out.append((n["id"], name, kids))
print("count", len(out))
for item in out:
    print(item)
