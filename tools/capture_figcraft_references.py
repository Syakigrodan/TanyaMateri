"""Generate HTML reference PNGs for FigCraft states that need a JS-driven DOM state."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "index.html").as_uri()
OUT = ROOT / "screenshots" / "figcraft-reference"
OUT.mkdir(parents=True, exist_ok=True)
for stale in OUT.glob("*.png"):
    stale.unlink()

SESSION = {"name": "Dewi", "email": "dewi@example.com"}
errors = []


def watch(page):
    def on_console(message):
        if message.type != "error":
            return
        if message.text.startswith("Failed to load resource") and "net::ERR_" in message.text:
            return
        errors.append(f"console.error: {message.text}")

    page.on("console", on_console)
    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))


def new_page(browser):
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    watch(page)
    page.goto(URL, wait_until="domcontentloaded")
    page.evaluate(
        "session => localStorage.setItem('tm_session', JSON.stringify(session))",
        SESSION,
    )
    page.reload(wait_until="domcontentloaded")
    return page


def shot(page, selector, name):
    page.wait_for_timeout(150)
    page.locator(selector).first.screenshot(path=str(OUT / name))
    print(name)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--allow-file-access-from-files"])
    page = new_page(browser)

    page.evaluate("() => go('landing')")
    shot(page, "#landing .feat", "component-strip-desktop.png")

    page.evaluate("() => go('upload')")
    page.evaluate(
        """() => {
          const f = document.querySelector('#upF');
          const l = document.querySelector('#upL');
          if (f) f.style.display = 'none';
          if (l) l.classList.add('on');
          const n = document.querySelector('#upN');
          if (n) n.textContent = 'Basis Data: Normalisasi';
        }"""
    )
    shot(page, "#upload", "upload-loading-desktop.png")

    page.evaluate("() => go('flash')")
    page.evaluate("() => { showCard(0); document.querySelector('#fc').click(); }")
    shot(page, "#flash", "flash-back-desktop.png")

    page.evaluate("() => go('quiz')")
    page.evaluate("() => { startQuiz(); document.querySelector('#ops button').click(); document.querySelector('#chk').click(); }")
    shot(page, "section#quiz", "quiz-explain-desktop.png")

    page.evaluate("() => go('home')")
    page.evaluate("() => document.querySelector('aside#chat').classList.add('open')")
    shot(page, "aside#chat", "chat-overlay-desktop.png")

    page.evaluate("() => { const i = document.querySelector('#ci'); if (i) i.value = 'Apa bedanya 2NF dan 3NF?'; }")
    shot(page, "aside#chat", "chat-typed-desktop.png")

    page.evaluate("() => { const i = document.querySelector('#ci'); if (i) i.value = ''; }")
    shot(page, "aside#chat", "chat-reply-desktop.png")

    browser.close()

if errors:
    for error in errors:
        print(error, file=sys.stderr)
    raise SystemExit(1)

print("OK 7")
