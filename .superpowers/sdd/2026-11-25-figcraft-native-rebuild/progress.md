# SDD ledger — plan: C:\Users\Legion\tanyamateri-prototype\docs\superpowers\plans\2026-11-25-figcraft-native-rebuild.md

Spec: `docs/superpowers/specs/2026-11-25-figcraft-native-rebuild-design.md`.
Mode: inline execution (executing-plans), no per-task subagents. No git repo; no commits/push/PR.

## Setup rulings

- Ruling: SDD git scripts cannot run because `C:\Users\Legion\tanyamateri-prototype` is not a git working tree — use the plan-scoped ledger directly under `.superpowers/sdd/2026-11-25-figcraft-native-rebuild/` — cost: no commit hashes in completion lines; evidence is inline FigCraft command output and saved file state.
- Ruling: plan Review Focus names "Task 7" for final checks but the plan has only six tasks — treat final checks as Task 6 — cost: none beyond naming.
- Ruling: named frames total 29 while final verification asks for at least 30 — add one extra state frame `chat-overlay-desktop` for desktop chat toggle — cost: one additional frame to build and verify.
- Pre-flight Task1 → Task2/3/4: Task1 produces the nine named components and `TanyaMateri Tokens`; later tasks only consume those names, no mismatch found.
- Pre-flight Task2 → Task5: Task5 consumes public frame names from Task2 as destinations; names match spec.
- Pre-flight Task3 → Task4: Task4 adapts Task3 content into one-column mobile frames; no conflicting names found.
- Pre-flight Task3/4 → Task5: Task5 consumes all app frame names and state frames; `chat-overlay-desktop` added above is also a Task5 destination.
- Pre-flight Task5 → Task6: Task6 saves only after flow/interactions exist; no mismatch found.

## Task status

- [x] Task 1: Page, token, dan component dasar
  - RED: `inspect_document` + `variable.list` + `component.list` → `nama page salah` (baseline `Page 1`, 0 variables, 0 components).
  - GREEN: page `TanyaMateri`, 20 variables, 9 named components; render proof `figcraft/render/component-strip.png` (107727 bytes).
  - Task 1: complete (no git repo; tests: inline FigCraft document assertions RED→GREEN → pass; no commits).
- [x] Task 2: Enam frame publik
  - RED: `node.find` untuk enam nama → `frame absen atau duplikat: landing-desktop (0)`.
  - Task 2: Ruling: `node.find {name}` cocok sebagai substring, jadi layer anak auth yang mengandung nama frame di-rename ke prefix `auth` — cost: tidak ada, nama frame kini unik saat diverifikasi.
  - GREEN: enam frame `total: 1`, badge `✓ Jawabanmu tepat` 2 layer, `images: 0`; enam PNG render 57–172 KB.
  - Task 2: complete (no git repo; tests: inline FigCraft assertions RED→GREEN → pass; no commits).
- [x] Task 3: Tujuh frame app desktop + state desktop
  - RED: `node.find` untuk 12 nama → `frame absen: home-desktop (0)`.
  - Task 3: Ruling: helper build harus menerima `parent`/`root` eksplisit; referensi ke `F` global sebelum deklarasi memicu `ReferenceError: Unknown identifier 'F'` — cost: semua helper ditulis ulang dengan argumen parent.
  - Task 3: Ruling: frame parsial `home-desktop` yang terbentuk saat error dihapus dan dibangun ulang — cost: satu `edit.delete`, tidak ada sisa layer.
  - GREEN: 12 frame `total: 1`, teks `Selamat dinama, Dewi!` 2, `Soal 1 dari 5` 3, `1 dari 5` 5, `58%` 1, `images: 0`; render `home-desktop` 214466 bytes dan `quiz-result-desktop` 154963 bytes.
  - Task 3: complete (no git repo; tests: inline FigCraft assertions RED→GREEN → pass; no commits).
- [x] Task 4: Tujuh frame app mobile + state mobile
  - RED: `node.find` untuk 12 nama mobile → semua `total: 0`.
  - Task 4: Ruling: helper `pill` tertukar argumen `label`/`name` di Task 1–4, sehingga teks tampilan berisi nama internal — cost: 132 pasangan dikoreksi global dengan `batch` (264 `node.set`, 0 failure); copy asli dipulihkan dan nama hotspot internal tetap tersedia untuk Task 5.
  - GREEN: 12 frame `total: 1`; `chat-toggle-mobile` memuat `Tanya tutor`, `Basis Data: Normalisasi`, `Ya, buatkan contoh` masing-masing 1; `images: 0`; render `home-mobile` 90999 bytes dan `chat-toggle-mobile` 74996 bytes.
  - Task 4: complete (no git repo; tests: inline FigCraft assertions RED→GREEN → pass; no commits).
- [x] Task 5: Flow dan interaction
  - RED: `inspect_document` tidak punya flow, `get_node` hot spot tidak punya `interactions`.
  - Task 5: Ruling: `node.find({name})` substring membuat `login-mobile: 3` — cost: seluruh lookup frame memakai ID eksak dari `inspect_document` dan lookup hot spot memakai child name eksak per frame.
  - Task 5: Ruling: `proto.interaction.add` menolak `scrollTo` tanpa `dest` meski aksinya tidak navigasi — cost: `dest` diisi frame ID sumber (`28`/`179`) agar valid; offset `[0,900]` tetap dipakai.
  - GREEN: flow `TanyaMateri — alur utama` start `28`; 270 interaksi pada 269 layer (`navigate` 228, `openOverlay` 34, `scrollTo` 3, `closeOverlay` 5); hot spot `cta mulai gratis`, `rail Keluar`, `check answer`, `chat fab`, `features h2` memiliki aksi sesuai; `proto.preview({start:28})` dan `proto.closePreview` sukses.
  - Task 5: complete (no git repo; tests: inline FigCraft assertions RED→GREEN → pass; no commits).
- [x] Task 6: Simpan, buka GUI, dan verifikasi akhir
  - RED: target `figcraft/TanyaMateri.figcraft` dan jendela `TanyaMateri - FigCraft` belum ada sebelum Task 6.
  - GREEN: `file.save` menghasilkan 119339 bytes di path target; lima render akhir `final-*.png` berukuran 74996–214480 bytes; `Start-Process` membuka `figcraft.exe` dan process `figcraft` pid 54192 punya `MainWindowTitle: TanyaMateri - FigCraft`; file `LastWriteTime` 11/25/2026 5:28:24 AM.
  - Verifikasi akhir: `path` sesuai target, `dirty: false`, `images: 0`, 31 frame, 270 interaksi pada 269 layer (`navigate` 228, `scrollTo` 3, `openOverlay` 34, `closeOverlay` 5), 20 variables, 9 components.
  - Task 6: complete (no git repo; tests: inline FigCraft assertions RED→GREEN → pass; no commits).
