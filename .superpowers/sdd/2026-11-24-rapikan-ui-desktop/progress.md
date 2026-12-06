# SDD ledger — plan: docs/superpowers/plans/2026-11-24-rapikan-ui-desktop.md

Spec: docs/superpowers/specs/2026-11-24-rapikan-ui-desktop-design.md

Pre-flight: Task 1 produces `.mode-nav`, `.inline-note`, `.stack`; Task 5 consumes them — no conflict, Task 1 runs first.
Pre-flight: Task 1 produces fluid `.shell`, auto-fit grid and desktop type tokens; every later task changes markup inside that shell — no conflict, CSS selectors remain stable.
Pre-flight: Task 2 produces six-item `.side-nav` and `#home` icon; Task 5 constrains it at 360 px — no conflict, Task 5 refines the same selector after markup exists.
Pre-flight: Task 3 produces `.tutor .composer` and `#chat-log`; its own `app.js` change consumes them — no cross-task dependency.
Pre-flight: Task 4 produces `soal-*`/`kartu-*` IDs and progress bars; its own `app.js` change consumes them — no cross-task dependency.
Pre-flight: no unresolved interface conflicts; no git repo, so commit steps are replaced by per-task verification as the plan states.

Task 1: Ruling: console filter ignores `Failed to load resource` with `net::ERR_` — those are Google Fonts CDN failures during an offline run, not prototype JavaScript errors; the test should measure the app, not the network — cost: a genuine missing local asset would still be caught by `verify.py` and by `pageerror`, but a same-text console error from a future local resource would be missed.
Task 1: complete (no git repo; tests: `python visual_check.py` → PASS including 1920x1080 pass; `python layout_audit.py` → clean).

Task 2: Ruling: plan's nav map omitted `unggah.html`, but that page already marks the vertical Unggah entry as current and that is correct — added `unggah → unggah.html` to the test instead of removing the markup state — cost: none for behavior; the test now covers all nine app pages.
Task 2: complete (no git repo; tests: `python visual_check.py` → PASS including nav checks; `python verify.py` → 12 files, all targets found).
Task 3: complete (no git repo; tests: `python visual_check.py` → PASS including tutor panel and panel-chat checks; `python verify.py` → 12 files, all targets found).
Task 4: complete (no git repo; tests: `python visual_check.py` → PASS including quiz/card progression checks; `python verify.py` → 12 files, all targets found).
Task 5: complete (no git repo; tests: `python visual_check.py` → PASS including 360px pass and no inline `font-size` in mode-nav; `python layout_audit.py` → clean).

Task 6: complete (no git repo; log entry inserted at head of `.hallmark/log.json` via `patch_log.py` → 4 entries, JSON valid; final suite: `verify.py` 12 files all targets found, `layout_audit.py` clean, `visual_check.py` PASS with 36 screenshots at 1280/1920/390/360 px and all interactions, sloplint 0 FAIL / 0 REFLEX / 0 WARN / 1 DISMISSED F3).

Final review (fresh-context subagent): 1 Critical, 5 Important, 5 Minor. All Critical and Important fixed with RED→GREEN; Minor #9 (desktop meta weight), #10 (sample-count copy) and #11 (aria-live + screen-reader quick-action descriptions) also fixed because they are spec-visible. Minor #7 (partial inline-style cleanup) and #8 (stray artifacts) consciously deferred — visual result identical, no user-visible defect.
Critical: seven tutor panels lacked `</aside>`, so `#chat-toggle` was inside the offscreen drawer at ≤1100 px — restored in unggah, ringkasan, kuis, kuis-penjelasan, flashcard, pustaka, progres; new 390 px test asserts toggle is outside `.tutor`, inside the viewport, and opens the drawer.
Important: `index`/`login` kept the 3-column shell with no tutor (dead 380 px gutter) → `shell--solo`; wide test now measures `.main` width against shell minus rail/tutor columns.
Important: second quiz sample scored B 0,5 as correct although -2 is correct → moved `data-show="kuis-benar-2"` to D; test checks the math.
Important: "next sample" buttons lived inside sample 1 only, making cycle-back unreachable and wrong-answer users stuck → persistent `.next-sample` control on kuis and flashcard; tests click through both directions.
Important: tutor panels on beranda, ringkasan, flashcard claimed "Basis Data: Normalisasi" while showing normal-distribution content → aligned label and sample bubbles to "Slide Minggu 4 - Distribusi normal"; test checks material per page.
Important: added tests were too weak → added assertions for aria-pressed, correctness mapping, cycle-back, empty-input rejection, toggle placement/visibility/click, main width, aria-live, and meta weight; watched the strengthened suite fail before fixing.
Task 6 Step 3: preview check `http://127.0.0.1:3000/index.html` → HTTP 200 (5158 bytes), server already running.
Final suite after review fixes: `verify.py` PASS, `layout_audit.py` clean, `visual_check.py` PASS, sloplint 0/0/0/1 DISMISSED.
