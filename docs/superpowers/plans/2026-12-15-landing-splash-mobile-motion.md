# Landing Polish, Splash Loader, Book Stage & Mobile Consistency Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Perbaiki bug ikon logo pada splash awal, hadirkan kembali panggung buku bergerak di hero landing dengan layout lebih penuh, aktifkan scroll-reveal + animasi dalam aplikasi, dan seragamkan tampilan mobile (termasuk login/register).

**Architecture:** Perbaikan berbasis token Editorial Study Desk (`globals.css`), `useId()` pada `Mark.tsx`, `SplashLoader` bertema cream/dark dengan fade-out halus, komponen `HeroBookStage` responsif, `ScrollReveal` dengan `.reveal.is-in` + stagger, serta perataan `100dvh` flex & input `text-base sm:text-sm` pada halaman auth dan animasi transisi di `AppShell`.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, Tailwind CSS, `lucide-react`.

---

### Task 1: Fix `Mark` `useId`, Redesign `SplashLoader`, & Restore Scroll/App Motion in `globals.css`
- Modify `src/components/Mark.tsx` (use `React.useId()` when `id` prop not explicitly fixed, keeping `Mark` SSR-safe)
- Modify `src/components/SplashLoader.tsx` (editorial backdrop, animated `Mark`, burnt-orange shimmer bar, clean fade-out, reduced-motion aware)
- Modify `src/components/ScrollReveal.tsx` (mark in-viewport elements immediately, trigger `.is-in` on scroll)
- Modify `src/app/globals.css` (`.reveal` / `.reveal.is-in` + stagger delays, `.tm-page-enter`, `.tm-tab-panel`, `.tm-stagger`, `.tm-splash-*`, `.tm-float-*`, `.tm-book-*`, reduced-motion overrides)
- Verify: `npx tsc --noEmit` & `npm run build`

### Task 2: Landing Page Full Layout & `HeroBookStage`
- Create `src/components/HeroBookStage.tsx` (3 buku materi bergerak + 3 floating study cards bertema Editorial Study Desk, responsif di semua viewport tanpa overflow)
- Modify `src/app/page.tsx` (perlebar container ke `max-w-7xl`, perbaiki header mobile 375px agar tidak sesak, pasang `HeroBookStage`, rapikan stagger `.reveal` di seluruh section)
- Verify: `npx tsc --noEmit` & `npm run build`

### Task 3: Mobile Consistency (Login/Register/Field) & In-App Animations
- Modify `src/components/ui/Field.tsx` (`text-base sm:text-sm` pada `Input` & `Textarea` agar mobile tidak auto-zoom)
- Modify `src/app/login/page.tsx` & `src/app/register/page.tsx` (`min-h-[100dvh] flex flex-col`, vertical centering konsisten di HP/tablet/desktop, spacing header mobile rapi)
- Modify `src/components/AppShell.tsx`, `src/app/app/page.tsx`, `src/components/LibraryGrid.tsx`, `src/components/MaterialWorkspace.tsx`, `src/app/app/progress/page.tsx`, `src/app/app/profile/page.tsx` (page enter, tab panel animation, stagger kartu/KPI)
- Verify: `node --experimental-strip-types --test src/lib/assistant.test.ts src/lib/quiz.test.ts`, `tsc --noEmit`, `npm run build`, dan smoke check HTTP.
