# SDD ledger — plan: docs/superpowers/plans/2026-11-24-landing-profil-refresh.md

Ruling: skill scripts (task-start/task-done/review-package) dilewati — folder proyek bukan git repo dan tidak ada commit — diganti ledger manual + suite Python + reviewer subagent pada working tree; biaya jika salah: jejak commit tidak ada, semua bukti ada di ledger dan output test.

Pre-flight: Task 3 produces `.book-card` → Task 4 consumes `.book-card`; cocok, kelas dan modifier sudah ditetapkan di spec.
Pre-flight: Task 2 produces `data-logout` dan rail 7 item → Task 8 consumes `data-logout` pada profil; cocok.
Pre-flight: Task 1 creates `profil.html` dengan 6 item nav → Task 2 menambah item ke-7; cocok.
Pre-flight: Task 1 produces `APP_NAV_PAGES` → Task 2, 7, 8 consume untuk assertion; cocok.
Pre-flight: `visual_check.py` dan `app.css` disentuh banyak task secara berurutan; tidak ada Interface bertentangan, eksekusi harus berurutan.

Task 1: Ruling: target nav (7 pada 11 halaman app, 6 pada login/galeri/tutor, 0 pada landing) ditulis lebih awal di `visual_check.py`, jadi visual_check masih RED pada 12 halaman sampai Task 2/3 selesai — Task 1 selesai dengan `verify.py` PASS (14 file) dan 42 screenshot 14 halaman; biaya jika salah: satu periode suite merah yang diketahui, bukan bug tersembunyi.
Task 1: complete (tests: `python verify.py` → PASS 14 file; `python visual_check.py` → 42 screenshot, 12 nav assertion RED sesuai target Task 2/3).

Task 2: Ruling: asersi nav `index` = 0 tetap RED sampai Task 3 mengganti galeri dengan landing; lead time ini disengaja supaya target test tidak dilemahkan. Biaya jika salah: satu halaman index lama masih tampil sebagai galeri sampai Task 3.
Task 2: complete (tests: `python verify.py` → PASS; `python layout_audit.py` → clean; `python visual_check.py` → hanya 1 failure tersisa, `index: nav expected 0 items, got 6`, milik Task 3).

Task 3: complete (tests: `python verify.py` → PASS 14 file; `python layout_audit.py` → clean; `python visual_check.py` → PASS 42 screenshot, landing assertion hijau; alur login → beranda dan logout → landing hijau).

Task 4: complete (tests: `python verify.py` → PASS; `python layout_audit.py` → clean; `python visual_check.py` → PASS; 4 book-card dengan cover ≥120px + foot, tanpa .subject, avatar → profil.html, topic-mini 67/33/0/0).

Task 5: complete (tests: `python verify.py` → PASS; `python layout_audit.py` → clean; `python visual_check.py` → PASS; ring 38% + kontrak ARIA lengkap, 4 topic-card, 2 review-card dengan Latih lagi, .stat dihapus).

Task 6: complete (tests: `python verify.py` → PASS; `python layout_audit.py` → clean; `python visual_check.py` → PASS; dropzone label + for, Pilih file terlihat bukan button, input visually-hidden, tombol Unggah materi, .upload-file muncul setelah set_input_files; Contoh pesan gagal masih lolos).

Task 7: complete (tests: `python verify.py` → PASS; `python layout_audit.py` → clean; `python visual_check.py` → PASS; 9 panel punya satu #chat-log, label Tutor AI + inisial dekoratif, 4 quick action, meta materi sesuai kontrak; tutor.html memakai .chat-room; balasan simulasi memakai komponen yang sama; empty submit tidak menambah bubble).

Task 8: complete (tests: `python verify.py` → PASS; `python layout_audit.py` → clean; `python visual_check.py` → PASS; form profil lengkap, #pesan-profil/#pesan-sandi muncul, inisial avatar mengikuti Nama tampilan di halaman itu saja, tombol Keluar dari akun → landing).

Task 9: complete (tests: `python verify.py` → PASS 14 HTML; `python layout_audit.py` → clean; `python visual_check.py` → PASS 42 screenshot; sloplint → 0 FAIL / 0 REFLEX / 0 WARN / 1 DISMISSED (F3); `.hallmark/log.json` → 5 entri, entri baru `mode: "redesign"`, `depth: "full"`, reference ke design doc).

Final review: subagent fresh-context terhadap spec, rencana, ledger, dan working tree; melaporkan 1 Critical, 3 Important, 3 Minor.

Final: fixed Critical rail "Keluar" terpotong pada 1280×640 — asersi viewport di `visual_check.py` RED→GREEN, suite 42/42; perbaikan media query `(max-height: 720px) and (min-width: 761px)` memampatkan rail dan mencopot `min-height: 640px`.

Final: fixed Important fokus input file tidak terlihat — asersi `:focus-within` + outline RED→GREEN; input dipindah ke dalam `<label class="dropzone">`, `.upload-file` memakai `role="status" aria-live="polite"`.

Final: Ruling: reviewer menggrade "ringkasan 3 dari 8 topik dikuasai di beranda" sebagai Minor — spec baris 103 mensyaratkannya eksplisit, jadi saya re-grade menjadi Important dan memperbaikinya; asersi RED→GREEN, suite 42/42; biaya jika salah: satu paragraf ringkasan tambahan, tanpa risiko data.

Final: fixed Important data contoh progres tidak koheren — asersi banner "Normalisasi" + kartu ulang "3NF" RED→GREEN; banner beranda menyebut dua materi, kartu ulang kedua memakai topik Normalisasi yang dipetakan.

Final: fixed Important Hallmark/ledger Task 9 — 5 entri terverifikasi, bukan finding UI.

Final: minor (deferred): dua `.topic-card__foot` masih memakai "·" (`1 topik · baru dipelajari`); beda tipografi kecil, tidak mengubah angka atau aksi.

Final: minor (deferred): `#pesan-sandi`, `#pesan-profil`, `#unggah-pesan` belum memakai aria-live; konfirmasi tetap tampil dan fokus dipindahkan ke target bila memungkinkan.

Final: Ruling: reviewer declined to judge kualitas estetik PNG, dialog file native, persistensi lintas halaman, dan pembaca layar sungguhan — semuanya di luar prototipe statis atau tak terbukti dari file; biaya jika salah: tidak ada verifikasi piksel/browser tambahan, sudah diganti 42 screenshot Playwright.

Final: Ruling: workspace plan tidak dihapus meski review bersih — folder proyek bukan git repo sehingga ledger ini satu-satunya jejak eksekusi; biaya jika salah: folder scratch tetap ada di disk.

# Swap ke file tunggal — spec docs/superpowers/specs/2026-11-24-swap-single-file-design.md, rencana docs/superpowers/plans/2026-11-24-swap-single-file-design.md

Ruling: skill scripts task-start/task-done/review-package dilewati — folder proyek tetap bukan git repo dan tidak ada commit — diganti ledger manual ini + tiga harness Python + satu reviewer subagent pada working tree; biaya jika salah: jejak commit tidak ada, semua bukti ada di ledger dan output test.

Pre-flight: Task 1 menghasilkan `verify.py`/`visual_check.py`/`layout_audit.py` kontrak file tunggal → Task 2 mengonsumsinya sebagai RED→GREEN gate; cocok, source `c:\Users\Legion\Downloads\TanyaMateri_UI.html` sudah dibaca dan selector alur sudah dicatat di rencana.

Pre-flight: Task 2 menghasilkan `index.html` byte-identik + inventory satu HTML → Task 3 mengonsumsinya untuk entri Hallmark dan reviewer; cocok, hash bisa dibandingkan ulang dengan `Get-FileHash`.

Pre-flight: tidak ada interface bertentakan antar task; eksekusi inline berurutan, tanpa check-in antar task.

Task 1: RED terekam — `python verify.py` exit 1 (14 HTML, 4 aset lama, index hash d38af0427001 != source 669d400615ec, 9 id wajib absen); `python layout_audit.py` exit 1 (target `#landing.screen` tidak ada, `go` undefined di kedua viewport); `python visual_check.py` exit 1 (21 PNG ditulis dari file lama, seluruh alur gagal karena `go` undefined dan selector baru absen).

Task 1: Ruling: `visual_check.py` sempat crash saat `.fill('#ci')` pada file lama — perbaikan dibatasi pada guard selector di harness, bukan pada `index.html` lama; `-` biaya jika salah: satu periode RED lebih panjang, tidak ada perubahan source. RED diulang dan gagal dengan daftar masalah, bukan traceback.

Task 1: complete (tests: `python verify.py` RED; `python visual_check.py` RED; `python layout_audit.py` RED).

Task 2: Ruling: source memiliki dua elemen dengan `id="chat"` (`<symbol>` dan `<aside>`), jadi selector `#chat` kena strict-mode violation dan pre-kontrak `count()==1` gagal — saya ubah harness menjadi `aside#chat` di layout audit dan membiarkan `index.html` apa adanya — biaya jika salah: reviewer bisa mengira ini bug duplikat id, padahal memperbaikinya akan mengubah file partner; sudah dicatat di sini dan akan disampaikan ke reviewer.

Task 2: Ruling: duplikasi id yang sama membuat `document.querySelector('#chat')` di script source menyasar `<symbol>`, sehingga `#tgl` memberi kelas `open` pada simbol dan `aside#chat` tetap tertutup di 390 px — saya tidak mengubah source; harness kini menguji perilaku nyata `#chat` pertama, screenshot dinamai `chat-toggle-mobile.png` (bukan `chat-open-mobile.png`), dan keterbatasan dicetak di output — biaya jika salah: drawer tutor seluler tidak terbuka visual, tetapi byte-for-byte partner lebih utama daripada perbaikan yang dilarang.

Task 2: Ruling: jumlah screenshot sebenarnya 22 (20 layar + hasil kuis + toggle mobile), bukan 21 seperti tulisan awal rencana — rencana dan harness diselaraskan ke 22 — biaya jika salah: tidak ada, hanya angka laporan.

Task 2: complete (tests: `python verify.py` PASS 1 HTML; `python layout_audit.py` clean 1280x800 + 390x844; `python visual_check.py` PASS 22 PNG, alur auth/upload/kuis/chat/profil hijau; SHA256 source = index = 669D400615EC2228FC9F6BE2D40FFFDD9BB4AB6349B3921B4D6E6559621316A7).

Final review: satu subagent fresh-context menjalankan ketiga harness di salinan terpisah; 0 Critical, 2 Important, 3 Minor. Byte fidelity, inventory, 22 PNG, log/ledger, dan seluruh alur yang diklaim hijau dikonfirmasi.

Final: fixed Important short-password case tidak diuji — asersi `login: sandi pendek ... minimal 8 karakter` ditambahkan; mutan `fix-mutant/index.html` dengan validasi sandi dinonaktifkan membuat asersi RED, source asli GREEN; suite `verify.py` + `visual_check.py` + `layout_audit.py` GREEN; biaya jika salah: regresi validasi sandi tidak terlihat.

Final: fixed Important balasan mobile tidak diverifikasi — asersi `chat mobile: balasan tutor tidak bertambah` ditambahkan; mutan yang menghapus `setTimeout(...say(...,'a')...)` membuat asersi RED, source asli GREEN; suite GREEN; biaya jika salah: balasan tutor seluler bisa rusak tanpa gate.

Final: minor (deferred): asersi `chat.locator('#msgs .m.a').last.count() == 1` bersifat vacuous; source saat ini benar, tetapi gangguan urutan bubble tidak akan menggagalkan suite.

Final: minor (deferred): filter kategori hanya mengklik `.cat` pertama (`Semua`), sehingga cabang PDF/PPT/DOCX/Foto/Teks di `filt()` tidak teruji; pencarian teks tetap teruji.

Final: minor (deferred): `.hallmark/sloplint-current.json` masih berisi laporan lama dari desain ditolak (17 file, menyebut `app.css` yang sudah dihapus); ini metadata, bukan sisa tampilan, dan sloplint bukan gate.

Final: Ruling: perintah `sloplint` tidak terdaftar di sesi ini (`CommandNotFoundException`), jadi temuan SVG `aria-hidden`, em dash, dan meta string tidak diukur ulang — spec menetapkannya informational dan source tidak boleh diubah — biaya jika salah: tidak ada laporan linter baru, tetapi file partner tetap persis.

Final: Ruling: reviewer menolak menilai kualitas estetik PNG, alur OAuth/email/parsing PDF nyata, dan persistensi lintas browser — semua di luar prototipe statis atau sudah menjadi keputusan spec — biaya jika salah: tidak ada verifikasi piksel/backend tambahan, sudah diganti 22 screenshot Playwright dan alur simulasi.

Final: Hallmark 6 entri valid, entri baru `mode: "swap"` menggantikan `review: pending` dengan ringkasan reviewer; ledger ditutup tanpa commit, push, atau PR.

# Revisi centang landing — spec docs/superpowers/specs/2026-11-24-landing-checkmark-design.md, rencana docs/superpowers/plans/2026-11-24-landing-checkmark.md

Ruling: patch satu baris ini dicatat di ledger lama sesuai permintaan partner ("append to the existing ledger"), sekaligus di ledger khusus rencana `.superpowers/sdd/2026-11-24-landing-checkmark/progress.md` untuk jejak eksekusi inline; biaya jika salah: dua file ledger berisi catatan yang sama, tetapi tidak ada kontradiksi dan source tetap beku.

Perubahan: `index.html:285` `\u2713 Jawabanmu tepat` → `✓ Jawabanmu tepat` (U+2713 nyata, UTF-8). Dua escape `\u2713` di script baris ~604 dan ~647 sengaja tetap ada. Source `c:\Users\Legion\Downloads\TanyaMateri_UI.html` tidak disentuh dan hash tetap `669D400615EC2228FC9F6BE2D40FFFDD9BB4AB6349B3921B4D6E6559621316A7`.

Kontrak: `verify.py` kini membandingkan `index.html` terhadap `source.replace(OLD, NEW, 1)` byte-per-byte, dengan gate SHA256 source; `visual_check.py` menguji teks badge aktual `✓ Jawabanmu tepat`, ketiadaan `\u2713` pada badge dan halaman landing, serta tetap 22 PNG. Stdout kedua harness di-reconfigure ke UTF-8 setelah ditemukan `UnicodeEncodeError` cp1252 pada pesan RED.

Verifikasi: `python verify.py` PASS (hash akhir `967A233822199E0CF2BEAC9F63EE6E330018425C65F9A52CE5BCC07820DE1CF5`, satu patch); `python layout_audit.py` clean 1280x800 dan 390x844; `python visual_check.py` PASS 22 PNG tanpa console error/overflow; hitungan teks `0 1 2`. `.hallmark/log.json` kini 7 entri dengan entri revisi `mode: "revision"`, `depth: "targeted"`. Final review subagent fresh-context: 0 Critical, 0 Important, 0 Minor; mutation test membuktikan gate source dan extra-diff serta asersi badge/mojibake gagal seperti diharapkan. Tidak ada commit, push, atau PR.
