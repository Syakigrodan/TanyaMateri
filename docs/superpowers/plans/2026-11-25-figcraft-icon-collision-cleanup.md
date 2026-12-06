# FigCraft Icon + Collision Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `figcraft/TanyaMateri.figcraft` match `index.html` icons and eliminate unintended text/layout collisions while keeping every design layer native and editable.

**Architecture:** Add a library of native vector icon components in `Component Strip`, replace placeholder ellipses and Unicode glyph text with instances of those components, correct book-cover and mobile-heading geometry, and hide stale layers in state-specific frames. The `.figcraft` zip JSON is inspected directly by unit tests; all edits are made through FigCraft commands so the GUI stays authoritative.

**Tech Stack:** Python `unittest`, FigCraft MCP tools (`inspect_document`, `create_node`, `set_properties`, `batch`, `export`, `save_file`), HTML SVG symbols as vector path source.

**Spec:** `docs/superpowers/specs/2026-11-25-figcraft-icon-collision-cleanup-design.md`

## Global Constraints

- `index.html` is the sole visual source; never edit `C:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- Keep `images: 0`; no raster icon/image layers.
- Keep 35 frames, 21 variables, 12+ components, and all 334 interactions with valid destinations.
- Keep the 13 `Tulis pertanyaanmu` labels wired to their typed frames.
- Use Quicksand with explicit `Medium` / `SemiBold` / `Bold`; no missing fonts.
- Do not commit, push, or create a PR.
- Save in place to `figcraft/TanyaMateri.figcraft` and reload the GUI before completion.

## Review Focus

- **Missing native icon geometry on feature/rail/nav/upload slots:** test asserts every `Icon/*` component has a vector child with a non-empty network and no Unicode glyph text remains.
- **Wrong feature-card icon background colors:** test asserts each feature icon circle fill matches the HTML inline `--c`/background value.
- **Book-cover text overlap:** test asserts format label sits above title, title line height is 125%, and their boxes do not intersect in the component or instances.
- **Stale state layers resurfacing:** test asserts hidden stale layers in quiz explain/result, upload loading, and chat-open frames.
- **Unintended text-text overlap anywhere:** test scans visible text nodes per parent and fails on any >5% bounding-box intersection without an explicit whitelist.

---

### Task 1: Add failing structural tests

**Files:**
- Create: `tests/test_figcraft_icon_collision_cleanup.py`
- Modify: none
- Test: `tests/test_figcraft_icon_collision_cleanup.py`

**Interfaces:**
- Consumes: `figcraft/TanyaMateri.figcraft` zip with `document.json`.
- Produces: `load_document()` helper and `iter_descendants()` helper used by later tasks; failure messages that name the exact regression.

- [x] **Step 1: Write the failing test file**

Create a `unittest.TestCase` with helper functions `load_document()`, `node(nodes, id)`, and `iter_descendants(nodes, root_id)`. Add these tests with hand-derived expectations:

1. `test_icon_components_have_native_vector_children`
   - required component names: `Icon/book`, `Icon/fl`, `Icon/quiz`, `Icon/chart`, `Icon/up`, `Icon/back`, `Icon/nx`, `Icon/bulb`, `Icon/send`, `Icon/clip`, `Icon/se`, `Icon/bell`, `Icon/chat`, `Icon/user`, `Icon/out`.
   - each component has at least one child with `type == "vector"` and a `network` containing vertices.
2. `test_unicode_icon_placeholders_removed`
   - no visible text node has `characters` exactly `↑`, `➤`, `💬`, or `♪`.
3. `test_book_cover_uses_html_flex_order_and_line_height`
   - in component `BookCover`, the `Body` child y is less than the `Title` child y;
   - `Title.style.line_height.value == 125.0`;
   - their transformed boxes do not overlap.
4. `test_state_frames_hide_stale_layers`
   - `quiz-explain-desktop` has no visible text named `quiz question` or `quiz option label 0`;
   - `quiz-result-desktop` has no visible text named `quiz question`;
   - `upload-loading-mobile` has no visible text named `name label` or `drop title`;
   - `chat-overlay-desktop` has no visible node named `chat overlay focus`;
   - `chat-toggle-mobile` has no visible node named `chat fab`.
5. `test_no_unintended_visible_text_overlap`
   - for text nodes sharing a parent, compute boxes from local transforms; fail when intersection area divided by the smaller box area is greater than `0.05`, except pairs where both nodes are inside a button/instance label pattern explicitly listed in a module-level `ALLOWED_OVERLAPS = set()`.
6. `test_document_still_has_no_images`
   - document `imageIndex == []`.
7. `test_feature_card_icon_backgrounds_match_html`
   - in `landing-desktop`, feature card circles 0–5 fill colors are exactly `#7966B3`, `#D94B42`, `#2F9C8E`, `#F2A540`, `#52708F`, `#8A6D5E`.

- [x] **Step 2: Run the new tests and verify RED**

Run: `python -m unittest tests.test_figcraft_icon_collision_cleanup -v`

Expected: FAIL for icon components, Unicode placeholders, book geometry, stale state layers, and overlap scan. `test_document_still_has_no_images` may pass.

- [x] **Step 3: Keep the test helpers minimal**

No production changes in this task. Do not add whitelist entries until an overlap is proven to exist intentionally in `index.html`.

---

### Task 2: Build and install native icon components

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` via FigCraft tools
- Test: `tests/test_figcraft_icon_collision_cleanup.py::FigcraftIconCollisionCleanupTest::test_icon_components_have_native_vector_children`, `::test_unicode_icon_placeholders_removed`, `::test_feature_card_icon_backgrounds_match_html`

**Interfaces:**
- Consumes: SVG `<symbol>` path data from `index.html` lines 238–254.
- Produces: components named `Icon/<symbol>` in `Component Strip`; each has one vector child with `network`, `strokeWeight ≈ 2.2`, round caps/join, and no fill.

- [x] **Step 1: Add the icon component creation helper in the test module (test-only convenience)**

No helper needed beyond `load_document()`. All assertions stay in the test file.

- [x] **Step 2: Verify RED for the icon tests**

Run: `python -m unittest tests.test_figcraft_icon_collision_cleanup.FigcraftIconCollisionCleanupTest.test_icon_components_have_native_vector_children tests.test_figcraft_icon_collision_cleanup.FigcraftIconCollisionCleanupTest.test_unicode_icon_placeholders_removed tests.test_figcraft_icon_collision_cleanup.FigcraftIconCollisionCleanupTest.test_feature_card_icon_backgrounds_match_html -v`

Expected: FAIL with missing `Icon/*` components, present Unicode placeholder text, and wrong feature-circle colors.

- [x] **Step 3: Create the 15 icon components**

Use FigCraft `batch` with `node.create` for a component and `node.create` for one vector child per symbol. Use exact `path` strings from `index.html`; set `stroke` to the context color (white for colored circles, `#43342F` for light backgrounds), `strokeWeight: 2.2`, `strokeAlign: "center"`, `strokeCap/join: round`, and no fill. Name them `Icon/book` … `Icon/out`.

- [x] **Step 4: Replace placeholder slots**

For every `IconDot` that represents an icon, keep the circle as background, set its fill to the HTML color where known, and add an instance/vector of the matching `Icon/*` component centered inside. For text placeholders `↑`, `➤`, `💬`, `♪`, hide or delete the text layer and add the correct icon vector in the same bounds.

- [x] **Step 5: Verify GREEN for the icon tests**

Run: same command as Step 2. Expected: PASS.

- [x] **Step 6: Verify no font/image regression**

Run: `python -m unittest discover -s tests -v`. Expected: PASS. Also inspect document: `images === 0`, `fontReport.missing === 0`.

---

### Task 3: Fix book covers and mobile heading collisions

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` via FigCraft tools
- Test: `tests/test_figcraft_icon_collision_cleanup.py::FigcraftIconCollisionCleanupTest::test_book_cover_uses_html_flex_order_and_line_height`, `::test_no_unintended_visible_text_overlap`

**Interfaces:**
- Consumes: HTML CSS `.bk`, `.bk b`, `.lsec h2`, `.band h2/p`.
- Produces: corrected `BookCover` component and all `book card *` instances; corrected `landing-mobile` heading/sub y positions.

- [x] **Step 1: Verify RED for the geometry tests**

Run the two named tests. Expected: FAIL with title/format overlap and mobile heading overlaps.

- [x] **Step 2: Fix `BookCover` component**

Set `Body` (format) transform y to 14, `Title` transform y to 122, and `Title.style.line_height` to `{unit: "percent", value: 125}`. Keep width 122. Confirm the title's 3-line box ends below the format label and above the cover bottom.

- [x] **Step 3: Propagate to all book card instances**

Apply the same y/line-height overrides to every `book card *` instance child `Title`/`Body`. Do not change their `characters`.

- [x] **Step 4: Fix mobile heading/sub y positions**

On `landing-mobile`, move `features sub` below `features h2` and `band sub` below `band title` so boxes do not intersect. Use the minimum shift that yields a 4px gap.

- [x] **Step 5: Verify GREEN for geometry tests**

Run: same two tests. Expected: PASS.

---

### Task 4: Clean up state frames

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft` via FigCraft tools
- Test: `tests/test_figcraft_icon_collision_cleanup.py::FigcraftIconCollisionCleanupTest::test_state_frames_hide_stale_layers`, `::test_no_unintended_visible_text_overlap`

**Interfaces:**
- Consumes: mutually exclusive HTML state behavior from `index.html` JS lines 579, 602, 657, 661 and chat panel CSS.
- Produces: hidden stale layers in state frames; no visible text-text collision >5% in any frame.

- [x] **Step 1: Verify RED for state and overlap tests**

Run: `python -m unittest tests.test_figcraft_icon_collision_cleanup -v`. Expected: FAIL on stale layers and remaining overlaps.

- [x] **Step 2: Hide stale quiz layers**

In `quiz-explain-desktop` and `quiz-explain-mobile`, hide the original question/option/check layers that are covered by the explanation state. In `quiz-result-desktop` and `quiz-result-mobile`, hide all `qbody` layers and keep only the result card.

- [x] **Step 3: Hide stale upload layers**

In `upload-loading-desktop` and `upload-loading-mobile`, hide the entire `#upF` group: dropzone, icon, title/sub, chips, pick-file, paste label/box/placeholder, name label/input, hidden error, and process button. Keep header, bottom nav/fab where applicable, loading overlay, heading, material name, bars, steps, and cancel button.

- [x] **Step 4: Clean chat state frames**

On `chat-overlay-desktop`, `chat-typed-desktop`, `chat-reply-desktop`, hide `chat overlay focus` and its three text layers. On mobile chat-open frames, hide `chat fab` and `bottom nav` so the chat panel is unobstructed.

- [x] **Step 5: Resolve any remaining overlap findings**

Run the overlap test. For each reported pair, decide from HTML whether it is intentional. If intentional, add the exact pair to `ALLOWED_OVERLAPS` with a comment naming the HTML rule. If not, adjust y/height/font size until the ratio is ≤5%.

- [x] **Step 6: Verify GREEN for the full new test file**

Run: `python -m unittest tests.test_figcraft_icon_collision_cleanup -v`. Expected: PASS.

---

### Task 5: Final verification, save, and GUI refresh

**Files:**
- Modify: `figcraft/TanyaMateri.figcraft`
- Test: all tests
- Ledger: `.superpowers/sdd/2026-11-25-figcraft-exact-parity-repair/progress.md`

**Interfaces:**
- Consumes: all changes from Tasks 2–4.
- Produces: saved/reloaded FigCraft file and evidence in the ledger.

- [x] **Step 1: Run full unit suite**

Run: `python -m unittest discover -s tests -v`

Expected: PASS, including the existing HTML logo/reference tests.

- [x] **Step 2: Run FigCraft structural gate**

Inspect document and assert: `dirty` before save may be true, after save false; frame count 35; `images === 0`; component count ≥ 27; variables 21; interactions 334; no broken destinations; `fontReport.missing === 0`.

- [x] **Step 3: Export repaired frames**

Export PNG for landing-desktop, home-desktop, quiz-explain-desktop, quiz-result-desktop, upload-desktop, upload-loading-desktop, chat-overlay-desktop, landing-mobile, quiz-explain-mobile, upload-loading-mobile, chat-toggle-mobile into `figcraft/repair-*.png`. Confirm files are non-empty.

- [x] **Step 4: Save and reload**

Run `save_file` to `figcraft/TanyaMateri.figcraft`, then `open_file` with `reload: true`. Confirm `dirty === false` and the GUI window title is `TanyaMateri - FigCraft`.

- [x] **Step 5: Append ledger entry**

Append a final entry to the progress ledger with test command outputs, structural counts, exported frame list, and the save/reload result. Do not commit.

## Self-Review

- Every spec section has a task: icon library → Task 2; book/mobile geometry → Task 3; state cleanup → Task 4; verification/save → Task 5.
- Review-focus inputs each have a named test in Task 1 and a fix task.
- Type/name consistency: `Icon/<symbol>` naming is identical in spec, plan, and tests; `line_height.value` uses the raw JSON shape from the `.figcraft` file.
- No commit steps, matching the user's explicit constraint.
