# SDD ledger — plan: docs/superpowers/plans/2026-11-24-landing-checkmark.md

Ruling: skill scripts (task-start/task-done/review-package), git worktree, dan commit dilewati — folder proyek bukan git repo dan partner melarang commit/push/PR — diganti ledger manual ini + tiga harness Python + reviewer subagent pada working tree; biaya jika salah: jejak commit tidak ada, semua bukti ada di ledger dan output test.

Spec: `docs/superpowers/specs/2026-11-24-landing-checkmark-design.md`. Global constraints dibaca: source SHA256 `669D400615EC2228FC9F6BE2D40FFFDD9BB4AB6349B3921B4D6E6559621316A7`, satu patch `\u2713 Jawabanmu tepat` → `✓ Jawabanmu tepat`, UTF-8 nyata, tanpa perubahan lain.

Pre-flight: Task 1 menghasilkan kontrak `verify.py` + asersi `visual_check.py` → Task 2 mengonsumsinya sebagai RED→GREEN gate; cocok, selector badge dan frasa patch sudah ditetapkan di rencana.

Pre-flight: Task 2 menghasilkan `index.html` = source + satu patch dan tiga harness hijau → Task 3 mengonsumsinya untuk entri Hallmark dan ledger; cocok, hash diverifikasi oleh `verify.py`.

Pre-flight: tidak ada interface bertentangan antar task; eksekusi inline berurutan, tanpa check-in antar task.

Task 1: Ruling: RED pertama melahirkan `UnicodeEncodeError: 'charmap'` karena stdout Python di sesi ini memakai cp1252 saat mencetak problem yang memuat `✓`, jadi daftar problem tidak pernah tampil — saya menambahkan `sys.stdout.reconfigure(encoding="utf-8")` di `verify.py` dan `visual_check.py` sebelum eksekusi harness, sesuai akar penyebab di `print`, bukan dengan menghilangkan karakter centang dari pesan — biaya jika salah: output tetap traceback dan bukti RED tidak terbaca, tetapi tidak ada perubahan pada `index.html` atau source.

Task 1: complete (tests: `python verify.py` → RED `index.html tidak sama dengan source + satu patch yang disetujui (expected=967a23382219, index=669d400615ec)`; `python visual_check.py` → RED tiga asersi landing, 22 PNG, tanpa traceback).

Task 2: complete (tests: `python verify.py` → PASS source hash tidak berubah, `index.html` = source + satu patch, hash akhir `967A233822199E0CF2BEAC9F63EE6E330018425C65F9A52CE5BCC07820DE1CF5`; `python layout_audit.py` → clean 1280x800 + 390x844; `python visual_check.py` → PASS 22 PNG, asersi badge hijau, tanpa console error/overflow; hitungan teks `0 1 2`: badge lama 0, badge baru 1, dua escape di script sengaja tetap ada).

Task 3: complete (tests: `python -c "import json; ..."` → `7 revision`, `.hallmark/log.json` valid dengan satu entri baru; `python verify.py`, `python visual_check.py`, `python layout_audit.py` → ketiganya PASS setelah penulisan Hallmark). Tidak ada commit, push, atau PR.

Final review: subagent fresh-context dengan mode inheren sesi (tool tidak mengizinkan model eksplisit) meninjau spec, rencana, ledger, dan working tree tanpa git diff; 0 Critical, 0 Important, 0 Minor. Reviewer mengonfirmasi hash source dan index, satu region diff, `OLD=1/NEW=1` pada expected bytes, selector badge unik di DOM, 22 PNG, ketiga harness hijau di salinan temp, serta mutation test untuk source tamper, extra-byte diff, badge literal, dan mojibake.

Final: Ruling: reviewer menyebut path ledger lama pada Task 3 sebagai "stale path" — permintaan partner eksplisit menghendaki append ke ledger existing, jadi saya mengisi ledger lama `2026-11-24-landing-profil-refresh/progress.md` dan ledger plan ini, bukan memilih salah satu — biaya jika salah: dua catatan identik, tanpa kontradiksi atau perubahan source.

Final: Ruling: duplikat `id="chat"` dan keterbatasan drawer tutor seluler — sudah diputuskan pada swap sebelumnya dan memperbaikinya akan mengubah source beku — biaya jika salah: drawer tetap tidak terbuka visual di 390 px, sudah diungkap di output harness.

Final: Ruling: literal `\u00a9` di footer landing (`index.html:300`) — bawaan source dan di luar satu patch yang disetujui — biaya jika salah: footer tetap menampilkan escape literal, bukan perubahan yang diminta partner.

Final: Ruling: dua `\u2713` di script (`index.html:604` dan `:647`) — escape JavaScript yang benar dan sengaja tidak disentuh — biaya jika salah: kuis tetap menampilkan centang melalui JS, tidak ada regresi.

Final: Ruling: temuan sloplint — informational dan perintah tidak tersedia di sesi ini, source tidak boleh diubah — biaya jika salah: tidak ada laporan linter baru, tetapi file partner tetap persis.

Final: Ruling: git worktree/commit/push/PR — folder bukan git repo dan partner melarang — biaya jika salah: jejak hanya ada di ledger dan output test.

Final: Ruling: path source absolut di `verify.py:18` — diwajibkan oleh spec/rencana agar source of truth tidak ambigu — biaya jika salah: harness tidak portabel ke mesin lain tanpa edit, sesuai kontrak sesi ini.

Final: Ruling: kualitas estetik piksel 22 PNG — "no other visual changes" dibuktikan oleh byte-exact patch + DOM assertions, dan reviewer tidak mengklaim inspeksi piksel — biaya jika salah: tidak ada penilaian subjektif tambahan di luar screenshot yang dihasilkan.

Final: Ruling: pengumuman badge oleh pembaca layar — badge berada di kontainer `aria-hidden="true"` pada source beku; mengubahnya dilarang — biaya jika salah: badge tetap dekoratif, sesuai desain partner.

Final: Ruling: OAuth/email/PDF/backend nyata — prototipe statis bersimulasi oleh desain — biaya jika salah: tidak ada integrasi backend yang diuji, sudah menjadi cakupan spec.

Final: Ruling: tiga rekomendasi non-blocking reviewer (env override source path, mencatat mutant extra-byte di ledger, asersi visibilitas dua viewport) — tidak mengikat dan akan menambah perubahan di luar patch yang disetujui — biaya jika salah: tetap mengandalkan kontrak byte-exact + asersi teks yang sudah di-mutation-test, tanpa gate visibilitas eksplisit; tidak ada Critical/Important/Minor yang tersisa.

Final: Ruling: workspace plan tidak dihapus — `git rev-parse` mengonfirmasi folder bukan git repo dan tidak ada commit yang menyimpan ledger, jadi ledger ini adalah satu-satunya jejak eksekusi — biaya jika salah: folder `.superpowers/sdd/2026-11-24-landing-checkmark/` tetap ada di disk; tidak ada merge, push, atau PR.
