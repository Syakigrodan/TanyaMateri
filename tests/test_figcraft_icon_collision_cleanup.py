import json
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCUMENT = ROOT / "figcraft" / "TanyaMateri.figcraft"

REQUIRED_ICONS = {
    "Icon/book",
    "Icon/fl",
    "Icon/quiz",
    "Icon/chart",
    "Icon/up",
    "Icon/back",
    "Icon/nx",
    "Icon/bulb",
    "Icon/send",
    "Icon/clip",
    "Icon/se",
    "Icon/bell",
    "Icon/chat",
    "Icon/user",
    "Icon/out",
}
PLACEHOLDER_GLYPHS = {"↑", "➤", "💬", "♪"}
FEATURE_COLORS = {
    "feature card 0": "#7966B3",
    "feature card 1": "#D94B42",
    "feature card 2": "#2F9C8E",
    "feature card 3": "#F2A540",
    "feature card 4": "#52708F",
    "feature card 5": "#8A6D5E",
}
ALLOWED_OVERLAPS = set()


def load_document():
    with zipfile.ZipFile(DOCUMENT) as archive:
        return json.loads(archive.read("document.json"))


def node(nodes, node_id):
    return nodes.get(str(node_id)) or nodes.get(node_id)


def iter_descendants(nodes, root_id):
    root = node(nodes, root_id)
    if root is None:
        return
    stack = list(root.get("children", []))
    while stack:
        current_id = stack.pop(0)
        current = node(nodes, current_id)
        if current is None:
            continue
        yield current
        stack = list(current.get("children", [])) + stack


def find_frame(nodes, name):
    for current in nodes.values():
        if current.get("type") == "frame" and current.get("name") == name:
            return current
    return None


def find_descendants(nodes, root_id, predicate):
    return [current for current in iter_descendants(nodes, root_id) if predicate(current)]


def is_visible(nodes, current):
    seen = set()
    cursor = current
    while cursor is not None and cursor.get("id") not in seen:
        seen.add(cursor.get("id"))
        if cursor.get("visible") is False:
            return False
        cursor = node(nodes, cursor.get("parent"))
    return True


def local_box(current):
    transform = current.get("transform") or [1, 0, 0, 1, 0, 0]
    x = float(transform[4])
    y = float(transform[5])
    width = float(current.get("width") or 0)
    height = float(current.get("height") or 0)
    return x, y, x + width, y + height


def overlap_ratio(first, second):
    ax1, ay1, ax2, ay2 = local_box(first)
    bx1, by1, bx2, by2 = local_box(second)
    width = min(ax2, bx2) - max(ax1, bx1)
    height = min(ay2, by2) - max(ay1, by1)
    if width <= 0 or height <= 0:
        return 0.0
    smaller = min((ax2 - ax1) * (ay2 - ay1), (bx2 - bx1) * (by2 - by1))
    if smaller <= 0:
        return 0.0
    return (width * height) / smaller


def solid_color_hex(current):
    for fill in current.get("fills") or []:
        color = fill.get("color") if isinstance(fill, dict) else None
        if fill.get("type") != "solid" or not isinstance(color, dict):
            continue
        channels = []
        for key in ("r", "g", "b"):
            value = max(0.0, min(1.0, float(color.get(key, 0.0))))
            channels.append(round(value * 255))
        return "#{:02X}{:02X}{:02X}".format(*channels)
    return None


class FigcraftIconCollisionCleanupTest(unittest.TestCase):
    def setUp(self):
        self.document = load_document()
        self.nodes = self.document["nodes"]

    def test_icon_components_have_native_vector_children(self):
        components = [
            current
            for current in self.nodes.values()
            if current.get("type") == "component" and current.get("name") in REQUIRED_ICONS
        ]
        found = {current.get("name") for current in components}
        self.assertEqual(REQUIRED_ICONS - found, set(), f"missing icon components: {sorted(REQUIRED_ICONS - found)}")
        for component in components:
            vectors = [
                child
                for child in iter_descendants(self.nodes, component["id"])
                if child.get("type") == "vector"
                and (child.get("network") or {}).get("vertices")
            ]
            self.assertTrue(vectors, f"{component.get('name')} has no native vector geometry")

    def test_unicode_icon_placeholders_removed(self):
        placeholders = [
            current
            for current in self.nodes.values()
            if current.get("type") == "text"
            and current.get("characters") in PLACEHOLDER_GLYPHS
            and is_visible(self.nodes, current)
        ]
        self.assertEqual(
            placeholders,
            [],
            "visible Unicode icon placeholders remain: "
            + ", ".join(f"{current['id']}:{current.get('characters')}" for current in placeholders),
        )

    def test_book_cover_uses_html_flex_order_and_line_height(self):
        cover = next(
            current
            for current in self.nodes.values()
            if current.get("name") == "BookCover" and current.get("type") == "component"
        )
        children = {current.get("name"): current for current in iter_descendants(self.nodes, cover["id"])}
        title = children.get("Title")
        body = children.get("Body")
        self.assertIsNotNone(title, "BookCover is missing Title")
        self.assertIsNotNone(body, "BookCover is missing Body")
        self.assertLess(local_box(body)[1], local_box(title)[1], "format label must sit above the title")
        line_height = ((title.get("style") or {}).get("line_height") or {}).get("value")
        self.assertEqual(line_height, 125.0, "title must use the HTML .bk b line-height of 1.25")
        self.assertLessEqual(overlap_ratio(title, body), 0.05, "BookCover title and format label overlap")

    def test_state_frames_hide_stale_layers(self):
        expectations = {
            "quiz-explain-desktop": {"quiz question", "quiz option label 0"},
            "quiz-result-desktop": {"quiz question"},
            "upload-loading-mobile": {"name label", "drop title"},
        }
        for frame_name, forbidden_names in expectations.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing frame {frame_name}")
            visible = [
                current
                for current in iter_descendants(self.nodes, frame["id"])
                if current.get("type") == "text"
                and current.get("name") in forbidden_names
                and is_visible(self.nodes, current)
            ]
            self.assertEqual(
                visible,
                [],
                f"{frame_name} still shows stale layers: "
                + ", ".join(f"{current['id']}:{current.get('name')}" for current in visible),
            )
        for frame_name, forbidden_node_name in (
            ("chat-overlay-desktop", "chat overlay focus"),
            ("chat-toggle-mobile", "chat fab"),
        ):
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing frame {frame_name}")
            visible = [
                current
                for current in iter_descendants(self.nodes, frame["id"])
                if current.get("name") == forbidden_node_name and is_visible(self.nodes, current)
            ]
            self.assertEqual(visible, [], f"{frame_name} still shows {forbidden_node_name}")

    def test_no_unintended_visible_text_overlap(self):
        parents = {}
        for current in self.nodes.values():
            if current.get("type") != "text" or not current.get("characters"):
                continue
            if not is_visible(self.nodes, current):
                continue
            parents.setdefault(current.get("parent"), []).append(current)
        findings = []
        for parent_id, texts in parents.items():
            for index, first in enumerate(texts):
                for second in texts[index + 1 :]:
                    pair = tuple(sorted((first["id"], second["id"])))
                    if pair in ALLOWED_OVERLAPS:
                        continue
                    ratio = overlap_ratio(first, second)
                    if ratio > 0.05:
                        findings.append(
                            f"parent {parent_id}: {first['id']}:{first.get('name')} x "
                            f"{second['id']}:{second.get('name')} = {ratio:.0%}"
                        )
        self.assertEqual(findings, [], "unintended text collisions:\n" + "\n".join(findings[:40]))

    def test_document_still_has_no_images(self):
        self.assertEqual(self.document.get("imageIndex"), [])

    def test_feature_card_icon_backgrounds_match_html(self):
        frame = find_frame(self.nodes, "landing-desktop")
        self.assertIsNotNone(frame, "missing frame landing-desktop")
        for card_name, expected_color in FEATURE_COLORS.items():
            cards = [
                current
                for current in iter_descendants(self.nodes, frame["id"])
                if current.get("name") == card_name
            ]
            self.assertEqual(len(cards), 1, f"expected one {card_name}, found {len(cards)}")
            circles = [
                current
                for current in iter_descendants(self.nodes, cards[0]["id"])
                if current.get("name") == "IconDot"
            ]
            self.assertTrue(circles, f"{card_name} has no icon background")
            self.assertEqual(
                solid_color_hex(circles[0]),
                expected_color,
                f"{card_name} icon background does not match HTML",
            )


if __name__ == "__main__":
    unittest.main()
