"""Ambil seluruh layar dan state penting prototipe TanyaMateri (desktop + mobile)."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "screenshots-lengkap"
URL = (ROOT / "index.html").as_uri()
SESSION = {"name": "Dewi", "email": "dewi@example.com"}
VIEWPORTS = {"desktop": (1280, 800), "mobile": (390, 844)}
JAWABAN_BENAR = [0, 1, 2, 1, 1]

manifest = []


def shot(page, label, nama, keterangan):
    path = OUT / label / nama
    page.screenshot(path=str(path), full_page=True)
    manifest.append({"file": f"{label}/{nama}", "keterangan": keterangan})
    print("  ->", path.relative_to(ROOT))


def buka_halaman(browser, label, dengan_sesi):
    lebar, tinggi = VIEWPORTS[label]
    page = browser.new_page(
        viewport={"width": lebar, "height": tinggi}, device_scale_factor=1
    )
    page.goto(URL, wait_until="domcontentloaded")
    if dengan_sesi:
        page.evaluate(
            "s => localStorage.setItem('tm_session', JSON.stringify(s))", SESSION
        )
        page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(200)
    return page


def buka_layar(page, id_layar):
    page.evaluate("(id) => go(id)", id_layar)
    page.wait_for_timeout(150)
    assert page.locator(f"#{id_layar}.screen.on").count() == 1, id_layar


def buka_chat_mobile(page):
    page.evaluate("document.querySelector('aside#chat').classList.add('open')")
    page.wait_for_timeout(320)


for label in VIEWPORTS:
    (OUT / label).mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True, args=["--allow-file-access-from-files"]
    )

    for label in VIEWPORTS:
        print(f"\n[{label}]")

        pub = buka_halaman(browser, label, dengan_sesi=False)
        buka_layar(pub, "landing")
        shot(pub, label, "01-landing.png", "Halaman landing / beranda publik")

        buka_layar(pub, "login")
        shot(pub, label, "02-login.png", "Form masuk")
        pub.locator("#le").fill("bukan-email")
        pub.locator("#lp").fill("pendek")
        pub.locator("#lf button.cb").click()
        shot(pub, label, "03-login-error.png", "Validasi email dan kata sandi gagal")

        buka_layar(pub, "register")
        shot(pub, label, "04-register.png", "Form daftar akun")
        pub.locator("#rn").fill("A")
        pub.locator("#rf button.cb").click()
        shot(pub, label, "05-register-error.png", "Validasi pendaftaran gagal")
        pub.close()

        page = buka_halaman(browser, label, dengan_sesi=True)

        buka_layar(page, "home")
        shot(page, label, "06-home.png", "Beranda setelah masuk")

        page.locator("#q").fill("statistika")
        shot(page, label, "07-home-cari.png", "Beranda dengan hasil pencarian")
        page.locator("#q").fill("tidak-ada")
        shot(page, label, "08-home-kosong.png", "Beranda saat tidak ada materi cocok")

        buka_layar(page, "upload")
        shot(page, label, "09-upload.png", "Form unggah materi")

        page.locator("#fi").set_input_files(
            {"name": "materi.pdf", "mimeType": "application/pdf", "buffer": b"contoh"}
        )
        shot(page, label, "10-upload-file.png", "File dipilih, nama materi terisi otomatis")

        buka_layar(page, "upload")
        page.locator("#go").click()
        shot(page, label, "11-upload-error.png", "Error saat belum ada file atau catatan")

        buka_layar(page, "upload")
        page.locator("#utx").fill("Catatan kuliah tentang penjadwalan proses.")
        page.locator("#unm").fill("Sistem Operasi: Penjadwalan")
        page.locator("#go").click()
        page.wait_for_timeout(900)
        shot(page, label, "12-upload-proses.png", "Tahap memproses materi")

        buka_layar(page, "summary")
        shot(page, label, "13-ringkasan.png", "Halaman ringkasan materi")

        buka_layar(page, "flash")
        shot(page, label, "14-flashcard-depan.png", "Flashcard sisi istilah")
        page.locator("#fc").click()
        shot(page, label, "15-flashcard-belakang.png", "Flashcard sisi artinya")

        buka_layar(page, "quiz")
        shot(page, label, "16-kuis-soal.png", "Soal kuis belum dijawab")
        page.locator("#ops button").nth(0).click()
        shot(page, label, "17-kuis-pilihan.png", "Jawaban dipilih, belum dicek")
        page.locator("#chk").click()
        shot(page, label, "18-kuis-benar.png", "Penjelasan untuk jawaban benar")

        buka_layar(page, "quiz")
        page.locator("#ops button").nth(1).click()
        page.locator("#chk").click()
        shot(page, label, "19-kuis-salah.png", "Penjelasan dan perumpamaan untuk jawaban salah")

        buka_layar(page, "quiz")
        for indeks in JAWABAN_BENAR:
            page.locator("#ops button").nth(indeks).click()
            page.locator("#chk").click()
            page.locator("#nxt").click()
        shot(page, label, "20-kuis-hasil.png", "Hasil akhir kuis")

        buka_layar(page, "progress")
        shot(page, label, "21-progres.png", "Halaman progres belajar")

        buka_layar(page, "profile")
        shot(page, label, "22-profil.png", "Halaman profil dan preferensi")

        buka_layar(page, "home")
        page.evaluate("document.querySelector('#msgs').scrollTop = 99999")
        if label == "mobile":
            buka_chat_mobile(page)
        shot(page, label, "23-chat.png", "Panel tutor / chat")

        page.locator("#ci").fill("Apa itu 2NF?")
        page.locator("#cf .snd").click()
        page.wait_for_timeout(800)
        shot(page, label, "24-chat-balasan.png", "Percakapan dengan tutor setelah bertanya")
        page.close()

    browser.close()

(OUT / "daftar-gambar.json").write_text(
    json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
)
print(f"\nSelesai: {len(manifest)} screenshot di {OUT}")
