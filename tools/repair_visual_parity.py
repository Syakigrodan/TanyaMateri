"""Repair FigCraft geometry to the measured index.html layout.

Reads/writes figcraft/TanyaMateri.figcraft in place. All layers stay native
(frames, ellipses, vectors, text); no images are added.
"""
import copy
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "figcraft" / "TanyaMateri.figcraft"


def load():
    with zipfile.ZipFile(DOC) as archive:
        return json.loads(archive.read("document.json"))


def save(document):
    with zipfile.ZipFile(DOC) as archive:
        entries = [(item, archive.read(item.filename)) for item in archive.infolist()]
    document["next_id"] = max(int(key) for key in document["nodes"]) + 1
    payload = json.dumps(document, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with zipfile.ZipFile(DOC, "w", zipfile.ZIP_DEFLATED) as archive:
        for item, data in entries:
            archive.writestr(item, document_payload(item.filename, data, payload))


def document_payload(filename, data, payload):
    return payload if filename == "document.json" else data


def paint(color, alpha=1.0):
    value = color.lstrip("#")
    return {
        "type": "solid",
        "color": {
            "r": int(value[0:2], 16) / 255,
            "g": int(value[2:4], 16) / 255,
            "b": int(value[4:6], 16) / 255,
            "a": alpha,
        },
        "opacity": 1.0,
        "visible": True,
        "blend": "normal",
    }


def gradient(start_color, end_color):
    def channel(color, key):
        return int(color.lstrip("#")[{"r": 0, "g": 2, "b": 4}[key]:][:2], 16) / 255

    def stop(color, position):
        return {
            "color": {key: channel(color, key) for key in ("r", "g", "b")} | {"a": 1.0},
            "position": position,
        }

    return {
        "type": "gradient",
        "kind": "linear",
        "from": [0.0, 0.0],
        "to": [0.0, 1.0],
        "stops": [stop(start_color, 0.0), stop(end_color, 1.0)],
        "opacity": 1.0,
        "visible": True,
        "blend": "normal",
        "width": [-1.0, 0.0],
    }


def set_box(node, x, y, width, height):
    node["transform"] = [1.0, 0.0, 0.0, 1.0, float(x), float(y)]
    node["width"] = float(width)
    node["height"] = float(height)


def set_rotated_box(node, x, y, bounds_width, bounds_height, degrees):
    """Place a rotated node by its page-space bounding box."""
    import math

    angle = math.radians(degrees)
    a, b, c, d = math.cos(angle), math.sin(angle), -math.sin(angle), math.cos(angle)
    sine = abs(b)
    denominator = a * a - sine * sine
    width = (bounds_width * a - bounds_height * sine) / denominator
    height = (bounds_height * a - bounds_width * sine) / denominator
    xs = [0, width * a, height * c, width * a + height * c]
    ys = [0, width * b, height * d, width * b + height * d]
    node["transform"] = [a, b, c, d, float(x) - min(xs), float(y) - min(ys)]
    node["width"] = float(width)
    node["height"] = float(height)
    return width, height


def named(nodes, root_id, name):
    stack = list(nodes[str(root_id)].get("children") or [])
    while stack:
        current_id = stack.pop(0)
        current = nodes.get(str(current_id))
        if current is None:
            continue
        if current.get("name") == name:
            return current
        stack = list(current.get("children") or []) + stack
    raise KeyError(f"{name} not found under {root_id}")


def direct_named(nodes, root_id, name):
    """Find a direct child by name, avoiding same-named layers inside instances."""
    for child_id in nodes[str(root_id)].get("children") or []:
        node = nodes.get(str(child_id))
        if node is not None and node.get("name") == name:
            return node
    raise KeyError(f"direct child {name} not found under {root_id}")


def all_named(nodes, root_id, name):
    result = []
    stack = list(nodes[str(root_id)].get("children") or [])
    while stack:
        current_id = stack.pop(0)
        current = nodes.get(str(current_id))
        if current is None:
            continue
        if current.get("name") == name:
            result.append(current)
        stack = list(current.get("children") or []) + stack
    return result


def first_named(nodes, root_id, name):
    found = all_named(nodes, root_id, name)
    return found[0] if found else None


def named_type(nodes, root_id, name, type_):
    found = [n for n in all_named(nodes, root_id, name) if n.get("type") == type_]
    if not found:
        raise KeyError(f"{name} ({type_}) not found under {root_id}")
    return found[0]


def frame(nodes, name):
    return next(n for n in nodes.values() if n.get("type") == "frame" and n.get("name") == name)


def add_child(document, parent, node, index=None):
    parent_id = str(parent["id"])
    node["parent"] = int(parent_id)
    document["nodes"][str(node["id"])] = node
    children = parent.setdefault("children", [])
    if index is None:
        children.append(node["id"])
    else:
        children.insert(index, node["id"])


def remove_child(parent, child_id):
    parent["children"] = [item for item in parent.get("children", []) if item != child_id]


def rectangle(document, parent, node_id, name, box, color, radius=0, alpha=1.0):
    node = {
        "id": node_id,
        "name": name,
        "type": "rectangle",
        "blend": "normal",
        "fills": [paint(color, alpha)],
        "corners": {"radii": [radius] * 4, "smoothing": 0.0},
    }
    set_box(node, *box)
    add_child(document, parent, node)
    return node


def ellipse(document, parent, node_id, name, box, color):
    node = {
        "id": node_id,
        "name": name,
        "type": "ellipse",
        "blend": "normal",
        "fills": [paint(color)],
        "inner": 0.0,
        "start": 0.0,
        "sweep": 6.283185307179586,
    }
    set_box(node, *box)
    add_child(document, parent, node)
    return node


def scale_network(node, factor):
    network = node.get("network")
    if not network:
        return
    for vertex in network.get("vertices", []):
        vertex["x"] *= factor
        vertex["y"] *= factor
    for segment in network.get("segments", []):
        for key in ("ta", "tb"):
            if key in segment:
                segment[key] = [value * factor for value in segment[key]]


def vector_from(document, template_id, parent, node_id, name, box, factor, stroke_color=None):
    node = copy.deepcopy(document["nodes"][str(template_id)])
    node["id"] = node_id
    node["name"] = name
    scale_network(node, factor)
    set_box(node, *box)
    if stroke_color:
        node["strokes"] = [paint(stroke_color)]
    add_child(document, parent, node)
    return node


def set_text(node, x, y, width, height, font_size=None, color=None, style=None):
    set_box(node, x, y, width, height)
    style_block = node.setdefault("style", {})
    if font_size is not None:
        style_block["font_size"] = float(font_size)
    if style is not None:
        style_block["font_style"] = style
    if color is not None:
        node["fills"] = [paint(color)]


def scale_vector_to(node, size, color=None):
    current = float(node.get("width") or size)
    if current:
        factor = size / current
        if abs(factor - 1.0) > 1e-6:
            scale_network(node, factor)
    set_box(node, 0, 0, size, size)
    if color is not None:
        node["fills"] = [paint(color)]


def repair_google(document):
    nodes = document["nodes"]
    component = nodes["2033"]
    colors = {"G red": "#EA4335", "G blue": "#4285F4", "G yellow": "#FBBC05", "G green": "#34A853"}
    set_box(component, component["transform"][4], component["transform"][5], 20, 20)
    for child_id in component["children"]:
        child = nodes[str(child_id)]
        scale_vector_to(child, 20, colors[child["name"]])
    positions = {
        "login-desktop": (544.38, 280.0),
        "register-desktop": (543.11, 229.5),
        "login-mobile": (99.38, 299.0),
        "register-mobile": (98.11, 223.5),
    }
    for frame_name, (x, y) in positions.items():
        icon = named(nodes, frame(nodes, frame_name)["id"], "google G")
        set_box(icon, x, y, 20, 20)
        child_ids = icon.get("children") or [
            key for key, value in nodes.items() if value.get("parent") == icon["id"]
        ]
        for child_id in child_ids:
            child = nodes[str(child_id)]
            scale_vector_to(child, 20, colors[child["name"]])


CHAT_FRAMES = {
    "flash-desktop": "desktop",
    "home-desktop": "desktop",
    "chat-overlay-desktop": "desktop",
    "chat-typed-desktop": "desktop",
    "chat-reply-desktop": "desktop",
    "chat-toggle-mobile": "mobile",
    "chat-typed-mobile": "mobile",
    "chat-reply-mobile": "mobile",
}
BUBBLES = {
    "desktop": [
        (1023.42, 192.0, 222.58, 41.75, "u"),
        (974.0, 245.75, 233.91, 182.5, "a"),
        (1047.64, 440.25, 198.36, 41.75, "u"),
        (974.0, 494.0, 233.91, 107.0, "a"),
    ],
    "mobile": [
        (133.42, 192.0, 222.58, 41.75, "u"),
        (34.0, 245.75, 276.91, 139.0, "a"),
        (157.64, 396.75, 198.36, 41.75, "u"),
        (34.0, 450.5, 276.91, 85.25, "a"),
    ],
}
CHAT_PANEL = {
    "desktop": {
        "context": (960.0, 82.0, 300.0, 84.0),
        "messages": (960.0, 178.0, 300.0, 494.0),
        "suggest1": (960.0, 684.0, 146.5, 36.0),
        "suggest2": (1112.5, 684.0, 119.48, 36.0),
        "attach": (960.0, 731.0, 46.0, 46.0),
        "input": (1016.0, 731.0, 186.0, 46.0),
        "send": (1212.0, 730.0, 48.0, 48.0),
        "source": (990.0, 394.25, 153.41, 24.0),
    },
    "mobile": {
        "context": (20.0, 82.0, 350.0, 84.0),
        "messages": (20.0, 178.0, 350.0, 538.0),
        "suggest1": (20.0, 728.0, 146.5, 36.0),
        "suggest2": (172.5, 728.0, 119.48, 36.0),
        "attach": (20.0, 775.0, 46.0, 46.0),
        "input": (76.0, 775.0, 236.0, 46.0),
        "send": (322.0, 774.0, 48.0, 48.0),
        "source": (50.0, 350.75, 153.41, 24.0),
    },
}
BUBBLE_NAMES = ("chat bubble user 1", "chat bubble answer 1", "chat bubble user 2", "chat bubble answer 2")


def repair_chat(document):
    nodes = document["nodes"]
    next_id = max(int(key) for key in nodes) + 1

    def alloc():
        nonlocal next_id
        value = next_id
        next_id += 1
        return value

    for frame_name, viewport in CHAT_FRAMES.items():
        root = frame(nodes, frame_name)
        spec = CHAT_PANEL[viewport]
        bubbles = BUBBLES[viewport]

        # Context and header use the measured HTML boxes.
        set_box(named(nodes, root["id"], "chat title"), *spec["context"][:2], 108.27, 28.5)
        named(nodes, root["id"], "chat title")["transform"][5] = 30.75
        set_box(named(nodes, root["id"], "chat dots"), 1214.0 if viewport == "desktop" else 344.0, 22.0, 46, 46)
        context = named(nodes, root["id"], "chat context")
        set_box(context, *spec["context"])
        x = spec["context"][0] + 16
        set_text(named(nodes, root["id"], "chat context label"), x, 94, 186.88, 18)
        set_text(named(nodes, root["id"], "chat context title"), x, 113.5, 186.88, 21)
        set_text(named(nodes, root["id"], "chat context note"), x, 139, 186.88, 15)

        # Message-list rounded background, below the bubbles.
        bg = first_named(nodes, root["id"], "chat messages bg")
        if bg is None:
            bg = rectangle(document, root, alloc(), "chat messages bg", spec["messages"], "#FFFFFF", 22, 0.35)
        else:
            set_box(bg, *spec["messages"])
            bg["fills"] = [paint("#FFFFFF", 0.35)]
        first_bubble = named(nodes, root["id"], BUBBLE_NAMES[0])
        root["children"].remove(bg["id"])
        root["children"].insert(root["children"].index(first_bubble["id"]), bg["id"])

        # Bubbles stay native instances; patch their override geometry and text.
        for index, (name, (bx, by, bw, bh, kind)) in enumerate(zip(BUBBLE_NAMES, bubbles)):
            bubble = named(nodes, root["id"], name)
            set_box(bubble, bx, by, bw, bh)
            bubble["corners"] = {
                "radii": [20.0, 20.0, 6.0 if kind == "u" else 20.0, 6.0 if kind == "a" else 20.0],
                "smoothing": 0.0,
            }
            overrides = bubble.setdefault("overrides", [])
            for key in ("size", "fills"):
                if key not in overrides:
                    overrides.append(key)
            body = named(nodes, bubble["id"], "Body")
            source_height = 130.5 if (viewport == "desktop" and index == 1) else (87.0 if (viewport == "mobile" and index == 1) else None)
            if source_height is not None:
                text_height = source_height
            elif index == 3:
                text_height = bh - 20
            else:
                text_height = 21.75
            set_text(body, 16, 10, bw - 32, text_height, 14.5, "#FFFFFF" if kind == "u" else "#43342F")

        # Source chip becomes a native rounded rectangle behind its text label.
        source_label = first_named(nodes, root["id"], "chat source label")
        if source_label is None:
            source_label = next(
                node for node in all_named(nodes, root["id"], "chat source")
                if node.get("type") == "text"
            )
        source_bg = first_named(nodes, root["id"], "chat source")
        if source_bg is None or source_bg.get("type") == "text":
            source_bg = rectangle(document, root, alloc(), "chat source", spec["source"], "#D5EEE8", 99)
            root["children"].remove(source_bg["id"])
            root["children"].insert(root["children"].index(source_label["id"]), source_bg["id"])
        else:
            set_box(source_bg, *spec["source"])
            source_bg["fills"] = [paint("#D5EEE8")]
        source_label["name"] = "chat source label"
        set_text(source_label, spec["source"][0] + 10, spec["source"][1], 133.41, 24, 12, "#1F6F64", style="Bold")
        source_label["style"]["line_height"] = {"unit": "pixels", "value": 24.0}

        # Suggestion pills and composer controls.
        for name, key, label_name in (
            ("chat suggest 1", "suggest1", "chat suggest 1 label"),
            ("chat suggest 2", "suggest2", "chat suggest 2 label"),
        ):
            box = spec[key]
            set_box(named(nodes, root["id"], name), *box)
            set_text(named(nodes, root["id"], label_name), box[0], box[1] + 3, box[2], 21)

        attach_box = spec["attach"]
        attach = first_named(nodes, root["id"], "chat attach")
        if attach is None:
            attach = ellipse(document, root, alloc(), "chat attach", attach_box, "#FCF7F2")
        else:
            set_box(attach, *attach_box)
            attach["fills"] = [paint("#FCF7F2")]
        clip_glyph = first_named(nodes, root["id"], "Icon/clip glyph")
        if clip_glyph is None:
            vector_from(
                document, 2555, root, alloc(), "Icon/clip glyph",
                (attach_box[0] + 13, attach_box[1] + 13, 20, 20), 20 / 24, "#74645D",
            )
        else:
            set_box(clip_glyph, attach_box[0] + 13, attach_box[1] + 13, 20, 20)
            clip_glyph["strokes"] = [paint("#74645D")]
        input_box = spec["input"]
        set_box(named(nodes, root["id"], "chat input"), *input_box)
        set_text(named(nodes, root["id"], "chat input label"), input_box[0] + 18, input_box[1] + 13, input_box[2] - 36, 21, 15)
        send_box = spec["send"]
        set_box(named(nodes, root["id"], "chat send"), *send_box)
        set_box(named(nodes, root["id"], "Icon/send glyph"), send_box[0] + 14, send_box[1] + 14, 20, 20)


UPLOAD_BOXES = {
    "upload-desktop": {
        "back": (126.0, 24.0, 40.0, 40.0),
        "heading": (180.0, 26.0, 210.61, 36.0),
        "sub": (126.0, 70.0, 784.0, 22.5),
        "dropzone": (126.0, 114.5, 379.0, 304.81),
        "drop icon bg": (283.5, 150.5, 64.0, 64.0),
        "drop glyph": (300.5, 167.5, 30.0, 30.0),
        "drop title": (148.0, 226.5, 335.0, 26.31),
        "drop sub": (148.0, 256.81, 335.0, 22.5),
        "chips": [(191.14, 293.31, 52.45, 28), (251.59, 293.31, 51.83, 28), (311.42, 293.31, 63.83, 28), (383.25, 293.31, 56.59, 28)],
        "pick": (263.48, 337.31, 104.02, 46.0),
        "paste label": (531.0, 110.5, 379.0, 22.5),
        "paste box": (531.0, 139.5, 379.0, 96.0),
        "paste placeholder": (549.0, 152.5, 343.0, 22.5),
        "name label": (531.0, 260.0, 379.0, 22.5),
        "name input": (531.0, 291.77, 379.0, 50.0),
        "process": (531.0, 370.53, 148.31, 46.0),
    },
    "upload-mobile": {
        "back": (16.0, 25.0, 40.0, 40.0),
        "heading": (70.0, 25.0, 175.5, 30.0),
        "sub": (16.0, 66.0, 358.0, 22.5),
        "dropzone": (16.0, 110.5, 358.0, 327.31),
        "drop icon bg": (163.0, 146.5, 64.0, 64.0),
        "drop glyph": (180.0, 163.5, 30.0, 30.0),
        "drop title": (38.0, 222.5, 314.0, 26.31),
        "drop sub": (38.0, 252.81, 314.0, 45.0),
        "chips": [(70.64, 311.81, 52.45, 28), (131.09, 311.81, 51.83, 28), (190.92, 311.81, 63.83, 28), (262.75, 311.81, 56.59, 28)],
        "pick": (142.98, 355.81, 104.02, 46.0),
        "paste label": (16.0, 455.81, 358.0, 22.5),
        "paste box": (16.0, 484.81, 358.0, 96.0),
        "paste placeholder": (34.0, 497.81, 322.0, 22.5),
        "name label": (16.0, 605.31, 358.0, 22.5),
        "name input": (16.0, 634.31, 358.0, 50.0),
        "process": (16.0, 710.31, 148.31, 46.0),
    },
}


def repair_upload(document):
    nodes = document["nodes"]
    next_id = max(int(key) for key in nodes) + 1

    def alloc():
        nonlocal next_id
        value = next_id
        next_id += 1
        return value

    for frame_name, spec in UPLOAD_BOXES.items():
        root = frame(nodes, frame_name)
        back = first_named(nodes, root["id"], "upload back")
        if back is None:
            back = ellipse(document, root, alloc(), "upload back", spec["back"], "#F2E8DE")
        else:
            set_box(back, *spec["back"])
            back["fills"] = [paint("#F2E8DE")]
        back_glyph = first_named(nodes, root["id"], "Icon/back glyph")
        if back_glyph is None:
            back_glyph = vector_from(
                document, 2547, root, alloc(), "Icon/back glyph",
                (spec["back"][0] + 10, spec["back"][1] + 10, 20, 20), 20 / 24, "#74645D",
            )
        else:
            set_box(back_glyph, spec["back"][0] + 10, spec["back"][1] + 10, 20, 20)
            back_glyph["strokes"] = [paint("#74645D")]
        root["children"].remove(back["id"])
        root["children"].insert(0, back["id"])

        set_text(named(nodes, root["id"], "upload heading"), *spec["heading"], 30 if "desktop" in frame_name else 25, style="Bold")
        set_text(named(nodes, root["id"], "upload sub"), *spec["sub"])

        dropzone = named(nodes, root["id"], "dropzone")
        set_box(dropzone, *spec["dropzone"])
        dropzone["corners"] = {"radii": [24.0] * 4, "smoothing": 0.0}

        drop_icon = named(nodes, root["id"], "drop icon bg")
        set_box(drop_icon, *spec["drop icon bg"])
        for key in ("inner", "start", "sweep"):
            drop_icon.pop(key, None)
        drop_icon["type"] = "rectangle"
        drop_icon["fills"] = [paint("#7966B3")]
        drop_icon["corners"] = {"radii": [20.0] * 4, "smoothing": 0.0}
        set_box(named(nodes, root["id"], "Icon/up glyph"), *spec["drop glyph"])
        set_text(named(nodes, root["id"], "drop title"), *spec["drop title"], 17.55, style="Bold")
        set_text(named(nodes, root["id"], "drop sub"), *spec["drop sub"])
        for index, box in enumerate(spec["chips"]):
            chip = named(nodes, root["id"], f"chip {index}")
            set_box(chip, *box)
            chip["fills"] = [paint("#FFFFFF")]
            chip["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}
            set_text(named(nodes, root["id"], f"chip {index} label"), box[0], box[1] + 6, box[2], 17, 13, style="Bold")
        pick = named(nodes, root["id"], "pick file")
        set_box(pick, *spec["pick"])
        pick["fills"] = [paint("#FCF7F2")]
        pick["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}
        set_text(named(nodes, root["id"], "pick file label"), spec["pick"][0], spec["pick"][1] + 8, spec["pick"][2], 21, 15)

        set_text(named(nodes, root["id"], "paste label"), *spec["paste label"], 14, style="Bold")
        paste_box = named(nodes, root["id"], "paste box")
        set_box(paste_box, *spec["paste box"])
        paste_box["fills"] = [paint("#F2E8DE")]
        paste_box["strokes"] = []
        paste_box["corners"] = {"radii": [18.0] * 4, "smoothing": 0.0}
        set_text(named(nodes, root["id"], "paste placeholder"), *spec["paste placeholder"], 15)
        set_text(named(nodes, root["id"], "name label"), *spec["name label"], 14, style="Bold")
        input_node = named(nodes, root["id"], "name input")
        set_box(input_node, *spec["name input"])
        input_node["fills"] = [paint("#F2E8DE")]
        input_node["strokes"] = []
        input_node["corners"] = {"radii": [18.0] * 4, "smoothing": 0.0}
        placeholder = named(nodes, input_node["id"], "Placeholder")
        set_box(placeholder, 18, 14, spec["name input"][2] - 36, 21)
        set_text(placeholder, 18, 14, spec["name input"][2] - 36, 21, 15)
        process = named(nodes, root["id"], "process button")
        set_box(process, *spec["process"])
        process["fills"] = [gradient("#E8605A", "#D94B42")]
        process["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}
        set_text(named(nodes, root["id"], "process button label"), spec["process"][0], spec["process"][1] + 8, spec["process"][2], 21, 15)


AUTH_BOXES = {
    "login-desktop": {
        "auth card": (430, 78.5, 420, 643),
        "auth logo C1": (616, 112.5, 48, 56),
        "login h1": (462, 182.5, 356, 36),
        "login sub": (462, 222.5, 356, 22.5),
        "google button": (462, 265, 356, 50),
        "google label": (574.38, 279.75, 161.23, 19),
        "login divider": (462, 333, 356, 19.5),
        "email label": (462, 370.5, 356, 21),
        "login email input": (462, 399.5, 356, 50),
        "password label": (462, 467.5, 356, 21),
        "login password input": (462, 496.5, 356, 50),
        "login submit": (462, 570.5, 356, 46),
        "login submit label": (616.86, 583.25, 46.28, 19),
        "login signup link": (462, 634.5, 356, 24.5),
        "login back link": (462, 663, 356, 24.5),
    },
    "register-desktop": {
        "auth card": (430, 28, 420, 843.5),
        "auth logo C1": (616, 62, 48, 56),
        "register h1": (462, 132, 356, 36),
        "register sub": (462, 172, 356, 22.5),
        "google button": (462, 214.5, 356, 50),
        "google label": (573.11, 229.25, 163.77, 19),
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
        "register submit label": (615.59, 761.75, 48.81, 19),
        "register login link": (462, 813, 356, 24.5),
    },
    "login-mobile": {
        "auth card": (16, 103.5, 358, 637),
        "auth logo C1": (171, 137.5, 48, 56),
        "auth h1": (48, 207.5, 294, 30),
        "auth sub": (48, 241.5, 294, 22.5),
        "google button": (48, 284, 294, 50),
        "google label": (129.38, 298.75, 161.23, 19),
        "auth divider": (48, 352, 294, 19.5),
        "Email label": (48, 389.5, 294, 21),
        "Email input": (48, 418.5, 294, 50),
        "Kata sandi label": (48, 486.5, 294, 21),
        "Kata sandi input": (48, 515.5, 294, 50),
        "login-mobile submit": (48, 589.5, 294, 46),
        "login-mobile submit label": (171.86, 602.25, 46.28, 19),
        "auth link 614": (48, 653.5, 294, 24.5),
        "auth link 642": (48, 682, 294, 24.5),
    },
    "register-mobile": {
        "auth card": (16, 28, 358, 858.5),
        "auth logo C1": (171, 62, 48, 56),
        "auth h1": (48, 132, 294, 30),
        "auth sub": (48, 166, 294, 22.5),
        "google button": (48, 208.5, 294, 50),
        "google label": (128.11, 223.25, 163.77, 19),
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
        "register-mobile submit label": (170.59, 776.75, 48.81, 19),
        "auth link 762": (48, 828, 294, 24.5),
    },
}
AUTH_FONT_SIZES = {
    "login-desktop": {
        "login h1": (30, "Bold"), "login sub": (15, "Medium"), "google label": (15, "Bold"),
        "login divider": (13, "Medium"), "email label": (14, "Bold"), "password label": (14, "Bold"),
        "login submit label": (15, "Bold"), "login signup link": (15, "Bold"), "login back link": (15, "Bold"),
    },
    "register-desktop": {
        "register h1": (30, "Bold"), "register sub": (15, "Medium"), "google label": (15, "Bold"),
        "register divider": (13, "Medium"), "nama label": (14, "Bold"), "email label": (14, "Bold"),
        "password label": (14, "Bold"), "repeat label": (14, "Bold"), "check label": (14, "Medium"),
        "register submit label": (15, "Bold"), "register login link": (15, "Bold"),
    },
    "login-mobile": {
        "auth h1": (25, "Bold"), "auth sub": (15, "Medium"), "google label": (15, "Bold"),
        "auth divider": (13, "Medium"), "Email label": (14, "Bold"), "Kata sandi label": (14, "Bold"),
        "login-mobile submit label": (15, "Bold"), "auth link 614": (15, "Bold"), "auth link 642": (15, "Bold"),
    },
    "register-mobile": {
        "auth h1": (25, "Bold"), "auth sub": (15, "Medium"), "google label": (15, "Bold"),
        "auth divider": (13, "Medium"), "Nama label": (14, "Bold"), "Email label": (14, "Bold"),
        "Kata sandi label": (14, "Bold"), "Ulangi kata sandi label": (14, "Bold"), "check label": (14, "Medium"),
        "register-mobile submit label": (15, "Bold"), "auth link 762": (15, "Bold"),
    },
}
AUTH_INPUTS = {
    "login-desktop": ("login email input", "login password input"),
    "register-desktop": ("register nama input", "register email input", "register password input", "register repeat input"),
    "login-mobile": ("Email input", "Kata sandi input"),
    "register-mobile": ("Nama input", "Email input", "Kata sandi input", "Ulangi kata sandi input"),
}
AUTH_SUBMITS = {
    "login-desktop": "login submit",
    "register-desktop": "register submit",
    "login-mobile": "login-mobile submit",
    "register-mobile": "register-mobile submit",
}


def repair_auth(document):
    nodes = document["nodes"]
    for frame_name, boxes in AUTH_BOXES.items():
        root = frame(nodes, frame_name)
        for name, expected in boxes.items():
            set_box(named(nodes, root["id"], name), *expected)

        card = named(nodes, root["id"], "auth card")
        card["fills"] = [paint("#FCF7F2")]
        card["corners"] = {"radii": [30.0] * 4, "smoothing": 0.0}

        for name, (font_size, font_style) in AUTH_FONT_SIZES[frame_name].items():
            style_block = named(nodes, root["id"], name).setdefault("style", {})
            style_block["font_size"] = float(font_size)
            style_block["font_style"] = font_style

        google_button = named(nodes, root["id"], "google button")
        google_button["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}
        for name in AUTH_INPUTS[frame_name]:
            node = named(nodes, root["id"], name)
            node["fills"] = [paint("#F2E8DE")]
            node["strokes"] = []
            node["corners"] = {"radii": [18.0] * 4, "smoothing": 0.0}
            overrides = node.setdefault("overrides", [])
            for key in ("fills", "corners"):
                if key not in overrides:
                    overrides.append(key)
            for child_id in node.get("children") or []:
                child = nodes[str(child_id)]
                set_text(child, 18, 14, node["width"] - 36, 21, 15)
        submit = named(nodes, root["id"], AUTH_SUBMITS[frame_name])
        submit["fills"] = [gradient("#E8605A", "#D94B42")]
        submit["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}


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
    "landing-desktop": {
        "hero book 0": ((673.99, 184.12, 230.96, 289.77), -10, True),
        "hero book 1": ((817.52, 120.43, 236.71, 317.15), 3, True),
        "hero book 2": ((987.99, 206.83, 230.42, 284.33), 12, True),
    },
    "landing-mobile": {
        "hero book 0": ((-9.93, 797.07, 230.96, 289.77), -10, True),
        "hero book 1": ((85.47, 733.38, 236.71, 317.15), 3, True),
        "hero book 2": (None, 12, False),
    },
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
        "hero lead": 18, "cta punya akun label": 15, "trust b 0": 24, "trust s 0": 13,
        "trust b 1": 24, "trust s 1": 13, "trust b 2": 24, "trust s 2": 13,
        "features h2": 26, "features sub": 15, "steps h2": 26,
        "step title 0": 17.55, "step body 0": 15, "band title": 26, "band sub": 15,
        "band button label": 15, "landing footer": 13,
    },
}


def repair_landing(document):
    nodes = document["nodes"]
    next_id = max(int(key) for key in nodes) + 1
    for frame_name, boxes in LANDING_BOXES.items():
        root = frame(nodes, frame_name)
        root["fills"] = [paint("#FCF7F2")]
        h1a = first_named(nodes, root["id"], "hero h1a")
        if first_named(nodes, root["id"], "hero h1a2") is None:
            h1a2 = copy.deepcopy(h1a)
            h1a2["id"] = next_id
            next_id += 1
            h1a2["name"] = "hero h1a2"
            h1a2["characters"] = "jadi"
            add_child(document, root, h1a2, root["children"].index(h1a["id"]) + 1)
        for name, target in boxes.items():
            set_box(named(nodes, root["id"], name), *target)
        for name, font_size in LANDING_FONTS[frame_name].items():
            named(nodes, root["id"], name).setdefault("style", {})["font_size"] = float(font_size)

        for name, (bounds, degrees, visible) in LANDING_BOOKS[frame_name].items():
            book = named(nodes, root["id"], name)
            book["visible"] = visible
            if bounds is None:
                continue
            width, height = set_rotated_box(book, *bounds, degrees)
            factor_x, factor_y = width / 150.0, height / 200.0
            title = named(nodes, book["id"], "Title")
            body = named(nodes, book["id"], "Body")
            set_text(title, 14 * factor_x, 122 * factor_y, 122 * factor_x, 20 * factor_y)
            set_text(body, 14 * factor_x, 14 * factor_y, 122 * factor_x, 17 * factor_y)

        cta = named(nodes, root["id"], "cta mulai gratis")
        cta["fills"] = [gradient("#E8605A", "#D94B42")]
        cta_label = first_named(nodes, cta["id"], "Label")
        if cta_label is not None:
            set_text(cta_label, 30, 17, 84, 20, 15)
        elif frame_name == "landing-mobile":
            set_text(named(nodes, root["id"], "cta mulai gratis label"), 49.5, 464.11, 84.2, 20, 15)

        for name in ("nav daftar", "cta mulai gratis"):
            named(nodes, root["id"], name)["fills"] = [gradient("#E8605A", "#D94B42")]
        for name in ("nav masuk", "nav daftar", "cta punya akun", "band button"):
            node = named(nodes, root["id"], name)
            node["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}
        for name in ("hero eyebrow", "note istilah bg", "mobile badge bg", "note tutor bg", "note badge bg"):
            node = first_named(nodes, root["id"], name)
            if node is not None:
                node["corners"] = {"radii": [99.0 if name == "hero eyebrow" else 18.0] * 4, "smoothing": 0.0}

        for index in range(6):
            card = named(nodes, root["id"], f"feature card {index}")
            card["corners"] = {"radii": [24.0] * 4, "smoothing": 0.0}
            set_box(named(nodes, card["id"], "IconDot"), 24, 24, 48, 48)
            set_text(named(nodes, card["id"], "Title"), 24, 86, card["width"] - 48, 27, 18)
            set_text(named(nodes, card["id"], "Body"), 24, 117, card["width"] - 48, 44, 14.5)
        for index in range(3):
            step = named(nodes, root["id"], f"step card {index}")
            step["corners"] = {"radii": [24.0] * 4, "smoothing": 0.0}
            badge = named(nodes, root["id"], f"step num bg {index}")
            badge["corners"] = {"radii": [22.0] * 4, "smoothing": 0.0}
        band = named(nodes, root["id"], "cta band")
        band["corners"] = {"radii": [34.0] * 4, "smoothing": 0.0}
        named(nodes, root["id"], "band button")["corners"] = {"radii": [99.0] * 4, "smoothing": 0.0}

        if frame_name == "landing-mobile":
            for name in ("nav masuk", "nav masuk label"):
                named(nodes, root["id"], name)["visible"] = False
            named(nodes, root["id"], "nav daftar label")["characters"] = "Daftar gratis"


def gradient_x(start_color, end_color):
    fill = gradient(start_color, end_color)
    fill["from"] = [0.0, 0.0]
    fill["to"] = [1.0, 0.0]
    return fill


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
HOME_BOOK_INNER = (
    ((20, 14, 40.69, 16.5), (20, 128, 98, 40)),
    ((20, 14, 40.16, 16.5), (20, 108, 98, 21.41)),
    ((20, 14, 44.2, 16.5), (20, 108, 98, 21.41)),
    ((20, 14, 50.33, 16.5), (20, 108, 98, 60)),
)
HOME_TABS = (
    ("Materi tab", "Icon/book dot", "#D94B42"),
    ("Flashcard tab", "Icon/fl dot", "#74645D"),
    ("Latihan tab", "Icon/quiz dot", "#74645D"),
    ("Progres tab", "Icon/chart dot", "#74645D"),
    ("Profil tab", "Icon/user dot", "#74645D"),
)


def repair_home_mobile(document):
    nodes = document["nodes"]
    root = frame(nodes, "home-mobile")
    for name, target in HOME_MOBILE_BOXES.items():
        set_box(named(nodes, root["id"], name), *target)
    for name, expected in HOME_MOBILE_COLORS.items():
        named(nodes, root["id"], name)["fills"] = [paint(expected)]
    for name in HOME_MOBILE_HIDDEN:
        named(nodes, root["id"], name)["visible"] = False
    for name, font_size in HOME_MOBILE_FONTS.items():
        named(nodes, root["id"], name).setdefault("style", {})["font_size"] = float(font_size)

    named(nodes, root["id"], "welcome")["characters"] = "Selamat datang, Dewi!"
    named(nodes, root["id"], "search button")["fills"] = [gradient_x("#7966B3", "#D94B42")]
    named(nodes, root["id"], "shelf upload")["fills"] = [gradient("#E8605A", "#D94B42")]
    for name in ("search bar", "search button", "shelf upload", "cat book 0", "cat book 1",
                 "cat book 2", "cat book 3", "cat book 4", "cat book 5"):
        radius = 99 if name in ("search bar", "search button", "shelf upload") else 8
        named(nodes, root["id"], name)["corners"] = {"radii": [radius] * 4, "smoothing": 0.0}

    for index, (body_box, title_box) in enumerate(HOME_BOOK_INNER):
        card = named(nodes, root["id"], f"book card {index}")
        card["corners"] = {"radii": [6, 12, 12, 6], "smoothing": 0.0}
        set_text(named(nodes, card["id"], "Body"), *body_box)
        set_text(named(nodes, card["id"], "Title"), *title_box)
    for index in range(4):
        named(nodes, root["id"], f"book progress {index}").setdefault("style", {})["font_size"] = 13.0

    for tab_name, icon_name, icon_color in HOME_TABS:
        tab = named(nodes, root["id"], tab_name)
        dot = named(nodes, tab["id"], "IconDot")
        dot["fills"] = [paint("#FFFFFF")]
        set_box(dot, 15.39, 4, 44, 44)
        label_color = "#43342F" if tab_name == "Materi tab" else "#74645D"
        set_text(named(nodes, tab["id"], "Label"), 0, 52, tab["width"], 16, 12, label_color)
        x, y, width, height = HOME_MOBILE_BOXES[tab_name]
        icon = named(nodes, root["id"], icon_name)
        set_box(icon, x + (width - 20) / 2 - 0.39, y + 16, 20, 20)
        icon["fills"] = [paint(icon_color)]
        icon["strokes"] = [paint(icon_color)]
    for icon_name in ("Icon/book dot", "Icon/chat dot"):
        for icon in all_named(nodes, root["id"], icon_name):
            if float((icon.get("transform") or [1, 0, 0, 1, 0, 0])[5]) > 790:
                icon["visible"] = False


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


def repair_flash_mobile(document):
    nodes = document["nodes"]
    root = frame(nodes, "flash-mobile")
    next_id = max(int(key) for key in nodes) + 1

    # The HTML flash screen has a native back affordance, not the invented mobile header.
    back = first_named(nodes, root["id"], "flash back")
    if back is None:
        back = ellipse(document, root, next_id, "flash back", FLASH_MOBILE_BOXES["flash back"], "#F2E8DE")
        next_id += 1
    else:
        set_box(back, *FLASH_MOBILE_BOXES["flash back"])
        back["fills"] = [paint("#F2E8DE")]
    glyph = first_named(nodes, root["id"], "Icon/back glyph")
    if glyph is None:
        glyph = vector_from(
            document, 2547, root, next_id, "Icon/back glyph",
            FLASH_MOBILE_BOXES["Icon/back glyph"], 20 / 24, "#74645D",
        )
        next_id += 1
    else:
        set_box(glyph, *FLASH_MOBILE_BOXES["Icon/back glyph"])
        glyph["strokes"] = [paint("#74645D")]
    for index, node in enumerate((back, glyph)):
        root["children"].remove(node["id"])
        root["children"].insert(index, node["id"])

    # `.fc` box-shadow: 0 10px 0 #CFC4EC, rendered as a native layer behind the card.
    shadow = first_named(nodes, root["id"], "flash front shadow")
    if shadow is None:
        shadow = rectangle(
            document, root, next_id, "flash front shadow",
            FLASH_MOBILE_BOXES["flash front shadow"], "#CFC4EC", radius=6,
        )
        next_id += 1
    else:
        set_box(shadow, *FLASH_MOBILE_BOXES["flash front shadow"])
        shadow["fills"] = [paint("#CFC4EC")]
    front = named(nodes, root["id"], "flash front")
    root["children"].remove(shadow["id"])
    root["children"].insert(root["children"].index(front["id"]), shadow["id"])

    for name, target in FLASH_MOBILE_BOXES.items():
        if name not in ("flash back", "Icon/back glyph", "flash front shadow"):
            set_box(named(nodes, root["id"], name), *target)
    for name, color in FLASH_MOBILE_COLORS.items():
        named(nodes, root["id"], name)["fills"] = [paint(color)]
    for name, radius in (("flip hint", 99), ("flash front", 26), ("flash no", 99), ("flash yes", 99)):
        named(nodes, root["id"], name)["corners"] = {"radii": [radius] * 4, "smoothing": 0.0}
    for name, (start, end) in FLASH_MOBILE_GRADIENTS.items():
        named(nodes, root["id"], name)["fills"] = [gradient(start, end)]
    for name, font_size in FLASH_MOBILE_FONTS.items():
        style = named(nodes, root["id"], name).setdefault("style", {})
        style["font_size"] = float(font_size)
        style["font_style"] = "Medium" if name == "flash sub" else "Bold"
    for name in FLASH_MOBILE_HIDDEN:
        named(nodes, root["id"], name)["visible"] = False

    for tab_name, icon_name, icon_color in FLASH_MOBILE_TABS:
        tab = named(nodes, root["id"], tab_name)
        dot = named(nodes, tab["id"], "IconDot")
        dot["fills"] = [paint("#FFFFFF")]
        if tab_name == "Flashcard tab":
            dot["strokes"] = [paint("#F6D3CE")]
            dot["stroke"] = {
                "weight": 6.0, "align": "center", "sides": None, "cap_start": "round",
                "cap_end": "round", "join": "round", "miter_limit": 4.0, "dashes": [],
            }
        set_box(dot, 15.39, 4, 44, 44)
        label_color = "#43342F" if tab_name == "Flashcard tab" else "#74645D"
        set_text(named(nodes, tab["id"], "Label"), 0, 52, tab["width"], 16, 12, label_color)

    for icon_name, x in (
        ("Icon/book dot", 35.4),
        ("Icon/fl dot", 110.2),
        ("Icon/quiz dot", 185.0),
        ("Icon/chart dot", 259.8),
        ("Icon/user dot", 334.6),
    ):
        matches = all_named(nodes, root["id"], icon_name)
        visible = [node for node in matches if node.get("visible", True)]
        icon = visible[0] if visible else matches[0]
        for other in matches:
            other["visible"] = other is icon
        set_box(icon, x, 779, 20, 20)
        color = "#D94B42" if icon_name == "Icon/fl dot" else "#74645D"
        icon["fills"] = [paint(color)]
        icon["strokes"] = [paint(color)]
    for icon_name in ("Icon/book dot", "Icon/chat dot"):
        for icon in all_named(nodes, root["id"], icon_name):
            if float((icon.get("transform") or [1, 0, 0, 1, 0, 0])[5]) > 790:
                icon["visible"] = False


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


def repair_flash_desktop(document):
    nodes = document["nodes"]
    root = frame(nodes, "flash-desktop")
    next_id = max(int(key) for key in nodes) + 1
    boxes = FLASH_DESKTOP_BOXES

    back = first_named(nodes, root["id"], "flash back")
    if back is None:
        back = ellipse(document, root, next_id, "flash back", boxes["flash back"], "#F2E8DE")
        next_id += 1
    else:
        set_box(back, *boxes["flash back"])
        back["fills"] = [paint("#F2E8DE")]
    glyph = first_named(nodes, root["id"], "Icon/back glyph")
    if glyph is None:
        glyph = vector_from(
            document, 2547, root, next_id, "Icon/back glyph",
            boxes["Icon/back glyph"], 20 / 24, "#74645D",
        )
        next_id += 1
    else:
        set_box(glyph, *boxes["Icon/back glyph"])
        glyph["strokes"] = [paint("#74645D")]
    for index, node in enumerate((back, glyph)):
        root["children"].remove(node["id"])
        root["children"].insert(index, node["id"])

    shadow = first_named(nodes, root["id"], "flash front shadow")
    if shadow is None:
        shadow = rectangle(document, root, next_id, "flash front shadow", boxes["flash front shadow"], "#CFC4EC", 6)
        next_id += 1
    else:
        set_box(shadow, *boxes["flash front shadow"])
        shadow["fills"] = [paint("#CFC4EC")]
    front = named(nodes, root["id"], "flash front")
    root["children"].remove(shadow["id"])
    root["children"].insert(root["children"].index(front["id"]), shadow["id"])

    for name, target in boxes.items():
        if name not in ("flash back", "Icon/back glyph", "flash front shadow"):
            set_box(named(nodes, root["id"], name), *target)
    for name, color in FLASH_DESKTOP_COLORS.items():
        named(nodes, root["id"], name)["fills"] = [paint(color)]
    for name, radius in (("flip hint", 99), ("flash front", 26), ("flash no", 99), ("flash yes", 99)):
        named(nodes, root["id"], name)["corners"] = {"radii": [radius] * 4, "smoothing": 0.0}
    for name, (start, end) in FLASH_MOBILE_GRADIENTS.items():
        named(nodes, root["id"], name)["fills"] = [gradient(start, end)]
    for name, font_size in FLASH_DESKTOP_FONTS.items():
        style = named(nodes, root["id"], name).setdefault("style", {})
        style["font_size"] = float(font_size)
        style["font_style"] = "Medium" if name == "flash sub" else "Bold"
    named(nodes, root["id"], "flash below fold")["visible"] = False

    for tab_name, icon_name, icon_color in FLASH_DESKTOP_RAIL_TABS:
        tab = named(nodes, root["id"], tab_name)
        dot = named(nodes, tab["id"], "IconDot")
        dot["fills"] = [paint("#FFFFFF")]
        if tab_name == "rail Flashcard":
            dot["strokes"] = [paint("#F6D3CE")]
            dot["stroke"] = {
                "weight": 6.0, "align": "center", "sides": None, "cap_start": "round",
                "cap_end": "round", "join": "round", "miter_limit": 4.0, "dashes": [],
            }
        set_box(dot, 11, 4, 50, 50)
        label_color = "#43342F" if tab_name == "rail Flashcard" else "#74645D"
        set_text(named(nodes, tab["id"], "Label"), 0, 58, 72, 16, 12, label_color)

        matches = all_named(nodes, root["id"], icon_name)
        visible = [node for node in matches if node.get("visible", True) and node.get("type") == "vector"]
        icon = visible[0] if visible else matches[0]
        for other in matches:
            other["visible"] = other is icon
        x, y = FLASH_DESKTOP_RAIL_ICONS[icon_name]
        set_box(icon, x, y, 20, 20)
        icon["fills"] = [paint(icon_color)]
        icon["strokes"] = [paint(icon_color)]


MOBILE_SHELL_FRAMES = {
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
MOBILE_SHELL_ICONS = {
    "Icon/book dot": 35.39,
    "Icon/fl dot": 110.2,
    "Icon/quiz dot": 185.0,
    "Icon/chart dot": 259.8,
    "Icon/user dot": 334.59,
}


def repair_mobile_shell(document):
    """Apply the shared HTML app shell to every mobile app frame."""
    nodes = document["nodes"]
    for frame_name, active_tab in MOBILE_SHELL_FRAMES.items():
        root = frame(nodes, frame_name)

        for name in ("mobile content", "bottom nav", "chat fab", "Icon/chat glyph"):
            set_box(named(nodes, root["id"], name), *FLASH_MOBILE_BOXES[name])
        for name, color in (
            ("mobile content", "#FCF7F2"),
            ("bottom nav", "#EBDFD4"),
            ("chat fab", "#D94B42"),
        ):
            named(nodes, root["id"], name)["fills"] = [paint(color)]
        glyph = named(nodes, root["id"], "Icon/chat glyph")
        glyph["visible"] = True
        glyph["strokes"] = [paint("#FFFFFF")]
        for name in MOBILE_SHELL_HIDDEN:
            named(nodes, root["id"], name)["visible"] = False

        active_icon = next(
            icon_name for tab_name, icon_name, _ in FLASH_MOBILE_TABS if tab_name == active_tab
        )
        for tab_name, _, _ in FLASH_MOBILE_TABS:
            tab = named_type(nodes, root["id"], tab_name, "instance")
            set_box(tab, *FLASH_MOBILE_BOXES[tab_name])
            dot = named(nodes, tab["id"], "IconDot")
            set_box(dot, 15.39, 4, 44, 44)
            dot["fills"] = [paint("#FFFFFF")]
            if tab_name == active_tab:
                dot["strokes"] = [paint("#F6D3CE")]
                dot["stroke"] = {
                    "weight": 6.0, "align": "center", "sides": None, "cap_start": "round",
                    "cap_end": "round", "join": "round", "miter_limit": 4.0, "dashes": [],
                }
            else:
                dot.pop("strokes", None)
                dot.pop("stroke", None)
            label_color = "#43342F" if tab_name == active_tab else "#74645D"
            set_text(named(nodes, tab["id"], "Label"), 0, 52, tab["width"], 16, 12, label_color)

        for icon_name, x in MOBILE_SHELL_ICONS.items():
            matches = [
                node for node in all_named(nodes, root["id"], icon_name)
                if node.get("type") == "vector"
            ]
            icon = min(
                matches,
                key=lambda node: (
                    0 if node.get("visible", True) else 1,
                    abs(float((node.get("transform") or [1, 0, 0, 1, 0, 0])[4]) - x),
                ),
            )
            for other in matches:
                other["visible"] = other is icon
            color = "#D94B42" if icon_name == active_icon else "#74645D"
            scale_vector_to(icon, 20, color)
            set_box(icon, x, 779, 20, 20)
            icon["strokes"] = [paint(color)]
        for icon in all_named(nodes, root["id"], "Icon/chat dot"):
            icon["visible"] = False


def place_after(document, parent, node, sibling):
    """Move a direct child directly above ``sibling`` (FigCraft order is bottom-to-top)."""
    children = parent.setdefault("children", [])
    if node["id"] in children:
        children.remove(node["id"])
    children.insert(children.index(sibling["id"]) + 1, node["id"])


def place_before(document, parent, node, sibling):
    """Move a direct child directly below ``sibling``."""
    children = parent.setdefault("children", [])
    if node["id"] in children:
        children.remove(node["id"])
    children.insert(children.index(sibling["id"]), node["id"])


def next_node_id(document):
    return max(int(key) for key in document["nodes"]) + 1


def ensure_rect(document, parent, name, box, color, radius=0):
    nodes = document["nodes"]
    node = first_named(nodes, parent["id"], name)
    if node is None:
        node = rectangle(document, parent, next_node_id(document), name, box, color, radius)
    else:
        set_box(node, *box)
        node["fills"] = [paint(color)]
    node["corners"] = {"radii": [radius] * 4, "smoothing": 0.0}
    node.pop("strokes", None)
    node.pop("stroke", None)
    return node


def ensure_ellipse(document, parent, name, box, color):
    nodes = document["nodes"]
    node = first_named(nodes, parent["id"], name)
    if node is None:
        node = ellipse(document, parent, next_node_id(document), name, box, color)
    else:
        set_box(node, *box)
        node["fills"] = [paint(color)]
    node.pop("strokes", None)
    node.pop("stroke", None)
    return node


def ensure_text(document, parent, name, box, characters, font_size, color, style="Bold"):
    nodes = document["nodes"]
    node = first_named(nodes, parent["id"], name)
    if node is None:
        node = copy.deepcopy(nodes["1469"])
        node["id"] = next_node_id(document)
        node["name"] = name
        node["characters"] = characters
        node["style"] = dict(node.get("style") or {})
        add_child(document, parent, node)
    set_box(node, *box)
    node["characters"] = characters
    node["style"]["font_family"] = "Quicksand"
    node["style"]["font_style"] = style
    node["style"]["font_size"] = float(font_size)
    node["fills"] = [paint(color)]
    node["visible"] = True
    return node


def set_text_node(document, root, name, box, font_size, color, style, characters=None):
    node = named(document["nodes"], root["id"], name)
    set_text(node, *box, font_size, color, style)
    if characters is not None:
        node["characters"] = characters
    return node


def set_hidden(nodes, root, names):
    for name in names:
        named(nodes, root["id"], name)["visible"] = False


def shift_mobile_content(document, frame_name, anchor_name):
    """Undo the old invented-header offset before applying measured HTML boxes."""
    nodes = document["nodes"]
    root = frame(nodes, frame_name)
    anchor = first_named(nodes, root["id"], anchor_name)
    if anchor is None:
        return
    if float((anchor.get("transform") or [1, 0, 0, 1, 0, 0])[5]) <= 50:
        return
    children = [nodes[str(child_id)] for child_id in root.get("children") or []]
    first = next(i for i, node in enumerate(children) if node.get("name") == "chat fab glyph") + 1
    last = next(i for i, node in enumerate(children) if node.get("name") == "logo mark C1")
    for node in children[first:last]:
        transform = node.get("transform")
        if transform and float(transform[5]) > 50:
            transform[4] = float(transform[4]) - 4
            transform[5] = float(transform[5]) - 60


SUMMARY_MOBILE_BOXES = {
    "summary heading": (70, 20, 260.89, 30),
    "summary sub": (70, 50, 260.89, 22.5),
    "summary tab strip": (16, 96.5, 358, 50),
    "Ringkasan tab": (21, 101.5, 108.63, 40),
    "Ringkasan tab label": (21, 106.5, 108.63, 21),
    "Flashcard tab": (132.97, 101.5, 106.75, 40),
    "Flashcard tab label": (132.97, 106.5, 106.75, 21),
    "Kuis tab": (239.72, 101.5, 65.23, 40),
    "Kuis tab label": (239.72, 106.5, 65.23, 21),
    "Progres tab": (304.95, 101.5, 92.42, 40),
    "Progres tab label": (304.95, 106.5, 92.42, 21),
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
SUMMARY_MOBILE_HIDDEN = (
    "mini title 0", "mini body 0", "mini card 1", "mini icon 1", "mini title 1",
    "mini body 1", "mini card 2", "mini icon 2", "mini title 2", "mini body 2",
    "start quiz", "start quiz label",
)


def repair_summary_mobile(document):
    nodes = document["nodes"]
    root = frame(nodes, "summary-mobile")
    shift_mobile_content(document, "summary-mobile", "summary heading")

    back = ensure_ellipse(document, root, "summary back", (16, 26.25, 40, 40), "#F2E8DE")
    ensure_rect(document, root, "summary tab strip", SUMMARY_MOBILE_BOXES["summary tab strip"], "#F2E8DE", 99)
    glyph = first_named(nodes, root["id"], "Icon/back glyph")
    if glyph is None:
        glyph = vector_from(
            document, 2547, root, next_node_id(document), "Icon/back glyph",
            (26, 36.25, 20, 20), 20 / 24, "#74645D",
        )
    else:
        set_box(glyph, 26, 36.25, 20, 20)
        glyph["strokes"] = [paint("#74645D")]

    for name, box in SUMMARY_MOBILE_BOXES.items():
        named(nodes, root["id"], name)["transform"] = [1.0, 0.0, 0.0, 1.0, float(box[0]), float(box[1])]
        named(nodes, root["id"], name)["width"] = float(box[2])
        named(nodes, root["id"], name)["height"] = float(box[3])
    for name, color in (
        ("summary tab strip", "#F2E8DE"),
        ("Ringkasan tab", "#FFFFFF"),
        ("Flashcard tab", "#F2E8DE"),
        ("Kuis tab", "#F2E8DE"),
        ("Progres tab", "#F2E8DE"),
        ("summary read card", "#FFFFFF"),
        ("mini card 0", "#FFFFFF"),
        ("mini icon 0", "#7966B3"),
    ):
        named(nodes, root["id"], name)["fills"] = [paint(color)]
    for name in ("summary tab strip", "summary read card", "mini card 0"):
        named(nodes, root["id"], name)["corners"] = {
            "radii": [99 if name == "summary tab strip" else 22 if name == "summary read card" else 16] * 4,
            "smoothing": 0.0,
        }
    for name in ("Ringkasan tab", "Flashcard tab", "Kuis tab", "Progres tab"):
        named(nodes, root["id"], name)["corners"] = {"radii": [99] * 4, "smoothing": 0.0}
    named(nodes, root["id"], "mini icon 0")["corners"] = {"radii": [12] * 4, "smoothing": 0.0}
    place_before(document, root, named(nodes, root["id"], "summary tab strip"), named(nodes, root["id"], "Ringkasan tab"))

    set_text_node(document, root, "summary heading", SUMMARY_MOBILE_BOXES["summary heading"], 25, "#43342F", "Bold")
    set_text_node(document, root, "summary sub", SUMMARY_MOBILE_BOXES["summary sub"], 15, "#74645D", "Medium")
    set_text_node(document, root, "Ringkasan tab label", SUMMARY_MOBILE_BOXES["Ringkasan tab label"], 15, "#43342F", "Bold")
    for name in ("Flashcard tab label", "Kuis tab label", "Progres tab label"):
        set_text_node(document, root, name, SUMMARY_MOBILE_BOXES[name], 15, "#74645D", "SemiBold")
    for name in ("sum h3 0", "sum h3 1", "sum h3 2"):
        set_text_node(document, root, name, SUMMARY_MOBILE_BOXES[name], 18, "#43342F", "Bold")
    for name in ("sum p 0", "sum p 1", "sum p 2"):
        set_text_node(document, root, name, SUMMARY_MOBILE_BOXES[name], 16, "#43342F", "Medium")
    named(nodes, root["id"], "sum p 0")["characters"] = (
        "Cara merapikan tabel agar data tidak berulang dan tidak saling bertentangan. "
        "Tujuannya membuat data mudah diubah tanpa merusak bagian lain."
    )
    set_hidden(nodes, root, SUMMARY_MOBILE_HIDDEN)
    return back, glyph


QUIZ_MOBILE_BOXES = {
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
    "quiz option key 1": (32, 451.48, 34, 34),
    "quiz option key label 1": (32, 451.48, 34, 34),
    "quiz option label 1": (80, 457.23, 197.25, 22.5),
    "quiz option 2": (16, 509.48, 358, 58),
    "quiz option key 2": (32, 521.48, 34, 34),
    "quiz option key label 2": (32, 521.48, 34, 34),
    "quiz option label 2": (80, 527.23, 197.16, 22.5),
    "quiz option 3": (16, 579.48, 358, 58),
    "quiz option key 3": (32, 591.48, 34, 34),
    "quiz option key label 3": (32, 591.48, 34, 34),
    "quiz option label 3": (80, 597.23, 141.89, 22.5),
    "check answer": (16, 661.48, 141.23, 46),
}
QUIZ_MOBILE_HIDDEN = (
    "quiz progress fill", "quiz question card", "quiz hidden explain title",
    "quiz hidden explain body",
)


def repair_quiz_mobile(document):
    nodes = document["nodes"]
    root = frame(nodes, "quiz-mobile")
    shift_mobile_content(document, "quiz-mobile", "quiz heading")

    back = ensure_ellipse(document, root, "quiz back", (16, 26.25, 40, 40), "#F2E8DE")
    glyph = first_named(nodes, root["id"], "Icon/back glyph")
    if glyph is None:
        glyph = vector_from(
            document, 2547, root, next_node_id(document), "Icon/back glyph",
            (26, 36.25, 20, 20), 20 / 24, "#74645D",
        )
    else:
        set_box(glyph, 26, 36.25, 20, 20)
        glyph["strokes"] = [paint("#74645D")]

    ensure_rect(document, root, "quiz tag", QUIZ_MOBILE_BOXES["quiz tag"], "#E7E0F6", 99)
    ensure_text(document, root, "quiz tag label", QUIZ_MOBILE_BOXES["quiz tag label"], "Bentuk normal pertama", 13, "#4B3C86")
    for index, letter in enumerate("ABCD"):
        ensure_ellipse(document, root, f"quiz option key {index}", QUIZ_MOBILE_BOXES[f"quiz option key {index}"], "#F2E8DE")
        ensure_text(
            document, root, f"quiz option key label {index}",
            QUIZ_MOBILE_BOXES[f"quiz option key label {index}"], letter, 14, "#43342F",
        )
    for name, box in QUIZ_MOBILE_BOXES.items():
        node = first_named(nodes, root["id"], name)
        set_box(node, *box)
    for name, color in (
        ("quiz progress track", "#F2E8DE"),
        ("quiz tag", "#E7E0F6"),
        *((f"quiz option {index}", "#FFFFFF") for index in range(4)),
        ("check answer", "#CDBFB6"),
    ):
        first_named(nodes, root["id"], name)["fills"] = [paint(color)]
    for index in range(4):
        first_named(nodes, root["id"], f"quiz option {index}")["corners"] = {"radii": [18] * 4, "smoothing": 0.0}
    first_named(nodes, root["id"], "quiz progress track")["corners"] = {"radii": [99] * 4, "smoothing": 0.0}

    set_text_node(document, root, "quiz heading", QUIZ_MOBILE_BOXES["quiz heading"], 25, "#43342F", "Bold")
    set_text_node(document, root, "quiz sub", QUIZ_MOBILE_BOXES["quiz sub"], 15, "#74645D", "Medium")
    set_text_node(document, root, "quiz count", QUIZ_MOBILE_BOXES["quiz count"], 14, "#43342F", "Bold")
    set_text_node(document, root, "quiz tag label", QUIZ_MOBILE_BOXES["quiz tag label"], 13, "#4B3C86", "Bold")
    set_text_node(
        document, root, "quiz question", QUIZ_MOBILE_BOXES["quiz question"], 22, "#43342F", "Bold",
        "Sebuah tabel menyimpan beberapa nomor telepon mahasiswa dalam satu kolom. "
        "Tabel ini belum memenuhi bentuk normal ke berapa?",
    )
    for index in range(4):
        set_text_node(
            document, root, f"quiz option label {index}", QUIZ_MOBILE_BOXES[f"quiz option label {index}"],
            15, "#43342F", "SemiBold",
        )
    set_text_node(document, root, "check answer label", (16, 671.48, 141.23, 21), 15, "#FFFFFF", "Bold")
    set_hidden(nodes, root, QUIZ_MOBILE_HIDDEN)
    return back, glyph


PROGRESS_MOBILE_BOXES = {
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
    "weak topic 1": (16, 388, 358, 100),
    "weak title 1": (34, 402, 251.92, 22.5),
    "weak source 1": (34, 424.5, 251.92, 19.5),
    "weak bar 1": (34, 452, 251.92, 14),
    "weak bar fill 1": (34, 452, 125.96, 14),
    "weak score 1": (301.92, 424, 54.08, 28),
    "progress section 2": (16, 508, 146.06, 30),
    "progress tag 2": (302.88, 509, 71.13, 28),
    "strong topic 0": (16, 560, 358, 100),
    "strong title 0": (34, 574, 252.02, 22.5),
    "strong source 0": (34, 596.5, 252.02, 19.5),
    "strong bar 0": (34, 624, 252.02, 14),
    "strong bar fill 0": (34, 624, 226.82, 14),
    "strong score 0": (302.02, 596, 53.98, 28),
    "strong topic 1": (16, 672, 358, 100),
    "strong title 1": (34, 686, 252.28, 22.5),
    "strong source 1": (34, 708.5, 252.28, 19.5),
    "strong bar 1": (34, 736, 252.28, 14),
    "strong bar fill 1": (34, 736, 201.82, 14),
    "strong score 1": (302.28, 708, 53.72, 28),
}
PROGRESS_MOBILE_HIDDEN = ("train weak", "train weak label")


def repair_progress_mobile(document):
    nodes = document["nodes"]
    root = frame(nodes, "progress-mobile")
    shift_mobile_content(document, "progress-mobile", "progress heading")

    ensure_rect(document, root, "progress overview", PROGRESS_MOBILE_BOXES["progress overview"], "#F2E8DE", 26)
    for name, color in (
        ("weak bar 0", "#F2E8DE"), ("weak bar fill 0", "#EE6A60"),
        ("weak bar 1", "#F2E8DE"), ("weak bar fill 1", "#EE6A60"),
        ("strong bar 0", "#F2E8DE"), ("strong bar fill 0", "#2F9C8E"),
        ("strong bar 1", "#F2E8DE"), ("strong bar fill 1", "#2F9C8E"),
    ):
        ensure_rect(document, root, name, PROGRESS_MOBILE_BOXES[name], color, 99)

    for name, box in PROGRESS_MOBILE_BOXES.items():
        node = first_named(nodes, root["id"], name)
        set_box(node, *box)
    overview = named(nodes, root["id"], "progress overview")
    place_before(document, root, overview, named(nodes, root["id"], "progress donut"))
    for name, color in (
        ("progress overview", "#F2E8DE"),
        ("progress donut", "#2F9C8E"),
        ("progress donut inner", "#FCF7F2"),
        ("progress tag 1", "#F6D3CE"),
        ("progress tag 2", "#D5EEE8"),
        *((f"weak topic {index}", "#FFFFFF") for index in range(2)),
        *((f"strong topic {index}", "#FFFFFF") for index in range(2)),
        ("weak score 0", "#F6D3CE"), ("weak score 1", "#F6D3CE"),
        ("strong score 0", "#D5EEE8"), ("strong score 1", "#D5EEE8"),
    ):
        first_named(nodes, root["id"], name)["fills"] = [paint(color)]
    for name in ("progress overview",):
        first_named(nodes, root["id"], name)["corners"] = {"radii": [26] * 4, "smoothing": 0.0}
    for name in ("progress tag 1", "progress tag 2", "weak score 0", "weak score 1", "strong score 0", "strong score 1"):
        first_named(nodes, root["id"], name)["corners"] = {"radii": [99] * 4, "smoothing": 0.0}
    for name in ("weak topic 0", "weak topic 1", "strong topic 0", "strong topic 1"):
        first_named(nodes, root["id"], name)["corners"] = {"radii": [18] * 4, "smoothing": 0.0}

    set_text_node(document, root, "progress heading", PROGRESS_MOBILE_BOXES["progress heading"], 25, "#43342F", "Bold")
    set_text_node(document, root, "progress percent", PROGRESS_MOBILE_BOXES["progress percent"], 19, "#43342F", "Bold")
    set_text_node(document, root, "progress summary", PROGRESS_MOBILE_BOXES["progress summary"], 20, "#43342F", "Bold")
    set_text_node(document, root, "progress sub", PROGRESS_MOBILE_BOXES["progress sub"], 15, "#74645D", "Medium")
    for name in ("progress section 1", "progress section 2"):
        set_text_node(document, root, name, PROGRESS_MOBILE_BOXES[name], 20, "#43342F", "Bold")
    for name in ("weak title 0", "weak title 1", "strong title 0", "strong title 1"):
        set_text_node(document, root, name, PROGRESS_MOBILE_BOXES[name], 15, "#43342F", "Bold")
    for name in ("weak source 0", "weak source 1", "strong source 0", "strong source 1"):
        set_text_node(document, root, name, PROGRESS_MOBILE_BOXES[name], 13, "#74645D", "Medium")
    for index, (box, color) in enumerate((((301.77, 315, 54.23, 21), "#9E2F29"), ((301.92, 427, 54.08, 21), "#9E2F29"))):
        set_text_node(document, root, f"weak score {index} label", box, 13, color, "Bold")
    for index, (box, color) in enumerate((((302.02, 599, 53.98, 21), "#1F6F64"), ((302.28, 711, 53.72, 21), "#1F6F64"))):
        set_text_node(document, root, f"strong score {index} label", box, 13, color, "Bold")
    for name, color in (("progress tag 1 label", "#9E2F29"), ("progress tag 2 label", "#1F6F64")):
        node = first_named(nodes, root["id"], name)
        node["fills"] = [paint(color)]
    set_hidden(nodes, root, PROGRESS_MOBILE_HIDDEN)


PROFILE_MOBILE_BOXES = {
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
    "profile stat 1": (16, 517.25, 358, 90.5),
    "profile stat 2": (16, 619.75, 358, 90.5),
    "profile stat value 0": (32, 430.75, 326, 39),
    "profile stat value 1": (32, 533.25, 326, 39),
    "profile stat value 2": (32, 635.75, 326, 39),
    "profile stat label 0": (32, 470.25, 326, 19.5),
    "profile stat label 1": (32, 572.75, 326, 19.5),
    "profile stat label 2": (32, 675.25, 326, 19.5),
    "profile form": (16, 728.25, 358, 334.31),
}
PROFILE_MOBILE_HIDDEN = (
    "profile google", "profile google label", "profile form title", "profile name label",
    "profile name input", "profile email label", "profile email input", "profile save",
    "profile save label", "profile prefs", "profile prefs title", "pref label 0",
    "pref switch 0", "pref label 1", "pref switch 1", "pref label 2", "pref switch 2",
)


def repair_profile_mobile(document):
    nodes = document["nodes"]
    root = frame(nodes, "profile-mobile")
    shift_mobile_content(document, "profile-mobile", "profile heading")

    for name, box in PROFILE_MOBILE_BOXES.items():
        set_box(named(nodes, root["id"], name), *box)
    for name, color in (
        ("profile card", "#FFFFFF"),
        ("profile avatar", "#F2A540"),
        ("profile logout", "#FCF7F2"),
        *((f"profile stat {index}", "#F2E8DE") for index in range(3)),
        ("profile form", "#FFFFFF"),
    ):
        named(nodes, root["id"], name)["fills"] = [paint(color)]
    for name in ("profile card", "profile form"):
        named(nodes, root["id"], name)["corners"] = {"radii": [22] * 4, "smoothing": 0.0}
    named(nodes, root["id"], "profile logout")["corners"] = {"radii": [99] * 4, "smoothing": 0.0}
    for index in range(3):
        named(nodes, root["id"], f"profile stat {index}")["corners"] = {"radii": [18] * 4, "smoothing": 0.0}

    set_text_node(document, root, "profile heading", PROFILE_MOBILE_BOXES["profile heading"], 25, "#43342F", "Bold")
    set_text_node(
        document, root, "profile sub", PROFILE_MOBILE_BOXES["profile sub"], 15, "#74645D", "Medium",
        "Kelola akun dan preferensi belajarmu.",
    )
    set_text_node(document, root, "profile avatar initial", PROFILE_MOBILE_BOXES["profile avatar initial"], 38, "#FFFFFF", "Bold")
    set_text_node(document, root, "profile name", PROFILE_MOBILE_BOXES["profile name"], 22.5, "#43342F", "Bold")
    set_text_node(document, root, "profile email", PROFILE_MOBILE_BOXES["profile email"], 15, "#74645D", "Medium")
    set_text_node(document, root, "profile logout label", PROFILE_MOBILE_BOXES["profile logout label"], 15, "#43342F", "Bold")
    for index in range(3):
        set_text_node(document, root, f"profile stat value {index}", PROFILE_MOBILE_BOXES[f"profile stat value {index}"], 26, "#43342F", "Bold")
        set_text_node(document, root, f"profile stat label {index}", PROFILE_MOBILE_BOXES[f"profile stat label {index}"], 13, "#74645D", "Medium")
    set_hidden(nodes, root, PROFILE_MOBILE_HIDDEN)


def raise_native_back_layers(document):
    """Keep the native back affordances above the full-width content background."""
    nodes = document["nodes"]
    for frame_name, back_name in (
        ("flash-mobile", "flash back"),
        ("summary-mobile", "summary back"),
        ("quiz-mobile", "quiz back"),
    ):
        root = frame(nodes, frame_name)
        background = named(nodes, root["id"], "mobile content")
        back = named(nodes, root["id"], back_name)
        glyph = named(nodes, root["id"], "Icon/back glyph")
        place_after(document, root, back, background)
        place_after(document, root, glyph, back)


def hide_stale_mobile_chrome(document):
    nodes = document["nodes"]
    for frame_name in ("upload-mobile", "chat-toggle-mobile", "chat-typed-mobile", "chat-reply-mobile"):
        root = frame(nodes, frame_name)
        for name in ("mobile logo word", "logo mark C1"):
            stale = first_named(nodes, root["id"], name)
            if stale is not None:
                stale["visible"] = False


def main():
    document = load()
    repair_google(document)
    repair_chat(document)
    repair_upload(document)
    repair_auth(document)
    repair_landing(document)
    repair_home_mobile(document)
    repair_flash_mobile(document)
    repair_flash_desktop(document)
    repair_mobile_shell(document)
    repair_summary_mobile(document)
    repair_quiz_mobile(document)
    repair_progress_mobile(document)
    repair_profile_mobile(document)
    raise_native_back_layers(document)
    hide_stale_mobile_chrome(document)
    save(document)
    print("repaired", DOC)


if __name__ == "__main__":
    main()
