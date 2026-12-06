"""Audit overflow horizontal untuk prototipe file tunggal pada dua viewport."""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri()
SCREENS = [
    "landing", "login", "register", "home", "upload",
    "summary", "flash", "quiz", "profile", "progress",
]
PUBLIC = set(SCREENS[:3])
SESSION = {"name": "Dewi", "email": "dewi@example.com"}

issues = []


def note(page):
    page.on("pageerror", lambda exc: issues.append(f"pageerror: {exc}"))


def seed(page):
    page.goto(URL, wait_until="domcontentloaded")
    try:
        page.evaluate(
            "session => localStorage.setItem('tm_session', JSON.stringify(session))",
            SESSION,
        )
        page.reload(wait_until="domcontentloaded")
    except Exception as exc:
        issues.append(f"seed session gagal: {exc}")


def call_go(page, screen):
    try:
        page.evaluate("(id) => go(id)", screen)
    except Exception as exc:
        issues.append(f"go({screen}) gagal: {exc}")


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--allow-file-access-from-files"])
    for width, height in ((1280, 800), (390, 844)):
        label = f"{width}x{height}"
        public_page = browser.new_page(viewport={"width": width, "height": height})
        protected_page = browser.new_page(viewport={"width": width, "height": height})
        note(public_page)
        note(protected_page)
        seed(protected_page)

        public_page.goto(URL, wait_until="domcontentloaded")
        for selector in ("#landing.screen", "#login.screen", "aside#chat"):
            if public_page.locator(selector).count() != 1:
                issues.append(f"{label}: target single-file missing -> {selector}")

        for screen in SCREENS:
            page = public_page if screen in PUBLIC else protected_page
            if screen in PUBLIC:
                page.goto(URL, wait_until="domcontentloaded")
            call_go(page, screen)
            page.wait_for_timeout(100)
            if page.locator(f"#{screen}.screen.on").count() != 1:
                issues.append(f"{screen}/{label}: layar tidak aktif")
                continue
            overflow = page.evaluate(
                "document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"
            )
            if overflow:
                issues.append(f"{screen}/{label}: horizontal overflow")

        public_page.close()
        protected_page.close()
    browser.close()

if issues:
    print("LAYOUT AUDIT FINDINGS:")
    for issue in issues:
        print(" -", issue)
else:
    print("Layout audit clean: tidak ada overflow horizontal pada 1280x800 dan 390x844.")
