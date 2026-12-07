# TanyaMateri MVP Stabil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make TanyaMateri MVP (F1-F9 + image OCR) stable end-to-end with clear errors, basic material management, and consistent navigation/profile.

**Architecture:** Next.js App Router app with Supabase auth/db/storage and server-side AI routes. Keep existing route structure; add small API routes/components only where missing. Prefer minimal-risk fixes over refactors.

**Tech Stack:** Next.js 14.2 (App Router, TS), Supabase (`@supabase/ssr`), Gemini + Groq fallback (`src/lib/ai/provider.ts`), Tailwind/CSS globals.

**Spec:** User-approved option 1 (MVP stabil) in chat on 2026-12-06: finish core features, fix bugs, no URL import, no nice-to-have extras.

## Global Constraints
- Do not commit secrets; `.env.local` stays ignored.
- Keep UI aligned with existing TanyaMateri/FigCraft look (do not redesign).
- Gemini is primary; Groq is fallback (already implemented).
- Use Supabase schema in `supabase/schema.sql` (already run by user).
- No URL-material import, no dark mode/reminders/export PDF.

## Review Focus
- Upload fails with unclear error when storage/db/AI fails — user should see actionable Indonesian message.
- Deleting a material must not orphan navigation (redirect to library/home) and must respect RLS/ownership.
- AI generation (summary/quiz/flashcard/chat/explain) can return malformed JSON or timeout — route must return safe error, UI must not crash.
- Profile/nav links must not lead to dead ends; active nav state must match route.
- Mobile/desktop layout must not regress (sidebar/chat overlay).

---

### Task 1: Material deletion (API + UI)

**Files:**
- Create: `src/app/api/materials/[id]/route.ts`
- Modify: `src/components/MaterialWorkspace.tsx`
- Modify: `src/app/app/library/page.tsx` (optional small delete affordance not required; workspace is enough)

- [ ] Add `DELETE` handler in `src/app/api/materials/[id]/route.ts`: auth + ownership check, delete material row (`materials` cascade handles child rows), best-effort remove storage file if `storage_path` exists, return `{ok:true}`.
- [ ] Add "Hapus materi" action in `MaterialWorkspace.tsx` with confirm (`window.confirm`), call DELETE, then `router.push('/app/library')` + refresh; show error on failure.
- [ ] Verify TypeScript/build.

### Task 2: Profile page + nav consistency

**Files:**
- Create: `src/app/app/profile/page.tsx`
- Modify: `src/components/AppShell.tsx`

- [ ] Create profile page showing name/email, quick links (unggah materi, pustaka, progres), and logout button (client section) with existing styling.
- [ ] Update AppShell nav: make labels consistent and non-duplicate. Use: Materi (`/app`), Pustaka (`/app/library`), Progres (`/app/progress`), Profil (`/app/profile`), Keluar. Keep icons; active state correct.
- [ ] Verify build.

### Task 3: AI/provider + route robustness

**Files:**
- Modify: `src/lib/ai/provider.ts`
- Modify: `src/app/api/materials/[id]/summary/route.ts` (small)
- Modify: `src/app/api/materials/[id]/quiz/route.ts`
- Modify: `src/app/api/materials/[id]/flashcards/route.ts`
- Modify: `src/app/api/materials/[id]/explain/route.ts`
- Modify: `src/app/api/materials/[id]/chat/route.ts`

- [ ] Ensure Gemini-first multi-model fallback then Groq multi-model fallback (already mostly done); keep timeouts.
- [ ] Make JSON parsing resilient in routes (safe defaults when model returns partial JSON).
- [ ] Return clear Indonesian errors for timeout/rate limit/missing key.
- [ ] Verify build.

### Task 4: Workspace/library UX bug fixes

**Files:**
- Modify: `src/components/MaterialWorkspace.tsx`
- Modify: `src/app/app/library/page.tsx`
- Modify: `src/app/app/page.tsx` (only if needed)

- [ ] Disable generate buttons while loading; show progress/error messages.
- [ ] Handle empty extracted text / missing summary/quiz/cards gracefully.
- [ ] Ensure library empty/search states are clear (already mostly ok).

### Task 5: QA, build, push

**Files:**
- Modify: any files needed for bugs found

- [ ] Run `npm run build`.
- [ ] Smoke-check key routes compile; fix type/lint issues.
- [ ] Commit and push to `origin/main` (user requested). Do not include `.env.local`.
