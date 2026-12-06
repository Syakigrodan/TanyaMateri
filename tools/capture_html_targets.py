"""Capture HTML screenshots for the FigCraft visual-parity audit."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "index.html").as_uri()
OUT = ROOT / "screenshots" / "parity-targets"
OUT.mkdir(parents=True, exist_ok=True)
SESSION = {"name": "Dewi", "email": "dewi@example.com"}


def prepare(page):
    page.goto(URL, wait_until="domcontentloaded")
    page.evaluate("session => localStorage.setItem('tm_session', JSON.stringify(session))", SESSION)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(200)


def shot(page, selector, name):
    page.wait_for_timeout(400)
    page.locator(selector).first.screenshot(path=str(OUT / name))
    print(name)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--allow-file-access-from-files"])

    desktop = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    prepare(desktop)
    for screen, name in (("login", "login-desktop.png"), ("register", "register-desktop.png"), ("upload", "upload-desktop.png")):
        desktop.evaluate(f"() => go('{screen}')")
        shot(desktop, f"section#{screen}", name)
    desktop.evaluate("() => go('home')")
    desktop.evaluate("() => document.querySelector('aside#chat').classList.add('open')")
    shot(desktop, "aside#chat", "chat-overlay-desktop.png")
    desktop.evaluate("() => { document.querySelector('#ci').value = 'Apa bedanya 2NF dan 3NF?'; }")
    shot(desktop, "aside#chat", "chat-typed-desktop.png")

    mobile = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    prepare(mobile)
    for screen, name in (("login", "login-mobile.png"), ("register", "register-mobile.png"), ("upload", "upload-mobile.png")):
        mobile.evaluate(f"() => go('{screen}')")
        shot(mobile, f"section#{screen}", name)
    mobile.evaluate("() => go('home')")
    mobile.evaluate("() => document.querySelector('aside#chat').classList.add('open')")
    shot(mobile, "aside#chat", "chat-toggle-mobile.png")
    mobile.evaluate("() => { document.querySelector('#ci').value = 'Apa bedanya 2NF dan 3NF?'; }")
    shot(mobile, "aside#chat", "chat-typed-mobile.png")

    browser.close()

print("OK")
