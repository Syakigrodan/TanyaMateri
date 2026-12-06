# SDD ledger — plan: docs/superpowers/plans/2026-11-25-figcraft-icon-collision-cleanup.md

Spec: docs/superpowers/specs/2026-11-25-figcraft-icon-collision-cleanup-design.md
Execution: inline (partner approved “Setuju, lanjut”), no commit/push/PR requested.

Pre-flight: Task 2 produces `Icon/*` components consumed by Task 1 assertions — names match (`Icon/<symbol>`), no conflict. Task 3 fixes book/mobile geometry consumed by Task 4 overlap scan — sequential, no conflict. Task 4 state visibility consumed by Task 5 verification — sequential, no conflict.

Ruling: No git worktree / SDD scripts — working directory is not a git repository and the user explicitly said no commit/push/PR; ledger is maintained manually in this file — cost: no commit hashes in completion lines, but progress survives compaction.

Task 1: complete
- RED: `python -m unittest tests.test_figcraft_icon_collision_cleanup -v`
- Result: 7 tests — 1 pass (`test_document_still_has_no_images`), 6 expected failures (icons, glyphs, feature colors, book geometry, stale layers, 81 text collisions).
- No production FigCraft edits were made in Task 1.

Task 2: complete
- RED: 3 icon tests failed (missing `Icon/*`, 39 Unicode glyphs, wrong feature-circle colors).
- Implemented 15 native vector icon components (`Icon/book` … `Icon/out`) in `Component Strip`, each with a non-empty vector network, white stroke, 2.2 weight, round caps/join, no fill.
- Installed 197 native vector icons over `IconDot` circles (feature/rail/mobile-tab/source components), with HTML-matched feature fills (`#7966B3`, `#D94B42`, `#2F9C8E`, `#F2A540`, `#52708F`, `#8A6D5E`).
- Replaced all 39 Unicode placeholder glyphs (`↑`, `➤`, `💬`, `♪`) with native vectors at the same bounds and hid the text layers.
- GREEN: `python -m unittest ...test_icon_components_have_native_vector_children ...test_unicode_icon_placeholders_removed ...test_feature_card_icon_backgrounds_match_html -v` → 3/3 OK.
- Full suite shows only Tasks 3–4 failures (book geometry, stale state layers, text overlaps); no font/image regression. `images: 0` still passes.

Task 3: complete
- RED: book geometry test failed (format label below title, 150% line height) and mobile heading/sub overlaps remained.
- Moved `BookCover` main-component `Body` to y=14 and set `Title` line height to 125%; all 26 `book card`/`hero book` instances inherited the corrected geometry (instance children are not directly editable).
- Shifted `landing-mobile` `features sub` to y=806 and `band sub` to y=2552.
- GREEN: `...test_book_cover_uses_html_flex_order_and_line_height` OK; overlap count dropped from 81 → 52 with only stale-state findings left.

Task 4: complete
- RED: `test_state_frames_hide_stale_layers` and `test_no_unintended_visible_text_overlap` failed with 52 collisions.
- Root cause: state frames were duplicated from their base state and kept the original quiz body / upload form / chat-focus callout visible under the new state card; four tab labels used a fixed 124px width and overlapped at 134px tab pitch.
- Hid 139 stale layers: quiz body 940–958 / 1069–1087 / 1820–1836 / 1871–1887, upload form 1137–1161 / 1967–1990 plus the two `Icon/up glyph` vectors, desktop `chat overlay focus` groups 1300–1303 / 2294–2297 / 2470–2473, and mobile `chat fab` plus icon vectors in all three chat-open frames.
- Narrowed the four `summary-desktop` tab labels to 110px so they hug their text like HTML `white-space: nowrap` buttons.
- GREEN: overlap scan `total 0`; both state tests OK; full new test file 7/7 OK; full suite 13/13 OK.

Task 5: complete
- FULL TESTS: `python -m unittest discover -s tests -v` → 13/13 OK (post-reload re-run confirmed).
- STRUCTURAL GATE (`tools/structural_gate.py`): frames 35, `imageIndex` 0, components 27, variables 21, interactions 334, broken destinations 0, fonts only Quicksand Medium/SemiBold/Bold (1176 text layers), 13/13 `Tulis pertanyaanmu` labels navigate to typed frames (plus 2 legitimate reply-state placeholders).
- OVERLAP SCAN: `python tools/list_overlaps.py` → `total 0`; `ALLOWED_OVERLAPS` stayed empty, so no collision was whitelisted without HTML backing.
- EXPORTS: 11 non-empty `figcraft/repair-*.png` (1280×800 desktop / 390×844 mobile), 54 KB–218 KB each. `repair-chat-overlay-desktop.png` is byte-identical to `repair-home-desktop.png` because the state's only delta was the focus callout that the approved design hides.
- SAVE/RELOAD: saved to `figcraft/TanyaMateri.figcraft` (150132 bytes), then `open_file {reload:true}` → `reloaded:true`, `dirty:false`, document `TanyaMateri`, path unchanged. FigCraft backend is headless, so no OS window title is exposed by `inspect_ui`; the reloaded document is authoritative.
- No commit, push, or PR was made.

Visual-parity repair round (same day, no commit):
- RED first: adding `home-desktop` to the chat parity dictionaries failed 3 tests (`chat attach` missing, bubbles at x=962 instead of 1023.42, context at x=962 instead of 960).
- GREEN: `home-desktop` added to `CHAT_FRAMES` in `tools/repair_visual_parity.py`; the native-layer repair created one `chat attach` ellipse + its `Icon/clip glyph` vector and applied the same measured HTML chat geometry used by the other desktop frames. No frame was created or detached, and bubbles remain instances.
- GREEN re-run: `python -m unittest tests.test_figcraft_visual_parity -v` → 10/10 OK; idempotency verified (second repair run leaves node count 2779, vectors 282, and document hash `58ec0fdacba7` unchanged).
- Full suite `python -m unittest discover -s tests -v` → 23/23 OK; overlap scan `total 0`; structural gate all PASS (35 frames, 0 images, 27 components, 21 variables, 334 interactions, 0 broken destinations, Quicksand only, 13/13 wired labels). Instances 334, vectors 282, texts 1176.
- GUI reloaded with `reload:true`: document id 6, `dirty:false`, `images:0`, path `figcraft/TanyaMateri.figcraft`.
- Pixel diffs after re-export: home-desktop 24.5 / 0.319 (was 30.7 / 0.407); auth/upload/chat frames unchanged at their already-repaired values. Remaining broad drift is concentrated in landing/home/flash/summary/quiz/profile/progress frames and their mobile twins.
- No commit, push, or PR.

Landing parity round (same day, no commit):
- RED first: `FigcraftLandingParityTest` failed on nav height 72 vs 76, hero book bounds, and nav label font 14 vs 15.
- GREEN: native-layer repair added landing geometry/type/book tables to `tools/repair_visual_parity.py`, wired `repair_landing` into `main()` and the repair-pipeline test, corrected book rotations to HTML `-10deg / 3deg / 12deg`, hid mobile `hero book 2` and `nav masuk`, set the mobile CTA label to its measured own layer, and fixed frame backgrounds from `#D8C6B8` to HTML `#FCF7F2`. Added two native `hero h1a2` text layers ("jadi") so the HTML line break `jadi bahan belajar` is represented; no frames were created or detached.
- Ruling: mobile offscreen `note tutor` layers were dropped from the landing expectation table — the mobile frame has no such native layers and they sit below the 844px viewport — cost: offscreen DOM fidelity is not represented, but exported viewport parity is unaffected.
- Ruling: hero heading boxes use CSS line-height heights (68.2px desktop / 37.4px mobile) rather than glyph-rect heights so the native text layers do not trigger unintended text overlap; cost: glyph-height fidelity is approximate, but line placement and text-wrap match the HTML.
- GREEN verification: landing suite 4/4 OK; full suite 27/27 OK; `list_overlaps.py` total 0; structural gate all PASS (35 frames, 0 images, 27 components, 21 variables, 334 interactions, 0 broken destinations, Quicksand only, 13/13 wired labels; 2781 nodes, 334 instances, 282 vectors, 1178 texts).
- Idempotency: second repair run leaves node count 2781, vectors 282, and hash `17b944feb514` unchanged.
- GUI reloaded (`reload:true`): document id 9, `dirty:false`, `images:0`, path unchanged.
- Pixel diffs after re-export: landing-desktop 11.9 / 0.124 (was 50.0 / 0.871), landing-mobile 11.5 / 0.139 (was 60.0 / 0.926). Auth/upload/chat remain at their previously repaired values.
- No commit, push, or PR.

Home-mobile parity round (same day, no commit):
- Root cause: an invented 64px header pushed every content layer down ~60px; category chips were 52x42 and book cards 160x168 instead of measured 42x52 / 130x180; seven nav tabs were present instead of HTML's five; stray vector icons from hidden tabs stayed visible; and `main` background was `#EBDFD4` instead of `#FCF7F2`.
- RED first: `FigcraftHomeParityTest` failed on content y=64 vs 0, hidden header tabs, and fills; `FigcraftHomeNavParityTest` failed on white nav circles / icon colors; clipped-card expectations failed before heights were clipped.
- GREEN: added `repair_home_mobile` to `tools/repair_visual_parity.py` with measured HTML boxes, fonts, fills, gradients, native instance-inner geometry, hidden mobile header/offscreen layers, and clipped visible card heights. Wired into `main()` and `RepairScriptTest`. No frames/images created or detached.
- Ruling: HTML `main` clips at y=755 on mobile, so the wrapped third card, progress labels below 755, and the banner are hidden rather than painted over the bottom rail. Cost: below-fold DOM is not represented in the 844px export, but visible parity improves and no invented chrome remains.
- Verification: home suites 4/4 OK; full suite 31/31 OK; `list_overlaps.py` total 0; structural gate all PASS (35 frames, 0 images, 27 components, 21 variables, 334 interactions, 0 broken destinations, Quicksand only, 13/13 wired labels; 2781 nodes, 334 instances, 282 vectors, 1178 texts).
- Idempotency: second repair left node count 2781, vectors 282, hash `f263ad4ad729` unchanged.
- GUI reloaded (`reload:true`): document id 13, `dirty:false`, `images:0`, path unchanged.
- Pixel diff after re-export: home-mobile 10.7 / 0.231 (was 57.6 / 0.718). No commit, push, or PR.

Flash-mobile parity round (same day, no commit):
- Root cause: the invented 64px header and seven stale 52x54 tabs remained; header text was at y=80/112 instead of y=20/50; the flip hint was `#F2E8DE` 144x32 instead of the `#E7E0F6` 203x28 pill; the card was a 310x300 gradient instead of a 358x240 `#E7E0F6` surface (with no `#CFC4EC` 10px shadow); term text was white instead of `#74645D`/`#43342F`; action buttons were flat fills instead of the coral/teal gradients; there was no back affordance and an invented `flash front note`.
- RED first: `FigcraftFlashParityTest` failed on `mobile content` y=64 vs 0, `bottom nav` fill, missing `flash back`/`flash front shadow`, and stale header visibility.
- GREEN: added `repair_flash_mobile` with measured boxes, fonts, fills, gradients, a native ellipse+vector back affordance cloned from the upload pattern, a native shadow rectangle, hidden header/offscreen layers, and five corrected nav tabs. Wired into `main()` and `RepairScriptTest`; no frames/images created.
- Verification: flash suite 3/3 OK; full suite 34/34 OK; `list_overlaps.py` total 0; structural gate all PASS (35 frames, 0 images, 27 components, 21 variables, 334 interactions, 0 broken destinations, Quicksand only, 13 wired labels; 2784 nodes, 334 instances, 283 vectors, 1178 texts).
- Idempotency: second repair left nodes 2784, vectors 283, hash `cab2bf6922dc` unchanged.
- GUI reloaded (`reload:true`): document id 14, `dirty:false`, `images:0`, path unchanged.
- Pixel diff after re-export: flash-mobile 6.0 / 0.113 (was 43.7 / 0.602). No commit, push, or PR.

Flash-desktop parity round (same day, no commit):
- Root cause: stale 84x64 rail tabs (wrong y, `Keluar` at 560 instead of 703), 16x16 rail glyphs instead of 20x20, missing back affordance and card shadow, header text at x=126 instead of 192, a 460x320 gradient card instead of a 760x240 `#E7E0F6` surface, flat button fills, an invented `flash below fold` line, and a pre-repair chat panel.
- RED first: `FigcraftFlashDesktopParityTest` failed on rail avatar box, `#E7E0F6` card fill, gradient buttons, rail icon boxes, and missing native `chat source` chip.
- GREEN: added `repair_flash_desktop` with measured boxes/fonts/paint/gradients, a native back ellipse+vector, a native shadow rectangle, corrected six rail tabs and icons, and hid the invented below-fold line. Added `flash-desktop` to `CHAT_FRAMES` so its chat panel is repaired by the existing native chat pipeline (bubbles remain instances; source remains rectangle+label). Wired into `main()` and `RepairScriptTest`.
- Verification: flash suites 5/5 OK; full suite 36/36 OK; `list_overlaps.py` total 0; structural gate all PASS (35 frames, 0 images, 27 components, 21 variables, 334 interactions, 0 broken destinations, Quicksand only, 13 wired labels; 2791 nodes, 334 instances, 285 vectors, 1178 texts).
- Idempotency: second repair left nodes 2791, vectors 285, hash `1ee84df4a96a` unchanged.
- GUI reloaded (`reload:true`): document id 15, `dirty:false`, `images:0`, path unchanged.
- Pixel diff after re-export: flash-desktop 2.8 / 0.050 (was 29.2 / 0.413). No commit, push, or PR.
