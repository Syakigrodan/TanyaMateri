"""Regressions for the native C1 logo marks in the revised FigCraft document.

The expected geometry below is transcribed from the ``#tm-mark`` symbol in
index.html; it is deliberately not read from the FigCraft file under test.
"""
import json
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCUMENT = ROOT / "figcraft" / "TanyaMateri revisi.figcraft"

C1_VIEWBOX = (46.0, 50.0)
MARK_NAMES = ("Logo mark", "Logo besar")

# name, fill, width, height, corner radius, source transform, source opacity
C1_LAYERS = (
    (
        "Back cover",
        "#7966B3",
        34.0,
        42.0,
        8.0,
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


def load_document():
    with zipfile.ZipFile(DOCUMENT) as archive:
        return json.loads(archive.read("document.json"))


def color_of(node):
    fills = node.get("fills") or []
    color = fills[0]["color"]
    return "#{:02X}{:02X}{:02X}".format(
        round(color["r"] * 255), round(color["g"] * 255), round(color["b"] * 255)
    )


def visible_fill_colors(node):
    result = []
    for fill in node.get("fills") or []:
        if fill.get("visible", True):
            result.append(color_of({"fills": [fill]}))
    return result


def transform_of(node):
    return node.get("transform") or (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


def descendants(nodes, root_id):
    for node in nodes.values():
        if node.get("parent") == root_id:
            yield node
            yield from descendants(nodes, node["id"])


class RevisedFigcraftLogoMarkTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.document = load_document()
        cls.nodes = cls.document["nodes"]
        cls.marks = sorted(
            (node for node in cls.nodes.values() if node.get("name") in MARK_NAMES),
            key=lambda node: node["id"],
        )

    def children_of(self, mark):
        return [self.nodes[str(child_id)] for child_id in mark["children"]]

    def test_logo_marks_use_only_native_c1_layers(self):
        self.assertEqual(self.document.get("imageIndex"), [])
        self.assertEqual(len(self.marks), 6)
        for mark in self.marks:
            with self.subTest(mark_id=mark["id"]):
                children = self.children_of(mark)
                self.assertEqual([child.get("name") for child in children],
                                 [layer[0] for layer in C1_LAYERS])
                self.assertTrue(all(child.get("type") == "rectangle" for child in children))
                self.assertEqual(visible_fill_colors(mark), [])

                for child, layer in zip(children, C1_LAYERS):
                    with self.subTest(mark_id=mark["id"], layer=layer[0]):
                        self.assertEqual(color_of(child), layer[1])
                        if layer[6] is None:
                            self.assertNotIn("opacity", child)
                        else:
                            self.assertAlmostEqual(child.get("opacity", 1.0), layer[6])

                subtree = list(descendants(self.nodes, mark["id"]))
                self.assertFalse(any("MATERI" in (node.get("characters") or "")
                                     for node in subtree))
                self.assertFalse(any(node.get("type") == "vector"
                                     or "spark" in (node.get("name") or "").lower()
                                     for node in subtree))

    def test_logo_mark_geometry_is_scaled_c1_viewbox(self):
        for mark in self.marks:
            scale = min(mark["width"] / C1_VIEWBOX[0], mark["height"] / C1_VIEWBOX[1])
            offset_x = (mark["width"] - C1_VIEWBOX[0] * scale) / 2
            offset_y = (mark["height"] - C1_VIEWBOX[1] * scale) / 2
            children = self.children_of(mark)
            for child, layer in zip(children, C1_LAYERS):
                _, _, src_w, src_h, src_radius, src_transform, _ = layer
                expected_transform = (
                    src_transform[0] * scale,
                    src_transform[1] * scale,
                    src_transform[2] * scale,
                    src_transform[3] * scale,
                    offset_x + src_transform[4] * scale,
                    offset_y + src_transform[5] * scale,
                )
                with self.subTest(mark_id=mark["id"], layer=layer[0]):
                    self.assertAlmostEqual(child["width"], src_w * scale, places=3)
                    self.assertAlmostEqual(child["height"], src_h * scale, places=3)
                    for actual, expected in zip(transform_of(child), expected_transform):
                        self.assertAlmostEqual(actual, expected, places=3)
                    radii = child["corners"]["radii"]
                    self.assertEqual(len(radii), 4)
                    for radius in radii:
                        self.assertAlmostEqual(radius, src_radius * scale, places=3)


if __name__ == "__main__":
    unittest.main()
