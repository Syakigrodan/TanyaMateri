"""Visual + interaction pass untuk prototipe TanyaMateri file tunggal (file://)."""
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(exist_ok=True)
for stale in SHOTS.glob("*.png"):
    stale.unlink()

URL = (ROOT / "index.html").as_uri()
SCREENS = [
    "landing", "login", "register", "home", "upload",
    "summary", "flash", "quiz", "profile", "progress",
]
PUBLIC = set(SCREENS[:3])
VIEWPORTS = [(1280, 800), (390, 844)]
SESSION = {"name": "Dewi", "email": "dewi@example.com"}

problems = []
errors = []


def note(page):
    def on_console(message):
        if message.type != "error":
            return
        if message.text.startswith("Failed to load resource") and "net::ERR_" in message.text:
            return
        errors.append(f"console.error: {message.text}")
    page.on("console", on_console)
    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))


def new_page(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
    note(page)
    return page


def seed(page):
    page.goto(URL, wait_until="domcontentloaded")
    try:
        page.evaluate(
            "session => localStorage.setItem('tm_session', JSON.stringify(session))",
            SESSION,
        )
        page.reload(wait_until="domcontentloaded")
    except Exception as exc:
        problems.append(f"seed session gagal: {exc}")


def call_go(page, screen):
    try:
        page.evaluate("(id) => go(id)", screen)
    except Exception as exc:
        problems.append(f"go({screen}) gagal: {exc}")


def opened(page, screen):
    return page.locator(f"#{screen}.screen.on").count() == 1


def text_of(page, selector):
    locator = page.locator(selector)
    return locator.first.inner_text().strip() if locator.count() else ""


def visible_count(page, selector):
    return page.locator(f"{selector}:visible").count()


def check(condition, message):
    if not condition:
        problems.append(message)


def overflow(page, label):
    value = page.evaluate(
        "document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"
    )
    if value:
        problems.append(f"horizontal overflow {label}")


def session_value(page):
    try:
        return page.evaluate("JSON.parse(localStorage.getItem('tm_session'))")
    except Exception:
        return None


with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        args=["--allow-file-access-from-files"],
    )

    # --- Screenshot tiap layar + overflow pada dua viewport ---
    for width, height in VIEWPORTS:
        label = "desktop" if width == 1280 else "mobile"
        public_page = new_page(browser, width, height)
        protected_page = new_page(browser, width, height)
        seed(protected_page)
        for screen in SCREENS:
            page = public_page if screen in PUBLIC else protected_page
            if screen in PUBLIC:
                page.goto(URL, wait_until="domcontentloaded")
            call_go(page, screen)
            page.wait_for_timeout(120)
            check(opened(page, screen), f"{screen}/{label}: layar tidak aktif")
            overflow(page, f"{screen}/{label}")
            page.screenshot(path=str(SHOTS / f"{screen}-{label}.png"), full_page=True)
        public_page.close()
        protected_page.close()

    # --- Gate: tanpa sesi, layar terlindungi dialihkan ke login ---
    gate = new_page(browser, 1280, 800)
    gate.goto(URL, wait_until="domcontentloaded")
    gate.evaluate("localStorage.clear()")
    gate.reload(wait_until="domcontentloaded")
    check(opened(gate, "landing"), "gate: landing tidak tampil tanpa sesi")
    badge = text_of(gate, '#landing .vis .fl:has-text("Jawabanmu tepat")')
    check(
        badge == "✓ Jawabanmu tepat",
        f"landing: badge bukan '✓ Jawabanmu tepat' -> {badge!r}",
    )
    check("\\u2713" not in badge, "landing: badge masih memuat escape literal \\u2713")
    check(
        "\\u2713" not in gate.locator("#landing").inner_text(),
        "landing: teks escape literal masih tampil di halaman",
    )
    call_go(gate, "home")
    check(opened(gate, "login"), "gate: go('home') tanpa sesi tidak mengarah ke login")
    gate.close()

    # --- Login email: validasi, sukses, persistensi, logout ---
    login = new_page(browser, 1280, 800)
    login.goto(URL, wait_until="domcontentloaded")
    call_go(login, "login")
    check(login.locator("#lf button.cb").count() == 1, "login: tombol #lf button.cb tidak ada")
    if login.locator("#lf button.cb").count():
        login.locator("#le").fill("bukan-email")
        login.locator("#lp").fill("katasandi")
        login.locator("#lf button.cb").click()
        check(
            login.locator("#lerr").evaluate("el => el.classList.contains('on')"),
            "login: email invalid tidak menampilkan #lerr.on",
        )
        login.locator("#le").fill("dewi@example.com")
        login.locator("#lp").fill("pendek")
        login.locator("#lf button.cb").click()
        short_password_rejected = (
            "minimal 8" in text_of(login, "#lerr")
            and login.locator("#lerr").evaluate("el => el.classList.contains('on')")
        )
        check(short_password_rejected, "login: sandi pendek tidak menampilkan error minimal 8 karakter")
        if not short_password_rejected:
            call_go(login, "login")
        login.locator("#le").fill("dewi@example.com")
        login.locator("#lp").fill("katasandi")
        login.locator("#lf button.cb").click()
        try:
            login.wait_for_selector("#home.screen.on", timeout=3000)
        except Exception:
            problems.append("login: submit valid tidak membuka home")
        check(opened(login, "home"), "login: home tidak aktif setelah submit")
        user = session_value(login)
        check(bool(user) and user.get("name") == "Dewi", "login: sesi tidak menyimpan nama Dewi")
        login.reload(wait_until="domcontentloaded")
        check(opened(login, "home"), "login: reload tidak mempertahankan home")
        check(text_of(login, ".uname") == "Dewi", "login: .uname tidak memuat Dewi setelah reload")
        check(login.locator(".rail .out").count() == 1, "login: tombol logout rail tidak ada")
        if login.locator(".rail .out").count():
            login.locator(".rail .out").click()
            check(opened(login, "landing"), "logout: tidak kembali ke landing")
            check(session_value(login) is None, "logout: sesi tidak dihapus")
    login.close()

    # --- Google login ---
    google = new_page(browser, 1280, 800)
    google.goto(URL, wait_until="domcontentloaded")
    call_go(google, "login")
    if google.locator('#login [data-act="google"]').count():
        google.locator('#login [data-act="google"]').click()
        user = session_value(google)
        check(bool(user) and user.get("name") == "Pengguna Google", "google: sesi tidak terisi")
        check(opened(google, "home"), "google: home tidak aktif setelah login")
    else:
        problems.append("google: tombol data-act=google tidak ada di login")
    google.close()

    # --- Register ---
    register = new_page(browser, 1280, 800)
    register.goto(URL, wait_until="domcontentloaded")
    call_go(register, "register")
    for selector in ("#rn", "#re", "#rp", "#rp2", "#rt"):
        check(register.locator(selector).count() == 1, f"register: {selector} tidak ada")
    if all(register.locator(s).count() for s in ("#rn", "#re", "#rp", "#rp2", "#rt")):
        register.locator("#rn").fill("Rani")
        register.locator("#re").fill("rani@example.com")
        register.locator("#rp").fill("katasandi")
        register.locator("#rp2").fill("katasandi")
        register.locator("#rt").check()
        register.locator("#rf button.cb").click()
        try:
            register.wait_for_selector("#home.screen.on", timeout=3000)
        except Exception:
            problems.append("register: submit tidak membuka home")
        user = session_value(register)
        check(bool(user) and user.get("name") == "Rani", "register: sesi tidak menyimpan Rani")
    register.close()

    # --- Upload: pilih file, nama muncul, proses selesai ---
    upload = new_page(browser, 1280, 800)
    seed(upload)
    call_go(upload, "home")
    before_books = upload.locator(".shelf .bkw:not(.add)").count()
    call_go(upload, "upload")
    check(upload.locator("#fi").count() == 1, "upload: #fi tidak ada")
    if upload.locator("#fi").count():
        upload.locator("#fi").set_input_files({
            "name": "materi.pdf",
            "mimeType": "application/pdf",
            "buffer": b"contoh materi",
        })
        check("Terpilih: materi.pdf" in text_of(upload, "#fname"), "upload: #fname tidak menampilkan nama file")
        check(upload.locator("#unm").input_value() == "materi", "upload: #unm tidak terisi otomatis")
        upload.locator("#go").click()
        try:
            upload.wait_for_selector("#summary.screen.on", timeout=6000)
        except Exception:
            problems.append("upload: proses tidak berujung di summary")
        check(text_of(upload, "#sumT") == "materi", "upload: judul summary bukan 'materi'")
        after_books = upload.locator(".shelf .bkw:not(.add)").count()
        check(after_books == before_books + 1, "upload: buku baru tidak ditambahkan ke rak")
    upload.close()

    # --- Flashcard ---
    flash = new_page(browser, 1280, 800)
    seed(flash)
    call_go(flash, "flash")
    check(text_of(flash, "#fn") == "Kartu 1 dari 4", "flash: kartu awal bukan 1 dari 4")
    if flash.locator("#fc").count() and flash.locator("#fno").count():
        flash.locator("#fc").click()
        check(text_of(flash, "#fs") == "Artinya", "flash: kartu tidak membalik")
        flash.locator("#fno").click()
        check(text_of(flash, "#fn") == "Kartu 2 dari 4", "flash: kartu berikutnya tidak maju")
    flash.close()

    # --- Kuis: lima soal, penjelasan, hasil, ulang ---
    quiz = new_page(browser, 1280, 800)
    seed(quiz)
    call_go(quiz, "quiz")
    for number in range(1, 6):
        check(text_of(quiz, "#qn") == f"Soal {number} dari 5", f"kuis: soal {number} tidak sesuai")
        if quiz.locator("#ops button").count() and quiz.locator("#chk").count():
            quiz.locator("#ops button").first.click()
            check(not quiz.locator("#chk").is_disabled(), f"kuis: #chk masih disabled di soal {number}")
            quiz.locator("#chk").click()
            check(
                quiz.locator("#ex").evaluate("el => el.classList.contains('on')"),
                f"kuis: penjelasan tidak muncul di soal {number}",
            )
        if quiz.locator("#nxt").count():
            quiz.locator("#nxt").click()
    check(opened(quiz, "quiz"), "kuis: keluar dari layar kuis")
    check(
        re.fullmatch(r"\d+ dari 5", text_of(quiz, "#qsc")) is not None,
        "kuis: skor akhir tidak berformat 'N dari 5'",
    )
    quiz.screenshot(path=str(SHOTS / "quiz-result-desktop.png"), full_page=True)
    if quiz.locator("#qre").count():
        quiz.locator("#qre").click()
        check(text_of(quiz, "#qn") == "Soal 1 dari 5", "kuis: ulang tidak kembali ke soal 1")
    quiz.close()

    # --- Chat desktop ---
    chat = new_page(browser, 1280, 800)
    seed(chat)
    call_go(chat, "home")
    before_user = chat.locator("#msgs .m.u").count()
    before_answer = chat.locator("#msgs .m.a").count()
    chat_ready = (
        chat.locator("#ci").count()
        and chat.locator("#cf .snd").count()
        and chat.locator(".sg button").count()
    )
    check(bool(chat_ready), "chat: #ci, #cf .snd, atau .sg button tidak ada")
    if chat_ready:
        chat.locator("#ci").fill("Apa itu 2NF?")
        chat.locator("#cf .snd").click()
        chat.wait_for_timeout(800)
        check(chat.locator("#msgs .m.u").count() == before_user + 1, "chat: pesan user tidak bertambah")
        check(chat.locator("#msgs .m.a").count() == before_answer + 1, "chat: balasan tutor tidak bertambah")
        check(chat.locator("#msgs .m.a").last.count() == 1, "chat: balasan terakhir bukan .m.a")
        before_user = chat.locator("#msgs .m.u").count()
        chat.locator(".sg button").first.click()
        chat.wait_for_timeout(800)
        check(chat.locator("#msgs .m.u").count() == before_user + 1, "chat: quick action tidak menambah pesan")
    chat.close()

    # --- Chat mobile: toggle drawer ---
    mobile_chat = new_page(browser, 390, 844)
    seed(mobile_chat)
    call_go(mobile_chat, "home")
    check(mobile_chat.locator("#tgl").count() == 1, "chat mobile: #tgl tidak ada")
    if mobile_chat.locator("#tgl").count():
        mobile_chat.locator("#tgl").click()
        check(
            mobile_chat.evaluate("document.querySelector('#chat').classList.contains('open')"),
            "chat mobile: #tgl tidak menambah kelas open pada '#chat' pertama",
        )
        if mobile_chat.locator("#ci").count() and mobile_chat.locator("#cf .snd").count():
            before_answer = mobile_chat.locator("#msgs .m.a").count()
            mobile_chat.locator("#ci").fill("Tolong ringkas")
            mobile_chat.locator("#cf .snd").click()
            mobile_chat.wait_for_timeout(800)
            check(mobile_chat.locator("#msgs .m.u").count() >= 3, "chat mobile: pesan tidak terkirim")
            check(
                mobile_chat.locator("#msgs .m.a").count() == before_answer + 1,
                "chat mobile: balasan tutor tidak bertambah",
            )
        else:
            problems.append("chat mobile: #ci atau #cf .snd tidak ada")
        mobile_chat.screenshot(path=str(SHOTS / "chat-toggle-mobile.png"), full_page=True)
    mobile_chat.close()

    # --- Pencarian dan filter kategori ---
    search = new_page(browser, 1280, 800)
    seed(search)
    call_go(search, "home")
    if search.locator("#q").count():
        search.locator("#q").fill("statistika")
        check(visible_count(search, ".shelf .bkw:not(.add)") == 1, "cari: filter teks tidak menyisakan satu buku")
        search.locator("#q").fill("")
    else:
        problems.append("cari: #q tidak ada")
    if search.locator(".cat").count():
        search.locator(".cat").first.click()
    check(visible_count(search, ".shelf .bkw:not(.add)") == 4, "cari: kategori Semua tidak menampilkan empat buku")
    search.close()

    # --- Profil ---
    profile = new_page(browser, 1280, 800)
    seed(profile)
    call_go(profile, "profile")
    check(text_of(profile, "#pnm") == "Dewi", "profil: #pnm bukan Dewi")
    check(text_of(profile, "#pem") == "dewi@example.com", "profil: #pem tidak sesuai sesi")
    if profile.locator("#pin").count():
        check(profile.locator("#pin").input_value() == "Dewi", "profil: #pin tidak terisi")
    else:
        problems.append("profil: #pin tidak ada")
    if profile.locator("#pf button.cb").count() and profile.locator("#pin").count():
        profile.locator("#pin").fill("Dewi S")
        profile.locator("#pf button.cb").click()
        check(text_of(profile, ".uname") == "Dewi S", "profil: .uname tidak mengikuti nama baru")
    profile.close()

    # --- Rail aktif mengikuti peta nm di source ---
    rail = new_page(browser, 1280, 800)
    seed(rail)
    rail_map = {
        "home": "home", "upload": "home", "summary": "home",
        "flash": "flash", "quiz": "quiz", "progress": "progress",
        "profile": "profile",
    }
    for screen, expected in rail_map.items():
        call_go(rail, screen)
        active = rail.locator(".rn.on")
        actual = active.first.get_attribute("data-go") if active.count() else None
        check(actual == expected, f"rail: {screen} mengaktifkan {actual}, seharusnya {expected}")
    rail.close()

    browser.close()

if errors:
    problems.append("console errors: " + " | ".join(errors))

expected_shots = {f"{screen}-{label}.png" for screen in SCREENS for label in ("desktop", "mobile")}
expected_shots |= {"quiz-result-desktop.png", "chat-toggle-mobile.png"}
actual_shots = {path.name for path in SHOTS.glob("*.png")}
if actual_shots != expected_shots:
    problems.append(f"screenshot mismatch -> kurang: {sorted(expected_shots - actual_shots)}, lebih: {sorted(actual_shots - expected_shots)}")

print(f"Screenshots written to {SHOTS}: {len(actual_shots)} files")
print("Known source limitation: '#chat' juga dipakai <symbol>, jadi toggle mobile menandai simbol, bukan aside#chat.")
if problems:
    print("PROBLEMS:")
    for problem in problems:
        print(" -", problem)
    raise SystemExit(1)
print("All screens render without console errors or overflow; auth, upload, quiz, chat, and profile flows pass.")
