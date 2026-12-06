# Design: FigCraft exact-parity repair for TanyaMateri

## Goal

Repair `C:\Users\Legion\tanyamateri-prototype\figcraft\TanyaMateri.figcraft` so the FigCraft prototype matches `C:\Users\Legion\tanyamateri-prototype\index.html` "sama persis" (visually and textually), after the approved C1 logo change in the HTML.

The HTML file is the single source of truth. Do not edit `C:\Users\Legion\Downloads\TanyaMateri_UI.html`. This task changes only the FigCraft document and optional proof/verification artifacts inside the project.

## Context

- The prior native rebuild created 31 frames, 270 interactions, 20 variables, 9 components, and zero embedded images.
- FigCraft inspection after the HTML logo change found stale drift:
  - Landing/login/register still show the old sparkle mark.
  - Login/register still use four colored squares for the Google icon.
  - Component Strip copy is stale (`Email atau NIM`, `Normalisasi • 4 bab`, and similar).
  - Several text sizes/weights/line heights and spacing values no longer match the HTML.
  - The chat prototype has no distinct "typed question" and "AI reply" states.
- The user chose the full repair path (jalur 2): rebuild/raperapi the existing FigCraft frames from the HTML rather than only patching the visible defects.
- The user clarified that clicking the "Tulis pertanyaanmu" input should jump to a frame where the question text is already present; the prototype must not require actual typing. A subsequent AI reply state must also exist.

## Non-negotiables

1. `index.html` remains the reference; FigCraft follows it, not the reverse.
2. Use the approved C1 mark from `docs/superpowers/specs/2026-11-25-tanyamateri-logo-icon-design.md`:
   - purple back cover, coral front cover, three white lines,
   - no `MATERI` text inside the mark,
   - wordmark `TanyaMateri` retained wherever the written HTML uses the `.logo` lockup (landing nav AND mobile app header). Auth cards show the mark only; this follows the HTML exactly,
   - header mark 38×44 and auth mark 48×56 (HTML CSS sizes).
3. Google sign-in uses the official four-color `G` from the HTML `#gg` symbol (paths `#EA4335`, `#4285F4`, `#FBBC05`, `#34A853`), not four colored squares. Use editable native vector layers.
4. The file stays native/editable: variables, components/instances, vector shapes, text layers, and interactions. `images: 0` must remain true; do not solve the logo or Google icon by importing PNG/SVG as an image layer.
5. Preserve the existing 31-frame information architecture and prototype navigation unless adding the explicitly requested chat states. Do not delete user work blindly; inspect before replacing.
6. Save to `figcraft\TanyaMateri.figcraft`, verify the saved file, then reopen/refresh the FigCraft GUI so the visible app shows the saved result.
7. No commit, push, or PR. No git working tree is present, so work proceeds in place.

## Design authority: values to match from HTML

### Tokens

Use the existing 20 variables where they already encode the HTML tokens; add/repair variables only where a reusable value is genuinely missing. HTML root tokens:

| Token | Value |
| --- | --- |
| background body | `#D8C6B8` |
| app/rail | `#EBDFD4` |
| panel | `#FCF7F2` |
| panel 2 | `#F2E8DE` |
| text | `#43342F` |
| muted text | `#74645D` |
| purple | `#7966B3` |
| purple light | `#E7E0F6` |
| coral | `#D94B42` |
| coral dark | `#C23F37` |
| coral light | `#F6D3CE` |
| teal | `#2F9C8E` |
| teal light | `#D5EEE8` |
| slate blue | `#52708F` |
| yellow | `#F2A540` |

### Typography

- Font family: `Quicksand` only. The HTML loads weights 500, 600, and 700.
- Body: 15px / 22.5px (1.5), weight 500.
- Headings use weight 700. General `h1` 30px / 36px; landing hero `h1` 34–62px / 1.1 with gradient `bahan belajar`; `h2` section titles 20px; `h2` landing sections 26–38px; card `h3` 18–20px; body copy 15–16px / 1.5–1.7; small labels 12–14px.
- Every text layer must have an explicit FigCraft `fontStyle`: `Medium` (HTML 500), `SemiBold` (HTML 600), or `Bold` (HTML 700). FigCraft stores named styles, so numeric CSS weights are mapped to those names. HTML never loads 400, so `Regular` must not remain.
- Line height and letter spacing must match HTML CSS (`1.5`, `1.2`, `-0.02em`, etc.), converted to FigCraft px or percent values.
- `TanyaMateri` wordmark: 20px, weight 700 on the landing nav; mobile app header uses 16px, weight 700. Auth frames use the C1 mark without a wordmark, exactly as in the HTML auth cards.

### Layout / component rules

- Match the HTML box metrics and stacking: `app` 96px rail + main + 340px chat, main padding `24px 30px 40px`, auth card max-width 420px / padding `34px 32px`, chat width 340px / padding `22px 20px`.
- Reuse and repair components rather than creating one-off copies:
  - rail nav item,
  - book card,
  - category chip,
  - mini card,
  - pill variants (purple/coral/teal),
  - button variants (primary/secondary/google),
  - input field,
  - topbar,
  - chat message (user/AI).
- Fix collisions by restoring HTML spacing: e.g. shelf gap 26px, category gap 6px, card gap 12px, quiz option gap 12px, chat message gap 12px, button margins per CSS.
- Do not flatten component instances unless a specific frame needs a state that the component cannot express; prefer instance overrides so later edits stay connected.

## Frame-by-frame parity scope

Apply the HTML CSS/content to all existing 31 frames. At minimum:

1. Landing: nav logo C1 + `TanyaMateri`, hero copy, CTA buttons, trust stats, 6 feature cards, 3 steps, CTA band, footer, book stack visual and floating labels.
2. Login: C1 auth mark, `Masuk`, subtitle, four-color Google `G` + `Masuk dengan Google`, `atau pakai email`, Email and Kata sandi fields with exact placeholders, primary Masuk, register/back links.
3. Register: C1 auth mark, `Buat akun`, subtitle, four-color Google `G` + `Daftar dengan Google`, all five fields/labels/placeholders, checkbox copy, Daftar, login link.
4. Home: welcome text, search bar, Cari button, notification bell with `2`, category row, upload/book shelf, banner, mini cards.
5. Upload: header, dropzone, chips, Pick file, textarea and name inputs, Proses materi; plus processing state steps if represented in the current frame set.
6. Summary: header, tabs, reading card copy, 3 term mini cards, Mulai kuis.
7. Flashcard: header, card counter/pill, card face, Belum paham / Sudah paham.
8. Quiz: header, progress bar, question, options, Cek jawaban, explanation block, result state.
9. Profile: header, avatar/name/email/stat cards, data form, preferences toggles, logout.
10. Progress: header, 58% donut, weak/strong topic lists with bars and pills, CTA.
11. Component Strip: update all stale labels to the exact HTML copy and include the repaired logo and Google icon as reusable components.
12. Chat states: add an input-focused/typed state and an AI-reply state (see below).

## Required chat prototype states

The existing chat frames show the initial conversation and empty input. Add two native state frames for each viewport that has a visible chat input (desktop chat overlay and mobile chat toggle):

### Chat — Pertanyaan tertulis

- Copy the source chat frame layout exactly, including the rail/main/chat columns and active screen context.
- The input field contains the text `Apa bedanya 2NF dan 3NF?` already typed, with the send button active.
- Add a visible click hotspot from the original `Tulis pertanyaanmu` input area to this frame. The animation should be instant or a short dissolve; no typing animation is required.
- Preserve the existing message history behind the input; do not delete or duplicate the baseline bubbles.

### Chat — Balasan tutor

- Copy the typed-state layout. Reuse the existing first user bubble `Apa bedanya 2NF dan 3NF?` and its existing AI reply `2NF menghapus data yang hanya bergantung pada sebagian kunci utama. 3NF menghapus data yang bergantung pada kolom non-kunci.` with source chip `Materi, hal. 9 sampai 11` as the reply state content; do not append a duplicate copy of that exchange.
- Add a hotspot from the typed state’s send button to this reply state.
- Keep bubbles/pills as component instances with overrides, and keep `images: 0`.

The authoritative AI reply copy is the static HTML chat transcript in `#msgs`, not the generic runtime string in the `#cf` submit handler. The prototype represents the pre-authored HTML content, not a real backend response.

## Interaction parity

- Preserve the existing navigation graph (landing ↔ login/register → home → upload/summary/flash/quiz/progress/profile, chat toggles, quiz buttons, upload buttons).
- Add only the two chat hotspots above. Verify no duplicate competing hotspots on the same clickable layer.
- Interaction targets must correspond to visible clickable areas; no zero-size or off-canvas hotspots.

## Verification / acceptance

A repair is complete only when all of the following pass:

1. `inspect_document` reports the expected frame count (31 baseline + 2 chat state frames unless equivalent states are implemented in-place), `images: 0`, components/instances intact, and no unexpected duplicate/off-canvas layers.
2. `get_node` / `inspect_document` checks confirm:
   - logo vectors on landing/login/register use C1 colors and geometry, no `MATERI` text inside the mark;
   - Google icon has four official G path colors and no colored-square children;
   - Component Strip copy matches HTML exactly;
   - text layers use Quicksand with explicit 500/600/700 styles and HTML-matching sizes/line heights;
   - no overlapping/colliding layers in the repaired frames.
3. `file.fontReport` / `text.missingFonts` show no missing fonts, or missing fonts are explicitly resolved before sign-off.
4. Screenshots (PNG) of every repaired frame are rendered and compared against the HTML screenshots in `screenshots/`; the two chat states are included.
5. Prototype traversal passes: landing → login → register → home → upload → summary → flashcard → quiz → progress → profile → chat typed → chat reply, plus back links.
6. The file is saved to `figcraft\TanyaMateri.figcraft`; reopening it with `file.open` / reload shows `dirty: false` and the same structure.
7. The FigCraft GUI window is refreshed or reopened with the saved file, titled `TanyaMateri - FigCraft`.

## Builder-check rulings

These decisions resolve questions raised during design review and are binding for the plan:

1. The static transcript in `index.html` `#msgs` is authoritative for the AI reply state. The generic `#cf` runtime reply is not used because the deliverable is a static prototype state, not live chat behavior.
2. The `TanyaMateri` wordmark belongs wherever the HTML uses it: landing nav (`20px/700`) and mobile app header (`16px/700`). HTML auth cards show only the C1 mark, so login/register must not gain a wordmark.
3. Chat reply frames reuse the existing first Q&A pair from the baseline; they must not append a second duplicate of that pair. Typed frames keep the baseline history intact.
4. Add chat states for both desktop and mobile chat frames that expose `Tulis pertanyaanmu`, so the clickable input works in both viewport variants.
5. Wire every visible `Tulis pertanyaanmu` input in the 31 baseline frames to the corresponding typed state. Replace only competing interactions attached to that input layer; do not alter unrelated hotspots.
6. Generate new HTML reference screenshots for JS-driven states that lack PNGs (Component Strip, upload loading, flashcard back, quiz explain, chat overlay). Reference screenshots may be produced by driving the page state in a browser without editing `index.html`; store them under `screenshots/figcraft-reference/`.
7. The running FigCraft GUI may be relaunched with the saved file after verification. This is required to satisfy the reopen/refresh acceptance criterion.
8. "No overlapping/colliding layers" means no unintended collisions. Intentional HTML overlaps (rotated book covers, floating labels, auth radial glows, chat panel over main) are preserved.

## Out of scope

- Changing HTML content or behavior.
- Adding real text input behavior, backend calls, or dynamic AI generation.
- Committing, pushing, or opening a PR.
- Replacing native vectors with raster images.
- Reworking the approved C1 logo concept.
