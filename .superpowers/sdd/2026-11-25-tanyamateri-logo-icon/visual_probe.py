from collections import Counter
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
URL = (ROOT / "index.html").as_uri()
OUT = Path(__file__).resolve().parent / "probe"
OUT.mkdir(exist_ok=True)

TARGETS = [
    ("landing", "#landing .logo .big"),
    ("login", "#login .big"),
    ("register", "#register .big"),
]
COLORS = {
    "purple": (0x79, 0x66, 0xB3),
    "coral": (0xD9, 0x4B, 0x42),
    "coral_shadow": (0xA8, 0x36, 0x2F),
    "white": (0xFF, 0xFF, 0xFF),
}


def near(rgb, target, tol=14):
    return all(abs(a - b) <= tol for a, b in zip(rgb, target))


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--allow-file-access-from-files"])
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
    for screen, selector in TARGETS:
        page.goto(URL, wait_until="domcontentloaded")
        page.evaluate("(s) => go(s)", screen)
        locator = page.locator(selector)
        css = locator.evaluate(
            "el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);"
            " return { w: r.width, h: r.height, bg: s.backgroundColor, shadow: s.boxShadow }; }"
        )
        locator.screenshot(path=str(OUT / f"{screen}.png"))
        print(f"{screen}: {css}")
        assert css["bg"] in ("rgba(0, 0, 0, 0)", "transparent"), css
        assert css["shadow"] == "none", css
    browser.close()

for screen, _ in TARGETS:
    image = Image.open(OUT / f"{screen}.png").convert("RGBA")
    pixels = [px[:3] for px in image.get_flattened_data() if px[3] > 0]
    counts = Counter(pixels)
    hits = {
        name: sum(n for rgb, n in counts.items() if near(rgb, target))
        for name, target in COLORS.items()
    }
    print(f"{screen} {image.size}: {hits}")
    missing = [name for name, count in hits.items() if count == 0]
    assert not missing, f"{screen}: warna tidak tampil -> {missing}"

print("Visual probe PASS: mark C1 tampil di header/login/register tanpa tile.")
