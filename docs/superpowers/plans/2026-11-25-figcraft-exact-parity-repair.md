# FigCraft exact-parity repair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `figcraft/TanyaMateri.figcraft` match `index.html` exactly, including the approved C1 logo, official Google `G`, corrected component/copy/typography, and chat typed/reply prototype states.

**Architecture:** Keep the existing native FigCraft document and repair it in place through the FigCraft MCP: variables/components/instances/vectors/text, no image layers. HTML remains the read-only source of truth; a Playwright script generates missing HTML reference screenshots for JS-driven states before editing. Verification uses `inspect_document`, `get_node`, `file.fontReport`, `screenshot`, and saved-file reload.

**Tech Stack:** FigCraft MCP (`tools.figcraft.*`), Python 3 + Playwright for HTML reference screenshots, Windows PowerShell for GUI relaunch.

**Spec:** `docs/superpowers/specs/2026-11-25-figcraft-exact-parity-repair-design.md`

## Global Constraints

- HTML source of truth: `C:\Users\Legion\tanyamateri-prototype\index.html`. Do not edit it.
- FigCraft target: `C:\Users\Legion\tanyamateri-prototype\figcraft\TanyaMateri.figcraft`.
- Do not edit `C:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- C1 mark: purple back cover, coral front cover, three white lines, no `MATERI` text inside the mark; wordmark `TanyaMateri` on landing nav and mobile app header as in HTML; auth cards show the mark only.
- Google icon: four official `#gg` path colors `#EA4335`, `#4285F4`, `#FBBC05`, `#34A853`; no colored-square children.
- Font: `Quicksand` with explicit FigCraft style names `Medium` (500), `SemiBold` (600), `Bold` (700). FigCraft stores named styles, not the numeric CSS weights; Quicksand was downloaded via `font.download` so `file.fontReport` reports `available: true`, `missing: 0`.
- File must remain native/editable with `images: 0`; use vector layers, text layers, variables, components, and instances only.
- Preserve baseline 31 frames and navigation; add 4 chat state frames (desktop typed/reply, mobile typed/reply) = 35 total.
- Save and reload the file; relaunch/refresh the FigCraft GUI with the saved file.
- No commit, push, or PR; no git repository is present.

## Review Focus

- Wrong logo source: a stale sparkle glyph or `MATERI` text reappears → Task 2 asserts vector colors and absence of glyph/`MATERI` on all six auth/landing frames and the Component Strip.
- Wrong Google icon: four rectangles survive → Task 2 asserts four vector paths with exact four colors and zero rectangle children named `g red|g blue|g yellow|g green`.
- Auth wordmark drift: a wordmark is added to login/register → Task 2 asserts `TanyaMateri` exists on landing frames and is absent on auth frames.
- Chat input hotspot misses a frame: 13 HTML input labels exist but only two are wired → Task 4 asserts all 13 input labels have a click interaction to the correct typed frame.
- Reply-state duplication: a second copy of the first Q&A pair is appended → Task 4 asserts exactly four baseline bubbles plus the source chip in every reply frame.
- Missing fonts silently substitute: Quicksand styles do not exist → Task 3 runs `file.fontReport` and `text.missingFonts` and resolves any missing family before save.
- GUI shows stale content: file saved but running window still old → Task 5 relaunches `figcraft.exe` with the saved path and verifies window title.

---

### Task 1: Capture baseline and HTML reference screenshots

**Files:**
- Create: `tools/capture_figcraft_references.py`
- Create: `screenshots/figcraft-reference/*.png`
- Modify: `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md` (ledger)

**Interfaces:**
- Consumes: `index.html` as read-only `file://` URL.
- Produces: reference PNGs for Component Strip (use landing features as visual proxy), `upload-loading`, `flash-back`, `quiz-explain`, `chat-overlay`, `chat-typed`, `chat-reply`; a ledger entry recording file list and no console errors.

- [ ] **Step 1: Write the reference-capture script**

Create `tools/capture_figcraft_references.py` using Playwright sync API. It must:
- set `ROOT = Path(__file__).resolve().parents[1]` and `URL = (ROOT / "index.html").as_uri()`;
- write to `ROOT / "screenshots" / "figcraft-reference"`;
- seed `localStorage.tm_session` with `{"name":"Dewi","email":"dewi@example.com"}` for protected screens;
- attach `console` and `pageerror` listeners and fail if any `error` message appears (ignore only `net::ERR_*` resource failures);
- never write to `index.html`.

- [ ] **Step 2: Capture the missing state screenshots**

In the script, produce these files by driving DOM state only:
- `component-strip-desktop.png`: `go('landing')`, screenshot `#landing .feat`.
- `upload-loading-desktop.png`: `go('upload')`, set `#upF.style.display='none'`, `#upL.classList.add('on')`, set `#upN.textContent='Basis Data: Normalisasi'`, screenshot `#upload`.
- `flash-back-desktop.png`: `go('flash')`, call `showCard(0)`, set `#ft.textContent='Kolom yang membedakan satu baris dari baris lain.'`, `#fs.textContent='Definisi'`, toggle the card to its back visual class used by the existing flash logic, screenshot `#flash`.
- `quiz-explain-desktop.png`: `go('quiz')`, call `startQuiz()`, click the first option, click `#chk`, screenshot `#quiz`.
- `chat-overlay-desktop.png`: `go('home')`, add `open` to `#chat`, screenshot `#chat`.
- `chat-typed-desktop.png`: from chat overlay, set `#ci.value='Apa bedanya 2NF dan 3NF?'`, screenshot `#chat`.
- `chat-reply-desktop.png`: from chat overlay, submit `#cf` and wait 800 ms, screenshot `#chat`.

- [ ] **Step 3: Run the script and verify outputs**

Run: `python tools/capture_figcraft_references.py`
Expected: exit code 0, exactly the seven PNGs listed above exist and are non-empty, and no console/page errors were recorded.

- [ ] **Step 4: Record Task 1 in the ledger**

Append to `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`: task name, command run, output files, pass/fail, timestamp. Do not commit.

---

### Task 2: Sync C1 logo and official Google `G`

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` through FigCraft MCP only.
- Modify: `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`

**Interfaces:**
- Consumes: C1 geometry/colors from the spec; HTML `#tm-mark` and `#gg` symbols.
- Produces: components `Logo/C1`, `Logo/C1/Auth`, `Icon/GoogleG` in the Component Strip, and repaired instances on the six landing/auth frames.

- [ ] **Step 1: Inspect the current logo and Google layers**

Run `tools.figcraft.get_node` on frames `28`, `118`, `146`, `179`, `266`, `292`, and `2`. Record the IDs of every `logo mark`, `logo glyph`, `auth logo`, `auth logo glyph`, `mobile logo mark`, `mobile logo glyph`, `g red`, `g blue`, `g yellow`, `g green`.

Expected: stale sparkle glyphs (`✦`) and four rectangle `g *` layers are present.

- [ ] **Step 2: Create native logo and Google components**

In Component Strip (`id: 2`), use `tools.figcraft.batch` to create:
- `Logo/C1`: three rounded rectangles/vectors for the cover layers with fills `#7966B3` (back, 7° rotation), `#A8362F` (middle), `#D94B42` (front), plus three white `rect` layers at 18×3, 14×3, 9×3 with opacities `0.95`, `0.8`, `0.6` matching HTML `#tm-mark`.
- `Logo/C1/Auth`: same geometry at 48×56.
- `Icon/GoogleG`: four native vector paths copied from HTML `#gg`, fills `#EA4335`, `#4285F4`, `#FBBC05`, `#34A853`, dimensions 20×20.

No text layer inside either logo component; no image layer.

- [ ] **Step 3: Replace stale layers on six frames**

For frames `28`, `118`, `146`, `179`, `266`, `292`:
- delete stale `logo mark`/`auth logo`/`mobile logo mark` rectangles and stale `✦` glyph text layers;
- place `Logo/C1` on landing nav frames at HTML CSS size 38×44, and `Logo/C1/Auth` on login/register frames at 48×56;
- keep the existing `TanyaMateri` wordmark on landing nav and mobile app-header frames; do not add wordmarks to auth frames;
- replace the four `g *` rectangles on login/register with `Icon/GoogleG` at 20×20.

- [ ] **Step 4: Verify logo/icon structure**

Run `tools.figcraft.inspect_document({depth: 8, outline: true})` and assert:
- zero text layers with characters exactly `✦` in the six target frames;
- zero text layers containing `MATERI` inside any logo component;
- four logo-color fills `#7966B3`, `#A8362F`, `#D94B42`, `#FFFFFF` exist in both logo components;
- `Icon/GoogleG` has four vector children with the exact four HTML colors and zero rectangle children;
- exact wordmark `TanyaMateri` appears on `landing-desktop`, `landing-mobile`, and mobile app-header frames; it does not appear as a standalone logo word on `login-desktop`, `register-desktop`, `login-mobile`, or `register-mobile`. Auth subtitles like `Selamat datang kembali di TanyaMateri.` are expected HTML copy and do not count as the logo wordmark.

- [ ] **Step 5: Save checkpoint**

Run `tools.figcraft.save_file`. Verify `dirty: false`. Append Task 2 result to the ledger.

---

### Task 3: Repair copy, typography, spacing, and component drift

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` through FigCraft MCP only.
- Modify: `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`

**Interfaces:**
- Consumes: repaired components from Task 2; HTML CSS and copy as authority.
- Produces: all 31 baseline frames with corrected text, font styles, line heights, and spacing; zero font failures.

- [ ] **Step 1: Run baseline font and copy audit**

Call `tools.figcraft.run_command` with `command: "file.fontReport"` and `command: "text.missingFonts"`. Also collect all text layers via `inspect_document({fields:['id','name','type','characters','fontFamily','fontStyle','fontSize','lineHeight','letterSpacing','x','y','width','height']})`.

Expected: every text layer uses `Quicksand`; any missing family is recorded for repair.

- [ ] **Step 2: Fix Component Strip copy**

Use `node.set` on these exact instance children:
- Input placeholder `id: 6`: `nama@email.com`.
- Card title `id: 9`: `Basis Data: Normalisasi`.
- Card body `id: 10`: `12 halaman, diringkas menjadi 3 topik`.
- FeatureCard title `id: 13`: `Unggah apa saja`.
- FeatureCard body `id: 14`: `PDF, slide, dokumen, foto papan tulis, atau tempel catatan langsung.`
- RailItem `id: 17` and NavItem `id: 20`: `Materi`.
- ChatBubble `id: 22`: `Ya, buatkan contoh`.
- BookCover title `id: 26`: `Basis Data: Normalisasi`; body `id: 27`: `PDF`.

Verify with `get_node` that all eight strings match exactly.

- [ ] **Step 3: Repair text properties across all text layers**

Apply with `node.set` / `text.style`, using HTML-derived values:
- `fontFamily: "Quicksand"` on every text layer (already true for all 998 layers).
- Body copy: `fontStyle: "Medium"`, `lineHeight: "150%"` (HTML body 1.5).
- Small/nav/category/preference/option labels that CSS sets to `font-weight:600`: `fontStyle: "SemiBold"`.
- Headings, buttons, pills, badges, `b` elements: `fontStyle: "Bold"` (HTML 700). Keep existing sizes, which already encode the viewport-scaled HTML values: landing hero 48px/115%, `h1` 30px/120%, section `h2` 20px, card `h3` 18–20px, auth `h1` 30–34px.
- Login/register field labels stay `Bold` 14px (HTML `label.f span` is 700/14), placeholders `Medium` 14px.
- Keep existing text alignment and instance overrides; do not flatten instances.
- The HTML font loads weights 500/600/700 only, so `Regular` (400) is not used; the installed Quicksand file supplies `Medium`, `SemiBold`, `Bold`.

Verify by re-running the font audit: zero missing fonts, zero layers without explicit `fontStyle`, zero layers with a family other than `Quicksand`.

- [ ] **Step 4: Repair spacing/collision drift**

Compare `screenshots/*.png` with `figcraft/render/final-*.png` and the new `screenshots/figcraft-reference/*.png`. For each frame, fix only unintended drift:
- shelf gap 26px, category gap 6px, quiz option gap 12px, chat message gap 12px;
- auth card 420×auto with 34/32 padding, chat panel 340px with 22/20 padding, main 24/30/40 padding;
- no text box clipped or overlapping a sibling unless HTML intentionally overlaps it (book covers, floating labels, radial glows, chat overlay).

Verify by rendering screenshots for all 31 frames with `tools.figcraft.screenshot` and checking none are blank or obviously clipped.

- [ ] **Step 5: Save checkpoint**

Run `tools.figcraft.save_file`. Verify `dirty: false`. Append Task 3 result to the ledger.

---

### Task 4: Add chat typed/reply states and hotspots

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` through FigCraft MCP only.
- Modify: `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`

**Interfaces:**
- Consumes: repaired desktop chat frame `1162`, mobile chat frame `1729`, ChatBubble component from Task 2, reference screenshots from Task 1.
- Produces: frames `chat-typed-desktop`, `chat-reply-desktop`, `chat-typed-mobile`, `chat-reply-mobile`, and click interactions from every `Tulis pertanyaanmu` input to the correct typed frame.

- [ ] **Step 1: Duplicate the two chat source frames**

Use `edit.duplicate` with `map: true` on `1162` and `1729` to create four copies. Rename them exactly:
- `chat-typed-desktop`
- `chat-reply-desktop`
- `chat-typed-mobile`
- `chat-reply-mobile`

Record each source→copy id map in the ledger.

- [ ] **Step 2: Populate typed states**

In each typed frame:
- replace the chat input label text with `Apa bedanya 2NF dan 3NF?`;
- keep all four baseline chat bubbles and the source chip unchanged;
- keep the send glyph visible and active.

Verify with `get_node` that each typed frame has exactly one `Apa bedanya 2NF dan 3NF?` input label and four bubble instances.

- [ ] **Step 3: Populate reply states**

In each reply frame:
- reuse the existing first Q&A pair (`Apa bedanya 2NF dan 3NF?` → `2NF menghapus data yang hanya bergantung pada sebagian kunci utama. 3NF menghapus data yang bergantung pada kolom non-kunci.`) and source chip `Materi, hal. 9 sampai 11`;
- do not append a duplicate copy of that pair;
- keep the second Q&A pair and suggestion chips unchanged.

Verify with `get_node` that each reply frame has exactly four bubble instances and exactly one source chip.

- [ ] **Step 4: Wire input hotspots**

For every text layer whose characters are `Tulis pertanyaanmu` (the 13 IDs recorded in the spec: `373`, `1206`, `483`, `1132`, `557`, `636`, `1003`, `697`, `1064`, `935`, `765`, `854`, `1783`):
- add or replace a `proto.interaction.add` onClick → navigate to `chat-typed-desktop` for desktop frames and `chat-typed-mobile` for the mobile frame;
- target the input rectangle AND its label so the whole visible area is clickable;
- do not alter unrelated interactions.

Then add onClick → navigate from each typed frame’s send button to the matching reply frame.

Verify with `inspect_document({fields:['id','name','characters','interactions']})`:
- all 13 input labels have one navigate interaction to the correct typed frame;
- both typed send buttons have one navigate interaction to the matching reply frame;
- no duplicate/competing click interactions exist on those layers.

- [ ] **Step 5: Render and save**

Render screenshots of the four new frames. Compare them against `chat-typed-desktop.png` and `chat-reply-desktop.png` from Task 1 for copy and layout. Run `tools.figcraft.save_file`, verify `dirty: false`, and append Task 4 result to the ledger.

---

### Task 5: Final verification, save, and GUI refresh

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` through FigCraft MCP only.
- Modify: `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`

**Interfaces:**
- Consumes: all prior tasks.
- Produces: saved final file, verified structure/interactions, refreshed FigCraft GUI.

- [ ] **Step 1: Structural gate**

Run `inspect_document` and assert:
- frame count is 35: 31 baseline + 4 chat states;
- `images: 0`;
- component count remains at least 9 and all instances still report `mainComponentName`;
- variables count remains at least 20;
- no layer is outside its parent frame bounds except intentional chat overlay/banner layers;
- no unexpected hidden duplicate of a deleted logo/Google layer remains.

- [ ] **Step 2: Prototype gate**

Traverse: landing → login → register → home → upload → summary → flashcard → quiz → progress → profile → chat input → chat typed → chat reply, on desktop; repeat chat input → typed → reply on mobile. Confirm each navigation lands on the intended frame and no hotspot flashes missing.

- [ ] **Step 3: Font gate**

Run `file.fontReport` and `text.missingFonts` again. Assert no missing fonts and all text uses explicit Quicksand styles.

- [ ] **Step 4: Save and reload from disk**

Run `tools.figcraft.save_file`, then `tools.figcraft.open_file({path: 'C:\\Users\\Legion\\tanyamateri-prototype\\figcraft\\TanyaMateri.figcraft', reload: true})`. Assert:
- returned `dirty: false`;
- frame count 35;
- `images: 0`;
- the four chat frames and repaired logo components are present after reload.

- [ ] **Step 5: Refresh the FigCraft GUI**

Find the running `figcraft.exe`, close it if present, then relaunch it with the saved file path as its argument. Verify a window titled `TanyaMateri - FigCraft` is visible. If relaunch is unavailable in the environment, report that explicitly instead of claiming the GUI was refreshed.

- [ ] **Step 6: Final ledger entry**

Append to `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`:
- changed files;
- verification commands and pass/fail results;
- final frame count, interaction count, variable count, component count, `images` count;
- GUI refresh result;
- deferred minors, if any.

Do not commit, push, or open a PR.
