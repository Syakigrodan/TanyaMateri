"""Dump measured HTML geometry for the FigCraft visual-parity audit."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "index.html").as_uri()
SESSION = {"name": "Dewi", "email": "dewi@example.com"}

SELECTORS = [
    "aside#chat", "aside#chat .ch", "aside#chat .ctx", "aside#chat .msgs",
    "aside#chat .m.u", "aside#chat .m.a",
    "aside#chat .m:nth-child(1)", "aside#chat .m:nth-child(2)",
    "aside#chat .m:nth-child(3)", "aside#chat .m:nth-child(4)",
    "aside#chat .m .src",
    "aside#chat .sg", "aside#chat .sg button:nth-child(1)", "aside#chat .sg button:nth-child(2)", "aside#chat .ctx span", "aside#chat .ctx b", "aside#chat .ch h3", "aside#chat .ch .dots",
    "aside#chat .cp", "aside#chat .cp .ci",
    "aside#chat #ci", "aside#chat .cp .snd",
    "section#upload", "section#upload .hd", "section#upload .hd h1",
    "section#upload .sub", "section#upload #upF", "section#upload .drop",
    "section#upload .drop .big", "section#upload .drop h3", "section#upload .drop .sub",
    "section#upload .chips", "section#upload .chips span",
    "section#upload .chips span:nth-child(1)", "section#upload .chips span:nth-child(2)",
    "section#upload .chips span:nth-child(3)", "section#upload .chips span:nth-child(4)",
    "section#upload #pick",
    "section#upload label.f:nth-of-type(1)", "section#upload label.f:nth-of-type(2)",
    "section#upload #utx", "section#upload #unm",
    "section#upload #go", "section#upload #upL",
    "section#login .lg", "section#login button.gg", "section#login button.gg svg",
    "section#login .lg .big", "section#register button.gg", "section#register button.gg svg",
]


def box(page, selector):
    locator = page.locator(selector).first
    if locator.count() == 0:
        return None
    rect = locator.bounding_box()
    if rect is None:
        return None
    style = locator.evaluate(
        "el => { const s = getComputedStyle(el); return {fontSize:s.fontSize, lineHeight:s.lineHeight, fontWeight:s.fontWeight, color:s.color, background:s.backgroundColor, radius:s.borderRadius}; }"
    )
    return {
        "x": round(rect["x"], 2),
        "y": round(rect["y"], 2),
        "w": round(rect["width"], 2),
        "h": round(rect["height"], 2),
        **style,
    }


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--allow-file-access-from-files"])
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    page.goto(URL, wait_until="domcontentloaded")
    page.evaluate("session => localStorage.setItem('tm_session', JSON.stringify(session))", SESSION)
    page.reload(wait_until="domcontentloaded")
    page.evaluate("() => go('home')")
    page.evaluate("() => document.querySelector('aside#chat').classList.add('open')")
    page.wait_for_timeout(150)
    result = {}
    for selector in SELECTORS:
        result[selector] = box(page, selector)
    page.evaluate("() => go('upload')")
    page.wait_for_timeout(150)
    for selector in [s for s in SELECTORS if s.startswith("section#upload")]:
        result[selector] = box(page, selector)
    for name in ("login", "register"):
        page.evaluate(f"() => go('{name}')")
        page.wait_for_timeout(150)
        for selector in [s for s in SELECTORS if s.startswith(f"section#{name}")]:
            result[selector] = box(page, selector)
    mobile = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    mobile.goto(URL, wait_until="domcontentloaded")
    mobile.evaluate("session => localStorage.setItem('tm_session', JSON.stringify(session))", SESSION)
    mobile.reload(wait_until="domcontentloaded")
    mobile.evaluate("() => go('home')")
    mobile.evaluate("() => document.querySelector('aside#chat').classList.add('open')")
    mobile.wait_for_timeout(400)
    for selector in ["aside#chat", "aside#chat .ch", "aside#chat .ctx", "aside#chat .msgs", "aside#chat .m:nth-child(1)", "aside#chat .m:nth-child(2)", "aside#chat .m:nth-child(3)", "aside#chat .m:nth-child(4)", "aside#chat .m .src", "aside#chat .sg", "aside#chat .cp", "aside#chat .cp .ci", "aside#chat #ci", "aside#chat .cp .snd"]:
        result["mobile:" + selector] = box(mobile, selector)
    mobile.evaluate("() => go('upload')")
    mobile.wait_for_timeout(150)
    for selector in [s for s in SELECTORS if s.startswith("section#upload")]:
        result["mobile:" + selector] = box(mobile, selector)
    for name in ("login", "register"):
        mobile.evaluate(f"() => go('{name}')")
        mobile.wait_for_timeout(150)
        for selector in [s for s in SELECTORS if s.startswith(f"section#{name}")]:
            result["mobile:" + selector] = box(mobile, selector)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    browser.close()
