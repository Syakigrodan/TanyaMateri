"""Visual-parity regressions derived from measured index.html geometry.

Every expected box below was measured from the rendered HTML with Playwright
(tools/dump_html_layout.py). The tests read the real .figcraft archive.
"""
import json
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCUMENT = ROOT / "figcraft" / "TanyaMateri.figcraft"

GOOGLE_ICONS = {
    "login-desktop": (544.38, 280.0, 20.0, 20.0),
    "register-desktop": (543.11, 229.5, 20.0, 20.0),
    "login-mobile": (99.38, 299.0, 20.0, 20.0),
    "register-mobile": (98.11, 223.5, 20.0, 20.0),
}
GOOGLE_COLORS = ("#EA4335", "#4285F4", "#FBBC05", "#34A853")

CHAT_BUBBLES = {
    "desktop": [
        (1023.42, 192.0, 222.58, 41.75),
        (974.0, 245.75, 233.91, 182.5),
        (1047.64, 440.25, 198.36, 41.75),
        (974.0, 494.0, 233.91, 107.0),
    ],
    "mobile": [
        (133.42, 192.0, 222.58, 41.75),
        (34.0, 245.75, 276.91, 139.0),
        (157.64, 396.75, 198.36, 41.75),
        (34.0, 450.5, 276.91, 85.25),
    ],
}
CHAT_SOURCE = {"desktop": (990.0, 394.25, 153.41, 24.0), "mobile": (50.0, 350.75, 153.41, 24.0)}
CHAT_PANEL = {
    "desktop": {
        "chat context": (960.0, 82.0, 300.0, 84.0),
        "chat messages bg": (960.0, 178.0, 300.0, 494.0),
        "chat suggest 1": (960.0, 684.0, 146.5, 36.0),
        "chat suggest 2": (1112.5, 684.0, 119.48, 36.0),
    },
    "mobile": {
        "chat context": (20.0, 82.0, 350.0, 84.0),
        "chat messages bg": (20.0, 178.0, 350.0, 538.0),
        "chat suggest 1": (20.0, 728.0, 146.5, 36.0),
        "chat suggest 2": (172.5, 728.0, 119.48, 36.0),
    },
}
CHAT_COMPOSER = {
    "desktop": {
        "chat attach": (960.0, 731.0, 46.0, 46.0),
        "chat input": (1016.0, 731.0, 186.0, 46.0),
        "chat send": (1212.0, 730.0, 48.0, 48.0),
    },
    "mobile": {
        "chat attach": (20.0, 775.0, 46.0, 46.0),
        "chat input": (76.0, 775.0, 236.0, 46.0),
        "chat send": (322.0, 774.0, 48.0, 48.0),
    },
}

AUTH_BOXES = {
    "login-desktop": {
        "auth card": (430, 78.5, 420, 643),
        "auth logo C1": (616, 112.5, 48, 56),
        "login h1": (462, 182.5, 356, 36),
        "login sub": (462, 222.5, 356, 22.5),
        "google button": (462, 265, 356, 50),
        "login divider": (462, 333, 356, 19.5),
        "email label": (462, 370.5, 356, 21),
        "login email input": (462, 399.5, 356, 50),
        "password label": (462, 467.5, 356, 21),
        "login password input": (462, 496.5, 356, 50),
        "login submit": (462, 570.5, 356, 46),
        "login signup link": (462, 634.5, 356, 24.5),
        "login back link": (462, 663, 356, 24.5),
    },
    "register-desktop": {
        "auth card": (430, 28, 420, 843.5),
        "auth logo C1": (616, 62, 48, 56),
        "register h1": (462, 132, 356, 36),
        "register sub": (462, 172, 356, 22.5),
        "google button": (462, 214.5, 356, 50),
        "register divider": (462, 282.5, 356, 19.5),
        "nama label": (462, 320, 356, 21),
        "register nama input": (462, 349, 356, 50),
        "email label": (462, 417, 356, 21),
        "register email input": (462, 446, 356, 50),
        "password label": (462, 514, 356, 21),
        "register password input": (462, 543, 356, 50),
        "repeat label": (462, 611, 356, 21),
        "register repeat input": (462, 640, 356, 50),
        "check box": (462, 706, 20, 20),
        "check label": (476, 706, 336, 21),
        "register submit": (462, 749, 356, 46),
        "register login link": (462, 813, 356, 24.5),
    },
    "login-mobile": {
        "auth card": (16, 103.5, 358, 637),
        "auth logo C1": (171, 137.5, 48, 56),
        "auth h1": (48, 207.5, 294, 30),
        "auth sub": (48, 241.5, 294, 22.5),
        "google button": (48, 284, 294, 50),
        "auth divider": (48, 352, 294, 19.5),
        "Email label": (48, 389.5, 294, 21),
        "Email input": (48, 418.5, 294, 50),
        "Kata sandi label": (48, 486.5, 294, 21),
        "Kata sandi input": (48, 515.5, 294, 50),
        "login-mobile submit": (48, 589.5, 294, 46),
        "auth link 614": (48, 653.5, 294, 24.5),
        "auth link 642": (48, 682, 294, 24.5),
    },
    "register-mobile": {
        "auth card": (16, 28, 358, 858.5),
        "auth logo C1": (171, 62, 48, 56),
        "auth h1": (48, 132, 294, 30),
        "auth sub": (48, 166, 294, 22.5),
        "google button": (48, 208.5, 294, 50),
        "auth divider": (48, 276.5, 294, 19.5),
        "Nama label": (48, 314, 294, 21),
        "Nama input": (48, 343, 294, 50),
        "Email label": (48, 411, 294, 21),
        "Email input": (48, 440, 294, 50),
        "Kata sandi label": (48, 508, 294, 21),
        "Kata sandi input": (48, 537, 294, 50),
        "Ulangi kata sandi label": (48, 605, 294, 21),
        "Ulangi kata sandi input": (48, 634, 294, 50),
        "check box": (48, 700, 20, 20),
        "check label": (76, 700, 266, 42),
        "register-mobile submit": (48, 764, 294, 46),
        "auth link 762": (48, 828, 294, 24.5),
    },
}

UPLOAD_BOXES = {
    "upload-desktop": {
        "upload back": (126.0, 24.0, 40.0, 40.0),
        "upload heading": (180.0, 26.0, 210.61, 36.0),
        "dropzone": (126.0, 114.5, 379.0, 304.81),
        "paste box": (531.0, 139.5, 379.0, 96.0),
        "name input": (531.0, 291.77, 379.0, 50.0),
        "process button": (531.0, 370.53, 148.31, 46.0),
    },
    "upload-mobile": {
        "upload heading": (70.0, 25.0, 175.5, 30.0),
        "upload back": (16.0, 25.0, 40.0, 40.0),
        "dropzone": (16.0, 110.5, 358.0, 327.31),
        "paste box": (16.0, 484.81, 358.0, 96.0),
        "name input": (16.0, 634.31, 358.0, 50.0),
        "process button": (16.0, 710.31, 148.31, 46.0),
    },
}

LANDING_BOXES = {
    "landing-desktop": {
        "nav bg": (0, 0, 1280, 76),
        "logo word": (112, 24, 116.56, 27),
        "nav masuk": (990.28, 17, 86.5, 42),
        "nav masuk label": (1010.28, 27.75, 46.5, 20),
        "nav daftar": (1086.78, 17, 129.22, 42),
        "nav daftar label": (1106.78, 27.75, 89.22, 20),
        "hero eyebrow": (64, 126.97, 169.75, 28),
        "hero eyebrow label": (78, 131.97, 141.75, 17),
        "hero h1a": (64, 160.97, 533.48, 68.2),
        "hero h1a2": (64, 229.16, 118, 68.2),
        "hero h1b": (181.91, 229.16, 379.02, 68.2),
        "hero h1c": (64, 297.34, 501.53, 68.2),
        "hero lead": (64, 391.53, 540, 81),
        "cta mulai gratis": (64, 494.53, 144.2, 54),
        "cta punya akun": (220.2, 494.53, 225.31, 54),
        "cta punya akun label": (250.2, 511.28, 165.31, 20),
        "trust b 0": (64, 583.5, 124, 36),
        "trust s 0": (64, 621.5, 124, 17),
        "trust b 1": (216.45, 583.5, 151, 36),
        "trust s 1": (216.45, 621.5, 151, 17),
        "trust b 2": (395.05, 583.5, 138, 36),
        "trust s 2": (395.05, 621.5, 138, 17),
        "note istilah bg": (693.11, 546.43, 114.41, 62.5),
        "note istilah small": (709.11, 558.43, 82.41, 17),
        "note istilah value": (709.11, 580.43, 82.41, 17),
        "note badge bg": (1032.2, 149.39, 162.88, 45),
        "landing badge": (1048.2, 162.39, 130.88, 19),
        "note tutor bg": (985.98, 517.9, 230, 62.5),
        "note tutor small": (1001.98, 529.9, 198, 17),
        "note tutor value": (1001.98, 551.9, 198, 17),
        "features h2": (300.38, 767, 679.23, 51),
        "features sub": (460.7, 826, 358.58, 20),
        "feature card 0": (64, 878, 372, 185),
        "feature card 1": (454, 878, 372, 185),
        "feature card 2": (844, 878, 372, 185),
        "feature card 3": (64, 1080, 372, 185),
        "feature card 4": (454, 1080, 372, 185),
        "feature card 5": (844, 1080, 372, 185),
        "steps h2": (466.31, 1363.5, 347.38, 51),
        "step card 0": (64, 1448, 372, 161),
        "step card 1": (454, 1448, 372, 161),
        "step card 2": (844, 1448, 372, 161),
        "step num bg 0": (228, 1474, 44, 44),
        "step num bg 1": (618, 1474, 44, 44),
        "step num bg 2": (1008, 1474, 44, 44),
        "step num 0": (245.67, 1485.25, 8.64, 20),
        "step num 1": (635.67, 1485.25, 8.64, 20),
        "step num 2": (1025.67, 1485.25, 8.64, 20),
        "step title 0": (188.17, 1530.5, 123.64, 23),
        "step title 1": (578.17, 1530.5, 123.64, 23),
        "step title 2": (968.17, 1530.5, 123.64, 23),
        "step body 0": (140.06, 1560.81, 219.86, 20),
        "step body 1": (530.06, 1560.81, 219.86, 20),
        "step body 2": (920.06, 1560.81, 219.86, 20),
        "cta band": (64, 1672.31, 1152, 274.5),
        "band title": (393.47, 1731.31, 493.05, 53),
        "band sub": (530.84, 1799.31, 218.3, 20),
        "band button": (558.23, 1844.81, 163.52, 46),
        "band button label": (582.23, 1857.56, 115.52, 20),
        "landing footer": (487.81, 1995.81, 304.38, 17),
    },
    "landing-mobile": {
        "nav bg": (0, 0, 390, 76),
        "logo word": (67.5, 24, 116.56, 27),
        "nav daftar": (241.28, 17, 129.22, 42),
        "nav daftar label": (261.28, 27.75, 89.22, 20),
        "hero eyebrow": (19.5, 118.19, 169.75, 28),
        "hero eyebrow label": (33.5, 123.19, 141.75, 17),
        "hero h1a": (19.5, 155.19, 292.56, 37.4),
        "hero h1a2": (19.5, 192.58, 65, 37.4),
        "hero h1b": (84.16, 192.58, 207.84, 37.4),
        "hero h1c": (19.5, 229.97, 275.05, 37.4),
        "hero lead": (19.5, 290.36, 351, 135),
        "cta mulai gratis": (19.5, 447.36, 144.2, 54),
        "cta mulai gratis label": (49.5, 464.11, 84.2, 20),
        "cta punya akun": (19.5, 513.36, 225.31, 54),
        "cta punya akun label": (49.5, 530.11, 165.31, 20),
        "trust b 0": (19.5, 601.36, 124, 36),
        "trust s 0": (19.5, 640.36, 124, 17),
        "trust b 1": (171.95, 601.36, 151, 36),
        "trust s 1": (171.95, 640.36, 151, 17),
        "trust b 2": (19.5, 688.36, 138, 36),
        "trust s 2": (19.5, 726.36, 138, 17),
        "note istilah bg": (19.5, 1049.38, 114.41, 62.5),
        "note istilah small": (35.5, 1061.38, 82.41, 17),
        "note istilah value": (35.5, 1083.38, 82.41, 17),
        "mobile badge bg": (193.59, 762.35, 162.88, 45),
        "mobile badge": (209.59, 775.35, 130.88, 19),
        "features h2": (47.38, 1242.09, 295.23, 74),
        "features sub": (49.8, 1323.09, 290.39, 42.5),
        "feature card 0": (20, 1397, 351, 185),
        "feature card 1": (20, 1600, 351, 185),
        "feature card 2": (20, 1802, 351, 185),
        "feature card 3": (20, 2005, 351, 185),
        "feature card 4": (20, 2207, 351, 185),
        "feature card 5": (20, 2410, 351, 185),
        "steps h2": (76.16, 2697.34, 237.67, 35),
        "step card 0": (20, 2764, 351, 161),
        "step card 1": (20, 2943, 351, 161),
        "step card 2": (20, 3122, 351, 161),
        "step num bg 0": (173, 2790, 44, 44),
        "step num bg 1": (173, 2969, 44, 44),
        "step num bg 2": (173, 3148, 44, 44),
        "step num 0": (190.67, 2802.09, 8.64, 20),
        "step num 1": (190.67, 2981.09, 8.64, 20),
        "step num 2": (190.67, 3160.09, 8.64, 20),
        "step title 0": (133.17, 2847.34, 123.64, 23),
        "step title 1": (133.17, 3026.34, 123.64, 23),
        "step title 2": (133.17, 3205.34, 123.64, 23),
        "step body 0": (85.06, 2877.66, 219.86, 20),
        "step body 1": (85.06, 3056.66, 219.86, 20),
        "step body 2": (85.06, 3235.66, 219.86, 20),
        "cta band": (19.5, 3350.28, 351, 298.66),
        "band title": (85.28, 3411.36, 219.42, 74),
        "band sub": (85.84, 3498.36, 218.3, 20),
        "band button": (113.23, 3543.86, 163.52, 46),
        "band button label": (137.23, 3556.61, 115.52, 20),
        "landing footer": (42.81, 3700.56, 304.38, 17),
    },
}
LANDING_BOOKS = {
    "landing-desktop": [
        ("hero book 0", (673.99, 184.12, 230.96, 289.77), True),
        ("hero book 1", (817.52, 120.43, 236.71, 317.15), True),
        ("hero book 2", (987.99, 206.83, 230.42, 284.33), True),
    ],
    "landing-mobile": [
        ("hero book 0", (-9.93, 797.07, 230.96, 289.77), True),
        ("hero book 1", (85.47, 733.38, 236.71, 317.15), True),
        ("hero book 2", None, False),
    ],
}
LANDING_FONTS = {
    "landing-desktop": {
        "logo word": 20, "nav masuk label": 15, "nav daftar label": 15,
        "hero eyebrow label": 13, "hero h1a": 62, "hero h1a2": 62, "hero h1b": 62, "hero h1c": 62,
        "hero lead": 18, "cta punya akun label": 15, "trust b 0": 24, "trust s 0": 13,
        "trust b 1": 24, "trust s 1": 13, "trust b 2": 24, "trust s 2": 13,
        "features h2": 38, "features sub": 15, "steps h2": 38,
        "step title 0": 17.55, "step body 0": 15, "band title": 40, "band sub": 15,
        "band button label": 15, "landing footer": 13,
    },
    "landing-mobile": {
        "logo word": 20, "nav daftar label": 15,
        "hero eyebrow label": 13, "hero h1a": 34, "hero h1a2": 34, "hero h1b": 34, "hero h1c": 34,
        "hero lead": 18, "cta mulai gratis label": 15, "cta punya akun label": 15, "trust b 0": 24, "trust s 0": 13,
        "trust b 1": 24, "trust s 1": 13, "trust b 2": 24, "trust s 2": 13,
        "features h2": 26, "features sub": 15, "steps h2": 26,
        "step title 0": 17.55, "step body 0": 15, "band title": 26, "band sub": 15,
        "band button label": 15, "landing footer": 13,
    },
}

TOLERANCE = 1.5


def load_document():
    with zipfile.ZipFile(DOCUMENT) as archive:
        return json.loads(archive.read("document.json"))


def descendants(nodes, root_id):
    stack = list(nodes[str(root_id)].get("children") or [])
    while stack:
        current_id = stack.pop(0)
        current = nodes.get(str(current_id))
        if current is None:
            continue
        yield current
        stack = list(current.get("children") or []) + stack


def descendants_named(nodes, root_id, name):
    return [n for n in descendants(nodes, root_id) if n.get("name") == name]


def find_frame(nodes, name):
    return next((n for n in nodes.values() if n.get("type") == "frame" and n.get("name") == name), None)


def box(current):
    transform = current.get("transform") or [1, 0, 0, 1, 0, 0]
    return (
        float(transform[4]),
        float(transform[5]),
        float(current.get("width") or 0),
        float(current.get("height") or 0),
    )


def rotated_bounds(current):
    transform = current.get("transform") or [1, 0, 0, 1, 0, 0]
    a, b, c, d = map(float, transform[:4])
    width, height = float(current.get("width") or 0), float(current.get("height") or 0)
    xs = [0, width * a, height * c, width * a + height * c]
    ys = [0, width * b, height * d, width * b + height * d]
    return (
        float(transform[4]) + min(xs),
        float(transform[5]) + min(ys),
        max(xs) - min(xs),
        max(ys) - min(ys),
    )


def solid_color(current):
    for fill in current.get("fills") or []:
        color = fill.get("color") if isinstance(fill, dict) else None
        if fill.get("type") == "solid" and isinstance(color, dict):
            return "#{:02X}{:02X}{:02X}".format(
                *(round(max(0.0, min(1.0, float(color.get(key, 0.0)))) * 255) for key in ("r", "g", "b"))
            )
    return None


def gradient_colors(current):
    result = []
    for fill in current.get("fills") or []:
        if not isinstance(fill, dict) or fill.get("type") != "gradient":
            continue
        for stop in fill.get("stops") or []:
            color = stop.get("color") if isinstance(stop, dict) else None
            if isinstance(color, dict):
                result.append(
                    "#{:02X}{:02X}{:02X}".format(
                        *(round(max(0.0, min(1.0, float(color.get(key, 0.0)))) * 255) for key in ("r", "g", "b"))
                    )
                )
    return result


def corner_radii(current):
    return (current.get("corners") or {}).get("radii") or []


def assert_box(test, actual, expected, label):
    for index, (value, want) in enumerate(zip(actual, expected)):
        test.assertLessEqual(
            abs(value - want),
            TOLERANCE,
            f"{label} axis {'xywh'[index]}: got {value:.2f}, HTML {want:.2f}",
        )


class FigcraftVisualParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]

    def test_google_icon_is_visible_on_all_auth_frames(self):
        for frame_name, expected in GOOGLE_ICONS.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            icons = descendants_named(self.nodes, frame["id"], "google G")
            self.assertEqual(len(icons), 1, f"{frame_name}: expected one google G, found {len(icons)}")
            icon = icons[0]
            self.assertNotEqual(icon.get("visible", True), False, f"{frame_name}: google G hidden")
            assert_box(self, box(icon), expected, f"{frame_name} google G")
            vectors = [n for n in descendants(self.nodes, icon["id"]) if n.get("type") == "vector"]
            colors = [solid_color(n) for n in vectors]
            for color in GOOGLE_COLORS:
                self.assertIn(color, colors, f"{frame_name}: missing Google vector color {color}")
            for vector in vectors:
                x, y, width, height = box(vector)
                self.assertLessEqual(x, 0.5, f"{frame_name}: {vector.get('name')} starts outside icon")
                self.assertLessEqual(y, 0.5, f"{frame_name}: {vector.get('name')} starts outside icon")
                self.assertLessEqual(x + width, expected[2] + 0.5, f"{frame_name}: {vector.get('name')} overflows")
                self.assertLessEqual(y + height, expected[3] + 0.5, f"{frame_name}: {vector.get('name')} overflows")

    def test_chat_message_stack_matches_html_transcript(self):
        frames = {
            "home-desktop": "desktop",
            "chat-overlay-desktop": "desktop",
            "chat-typed-desktop": "desktop",
            "chat-reply-desktop": "desktop",
            "chat-toggle-mobile": "mobile",
            "chat-typed-mobile": "mobile",
            "chat-reply-mobile": "mobile",
        }
        names = ("chat bubble user 1", "chat bubble answer 1", "chat bubble user 2", "chat bubble answer 2")
        for frame_name, viewport in frames.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in zip(names, CHAT_BUBBLES[viewport]):
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")
            source = descendants_named(self.nodes, frame["id"], "chat source")
            self.assertEqual(len(source), 1, f"{frame_name}: expected one chat source")
            assert_box(self, box(source[0]), CHAT_SOURCE[viewport], f"{frame_name} chat source")

    def test_chat_panel_structure_matches_html(self):
        frames = {
            "home-desktop": "desktop",
            "chat-overlay-desktop": "desktop",
            "chat-typed-desktop": "desktop",
            "chat-reply-desktop": "desktop",
            "chat-toggle-mobile": "mobile",
            "chat-typed-mobile": "mobile",
            "chat-reply-mobile": "mobile",
        }
        for frame_name, viewport in frames.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in CHAT_PANEL[viewport].items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")

    def test_chat_composer_matches_html_controls(self):
        frames = {
            "home-desktop": "desktop",
            "chat-overlay-desktop": "desktop",
            "chat-typed-desktop": "desktop",
            "chat-reply-desktop": "desktop",
            "chat-toggle-mobile": "mobile",
            "chat-typed-mobile": "mobile",
            "chat-reply-mobile": "mobile",
        }
        for frame_name, viewport in frames.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in CHAT_COMPOSER[viewport].items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")

    def test_upload_form_uses_html_two_column_and_mobile_geometry(self):
        for frame_name, expected_boxes in UPLOAD_BOXES.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in expected_boxes.items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")

HOME_MOBILE_BOXES = {
    "mobile content": (0, 0, 390, 755),
    "bottom nav": (0, 755, 390, 89),
    "welcome": (16, 20, 358, 27.59),
    "welcome sub": (16, 51.59, 358, 22.5),
    "search bar": (16, 92.09, 235, 52),
    "search label": (66, 101.09, 165, 34),
    "search button": (263, 92.09, 64.88, 52),
    "search button label": (263, 107.09, 64.88, 20),
    "cat book 0": (29, 170.09, 42, 52),
    "cat tag 0": (29, 181.09, 42, 16),
    "cat book 1": (103, 170.09, 42, 52),
    "cat tag 1": (103, 181.09, 42, 16),
    "cat book 2": (177, 170.09, 42, 52),
    "cat tag 2": (177, 181.09, 42, 16),
    "cat book 3": (251, 170.09, 42, 52),
    "cat tag 3": (251, 181.09, 42, 16),
    "cat book 4": (325, 170.09, 42, 52),
    "cat tag 4": (325, 181.09, 42, 16),
    "cat book 5": (399, 170.09, 42, 52),
    "cat tag 5": (399, 181.09, 42, 16),
    "shelf title": (16, 284.09, 121.88, 30),
    "shelf upload": (200.8, 278.09, 173.2, 42),
    "shelf upload label": (200.8, 289.09, 173.2, 20),
    "book card 0": (182, 358.34, 130, 180),
    # HTML `main` clips at y=755; these are the visible portions of wrapped cards.
    "book card 1": (26, 625.59, 130, 129.41),
    "book card 2": (182, 625.59, 130, 129.41),
    "book progress 0": (182, 586.84, 81.84, 16),
    "chat fab": (312, 702, 58, 58),
    "Materi tab": (8, 763, 74.8, 73),
    "Flashcard tab": (82.8, 763, 74.81, 73),
    "Latihan tab": (157.61, 763, 74.8, 73),
    "Progres tab": (232.41, 763, 74.8, 73),
    "Profil tab": (307.21, 763, 74.8, 73),
}
HOME_MOBILE_FONTS = {
    "welcome": 23,
    "welcome sub": 15,
    "search label": 15,
    "search button label": 15,
    "shelf title": 20,
    "shelf upload label": 15,
    "book progress 0": 13,
    "banner title": 19,
    "banner body": 14,
}
HOME_MOBILE_HIDDEN = (
    "mobile header", "mobile logo word", "mobile avatar", "mobile avatar initial",
    "logo mark C1", "home tab", "Tanya tab",
    # Below the 755px `main` viewport: no pixels are visible in the HTML capture.
    "book card 3", "book progress 1", "book progress 2", "book progress 3",
    "home banner", "banner title", "banner body",
)
HOME_MOBILE_COLORS = {
    "mobile content": "#FCF7F2",
    "bottom nav": "#EBDFD4",
    "search bar": "#F2E8DE",
    "cat book 0": "#7966B3",
    "cat book 1": "#D9534F",
    "cat book 2": "#E58A3B",
    "cat book 3": "#3F7CB8",
    "cat book 4": "#3F9B7A",
    "cat book 5": "#8A6D5E",
    "book card 0": "#D9534F",
    "book card 1": "#7966B3",
    "book card 2": "#3F7CB8",
    "chat fab": "#D94B42",
}


class FigcraftLandingParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]

    def test_landing_frame_background_matches_html(self):
        for frame_name in LANDING_BOXES:
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            self.assertEqual(solid_color(frame), "#FCF7F2", f"{frame_name} background")

    def test_landing_frames_match_html_layout(self):
        for frame_name, boxes in LANDING_BOXES.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in boxes.items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")

    def test_landing_books_match_html_bounds_and_visibility(self):
        for frame_name, books in LANDING_BOOKS.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected, visible in books:
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(found[0].get("visible", True), visible, f"{frame_name} {name} visibility")
                if expected is not None:
                    assert_box(self, rotated_bounds(found[0]), expected, f"{frame_name} {name} bounds")

    def test_landing_type_matches_html(self):
        for frame_name, fonts in LANDING_FONTS.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, font_size in fonts.items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(
                    (found[0].get("style") or {}).get("font_size"),
                    font_size,
                    f"{frame_name} {name} font size",
                )
        mobile = find_frame(self.nodes, "landing-mobile")
        masuk = descendants_named(self.nodes, mobile["id"], "nav masuk")
        self.assertEqual(len(masuk), 1)
        self.assertEqual(masuk[0].get("visible", True), False, "mobile nav masuk must be hidden")
        daftar = descendants_named(self.nodes, mobile["id"], "nav daftar label")
        self.assertEqual(len(daftar), 1)
        self.assertEqual(daftar[0].get("characters"), "Daftar gratis", "mobile nav label")


class FigcraftHomeParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]
        self.frame = find_frame(self.nodes, "home-mobile")

    def test_home_mobile_matches_measured_html_boxes(self):
        self.assertIsNotNone(self.frame, "missing home-mobile")
        for name, expected in HOME_MOBILE_BOXES.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"home-mobile: expected one {name}, found {len(found)}")
            assert_box(self, box(found[0]), expected, f"home-mobile {name}")

    def test_home_mobile_hides_invented_header_and_nav_tabs(self):
        self.assertIsNotNone(self.frame, "missing home-mobile")
        for name in HOME_MOBILE_HIDDEN:
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"home-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(found[0].get("visible", True), False, f"home-mobile {name} must be hidden")

    def test_home_mobile_paint_and_type_match_html(self):
        self.assertIsNotNone(self.frame, "missing home-mobile")
        for name, expected in HOME_MOBILE_COLORS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"home-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(solid_color(found[0]), expected, f"home-mobile {name} fill")
        for name, font_size in HOME_MOBILE_FONTS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"home-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(
                (found[0].get("style") or {}).get("font_size"),
                font_size,
                f"home-mobile {name} font size",
            )
        welcome = descendants_named(self.nodes, self.frame["id"], "welcome")[0]
        self.assertEqual(welcome.get("characters"), "Selamat datang, Dewi!", "home-mobile welcome copy")


HOME_MOBILE_TABS = (
    ("Materi tab", "Icon/book dot", "#D94B42"),
    ("Flashcard tab", "Icon/fl dot", "#74645D"),
    ("Latihan tab", "Icon/quiz dot", "#74645D"),
    ("Progres tab", "Icon/chart dot", "#74645D"),
    ("Profil tab", "Icon/user dot", "#74645D"),
)


class FigcraftHomeNavParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]
        self.frame = find_frame(self.nodes, "home-mobile")

    def test_home_mobile_nav_icons_and_labels_match_html(self):
        self.assertIsNotNone(self.frame, "missing home-mobile")
        for tab_name, icon_name, icon_color in HOME_MOBILE_TABS:
            found = descendants_named(self.nodes, self.frame["id"], tab_name)
            self.assertEqual(len(found), 1, f"expected one {tab_name}, found {len(found)}")
            tab = found[0]
            dot = descendants_named(self.nodes, tab["id"], "IconDot")
            label = descendants_named(self.nodes, tab["id"], "Label")
            self.assertEqual(len(dot), 1, f"{tab_name}: expected one IconDot")
            self.assertEqual(len(label), 1, f"{tab_name}: expected one Label")
            self.assertEqual(solid_color(dot[0]), "#FFFFFF", f"{tab_name} circle fill")
            assert_box(self, box(dot[0]), (15.39, 4, 44, 44), f"{tab_name} circle")
            assert_box(self, box(label[0]), (0, 52, tab["width"], 16), f"{tab_name} label")
            icons = [
                node for node in descendants_named(self.nodes, self.frame["id"], icon_name)
                if node.get("visible", True)
            ]
            self.assertEqual(len(icons), 1, f"expected one visible {icon_name}, found {len(icons)}")
            self.assertEqual(solid_color(icons[0]), icon_color, f"{icon_name} fill")


FLASH_MOBILE_BOXES = {
    "mobile content": (0, 0, 390, 755),
    "bottom nav": (0, 755, 390, 89),
    "flash back": (16, 26.25, 40, 40),
    "Icon/back glyph": (26, 36.25, 20, 20),
    "flash heading": (70, 20, 157.11, 30),
    "flash sub": (70, 50, 157.11, 22.5),
    "flash count": (16, 96.5, 90.02, 28),
    "flip hint": (170.61, 96.5, 203.39, 28),
    "flip hint label": (170.61, 100.5, 203.39, 20),
    "flash front shadow": (16, 148.5, 358, 10),
    "flash front": (16, 138.5, 358, 240),
    "flash term label": (106.72, 228.13, 176.56, 18.75),
    "flash term": (106.72, 252.88, 176.56, 36),
    "flash no": (16, 412.5, 173, 46),
    "flash no label": (16, 423.5, 173, 20),
    "flash yes": (201, 412.5, 173, 46),
    "flash yes label": (201, 423.5, 173, 20),
    "chat fab": (312, 702, 58, 58),
    "Icon/chat glyph": (331, 721, 20, 20),
    "Materi tab": (8, 763, 74.8, 73),
    "Flashcard tab": (82.8, 763, 74.81, 73),
    "Latihan tab": (157.61, 763, 74.8, 73),
    "Progres tab": (232.41, 763, 74.8, 73),
    "Profil tab": (307.21, 763, 74.8, 73),
}
FLASH_MOBILE_FONTS = {
    "flash heading": 25,
    "flash sub": 15,
    "flash count": 14,
    "flip hint label": 13,
    "flash term label": 12.5,
    "flash term": 30,
    "flash no label": 15,
    "flash yes label": 15,
}
FLASH_MOBILE_COLORS = {
    "mobile content": "#FCF7F2",
    "bottom nav": "#EBDFD4",
    "flip hint": "#E7E0F6",
    "flash front": "#E7E0F6",
    "flash front shadow": "#CFC4EC",
    "flash term label": "#74645D",
    "flash term": "#43342F",
    "flash no label": "#FFFFFF",
    "flash yes label": "#FFFFFF",
}
FLASH_MOBILE_GRADIENTS = {
    "flash no": ("#F08A83", "#E0665D"),
    "flash yes": ("#46B3A4", "#2F9C8E"),
}
FLASH_MOBILE_HIDDEN = (
    "mobile header", "mobile logo word", "mobile avatar", "mobile avatar initial",
    "logo mark C1", "home tab", "Tanya tab", "flash front note", "chat fab glyph",
)
FLASH_MOBILE_TABS = (
    ("Materi tab", "Icon/book dot", "#74645D"),
    ("Flashcard tab", "Icon/fl dot", "#D94B42"),
    ("Latihan tab", "Icon/quiz dot", "#74645D"),
    ("Progres tab", "Icon/chart dot", "#74645D"),
    ("Profil tab", "Icon/user dot", "#74645D"),
)


class FigcraftFlashParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]
        self.frame = find_frame(self.nodes, "flash-mobile")

    def test_flash_mobile_native_back_and_all_measured_boxes(self):
        self.assertIsNotNone(self.frame, "missing flash-mobile")
        for name, expected in FLASH_MOBILE_BOXES.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-mobile: expected one {name}, found {len(found)}")
            assert_box(self, box(found[0]), expected, f"flash-mobile {name}")
        self.assertEqual(solid_color(descendants_named(self.nodes, self.frame["id"], "flash back")[0]), "#F2E8DE")

    def test_flash_mobile_hides_invented_header_and_stale_layers(self):
        self.assertIsNotNone(self.frame, "missing flash-mobile")
        for name in FLASH_MOBILE_HIDDEN:
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(found[0].get("visible", True), False, f"flash-mobile {name} must be hidden")

    def test_flash_mobile_paint_type_and_nav_match_html(self):
        self.assertIsNotNone(self.frame, "missing flash-mobile")
        for name, expected in FLASH_MOBILE_COLORS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(solid_color(found[0]), expected, f"flash-mobile {name} fill")
        for name, expected in FLASH_MOBILE_GRADIENTS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(gradient_colors(found[0]), list(expected), f"flash-mobile {name} gradient")
        for name, font_size in FLASH_MOBILE_FONTS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-mobile: expected one {name}, found {len(found)}")
            self.assertEqual(
                (found[0].get("style") or {}).get("font_size"),
                font_size,
                f"flash-mobile {name} font size",
            )
        for tab_name, icon_name, icon_color in FLASH_MOBILE_TABS:
            tab = descendants_named(self.nodes, self.frame["id"], tab_name)[0]
            dot = descendants_named(self.nodes, tab["id"], "IconDot")[0]
            label = descendants_named(self.nodes, tab["id"], "Label")[0]
            self.assertEqual(solid_color(dot), "#FFFFFF", f"{tab_name} circle fill")
            assert_box(self, box(dot), (15.39, 4, 44, 44), f"{tab_name} circle")
            assert_box(self, box(label), (0, 52, tab["width"], 16), f"{tab_name} label")
            icons = [
                node for node in descendants_named(self.nodes, self.frame["id"], icon_name)
                if node.get("visible", True)
            ]
            self.assertEqual(len(icons), 1, f"expected one visible {icon_name}, found {len(icons)}")
            self.assertEqual(solid_color(icons[0]), icon_color, f"{icon_name} fill")


FLASH_DESKTOP_BOXES = {
    "main bg": (96, 0, 844, 800),
    "rail avatar": (22, 18, 52, 52),
    "rail avatar initial": (22, 18, 52, 52),
    "flash back": (138, 33.25, 40, 40),
    "Icon/back glyph": (148, 43.25, 20, 20),
    "flash heading": (192, 24, 165.58, 36),
    "flash sub": (192, 60, 165.58, 22.5),
    "flash count": (138, 106.5, 90.39, 28),
    "flip hint": (691.05, 106.5, 206.95, 28),
    "flip hint label": (691.05, 110.5, 206.95, 20),
    "flash front shadow": (138, 158.5, 760, 10),
    "flash front": (138, 148.5, 760, 240),
    "flash term label": (427.45, 238.13, 181.09, 18.75),
    "flash term": (427.45, 262.88, 181.09, 36),
    "flash no": (138, 422.5, 374, 46),
    "flash no label": (138, 433.5, 374, 20),
    "flash yes": (524, 422.5, 374, 46),
    "flash yes label": (524, 433.5, 374, 20),
    "rail Materi": (12, 90, 72, 79),
    "rail Flashcard": (12, 179, 72, 79),
    "rail Latihan": (12, 268, 72, 79),
    "rail Progres": (12, 357, 72, 79),
    "rail Profil": (12, 446, 72, 79),
    "rail Keluar": (12, 703, 72, 79),
}
FLASH_DESKTOP_FONTS = {
    "flash heading": 30,
    "flash sub": 15,
    "flash count": 14,
    "flip hint label": 13,
    "flash term label": 12.5,
    "flash term": 30,
    "flash no label": 15,
    "flash yes label": 15,
}
FLASH_DESKTOP_COLORS = {
    "main bg": "#FCF7F2",
    "rail avatar": "#F2A540",
    "flip hint": "#E7E0F6",
    "flip hint label": "#4B3C86",
    "flash front": "#E7E0F6",
    "flash front shadow": "#CFC4EC",
    "flash term label": "#74645D",
    "flash term": "#43342F",
    "flash no label": "#FFFFFF",
    "flash yes label": "#FFFFFF",
}
FLASH_DESKTOP_RAIL_TABS = (
    ("rail Materi", "Icon/book dot", "#74645D"),
    ("rail Flashcard", "Icon/fl dot", "#D94B42"),
    ("rail Latihan", "Icon/quiz dot", "#74645D"),
    ("rail Progres", "Icon/chart dot", "#74645D"),
    ("rail Profil", "Icon/user dot", "#74645D"),
    ("rail Keluar", "Icon/out dot", "#74645D"),
)
FLASH_DESKTOP_RAIL_ICONS = {
    "Icon/book dot": (38, 109),
    "Icon/fl dot": (38, 198),
    "Icon/quiz dot": (38, 287),
    "Icon/chart dot": (38, 376),
    "Icon/user dot": (38, 465),
    "Icon/out dot": (38, 722),
}


class FigcraftFlashDesktopParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]
        self.frame = find_frame(self.nodes, "flash-desktop")

    def test_flash_desktop_measured_boxes_and_native_back(self):
        self.assertIsNotNone(self.frame, "missing flash-desktop")
        for name, expected in FLASH_DESKTOP_BOXES.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-desktop: expected one {name}, found {len(found)}")
            assert_box(self, box(found[0]), expected, f"flash-desktop {name}")
        back = descendants_named(self.nodes, self.frame["id"], "flash back")[0]
        self.assertEqual(solid_color(back), "#F2E8DE")

    def test_flash_desktop_paint_type_rail_and_chat(self):
        self.assertIsNotNone(self.frame, "missing flash-desktop")
        for name, expected in FLASH_DESKTOP_COLORS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-desktop: expected one {name}, found {len(found)}")
            self.assertEqual(solid_color(found[0]), expected, f"flash-desktop {name} fill")
        for name, expected in FLASH_MOBILE_GRADIENTS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-desktop: expected one {name}, found {len(found)}")
            self.assertEqual(gradient_colors(found[0]), list(expected), f"flash-desktop {name} gradient")
        for name, font_size in FLASH_DESKTOP_FONTS.items():
            found = descendants_named(self.nodes, self.frame["id"], name)
            self.assertEqual(len(found), 1, f"flash-desktop: expected one {name}, found {len(found)}")
            self.assertEqual(
                (found[0].get("style") or {}).get("font_size"),
                font_size,
                f"flash-desktop {name} font size",
            )
        for tab_name, icon_name, icon_color in FLASH_DESKTOP_RAIL_TABS:
            tab = descendants_named(self.nodes, self.frame["id"], tab_name)[0]
            dot = descendants_named(self.nodes, tab["id"], "IconDot")[0]
            label = descendants_named(self.nodes, tab["id"], "Label")[0]
            assert_box(self, box(dot), (11, 4, 50, 50), f"{tab_name} circle")
            assert_box(self, box(label), (0, 58, 72, 16), f"{tab_name} label")
            self.assertEqual((label.get("style") or {}).get("font_size"), 12, f"{tab_name} label font")
            icons = [
                node for node in descendants_named(self.nodes, self.frame["id"], icon_name)
                if node.get("visible", True) and node.get("type") == "vector"
            ]
            self.assertEqual(len(icons), 1, f"expected one visible {icon_name}, found {len(icons)}")
            self.assertEqual(solid_color(icons[0]), icon_color, f"{icon_name} fill")
            assert_box(
                self, box(icons[0]),
                (*FLASH_DESKTOP_RAIL_ICONS[icon_name], 20, 20),
                f"{icon_name} box",
            )
        below_fold = descendants_named(self.nodes, self.frame["id"], "flash below fold")[0]
        self.assertEqual(below_fold.get("visible", True), False, "flash below fold must be hidden")
        source_chips = [
            node for node in descendants_named(self.nodes, self.frame["id"], "chat source")
            if node.get("type") == "rectangle"
        ]
        self.assertEqual(len(source_chips), 1, "flash-desktop chat source must be a native chip")


APP_MOBILE_SHELL = {
    "home-mobile": "Materi tab",
    "flash-mobile": "Flashcard tab",
    "summary-mobile": "Materi tab",
    "quiz-mobile": "Latihan tab",
    "progress-mobile": "Progres tab",
    "profile-mobile": "Profil tab",
}
MOBILE_SHELL_HIDDEN = (
    "mobile header", "mobile logo word", "mobile avatar", "mobile avatar initial",
    "logo mark C1", "home tab", "Tanya tab", "chat fab glyph",
)


def descendants_named_type(nodes, root_id, name, type_):
    return [n for n in descendants_named(nodes, root_id, name) if n.get("type") == type_]


class FigcraftMobileShellTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]

    def test_all_app_mobile_frames_share_the_html_app_shell(self):
        for frame_name, active_tab in APP_MOBILE_SHELL.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in (
                ("mobile content", (0, 0, 390, 755)),
                ("bottom nav", (0, 755, 390, 89)),
                ("chat fab", (312, 702, 58, 58)),
                ("Icon/chat glyph", (331, 721, 20, 20)),
            ):
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")
            self.assertEqual(solid_color(descendants_named(self.nodes, frame["id"], "mobile content")[0]), "#FCF7F2")
            self.assertEqual(solid_color(descendants_named(self.nodes, frame["id"], "bottom nav")[0]), "#EBDFD4")
            for name in MOBILE_SHELL_HIDDEN:
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(found[0].get("visible", True), False, f"{frame_name} {name} must be hidden")
            for tab_name, icon_name, icon_color in FLASH_MOBILE_TABS:
                tabs = descendants_named_type(self.nodes, frame["id"], tab_name, "instance")
                self.assertEqual(len(tabs), 1, f"{frame_name}: expected one {tab_name} instance, found {len(tabs)}")
                tab = tabs[0]
                assert_box(self, box(tab), FLASH_MOBILE_BOXES[tab_name], f"{frame_name} {tab_name}")
                dot = descendants_named(self.nodes, tab["id"], "IconDot")[0]
                label = descendants_named(self.nodes, tab["id"], "Label")[0]
                assert_box(self, box(dot), (15.39, 4, 44, 44), f"{frame_name} {tab_name} circle")
                assert_box(self, box(label), (0, 52, tab["width"], 16), f"{frame_name} {tab_name} label")
                expected_color = "#D94B42" if tab_name == active_tab else "#74645D"
                expected_label = "#43342F" if tab_name == active_tab else "#74645D"
                icons = [
                    node for node in descendants_named_type(self.nodes, frame["id"], icon_name, "vector")
                    if node.get("visible", True)
                ]
                self.assertEqual(len(icons), 1, f"{frame_name}: expected one visible {icon_name}, found {len(icons)}")
                self.assertEqual(solid_color(icons[0]), expected_color, f"{frame_name} {icon_name} fill")
                self.assertEqual(solid_color(label), expected_label, f"{frame_name} {tab_name} label fill")


MOBILE_SUMMARY_BOXES = {
    "summary back": (16, 26.25, 40, 40),
    "Icon/back glyph": (26, 36.25, 20, 20),
    "summary heading": (70, 20, 260.89, 30),
    "summary sub": (70, 50, 260.89, 22.5),
    "summary tab strip": (16, 96.5, 358, 50),
    "Ringkasan tab": (21, 101.5, 108.63, 40),
    "Ringkasan tab label": (21, 106.5, 108.63, 21),
    "summary read card": (16, 168.5, 358, 503.25),
    "sum h3 0": (42, 192.5, 306, 27),
    "sum p 0": (42, 223.5, 306, 108.75),
    "sum h3 1": (42, 350.25, 306, 27),
    "sum p 1": (42, 381.25, 306, 108.75),
    "sum h3 2": (42, 508, 306, 27),
    "sum p 2": (42, 539, 306, 108.75),
    "mini card 0": (16, 691.75, 358, 117.88),
    "mini icon 0": (30, 703.75, 44, 44),
}
MOBILE_QUIZ_BOXES = {
    "quiz back": (16, 26.25, 40, 40),
    "quiz heading": (70, 20, 165.58, 30),
    "quiz sub": (70, 50, 165.58, 22.5),
    "quiz count": (16, 94.5, 81.91, 21),
    "quiz progress track": (16, 123.5, 358, 14),
    "quiz tag": (16, 153.5, 179.83, 28),
    "quiz tag label": (16, 153.5, 179.83, 28),
    "quiz question": (16, 195.5, 358, 153.98),
    "quiz option 0": (16, 369.48, 358, 58),
    "quiz option key 0": (32, 381.48, 34, 34),
    "quiz option key label 0": (32, 381.48, 34, 34),
    "quiz option label 0": (80, 387.23, 212.69, 22.5),
    "quiz option 1": (16, 439.48, 358, 58),
    "quiz option label 1": (80, 457.23, 197.25, 22.5),
    "quiz option 2": (16, 509.48, 358, 58),
    "quiz option label 2": (80, 527.23, 197.16, 22.5),
    "quiz option 3": (16, 579.48, 358, 58),
    "quiz option label 3": (80, 597.23, 141.89, 22.5),
    "check answer": (16, 661.48, 141.23, 46),
}
MOBILE_PROGRESS_BOXES = {
    "progress heading": (16, 20, 358, 30),
    "progress overview": (16, 68, 358, 136),
    "progress donut": (42, 90, 92, 92),
    "progress donut inner": (56, 104, 64, 64),
    "progress percent": (56, 104, 64, 64),
    "progress summary": (156, 92.75, 192, 60),
    "progress sub": (156, 156.75, 192, 22.5),
    "progress section 1": (16, 224, 126.64, 30),
    "progress tag 1": (302.97, 225, 71.03, 28),
    "weak topic 0": (16, 276, 358, 100),
    "weak title 0": (34, 290, 251.77, 22.5),
    "weak source 0": (34, 312.5, 251.77, 19.5),
    "weak bar 0": (34, 340, 251.77, 14),
    "weak bar fill 0": (34, 340, 100.71, 14),
    "weak score 0": (301.77, 312, 54.23, 28),
    "weak bar 1": (34, 452, 251.92, 14),
    "weak bar fill 1": (34, 452, 125.96, 14),
    "progress section 2": (16, 508, 146.06, 30),
    "progress tag 2": (302.88, 509, 71.13, 28),
    "strong topic 0": (16, 560, 358, 100),
    "strong title 0": (34, 574, 252.02, 22.5),
    "strong bar 0": (34, 624, 252.02, 14),
    "strong bar fill 0": (34, 624, 226.82, 14),
    "strong score 0": (302.02, 596, 53.98, 28),
    "strong topic 1": (16, 672, 358, 100),
    "strong bar 1": (34, 736, 252.28, 14),
    "strong bar fill 1": (34, 736, 201.82, 14),
}
MOBILE_PROFILE_BOXES = {
    "profile heading": (16, 20, 358, 30),
    "profile sub": (16, 54, 358, 22.5),
    "profile card": (16, 96.5, 358, 296.25),
    "profile avatar": (147, 120.5, 96, 96),
    "profile avatar initial": (147, 120.5, 96, 96),
    "profile name": (42, 230.5, 306, 33.75),
    "profile email": (42, 268.25, 306, 22.5),
    "profile logout": (42, 322.75, 306, 46),
    "profile logout label": (42, 332.75, 306, 21),
    "profile stat 0": (16, 414.75, 358, 90.5),
    "profile stat value 0": (32, 430.75, 326, 39),
    "profile stat label 0": (32, 470.25, 326, 19.5),
    "profile stat 1": (16, 517.25, 358, 90.5),
    "profile stat 2": (16, 619.75, 358, 90.5),
    "profile form": (16, 728.25, 358, 334.31),
}
MOBILE_CONTENT_HIDDEN = {
    "summary-mobile": ("mini card 1", "mini title 0", "mini body 0", "start quiz"),
    "quiz-mobile": (
        "quiz question card", "quiz progress fill", "quiz hidden explain title",
        "quiz hidden explain body",
    ),
    "progress-mobile": ("train weak", "train weak label"),
    "profile-mobile": (
        "profile google", "profile google label", "profile form title", "profile name label",
        "profile name input", "profile email label", "profile email input", "profile save",
        "profile save label", "profile prefs", "pref label 0", "pref switch 0",
        "pref label 1", "pref switch 1", "pref label 2", "pref switch 2",
    ),
}


class FigcraftAppMobileContentTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]

    def check_boxes(self, frame_name, boxes):
        frame = find_frame(self.nodes, frame_name)
        self.assertIsNotNone(frame, f"missing {frame_name}")
        for name, expected in boxes.items():
            found = descendants_named(self.nodes, frame["id"], name)
            self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
            assert_box(self, box(found[0]), expected, f"{frame_name} {name}")

    def test_summary_mobile_content_matches_html(self):
        self.check_boxes("summary-mobile", MOBILE_SUMMARY_BOXES)

    def test_quiz_mobile_content_matches_html(self):
        self.check_boxes("quiz-mobile", MOBILE_QUIZ_BOXES)

    def test_progress_mobile_content_matches_html(self):
        self.check_boxes("progress-mobile", MOBILE_PROGRESS_BOXES)

    def test_profile_mobile_content_matches_html(self):
        self.check_boxes("profile-mobile", MOBILE_PROFILE_BOXES)

    def test_below_fold_and_stale_state_layers_are_hidden(self):
        for frame_name, names in MOBILE_CONTENT_HIDDEN.items():
            frame = find_frame(self.nodes, frame_name)
            for name in names:
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(found[0].get("visible", True), False, f"{frame_name} {name}")

    def test_content_copy_type_and_paint_match_html(self):
        expectations = {
            "summary-mobile": {
                "summary heading": (25, "#43342F", None),
                "summary sub": (15, "#74645D", None),
                "sum h3 0": (18, "#43342F", None),
                "sum p 0": (16, "#43342F", "Cara merapikan tabel agar data tidak berulang dan tidak saling bertentangan. Tujuannya membuat data mudah diubah tanpa merusak bagian lain."),
            },
            "quiz-mobile": {
                "quiz heading": (25, "#43342F", None),
                "quiz count": (14, "#43342F", None),
                "quiz tag label": (13, "#4B3C86", "Bentuk normal pertama"),
                "quiz question": (22, "#43342F", "Sebuah tabel menyimpan beberapa nomor telepon mahasiswa dalam satu kolom. Tabel ini belum memenuhi bentuk normal ke berapa?"),
                "quiz option label 0": (15, "#43342F", None),
                "check answer label": (15, "#FFFFFF", None),
            },
            "progress-mobile": {
                "progress heading": (25, "#43342F", None),
                "progress percent": (19, "#43342F", None),
                "progress summary": (20, "#43342F", None),
                "progress sub": (15, "#74645D", None),
                "progress section 1": (20, "#43342F", None),
                "weak title 0": (15, "#43342F", None),
                "weak source 0": (13, "#74645D", None),
                "weak score 0 label": (13, "#9E2F29", None),
            },
            "profile-mobile": {
                "profile heading": (25, "#43342F", None),
                "profile name": (22.5, "#43342F", None),
                "profile email": (15, "#74645D", None),
                "profile stat value 0": (26, "#43342F", None),
                "profile stat label 0": (13, "#74645D", None),
                "profile logout label": (15, "#43342F", None),
            },
        }
        for frame_name, names in expectations.items():
            frame = find_frame(self.nodes, frame_name)
            for name, (font_size, color, characters) in names.items():
                node = descendants_named(self.nodes, frame["id"], name)[0]
                actual = (node.get("style") or {}).get("font_size")
                self.assertLessEqual(abs(float(actual) - font_size), 0.6, f"{frame_name} {name} font size")
                self.assertEqual(solid_color(node), color, f"{frame_name} {name} color")
                if characters is not None:
                    self.assertEqual(node.get("characters"), characters, f"{frame_name} {name} copy")

    def test_native_back_layers_are_above_the_content_background(self):
        for frame_name in ("flash-mobile", "summary-mobile", "quiz-mobile"):
            frame = find_frame(self.nodes, frame_name)
            children = [int(child_id) for child_id in frame.get("children") or []]
            background = descendants_named(self.nodes, frame["id"], "mobile content")[0]["id"]
            back_name = "flash back" if frame_name == "flash-mobile" else frame_name.replace("-mobile", "") + " back"
            back = descendants_named(self.nodes, frame["id"], back_name)[0]["id"]
            glyph = descendants_named(self.nodes, frame["id"], "Icon/back glyph")[0]["id"]
            self.assertLess(children.index(background), children.index(back), f"{frame_name} back z-order")
            self.assertLess(children.index(back), children.index(glyph), f"{frame_name} glyph z-order")


class FigcraftAuthParityTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]

    def test_auth_frames_match_html_layout(self):
        for frame_name, expected_boxes in AUTH_BOXES.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, expected in expected_boxes.items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                assert_box(self, box(found[0]), expected, f"{frame_name} {name}")

    def test_auth_paint_and_type_match_html(self):
        inputs = {
            "login-desktop": ("login email input", "login password input"),
            "register-desktop": (
                "register nama input",
                "register email input",
                "register password input",
                "register repeat input",
            ),
            "login-mobile": ("Email input", "Kata sandi input"),
            "register-mobile": ("Nama input", "Email input", "Kata sandi input", "Ulangi kata sandi input"),
        }
        submits = {
            "login-desktop": "login submit",
            "register-desktop": "register submit",
            "login-mobile": "login-mobile submit",
            "register-mobile": "register-mobile submit",
        }
        font_sizes = {
            "login-desktop": {
                "login h1": 30, "login sub": 15, "google label": 15, "login divider": 13,
                "email label": 14, "password label": 14, "login submit label": 15,
                "login signup link": 15, "login back link": 15,
            },
            "register-desktop": {
                "register h1": 30, "register sub": 15, "google label": 15, "register divider": 13,
                "nama label": 14, "email label": 14, "password label": 14, "repeat label": 14,
                "check label": 14, "register submit label": 15, "register login link": 15,
            },
            "login-mobile": {
                "auth h1": 25, "auth sub": 15, "google label": 15, "auth divider": 13,
                "Email label": 14, "Kata sandi label": 14, "login-mobile submit label": 15,
                "auth link 614": 15, "auth link 642": 15,
            },
            "register-mobile": {
                "auth h1": 25, "auth sub": 15, "google label": 15, "auth divider": 13,
                "Nama label": 14, "Email label": 14, "Kata sandi label": 14,
                "Ulangi kata sandi label": 14, "check label": 14,
                "register-mobile submit label": 15, "auth link 762": 15,
            },
        }
        for frame_name, names in font_sizes.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            card = descendants_named(self.nodes, frame["id"], "auth card")
            self.assertEqual(len(card), 1, f"{frame_name}: expected one auth card")
            self.assertEqual(solid_color(card[0]), "#FCF7F2", f"{frame_name} card fill")
            self.assertEqual(corner_radii(card[0]), [30, 30, 30, 30], f"{frame_name} card radius")
            for name in names:
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(
                    (found[0].get("style") or {}).get("font_size"),
                    names[name],
                    f"{frame_name} {name} font size",
                )
            for name in inputs[frame_name]:
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(solid_color(found[0]), "#F2E8DE", f"{frame_name} {name} fill")
                self.assertEqual(corner_radii(found[0]), [18, 18, 18, 18], f"{frame_name} {name} radius")
            submit = descendants_named(self.nodes, frame["id"], submits[frame_name])
            self.assertEqual(len(submit), 1, f"{frame_name}: expected one submit")
            self.assertEqual(
                gradient_colors(submit[0]),
                ["#E8605A", "#D94B42"],
                f"{frame_name} submit gradient",
            )
            self.assertEqual(corner_radii(submit[0]), [99, 99, 99, 99], f"{frame_name} submit radius")


class FigcraftUploadStyleTest(unittest.TestCase):
    def setUp(self):
        self.nodes = load_document()["nodes"]

    def test_upload_controls_match_html_paint_and_type(self):
        expected = {
            "upload-desktop": {
                "drop icon bg": ("rectangle", "#7966B3", (20, 20, 20, 20)),
                "pick file": ("rectangle", "#FCF7F2", (99, 99, 99, 99)),
                "paste box": ("rectangle", "#F2E8DE", (18, 18, 18, 18)),
                "name input": ("instance", "#F2E8DE", (18, 18, 18, 18)),
                "upload back": ("ellipse", "#F2E8DE", None),
                "dropzone": ("rectangle", "#F2E8DE", (24, 24, 24, 24)),
                "chip 0": ("rectangle", "#FFFFFF", (99, 99, 99, 99)),
            },
            "upload-mobile": {
                "drop icon bg": ("rectangle", "#7966B3", (20, 20, 20, 20)),
                "pick file": ("rectangle", "#FCF7F2", (99, 99, 99, 99)),
                "paste box": ("rectangle", "#F2E8DE", (18, 18, 18, 18)),
                "name input": ("instance", "#F2E8DE", (18, 18, 18, 18)),
                "upload back": ("ellipse", "#F2E8DE", None),
                "dropzone": ("rectangle", "#F2E8DE", (24, 24, 24, 24)),
                "chip 0": ("rectangle", "#FFFFFF", (99, 99, 99, 99)),
            },
        }
        for frame_name, controls in expected.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, (kind, color, radii) in controls.items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                node = found[0]
                self.assertEqual(node.get("type"), kind, f"{frame_name} {name} type")
                self.assertEqual(solid_color(node), color, f"{frame_name} {name} fill")
                if radii is not None:
                    self.assertEqual(corner_radii(node), list(radii), f"{frame_name} {name} radius")
            process = descendants_named(self.nodes, frame["id"], "process button")
            self.assertEqual(len(process), 1, f"{frame_name}: expected one process button")
            self.assertEqual(
                gradient_colors(process[0]),
                ["#E8605A", "#D94B42"],
                f"{frame_name} process button gradient",
            )

    def test_upload_button_and_field_labels_match_html_type(self):
        expected = {
            "upload-desktop": {"paste label": 14, "name label": 14, "process button label": 15},
            "upload-mobile": {"paste label": 14, "name label": 14, "process button label": 15},
        }
        for frame_name, labels in expected.items():
            frame = find_frame(self.nodes, frame_name)
            self.assertIsNotNone(frame, f"missing {frame_name}")
            for name, font_size in labels.items():
                found = descendants_named(self.nodes, frame["id"], name)
                self.assertEqual(len(found), 1, f"{frame_name}: expected one {name}, found {len(found)}")
                self.assertEqual(
                    (found[0].get("style") or {}).get("font_size"),
                    font_size,
                    f"{frame_name} {name} font size",
                )


class RepairScriptTest(unittest.TestCase):
    def test_repair_pipeline_uses_valid_hex_colors(self):
        from tools import repair_visual_parity as repair

        document = repair.load()
        repair.repair_google(document)
        repair.repair_chat(document)
        repair.repair_upload(document)
        repair.repair_auth(document)
        repair.repair_landing(document)
        repair.repair_home_mobile(document)
        repair.repair_flash_mobile(document)
        repair.repair_flash_desktop(document)
        repair.repair_mobile_shell(document)
        repair.repair_summary_mobile(document)
        repair.repair_quiz_mobile(document)
        repair.repair_progress_mobile(document)
        repair.repair_profile_mobile(document)
        repair.raise_native_back_layers(document)
        repair.hide_stale_mobile_chrome(document)
        frames = [n for n in document["nodes"].values() if n.get("type") == "frame"]
        self.assertEqual(len(frames), 35, "repairs must not create/detach frames")
        for frame_name in ("upload-mobile", "chat-toggle-mobile", "chat-typed-mobile", "chat-reply-mobile"):
            root = repair.frame(document["nodes"], frame_name)
            for name in ("mobile logo word", "logo mark C1"):
                stale = repair.first_named(document["nodes"], root["id"], name)
                self.assertIsNotNone(stale, f"{frame_name}: missing {name}")
                self.assertIs(stale.get("visible"), False, f"{frame_name}: {name} should be hidden")
        for node in document["nodes"].values():
            line_height = (node.get("style") or {}).get("line_height")
            if isinstance(line_height, dict) and "unit" in line_height:
                self.assertIn(
                    line_height["unit"],
                    {"auto", "pixels", "percent"},
                    f"{node.get('name')}: invalid line-height unit {line_height['unit']}",
                )
            for fill in node.get("fills") or []:
                color = fill.get("color") if isinstance(fill, dict) else None
                if not isinstance(color, dict):
                    continue
                for key in ("r", "g", "b", "a"):
                    self.assertIsInstance(color.get(key), (int, float), f"{node.get('name')} fill {key}")


if __name__ == "__main__":
    unittest.main()
