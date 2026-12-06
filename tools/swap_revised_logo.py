"""Replace the placeholder TanyaMateri marks with native C1 layers.

Only ``figcraft/TanyaMateri revisi.figcraft`` is touched. The C1 geometry is
transcribed from the ``#tm-mark`` symbol in index.html; no raster assets are
introduced.
"""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCUMENT = ROOT / "figcraft" / "TanyaMateri revisi.figcraft"

VIEWBOX_W = 46.0
VIEWBOX_H = 50.0
MARK_NAMES = ("Logo mark", "Logo besar")

# name, hex fill, width, height, radius, source transform, source opacity
LAYERS = (
    (
        "Back cover", "#7966B3", 34.0, 42.0, 8.0,
        (0.992546151641322, -0.12186934340514748,
         0.12186934340514748, 0.992546151641322,
         3.56745921058943, 6.228309653419746),
        None,
    ),
    ("Middle cover", "#A8362F", 34.0, 42.0, 8.0, (1.0, 0.0, 0.0, 1.0, 2.0, 5.0), None),
    ("Front cover", "#D94B42", 34.0, 42.0, 8.0, (1.0, 0.0, 0.0, 1.0, 0.0, 0.0), None),
    ("Line 1", "#FFFFFF", 18.0, 3.0, 1.5, (1.0, 0.0, 0.0, 1.0, 7.0, 15.0), 0.95),
    ("Line 2", "#FFFFFF", 14.0, 3.0, 1.5, (1.0, 0.0, 0.0, 1.0, 7.0, 22.0), 0.8),
    ("Line 3", "#FFFFFF", 9.0, 3.0, 1.5, (1.0, 0.0, 0.0, 1.0, 7.0, 29.0), 0.6),
)


def rgb(hex_color):
    return {
        "r": int(hex_color[1:3], 16) / 255,
        "g": int(hex_color[3:5], 16) / 255,
        "b": int(hex_color[5:7], 16) / 255,
        "a": 1.0,
    }


def subtree_ids(nodes, root_id):
    result = [root_id]
    for node in nodes.values():
        if node.get("parent") == root_id:
            result.extend(subtree_ids(nodes, node["id"]))
    return result


def scaled_transform(source, scale, offset_x, offset_y):
    return [
        source[0] * scale,
        source[1] * scale,
        source[2] * scale,
        source[3] * scale,
        offset_x + source[4] * scale,
        offset_y + source[5] * scale,
    ]


def make_rectangle(node_id, layer, mark):
    name, hex_color, src_w, src_h, src_radius, src_transform, opacity = layer
    scale = min(mark["width"] / VIEWBOX_W, mark["height"] / VIEWBOX_H)
    offset_x = (mark["width"] - VIEWBOX_W * scale) / 2
    offset_y = (mark["height"] - VIEWBOX_H * scale) / 2

    node = {
        "id": node_id,
        "name": name,
        "type": "rectangle",
        "parent": mark["id"],
        "blend": "normal",
        "transform": scaled_transform(src_transform, scale, offset_x, offset_y),
        "width": src_w * scale,
        "height": src_h * scale,
        "fills": [{
            "type": "solid",
            "color": rgb(hex_color),
            "opacity": 1.0,
            "visible": True,
            "blend": "normal",
        }],
        "corners": {
            "radii": [src_radius * scale] * 4,
            "smoothing": 0.0,
        },
    }
    if opacity is not None:
        node["opacity"] = opacity
    return node


def swap_logo(document):
    nodes = document["nodes"]
    marks = sorted(
        (node for node in nodes.values() if node.get("name") in MARK_NAMES),
        key=lambda node: node["id"],
    )
    if len(marks) != 6:
        raise RuntimeError(f"expected 6 logo marks, found {len(marks)}")

    removed = set()
    for mark in marks:
        for child_id in mark["children"]:
            removed.update(subtree_ids(nodes, child_id))

    next_id = document["next_id"]
    for mark in marks:
        mark.pop("fills", None)
        mark.pop("effects", None)
        mark.pop("corners", None)
        mark.pop("layout", None)
        mark["clip"] = True
        created = []
        for layer in LAYERS:
            nodes[str(next_id)] = make_rectangle(next_id, layer, mark)
            created.append(next_id)
            next_id += 1
        mark["children"] = created

    for node_id in removed:
        nodes.pop(str(node_id), None)
    document["next_id"] = next_id

    if document.get("imageIndex") != []:
        raise RuntimeError("unexpected raster imageIndex in revised document")


def main():
    with zipfile.ZipFile(DOCUMENT) as archive:
        entries = [(info, archive.read(info.filename)) for info in archive.infolist()]
    document = json.loads(next(data for info, data in entries
                               if info.filename == "document.json"))
    swap_logo(document)
    updated = json.dumps(document, ensure_ascii=False, indent=2).encode("utf-8")

    temporary = DOCUMENT.with_suffix(".figcraft.tmp")
    with zipfile.ZipFile(temporary, "w") as archive:
        for info, data in entries:
            archive.writestr(info, updated if info.filename == "document.json" else data)
    temporary.replace(DOCUMENT)


if __name__ == "__main__":
    main()
