# Rebuild native TanyaMateri di FigCraft Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bangun seluruh UI TanyaMateri sebagai layer FigCraft native yang editable, lengkap dengan hot spot prototype, lalu buka hasilnya di aplikasi FigCraft GUI.

**Architecture:** Satu dokumen FigCraft dengan page `TanyaMateri`, variable token, component library, 22 frame baseline plus state frames, dan interaction `navigate`/`openOverlay`. Semua konten berasal dari `index.html` dan 22 screenshot harness; tidak ada image layer untuk seluruh layar.

**Tech Stack:** FigCraft MCP (`batch`, `create_node`, `set_properties`, `component.create`, `variable.create`, `proto.interaction.add`, `inspect_document`, `screenshot`) serta PowerShell `Start-Process` untuk membuka file di GUI.

**Spec:** `docs/superpowers/specs/2026-11-25-figcraft-native-rebuild-design.md`

## Global Constraints

- Source visual: `C:\Users\Legion\tanyamateri-prototype\index.html`; teks runtime authoritative dari 22 PNG di `screenshots/`.
- Frame core: `1280×800` desktop dan `390×844` mobile; state frame mengikuti breakpoint terkait.
- Nama frame desktop: `landing-desktop`, `login-desktop`, `register-desktop`, `home-desktop`, `upload-desktop`, `summary-desktop`, `flash-desktop`, `quiz-desktop`, `profile-desktop`, `progress-desktop`.
- Nama frame mobile: pola sama dengan suffix `-mobile`.
- Frame state wajib: `quiz-result-desktop`, `chat-toggle-mobile`. Frame state tambahan boleh: `quiz-explain-desktop`, `quiz-explain-mobile`, `quiz-result-mobile`, `flash-back-desktop`, `flash-back-mobile`, `upload-loading-desktop`, `upload-loading-mobile`.
- Token warna dan copy harus mengikuti spec; tidak ada desain ulang.
- Semua elemen yang terlihat berupa text/shape/vector/component native; tidak ada flatten screenshot.
- File akhir: `C:\Users\Legion\tanyamateri-prototype\figcraft\TanyaMateri.figcraft`.
- Setelah simpan, buka file itu di `C:\Program Files\ArtCraft\FigCraft\figcraft.exe`.
- Tidak ada commit, push, atau PR; folder bukan git repo.

## Review Focus

- Teks yang diisi runtime tertinggal kosong → Task 2/3/4 memakai teks dari screenshot seeded (`Dewi`, `Soal 1 dari 5`, opsi kuis, bubble chat), diverifikasi dengan `node.find` berdasarkan `text`.
- Konten bawah lipat hilang karena frame 1280×800/390×844 → Task 2/3/4 membuat layer di luar area tampak pada frame yang sama dan Task 6 menambah `scrollTo`.
- Component berubah tapi instance tidak mengikuti → Task 1 membuat component dan Task 2/3/4 memakai `instance.create`; Task 7 memeriksa `component.list` dan render.
- Hot spot prototype salah target → Task 6 memetakan setiap `data-go`/tombol ke frame ID nyata dan memverifikasi jumlah interaction via `inspect_document`.
- GUI tidak benar-benar terbuka → Task 7 menjalankan `Start-Process`, memeriksa proses, dan melaporkan path file.

---

### Task 1: Page, token, dan component dasar

**Files:**
- Modify dokumen FigCraft aktif (page `Page 1` → `TanyaMateri`).
- Create: `figcraft/TanyaMateri.figcraft` pada Task 7.

**Interfaces:**
- Consumes: dokumen `Untitled` kosong dengan satu page.
- Produces: variable collection `TanyaMateri Tokens`; component `Button/Pill`, `Input`, `Card`, `FeatureCard`, `RailItem`, `NavItem`, `ChatBubble`, `Icon`, `BookCover`; nama ini dipakai Task 2–6.

- [ ] **Step 1: Buktikan RED sebelumsetup**

Jalankan lewat `execute`:

```js
const d = await tools.figcraft.inspect_document({ depth: 1 });
if (d.pages[0].name !== "Page 1") throw new Error("baseline page bukan Page 1");
const v = await tools.figcraft.run_command({ command: "variable.list", params: {} });
const c = await tools.figcraft.run_command({ command: "component.list", params: {} });
if ((v.collections || []).length || (c || []).length) throw new Error("baseline tidak kosong");
```

Expected: tidak ada error; dokumen masih kosong.

- [ ] **Step 2: Buat page, collection, dan variable token**

Ganti nama page menjadi `TanyaMateri`. Buat collection `TanyaMateri Tokens` dengan variable color: `bg`, `frame`, `panel`, `panel2`, `text`, `muted`, `purple`, `coral`, `teal`, `blue`, `yellow`, `white`; number: `radius_pill`, `radius_card`, `shadow_y`, `gap`, `pad`; string: `font`, `weight_regular`, `weight_bold`. Nilai mengikuti spec.

- [ ] **Step 3: Buat component dasar**

Dengan `batch`, buat frame kecil di area `x: -2000, y: 0` untuk component strip, lalu masing-masing dijadikan `component.create`. Tiap component harus punya text layer dengan `name` yang dipakai instance override, misalnya `Label`, `Title`, `Body`. Ikon dibuat sebagai vector stroke 24px.

- [ ] **Step 4: Verifikasi GREEN**

```js
const d = await tools.figcraft.inspect_document({ depth: 2 });
if (d.pages[0].name !== "TanyaMateri") throw new Error("nama page salah");
const v = await tools.figcraft.run_command({ command: "variable.list", params: {} });
const c = await tools.figcraft.run_command({ command: "component.list", params: {} });
if (!(v.collections || []).some(x => x.name === "TanyaMateri Tokens")) throw new Error("collection absen");
for (const name of ["Button/Pill", "Input", "Card", "FeatureCard", "RailItem", "NavItem", "ChatBubble", "Icon", "BookCover"]) {
  if (!(c || []).some(x => x.name === name)) throw new Error(`component absen: ${name}`);
}
```

Expected: lolos. `screenshot` component strip menampilkan sembilan component editable.

### Task 2: Enam frame publik

**Files:**
- Modify dokumen FigCraft.

**Interfaces:**
- Consumes: component dan variable dari Task 1.
- Produces: frame `landing-desktop`, `login-desktop`, `register-desktop`, `landing-mobile`, `login-mobile`, `register-mobile`; target interaction untuk Task 6.

- [ ] **Step 1: Buktikan RED keenam frame**

Untuk tiap nama, `node.find({name})` harus mengembalikan `total: 0`.

- [ ] **Step 2: Bangun landing desktop/mobile**

Buat frame 1280×800 dan 390×844. Isi nav, pill, H1 dengan gradient pada frasa `bahan belajar`, lead, dua CTA, tiga trust item, ilustrasi 3 buku + 3 floating note (termasuk `✓ Jawabanmu tepat`), enam feature card, tiga step card, CTA band, footer `© 2026 TanyaMateri. Dibuat untuk mahasiswa.`. Layer bawah lipat tetap dibuat di dalam frame.

- [ ] **Step 3: Bangun login dan register desktop/mobile**

Buat frame auth dengan kartu max-width 420, logo/button Google 4 warna, divider, field, checkbox, submit, link, dekorasi radial. Teks error disiapkan sebagai layer tersembunyi agar bisa dipakai state.

- [ ] **Step 4: Verifikasi GREEN**

`node.find` tiap nama harus `total: 1`. `node.find({text:"✓ Jawabanmu tepat"})` minimal 1. `screenshot` keenam frame tidak blank dan tidak ada layer bertipe `IMAGE` yang menutupi frame.

### Task 3: Tujuh frame app desktop + state desktop

**Files:**
- Modify dokumen FigCraft.

**Interfaces:**
- Consumes: component Task 1; target publik Task 2.
- Produces: `home-desktop`, `upload-desktop`, `summary-desktop`, `flash-desktop`, `quiz-desktop`, `profile-desktop`, `progress-desktop`, `quiz-result-desktop`, `quiz-explain-desktop`, `flash-back-desktop`, `upload-loading-desktop`; rail desktop dan panel chat.

- [ ] **Step 1: Buktikan RED frame app desktop**

`node.find` untuk `home-desktop` dan `quiz-result-desktop` harus `total: 0`.

- [ ] **Step 2: Bangun shell desktop**

Pada setiap frame, rail kiri 96px dengan avatar `R`, lima item menu + `Keluar`, panel chat kanan 340px, dan area konten. Panel chat memuat judul `Tanya tutor`, konteks materi, bubble contoh, suggestion, input, dan tombol kirim.

- [ ] **Step 3: Bangun isi tujuh layar desktop**

Isi sesuai inventory: home search/filter/rak 4 buku/banner 3 shortcut; upload dropzone + field + state loading; summary 3 blok + 3 mini card + tabs; flash kartu depan; quiz soal 1 + 4 opsi + penjelasan; profil avatar `Dewi`, stat, form, preferensi; progress donut 58% + daftar topik.

- [ ] **Step 4: Bangun state desktop**

Duplikasi frame terkait untuk `quiz-result-desktop` (`1 dari 5`), `quiz-explain-desktop` (`Jawabanmu tepat`), `flash-back-desktop` (`Artinya`), `upload-loading-desktop` (tiga baris progres).

- [ ] **Step 5: Verifikasi GREEN**

`node.find` semua nama Task 3 `total: 1`. `node.find({text:"Selamat dinama, Dewi!"})`, `Soal 1 dari 5`, `1 dari 5`, `58%` masing-masing minimal 1. Screenshot `home-desktop` dan `quiz-result-desktop`.

### Task 4: Tujuh frame app mobile + state mobile

**Files:**
- Modify dokumen FigCraft.

**Interfaces:**
- Consumes: component Task 1 dan konten Task 3.
- Produces: `home-mobile`, `upload-mobile`, `summary-mobile`, `flash-mobile`, `quiz-mobile`, `profile-mobile`, `progress-mobile`, `chat-toggle-mobile`, `quiz-result-mobile`, `quiz-explain-mobile`, `flash-back-mobile`, `upload-loading-mobile`; bottom nav.

- [ ] **Step 1: Buktikan RED frame mobile**

`node.find({name:"home-mobile"})` dan `chat-toggle-mobile` harus `total: 0`.

- [ ] **Step 2: Bangun shell mobile**

Square 390×844 dengan bottom nav 7 item (tanpa avatar/Keluar), area konten satu kolom, dan tombol chat bulat kanan-bawah. Untuk `chat-toggle-mobile`, panel chat ditampilkan sebagai overlay penuh lebar.

- [ ] **Step 3: Bangun isi tujuh layar mobile dan state**

Adaptasi konten Task 3 ke satu kolom sesuai spec. State mobile mengikuti state desktop: hasil kuis, penjelasan, flash balik, loading upload.

- [ ] **Step 4: Verifikasi GREEN**

Semua nama Task 4 `total: 1`. `chat-toggle-mobile` memuat `Tanya tutor`, `Basis Data: Normalisasi`, dan `Ya, buatkan contoh`. Screenshot `home-mobile` dan `chat-toggle-mobile`.

### Task 5: Flow dan interaction

**Files:**
- Modify dokumen FigCraft.

**Interfaces:**
- Consumes: semua frame ID/nama dari Task 2–4.
- Produces: flow starting point `landing-desktop` bernama `TanyaMateri — alur utama` dan interaction pada hot spot.

- [ ] **Step 1: Buktikan RED flow**

`inspect_document` harus menunjukkan `flows: []` atau tidak ada flow dengan nama target.

- [ ] **Step 2: Tambah flow starting point**

`proto.flow.add({start: <landing-desktop id>, name: "TanyaMateri — alur utama"})`.

- [ ] **Step 3: Pasang interaction**

Dengan `batch`, tambahkan `proto.interaction.add` untuk setiap hot spot yang dipetakan spec: CTA/nav publik, auth, rail/bottom nav, logout, kartu buku → summary, shortcut, upload → summary, tabs, kuis → explain/result, ulang/progres, flash, chat toggle, dan `scrollTo` untuk konten bawah lipat landing. Gunakan `dest` frame ID nyata, bukan nama.

- [ ] **Step 4: Verifikasi GREEN**

`inspect_document` menampilkan flow dan minimal 40 interaction. `node.find` pada beberapa hot spot (`Mulai gratis`, `Keluar`, `Cek jawaban`) mengembalikan layer dengan `interactions`. `proto.preview({start:<landing-desktop id>})` tidak error; tutup preview.

### Task 6: Simpan, buka GUI, dan verifikasi akhir

**Files:**
- Create: `figcraft/TanyaMateri.figcraft`.

**Interfaces:**
- Consumes: dokumen lengkap dari Task 1–5.
- Produces: file `.figcraft`, jendela GUI terbuka, bukti render.

- [ ] **Step 1: Simpan file**

`save_file({path:"C:\\Users\\Legion\\tanyamateri-prototype\\figcraft\\TanyaMateri.figcraft"})`.

- [ ] **Step 2: Ekspor bukti render**

`screenshot` untuk `landing-desktop`, `home-desktop`, `quiz-result-desktop`, `home-mobile`, `chat-toggle-mobile`; `export` PNG ke `figcraft/render/` bila diperlukan. Pastikan tidak blank.

- [ ] **Step 3: Buka di GUI**

Jalankan `Start-Process -FilePath 'C:\Program Files\ArtCraft\FigCraft\figcraft.exe' -ArgumentList '"C:\Users\Legion\tanyamateri-prototype\figcraft\TanyaMateri.figcraft"'`. Periksa proses `figcraft` masih hidup dan file ada.

- [ ] **Step 4: Verifikasi akhir**

`inspect_document` melaporkan minimal 30 frame, minimal 40 interaction, variable collection ada, component list ada, `images: 0`. Laporkan path file dan status GUI.
