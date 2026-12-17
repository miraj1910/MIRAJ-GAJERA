# Front-End & Theme Audit — Nexus Portfolio

**Project:** `/home/miraj/MIRAJ-GAJERA`  
**Date:** 2026-12-06  
**Scope:** Every public and admin route, the theme system, responsive behaviour, accessibility, and front-end resilience.  
**Method:** Static code review + Playwright (Chromium 159) at 375×812, 768×1024, and 1440×900; 21 full-page screenshots; axe-core WCAG 2.1 AA + best-practice runs; manual keyboard, contrast, font, reduced-motion, and no-JS checks.  
**Status:** No application code was changed. This document is the only new file.

---

## 0. TL;DR

The site has a **strong, distinctive dark-terminal identity**. The home hero, project detail page, and admin screens all feel like one product. The visual direction is good; the problem is that the theme is **not yet a system**. It is a collection of Tailwind utilities, CSS rules, and hardcoded colours, so changing it will produce inconsistent results unless the foundation is cleaned up first.

**Biggest blockers before a redesign:**

1. **Both modals are positioned incorrectly** because `position: fixed` is trapped inside ancestors with `filter`/`backdrop-filter`. The profile preview covers the hero instead of the viewport; the delete dialog is completely off-screen on mobile after scrolling.
2. **The `/logs` page overflows horizontally on every common phone width** (320–414 px). The heading is clipped on both sides.
3. **The site is invisible without JavaScript**, and **`prefers-reduced-motion` is ignored by Framer Motion**. First paint is also intentionally blank for ~420 ms.
4. **The 404 page is the default white Next.js page**, which breaks the theme completely.
5. **The intended fonts are not actually loaded.** The site renders in Noto Sans / DejaVu Sans Mono on this machine, not Inter / IBM Plex Mono. The theme is therefore OS-dependent.
6. **The admin delete modal is not keyboard-accessible**, and its red confirm button fails contrast.

**Recommended order:** fix the six blockers, then tokenise colours/fonts/spacing, then redesign. If you redesign first, every colour and font change will still require manual hunting.

### Audit scorecard (opinion, not a formal standard)

| Area | Score | Notes |
|---|---:|---|
| Visual identity | 8/10 | Memorable, coherent, well-suited to an embedded/software portfolio |
| Theme maintainability | 4/10 | Two global files, but many hardcoded values and no semantic tokens |
| Responsive layout | 6.5/10 | Mostly solid; one serious overflow bug and modal positioning failures |
| Accessibility | 5.5/10 | Good basics (labels, alt text, focus ring, reduced-motion CSS) undermined by keyboard/modal/contrast issues |
| Resilience | 4/10 | No-JS blank page, unthemed 404, no error/loading boundaries, JS motion ignores user preference |

---

## 1. What the current theme is

### 1.1 Design DNA

The visual language is **“engineer’s terminal / hacker portfolio”**:

- Near-black backgrounds with a subtle green radial glow.
- Neon green (`#00ff57`) as the single accent.
- Monospace labels, uppercase tracking, `>_` prompts, underscores instead of spaces.
- Dashed “repository” panels and solid `terminal-border` cards.
- macOS-style traffic-light dots in the profile window.
- A fixed scanline overlay.
- Sharp, mostly square surfaces with 4 px button radii.
- Subtle green glow on primary CTAs.
- Framer Motion fades, blur-in page transitions, and scroll reveals.

This is a real identity, not a generic Tailwind template. Keep the identity; fix the plumbing.

### 1.2 Palette

Defined in `tailwind.config.ts`:

| Token | Hex | Intended use | Notes |
|---|---|---|---|
| `shell.black` | `#050605` | Page base, inputs, dark text on green | Used 19 times |
| `shell.base` | `#090a0a` | Body gradient midpoint | **Unused as a utility** |
| `shell.panel` | `#111213` | Card/panel surface | Used once |
| `shell.soft` | `#151718` | Soft surface | **Unused** |
| `shell.border` | `#2a2c2e` | Border colour | **Unused** |
| `shell.muted` | `#7d8490` | Secondary text | Used 26 times |
| `shell.text` | `#f2f4f0` | Primary text | Used 25 times |
| `shell.green` | `#00ff57` | Accent, CTAs, status | Used 46 times |

Hardcoded colours outside the palette:

| Value | Where | Why it matters |
|---|---|---|
| `#d4d6db` | `components/portfolio.tsx:346` profile body text | Won’t change with `shell.text` |
| `#aeb5bd` | `components/portfolio.tsx:380` philosophy quote | Won’t change with `shell.muted` |
| `#101814` | `components/portfolio.tsx:460` CTA gradient endpoint | Won’t change with `shell.panel` |
| `#ff5f57`, `#ffbd2e`, `#28c840` | `components/portfolio.tsx:339-341` traffic lights | Decorative macOS colours; stay fixed if theme changes |
| `red-400` (`#f87171`) | `components/admin-login-form.tsx:88` login error | Default Tailwind red, not a theme token |
| `red-500` (`#ef4444`) | `components/admin-project-manager.tsx:448` delete button | Default Tailwind red, not a theme token |
| `white` | Delete button text | Default Tailwind white |
| `#050605` | `app/globals.css:17,25,26`; `app/layout.tsx:35` | Duplicated instead of referencing a token |
| `#00ff57` | `app/globals.css:49,85`; placeholder SVG | Duplicated accent |
| `rgba(...)` | `globals.css` borders, panels, scanline, selection | Not tokenised |
| `rgba(0,255,87,0.18)` | `tailwind.config.ts:40` `shadow-glow` | Glow stays green if accent changes |

**Contrast checks** (manual WCAG calculation, because axe could not read the gradient background):

| Pair | Ratio | Result |
|---|---:|---|
| `#7d8490` muted on `#111213` panel | 4.98:1 | Passes AA for normal text, but 10 px labels are still hard to read |
| `#f2f4f0` text on `#111213` panel | 16.94:1 | Excellent |
| `#00ff57` green on `#111213` panel | 13.79:1 | Excellent |
| `#050605` button text on `#00ff57` | 14.92:1 | Excellent |
| `#f87171` login error on `#111213` | 6.78:1 | Passes |
| `#ffffff` on `#ef4444` delete button | **3.76:1** | **Fails AA** for 12 px bold text |
| `#ffffff` on `#f87171` delete hover | **~2.7:1** | **Fails worse on hover** |
| White 12% border on `#111213` | **1.38:1** | **Fails 3:1** for input/button boundaries |
| White 15% border on `#111213` | **1.55:1** | **Fails 3:1** for secondary button boundaries |

### 1.3 Typography

**Intended fonts**

- Sans: Inter (`--font-inter`)
- Mono: IBM Plex Mono / Space Mono (`--font-space-mono`)

**Actual fonts on this machine**

Playwright CDP reported:

- H1 / body: **Noto Sans**
- Mono labels / profile body: **DejaVu Sans Mono**
- No Inter or IBM Plex Mono font requests were made; the only font request was Next.js’s dev-tool Geist (`/__nextjs_font/geist-latin.woff2`).
- `document.fonts` only contained Next.js dev-tool Geist faces, not Inter or IBM Plex Mono.

So the theme is **not reproducible across operating systems**. On a machine without Inter/IBM Plex Mono installed, the design falls back to whatever the OS provides. If you add the real fonts later, line breaks and spacing will shift because the metrics change.

**Type scale in use**

| Role | Size | Notes |
|---|---|---|
| Home H1 | `clamp(2rem, 11vw, 4.72rem)` mobile; `clamp(2rem, 5.2vw, 4.72rem)` ≥640 | 74.88 px at 1440 |
| Project detail H1 | `clamp(2.2rem, 5vw, 4.3rem)` | 68.8 px at 1440 |
| Admin/page H1 | 24 px | `text-2xl` |
| Section title | 16 px mobile / 22 px ≥640 | Mono, uppercase, wide tracking |
| Project card title | 18 px | Mono |
| Body | 16 px / 18 px | Sans |
| Profile body | 15 px mobile / 16 px ≥640 | Mono, 1.75 line-height |
| Labels | 10–12 px | Mono, uppercase, 0.14–0.35em tracking |
| Admin inputs | 14 px | Causes iOS Safari zoom on focus |

**Hierarchy inconsistency:** the home H1 is the only large sans-serif heading. Project detail, admin, and section headings are mono. That can be intentional (editorial hero vs terminal UI), but it should be documented as a rule, not accidental.

### 1.4 Layout and spacing

- **Content rail:** `min(100% - 32px, 1232px)`; `min(100% - 24px, 1232px)` below 640 px.
  - 375 px viewport → 351 px rail (12 px each side)
  - 320 px → 296 px rail
  - 768 px → 736 px
  - 1440 px → 1232 px
- **Header:** 70 px main bar + 42 px mobile nav + 1 px border = **113 px mobile**, **71 px desktop**.
- **Top offsets are not consistent:**
  - Hero: `pt-[132px] md:pt-[84px]` → 19 px / 13 px below header
  - System profile: `pt-[150px] md:pt-[124px]` → 37 px / 53 px
  - Repository: `pt-[150px] md:pt-[122px]` → 37 px / 51 px
  - Contact CTA: `py-[150px] md:py-[132px]`
  - Project detail / admin / login: `pt-[150px] md:pt-[122px]`
- **Grids:**
  - Profile: `lg:grid-cols-[1fr_389px]`
  - Repository: 1 / 2 / 3 columns at base / md / xl
  - Project detail: `lg:grid-cols-[1fr_360px]`
  - Admin: `lg:grid-cols-[430px_1fr]`

The layout works, but the spacing is made of one-off arbitrary values. A page shell with a header offset token would remove the 13–61 px inconsistency.

### 1.5 Surfaces and effects

- `.terminal-border`: 1 px white/12 border + panel background at 86% opacity.
- `.dashed-panel`: 1 px dashed white/16 border + near-black 50% background.
- `.scanline`: fixed overlay, 4 px repeating lines, opacity 0.18, `mix-blend-mode: overlay`, z-index 60.
- `shadow-glow`: green glow, `0 18px 45px rgba(0,255,87,0.18)`.
- `shadow-panel`: `0 28px 90px rgba(0,0,0,0.45)`.
- Radii: square panels, 4 px buttons (`rounded`), 2 px dashed panel (`rounded-sm`), full circles for avatars/traffic lights.

### 1.6 Motion

- Page transition: opacity 0→1, y 18→0, blur 8→0, 420 ms, `AnimatePresence mode="wait"` (exit + enter ≈ 840 ms).
- Hero: staggered fade-up.
- Profile: `whileInView` fade-up, once.
- Contact CTA: `whileInView` fade-up.
- Nav items: `whileTap` scale 0.94 on a wrapper `motion.div`.
- Profile modal: overlay fade + inner scale/fade.
- CSS reduced-motion block shortens CSS animations/transitions, but **does not affect Framer Motion’s JS animations**.

### 1.7 Page/component inventory

| Route | File | Main UI | Theme notes |
|---|---|---|---|
| `/` | `app/page.tsx` | `Hero` + `SystemProfile` | Strongest visual page; no featured projects/contact |
| `/about` | `app/about/page.tsx` | `SystemProfile` only | No page intro or H1; duplicates home section |
| `/projects` | `app/projects/page.tsx` | `RepositoryTabs` | No H1; flat heading outline; empty space with one project |
| `/projects/[slug]` | `app/projects/[slug]/page.tsx` | Detail hero, description, tech, features, links | Good hierarchy; hero crops screenshots with `object-cover` |
| `/logs` | `app/logs/page.tsx` | `ContactCta` only | No H1; mobile overflow; “LOGS” leads to a contact CTA |
| `/admin/login` | `app/admin/login/page.tsx` | `AdminLoginForm` | Clean card; 14 px input; 1 px focus border |
| `/admin/projects` | `app/admin/projects/page.tsx` | `AdminProjectManager` | Dense but consistent; green errors; broken delete modal on mobile |
| 404 | **missing** | Next.js default | White page; breaks theme |
| Error/loading | **missing** | Next.js defaults | No themed error or loading state |

---

## 2. Theme control map — where to edit what

### 2.1 The two global files

| File | What it controls | Change here for |
|---|---|---|
| `tailwind.config.ts` | `shell.*` colours, `mono`/`sans` font stacks, `glow`/`panel` shadows | Palette, font families, shadow glow |
| `app/globals.css` | `color-scheme`, font variables, `html`/`body` background, selection, global transitions, `content-rail`, `.scanline`, `.terminal-border`, `.dashed-panel`, `.focus-ring`, mobile rail, reduced motion | Page background, card surfaces, scanline, focus ring, rail width, global motion |

### 2.2 Component-level controls

| File | What it controls |
|---|---|
| `app/layout.tsx` | Metadata, `themeColor`, body shell, scanline mount, font classes (currently none) |
| `components/site-shell.tsx` | Fixed header + page transition wrapper (`motion.main` with `filter: blur(...)`) |
| `components/portfolio.tsx` | Header, nav, profile modal, hero, system profile, repository cards, contact CTA |
| `components/admin-login-form.tsx` | Login card, password field, error state |
| `components/admin-project-manager.tsx` | Admin form, file input, project cards, delete modal, status messages |
| `app/projects/[slug]/page.tsx` | Project detail layout, tech chips, feature list, link buttons |
| `app/logs/page.tsx`, `app/about/page.tsx`, `app/projects/page.tsx` | Page composition only |
| `public/uploads/logo.jpeg` | Brand image (1200×1600, 184 KB) |
| `public/uploads/projects/placeholder.svg` | Placeholder with hardcoded `#0b0d0c`, `#2a2c2e`, `#00ff57` |

### 2.3 What cascades and what does not

This is the most important table for theme work.

| If you change… | Automatically updates… | You must still edit… |
|---|---|---|
| `shell.green` in Tailwind | All `text-shell-green`, `bg-shell-green`, `border-shell-green` utilities | `shadow-glow` rgba, `.focus-ring` outline, `::selection`, body radial glow, `themeColor`, placeholder SVG, traffic-light colours if you want them themed |
| `shell.black` / `shell.base` | `bg-shell-black`, `text-shell-black` utilities | `html` background, body gradient, `.terminal-border` rgba, `.dashed-panel` rgba, header alpha, input backgrounds, 404/error pages |
| `shell.text` / `shell.muted` | `text-shell-text`, `text-shell-muted` utilities | `#d4d6db`, `#aeb5bd`, `red-400`, `red-500`, `white`, placeholder text |
| `fontFamily` in Tailwind | `font-sans` / `font-mono` utilities | `:root` font variables, `app/layout.tsx` font classes, actual font files/loader |
| `boxShadow.glow` | `shadow-glow` utilities | Nothing else if the rgba is updated |
| `content-rail` | Page width everywhere | Header mobile nav `-mx-3` alignment, hero max-width, project detail max-width |
| Button radius | `rounded` utilities | `.terminal-border`/`.dashed-panel` have no radius; modal/panel corners remain square |
| Top padding utilities | That page only | Nothing global; but every page repeats a different value |
| `themeColor` | Browser UI on mobile | `color-scheme`, meta theme-color if adding a toggle |

### 2.4 Hardcoded-colour inventory

Use this as the replacement checklist:

```text
app/globals.css:17,25,26,27,49,50,64,70,71,75,76,85
components/portfolio.tsx:339,340,341,346,380,460
app/layout.tsx:35
components/admin-login-form.tsx:88
components/admin-project-manager.tsx:448
tailwind.config.ts:40
public/uploads/projects/placeholder.svg (fill/stroke values)
```

### 2.5 Missing theme files

There is no:

- `app/not-found.tsx`
- `app/error.tsx`
- `app/global-error.tsx`
- `app/loading.tsx`
- `app/icon.*` / `favicon.ico`
- `app/opengraph-image.*`
- theme documentation in `README.md`

These are not optional polish if the site is presented as a finished portfolio. The 404 is the most visible gap.

---

## 3. Page-by-page audit

### 3.1 Home `/`

**Good**

- Clear, confident hero; the green “Efficient” accent is well placed.
- Strong type scale and generous whitespace.
- Terminal profile card and status sidebar feel cohesive.
- Social links have accessible labels; CTA is 48 px high.

**Issues**

- `SYSTEM_PROFILE` is a `div`, not a heading. The page outline is H1 → “CURRENT_STATUS” H2 → “CORE_PHILOSOPHY” H2; the section title is missing from the outline.
- Hero starts only 19 px below the mobile header; it feels cramped compared with the 37–61 px used elsewhere.
- The H1 uses `sm:whitespace-nowrap` inside `max-w-[980px]`; at 1440 px the text is wider than the max-width (though still inside the rail). It is not clipped, but the max-width is not actually constraining the line.
- Below-fold `SystemProfile` is `opacity: 0` until `whileInView` fires. In a full-page screenshot the section is blank; in print or no-JS it stays invisible.
- The underlined “React and Next.js” text looks like a link but is not interactive.

### 3.2 About `/about`

**Good**

- Reuses the strongest section; consistent with home.

**Issues**

- **No H1.** axe reports `page-has-heading-one`.
- The visual page title `SYSTEM_PROFILE` is a `div`, so the first heading is “CURRENT_STATUS” at 10 px.
- It is essentially the home profile section without the hero; there is no “About” introduction, timeline, or unique content.
- Page `<title>` is identical to home.

### 3.3 Projects `/projects`

**Good**

- Repository panel and cards fit the theme.
- Empty state is themed.
- Card CTA is clear.

**Issues**

- **No H1.** axe reports `page-has-heading-one`.
- Heading outline is H2 “PROJ_REPOSITORY” → H2 project title; cards should be H3 under the repository H2.
- With one project, the 3-column grid leaves a large empty dashed area. The layout is data-dependent; use `auto-fit`/`minmax` or a centred single card.
- The first project image is the LCP on mobile but is lazy-loaded; Next.js logs an LCP warning. Add `priority` to the first card image.
- Page `<title>` is identical to home.
- Project title/short description have no `break-words`; a long admin-entered title can overflow.

### 3.4 Project detail `/projects/[slug]`

**Good**

- Strong hierarchy: label → H1 → image → description → side panels.
- H1 is a real heading; sections use H2.
- Tech chips, feature list, and link buttons are consistent.
- `priority` on the hero image is correct.

**Issues**

- `object-cover` crops real screenshots; for a portfolio, `object-contain` on a dark surface may present full screenshots better. The placeholder looks fine because it is 16:9.
- On mobile, `BACK_TO_PROJECTS` stretches full width because the parent is `flex-col` with default `items-stretch`; it looks like a primary action rather than a back link.
- Tech chips are 10 px uppercase; readable but small.
- `<aside>` inside `<main>` triggers axe’s `landmark-complementary-is-top-level` best-practice warning. Use a `div` or move the aside outside `main`.
- Long unbroken project titles have no `break-words`.

### 3.5 Logs `/logs`

**Good**

- The contact CTA is visually strong and consistent.
- Gmail compose link and send icon are clear.

**Issues**

- **No H1.** axe reports `page-has-heading-one`.
- **Horizontal overflow at every common phone width** (see F2). The heading is clipped on both sides.
- “LOGS” leads to a contact CTA, not logs. Either rename the nav item to `CONTACT` or add actual log entries; the current label is misleading.
- `py-[150px]` creates a lot of empty space above and below a single card.
- The CTA gradient endpoint `#101814` is hardcoded.

### 3.6 Admin login `/admin/login` and `/admin`

**Good**

- Clean, focused card; real H1; 44 px input and button.
- Error uses `role="alert"` and red-400, which passes contrast (6.78:1).
- Disabled state changes the button label to “AUTHENTICATING…”.

**Issues**

- Input uses `outline-none` + 1 px green border on focus. The default focus ring is removed; the replacement is only a 1 px colour change.
- Input font-size is 14 px; iOS Safari zooms the page when it receives focus.
- No `autoComplete="current-password"`.
- The disabled button has no visual disabled style beyond the text change.
- Page `<title>` is the root title, not “Admin Login”.

### 3.7 Admin projects `/admin/projects`

**Good**

- Consistent terminal surfaces, mono labels, and green primary action.
- Form labels wrap the inputs, so they are properly associated.
- File limits and accepted formats are explained.
- Delete confirmation copy is clear.

**Issues**

- **Delete modal is off-screen on mobile after scrolling** (F1). On desktop it is visible, but the header remains above the backdrop and background scroll is not locked.
- **Modal is not keyboard-accessible**: focus stays on the `DELETE` button behind the modal; Tab goes `CANCEL` → `CONFIRM_DELETE` → Next.js portal → `BODY` → header; Escape does nothing.
- **All status messages are green**, including `SAVE_FAILED`, `DELETE_FAILED`, and network errors. Errors look like success.
- Status messages have no `role="status"`/`aria-live`, so screen readers do not announce them.
- **Edit on mobile does not scroll to the form.** The form is at the top of a 2035 px page; tapping `EDIT` on a card near the bottom silently populates an off-screen form.
- File input keeps native browser chrome; the “Choose files” button is green but the rest of the control is inconsistent across browsers.
- Required fields are not marked. Only slug, features, and GitHub URL are optional, but users cannot tell.
- Disabled buttons have no `disabled:opacity-*`/cursor style.
- Inputs use 14 px text (iOS zoom) and 1 px focus borders.
- The project list has no H2; card titles are H3 under the “ADD_PROJECT” H2, which is not their parent section.
- Delete confirm button: white on `red-500` = 3.76:1 (fails); hover `red-400` is worse.
- The overlay uses `bg-black/75`, while the profile modal uses `bg-shell-black/[0.86]`; backdrop opacity is inconsistent.

### 3.8 404 / error / loading

- `GET /does-not-exist` returns the default Next.js 404: **white background, black text**, with the dark header still on top. It is jarring and looks broken.
- There is no custom `error.tsx` or `global-error.tsx`; a runtime error will likely show another unthemed default.
- There is no `loading.tsx`; dynamic project/admin routes have no skeleton or progress state.

### 3.9 Favicon / social metadata

- `/favicon.ico` returns **404**.
- No `app/icon.*`, `apple-icon`, or web manifest.
- Root metadata has no Open Graph image; project detail sets one, but the home/about/projects/logs pages have no share image.
- Page titles for home/about/projects/logs/admin are all `Nexus Portfolio | Embedded Systems & Software`; only project detail is unique.

---

## 4. Findings by severity

### P0 — fix before any theme redesign

#### F1. Modals are trapped by CSS containing blocks

**Severity:** Critical  
**Files:** `components/portfolio.tsx:139,176`; `components/site-shell.tsx:32-39`; `components/admin-project-manager.tsx:410-412`

**Evidence**

- Header has `backdrop-blur-xl` → computed `backdrop-filter: blur(24px)`. A `backdrop-filter` ancestor becomes the containing block for `position: fixed` descendants.
- Profile modal overlay measured:
  - Desktop: **1440×70 px** (header height), inner circle 430×430 at `y=0`.
  - Mobile: **375×112 px** (header + mobile nav), inner circle 293×293 at `y=0`.
- `motion.main` animates to `filter: blur(0px)` and keeps that value. `filter` also creates a containing block.
- Admin delete dialog measured at `y=-334` when the page was scrolled to `scrollY=1223`; it was completely above the viewport.
- Header (z-50) paints above the admin modal (z-50 inside main’s stacking context), so the header remains interactive while the modal is open.

**Impact**

- Profile preview is not a modal: it overlays the hero, has no full-screen backdrop, and its close button can be hard to see.
- Delete confirmation disappears on mobile after scrolling; the user sees a dimmed page but no dialog.
- Keyboard/screen-reader users can tab into the header behind the dialog.
- Any future `position: fixed` element inside `main` will have the same bug.

**Fix**

1. Render both modals through a React portal to `document.body`, outside the header and `main`.
2. Remove `filter` from `pageVariants` (or set it to `none` after the animation) so `main` is not a containing block.
3. Use a shared `<Modal>` component with:
   - portal
   - focus trap
   - initial focus
   - Escape to close
   - restore focus
   - `inert`/`aria-hidden` on background
   - body scroll lock
   - z-index above header and scanline
4. Prefer removing `backdrop-blur` from the header if the profile modal must stay inside it; a portal is cleaner.

#### F2. `/logs` overflows horizontally on phones

**Severity:** Critical  
**File:** `components/portfolio.tsx:452-478`

**Evidence**

| Viewport | Document width | Overflow |
|---|---:|---:|
| 320 px | 341 px | +21 px |
| 360 px | 377 px | +17 px |
| 375 px | 393 px | +18 px |
| 414 px | 434 px | +20 px |
| 720 px+ | no overflow | — |

The H2 measured 361 px wide at 320 px and 411 px at 375 px, with `left: -21/-18`. The string `INITIATE_TRANSMISSION?` has no break opportunity at the underscore, and the flex column’s default `min-width: auto` lets the heading expand to its max-content width. `break-words` cannot help because the item itself is wider than the container.

**Fix**

- Add `w-full max-w-full` and `[overflow-wrap:anywhere]` (or `break-all`) to the H2.
- Or remove the flex column centring and use a block wrapper with `text-center`.
- Reduce the mobile clamp from `8vw` to ~`6.5vw` as a safety net.
- Add `min-w-0` to the flex parent.
- Remove `overflow-x: hidden` from `body` after fixing the root cause; it currently hides the bug instead of solving it.
- Test at 320 px, not just 375 px.

#### F3. No-JS blank site + reduced-motion ignored + blank first paint

**Severity:** Critical  
**Files:** `components/site-shell.tsx:7-43`; `components/portfolio.tsx:258-321,330-386,455-478`; `app/globals.css:94-103`

**Evidence**

- Server-rendered `<main>` has `style="opacity:0;filter:blur(8px);transform:translateY(18px)"`.
- With JavaScript disabled, the page remains blank: the H1 exists in the DOM but `main` is fully transparent.
- With `prefers-reduced-motion: reduce`, Framer Motion still animates:
  - 242–331 ms: `main` opacity 0, blur 8 px, translateY 18 px
  - 414 ms: opacity 0.03
  - 497 ms: opacity 0.76
  - 662 ms: opacity 0.99
- The first paint is intentionally blank for ~420 ms even on a fast local server.

**Impact**

- If JS fails, the entire portfolio is invisible.
- Motion-sensitive users still get blur/translate animations.
- LCP is delayed by the page-transition opacity.
- `whileInView` content is invisible until intersection; print and some crawlers may see blank sections.

**Fix**

- Use `initial={false}` on the first mount of `motion.main`, or drive the page transition with CSS that has a no-JS fallback.
- Wrap the app in `<MotionConfig reducedMotion="user">` (Framer Motion 11 supports this) or use `useReducedMotion()` to skip variants.
- Remove `filter` from the page transition; if blur is essential, apply it only while animating and clear it to `none`.
- For `whileInView`, provide a CSS fallback or set `initial={false}` when reduced motion is requested.
- Test with JavaScript disabled and with `reducedMotion: "reduce"`.

#### F4. 404 and error states are unthemed

**Severity:** High  
**Files:** missing `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`

**Evidence**

- `/does-not-exist` renders a white page with black text and the dark header.
- `document.body` background is `rgb(255,255,255)`; text is `rgb(0,0,0)`.
- No custom 404 exists.

**Fix**

- Add `app/not-found.tsx` using the same content rail, terminal panel, mono label, H1, and a `BACK_TO_HOME` button.
- Add `app/error.tsx` (client) with a themed error card and `reset()` button.
- Add `app/global-error.tsx` with a minimal themed fallback.
- Add `app/loading.tsx` or route-level loading states for dynamic pages.

#### F5. The intended fonts are not loaded

**Severity:** High  
**Files:** `tailwind.config.ts:22-38`; `app/globals.css:5-8`; `app/layout.tsx:44-48`

**Evidence**

- No `next/font` import and no `@font-face`.
- `--font-inter` is `"Inter", "Segoe UI", system-ui, sans-serif`; `--font-space-mono` is `"IBM Plex Mono", "Space Mono", ...`.
- CDP platform fonts: **Noto Sans** for H1/body, **DejaVu Sans Mono** for mono text.
- No Inter/IBM Plex Mono requests; the only font request was Next.js’s dev-tool Geist, and `document.fonts` only has Next dev Geist faces.

**Impact**

- The theme looks different on every OS.
- If you add real fonts later, layout shifts and line breaks change.
- The mono labels are not the intended IBM Plex Mono.
- The `font-black` 900 H1 is synthesized from a 700 face on this machine.

**Fix**

- Use `next/font/google` for Inter and IBM Plex Mono, or `next/font/local` with self-hosted files.
- Add the variable classes to `<html>` in `app/layout.tsx`.
- Map Tailwind `sans`/`mono` to `var(--font-inter)` / `var(--font-mono)`.
- Keep `display: "swap"` and a metric-compatible fallback.
- CSP already allows `font-src 'self' data:`, so self-hosted Next fonts work.

#### F6. Admin delete modal is inaccessible and its danger button fails contrast

**Severity:** High  
**File:** `components/admin-project-manager.tsx:410-458`

**Evidence**

- Focus remains on the `DELETE` button behind the dialog when it opens.
- Tab sequence: `CANCEL` → `CONFIRM_DELETE` → `NEXTJS-PORTAL` → `BODY` → header profile button → brand → nav.
- Escape does not close the dialog.
- Body scroll is not locked.
- Header remains above the backdrop.
- `CONFIRM_DELETE` is white on `#ef4444` = **3.76:1**; hover `#f87171` is worse.
- No `aria-describedby` on the dialog.

**Fix**

- Use the shared modal pattern from F1.
- Move initial focus to `CANCEL` (the safe action), trap focus, Escape to close, restore focus to the triggering `DELETE` button.
- Add `inert` to the page behind the modal.
- Use a danger token with a darker red (`#b91c1c` with white = 6.47:1) or dark text on a bright red.
- Add `aria-describedby` for the consequence text.
- Use `role="alertdialog"` if you want the destructive nature announced.

---

### P1 — fix during the theme foundation

#### F7. Heading hierarchy is incomplete

**Severity:** High  
**Files:** `components/portfolio.tsx:56-74,326-389,391-450,452-478`; page files

**Evidence**

- axe `page-has-heading-one` on `/about`, `/projects`, `/logs`.
- `SectionTitle` renders a `div`, so `SYSTEM_PROFILE` is not in the outline.
- Home outline: H1 → H2 “CURRENT_STATUS” → H2 “CORE_PHILOSOPHY”; the section title is missing.
- Projects: H2 “PROJ_REPOSITORY” → H2 project title (should be H3).
- Admin: H1 “PROJECT_ADMIN” → H2 “ADD_PROJECT” → H3 project title; the H3 is in the list, not under “ADD_PROJECT”.
- Logs: only H2 “INITIATE_TRANSMISSION?”.

**Fix**

- Add a real H1 to each page (`ABOUT`, `PROJECTS`, `LOGS`/`CONTACT`).
- Make `SectionTitle` render an H2 by default; on pages where it is the page title, render H1.
- Make project cards H3 under the repository H2.
- Add an H2 for the admin project list.
- Hide the decorative `>_` prefix from screen readers or include it in an `aria-label`.

#### F8. Active nav is colour-only and has no `aria-current`

**Severity:** Medium  
**File:** `components/portfolio.tsx:230-253`

**Evidence**

- On `/projects`, the `PROJECTS` link is green; all links have `aria-current: null`.
- The active state is conveyed only by colour, which fails WCAG 1.4.1 Use of Color.

**Fix**

- Add `aria-current={pathname === item.href ? "page" : undefined}`.
- Add a non-colour cue: underline, a small green bar, a background pill, or a `>` prefix.
- Keep the green colour as reinforcement.

#### F9. Nav wrappers create duplicate tab stops

**Severity:** Medium  
**File:** `components/portfolio.tsx:238-250`

**Evidence**

- Each `Link` is wrapped in `<motion.div whileTap={{ scale: 0.94 }}>`.
- Framer Motion adds `tabIndex=0` to the wrapper for keyboard tap support.
- Tab order: `DIV ABOUT` (default 1 px light outline) → `A ABOUT` (green focus ring) → `DIV PROJECTS` → `A PROJECTS` → …
- Three extra stops per nav, with an inconsistent focus style.

**Fix**

- Use `motion.create(Link)` or `motion(Link)` so the gesture is on the link itself.
- Or set `tabIndex={-1}` on the wrapper and keep `whileTap` only for pointer users.
- Remove the default outline from the wrapper if it remains focusable.

#### F10. Tap targets are too small

**Severity:** Medium  
**Files:** `components/portfolio.tsx`, `components/admin-project-manager.tsx`

**Evidence**

| Control | Size |
|---|---|
| Desktop nav links | 55×14, 89×14, 44×14 |
| Social icons | 22×22 |
| Header profile button | 32×32 mobile / 36×36 desktop |
| Brand link | 140×28 |
| Admin `EDIT` / `DELETE` | 61×36 / 77×36 |
| Admin `LOG_OUT` | 85×40 |
| Project `VIEW_PROJECT` | 36 px high |
| Project detail `BACK_TO_PROJECTS` / `LIVE_DEMO` | 150×40 / 97×40 |
| Modal close | 36×36 |

WCAG 2.5.8 requires at least 24×24 CSS px; 44×44 is the comfortable mobile target. The nav text itself is only 14 px high, so the clickable area is much smaller than it looks.

**Fix**

- Give nav links `py-2.5`/`min-h-11` and negative margin compensation to keep the visual rhythm.
- Wrap social icons in `p-2.5` or `size-11` hit areas.
- Make header profile button `size-11`.
- Use `h-11` for all admin/project buttons; keep 36 px only for dense desktop tables if you add a larger invisible hit area.
- Add `min-h-11` to modal close.

#### F11. Input boundaries and focus indicators are too weak

**Severity:** Medium  
**Files:** `components/admin-login-form.tsx:55-78`; `components/admin-project-manager.tsx:481-516`

**Evidence**

- Input border: `border-white/[0.12]` on `#050605` → ~1.30:1 against the input background, ~1.38:1 against the panel. WCAG 1.4.11 wants 3:1 for UI component boundaries.
- Secondary button border: white/15 → ~1.55:1.
- Inputs use `outline-none`; focus is only a 1 px green border. That is likely below the 2 px perimeter / area requirement of WCAG 2.4.11.
- Inputs are 14 px, causing iOS Safari zoom.

**Fix**

- Use a 3:1 border token, e.g. white/35 (`#646566`, 3.21:1) or a solid `#4a4d50`.
- Add `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shell-green` to inputs and textareas.
- Set `text-base` (16 px) on mobile inputs; use `sm:text-sm` if you want density on desktop.
- Keep the green border as an additional cue, not the only one.

#### F12. Admin status messages are all green and not announced

**Severity:** Medium  
**File:** `components/admin-project-manager.tsx:328-332`

**Evidence**

- `SAVE_FAILED`, `DELETE_FAILED`, `SAVE_FAILED_NETWORK`, and `PROJECT_RECORD_SAVED` all use `text-shell-green`.
- The `<p>` has no `role="status"` or `aria-live`.

**Fix**

- Add `messageTone: "success" | "error"` state.
- Success: green/`role="status"`.
- Error: danger red or amber/`role="alert"`.
- Add an icon or `ERROR:` prefix so colour is not the only cue.

#### F13. Editing on mobile leaves the form off-screen

**Severity:** Medium  
**File:** `components/admin-project-manager.tsx:155-169`

**Evidence**

- At 375 px, `/admin/projects` is 2035 px tall; the form is at the top, the project cards near the bottom.
- Tapping `EDIT` on a card populates the form at the top, but the viewport stays at the card.
- The only feedback is the form heading changing off-screen.

**Fix**

- `formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })` after `editProject`.
- Or use a sticky form on desktop and a modal/drawer editor on mobile.
- Add a visible “Editing: first” status near the card or a toast.

#### F14. Typography is too small in places and inconsistent across pages

**Severity:** Medium  
**Files:** `components/portfolio.tsx`, `components/admin-project-manager.tsx`, `app/projects/[slug]/page.tsx`

**Evidence**

- 10 px uppercase labels with 0.28–0.35em tracking (`CURRENT_STATUS`, `CORE_PHILOSOPHY`, tech chips, file-limit help).
- 12 px uppercase nav labels.
- 14 px admin inputs (iOS zoom).
- Home H1 is sans; project/admin H1 is mono.
- Project description line length can reach ~100 characters on desktop.
- Home H1 line-height 0.98 is very tight for multi-line mobile text.

**Fix**

- Set a minimum 12 px for labels; 10 px only for non-essential decoration.
- Use 16 px inputs on mobile.
- Decide the display rule: “hero = sans, UI headings = mono” or “all headings = mono”; document it.
- Add `max-w-prose` to long descriptions.
- Use line-height 1.02–1.05 for the home H1.

#### F15. Top spacing is inconsistent

**Severity:** Medium  
**Files:** all page components

**Evidence**

- Hero 19/13 px below header; profile 37/53; repository 37/51; contact 37/61; admin/detail 37/51.
- Values are arbitrary (`pt-[150px]`, `md:pt-[124px]`, `md:pt-[122px]`, `md:pt-[84px]`, `py-[132px]`).

**Fix**

- Define `--header-height` (113 px mobile, 71 px desktop) and a `.page-shell` class:
  ```css
  .page-shell {
    padding-top: calc(var(--header-height) + 2rem);
  }
  ```
- Standardise section spacing (`py-24 md:py-32` or tokens).
- Remove the per-page arbitrary offsets.

#### F16. The theme token set is incomplete

**Severity:** Medium  
**Files:** `tailwind.config.ts`, `app/globals.css`

**Evidence**

- `shell.base`, `shell.soft`, and `shell.border` are unused.
- `shell.panel` is used once; body/panels/inputs use hardcoded values.
- No semantic names (`background`, `surface`, `border`, `foreground`, `accent`, `danger`, `success`).
- No radius, spacing, z-index, or header-height tokens.
- No light theme or `data-theme` mechanism.

**Fix**

- See §7 for a target token architecture.
- At minimum, add `danger`, `success`, `warning`, `surface-raised`, `border-strong`, and `focus` tokens.
- Replace the unused tokens or remove them.

#### F17. Page transition delays content and the project image is lazy LCP

**Severity:** Medium  
**Files:** `components/site-shell.tsx`, `components/portfolio.tsx:413-419`

**Evidence**

- `AnimatePresence mode="wait"` + 420 ms exit + 420 ms enter ≈ 840 ms between pages.
- First mount is blank for ~420 ms.
- Console warning on `/projects`: placeholder SVG is the LCP and is lazy-loaded.

**Fix**

- Use a shorter transition (150–220 ms) or only animate opacity, not blur.
- Set `initial={false}` on first mount.
- Add `priority` to the first project card image.
- Consider `loading="eager"` for above-the-fold thumbnails.

#### F18. Modals do not lock scroll or isolate the background

**Severity:** Medium  
**Files:** `components/portfolio.tsx:173-222`, `components/admin-project-manager.tsx:410-458`

**Evidence**

- `document.body` computed `overflow: hidden auto` while both modals are open — that is the site’s default `overflow-x: hidden; overflow-y: auto`, not a scroll lock.
- Background can scroll behind the modal.
- Background links remain focusable (admin modal).
- `aria-modal="true"` is present, but the background is not `inert`.

**Fix**

- Shared modal component with body scroll lock, `inert` on the app root, and focus trap.
- Add `overscroll-behavior: contain` to the modal panel.

#### F19. `overflow-x: hidden` hides the logs overflow

**Severity:** Medium  
**File:** `app/globals.css:20-29`

**Evidence**

- `body { overflow-x: hidden; }` while `/logs` has a 341 px document width at 320 px.
- The text is clipped instead of reflowing.

**Fix**

- Fix the heading (F2), then remove `overflow-x: hidden` and verify no horizontal scroll at 320/360/375/414.
- Keep `overflow-x: clip` only if a decorative element genuinely needs it, and document why.

#### F20. Global `transition-property: all` makes focus rings fade in

**Severity:** Medium  
**File:** `app/globals.css:36-41`

**Evidence**

- `a, button` set `transition-duration` and timing but not `transition-property`; the initial value is `all`.
- Computed transition on links/buttons: `property: all; duration: 0.16s`.
- Focus outline color animates from transparent to green; the first Tab capture showed `rgba(0,255,87,0.99)` and the next `0.925`, rather than a solid ring.
- `:active` transforms also animate all properties.

**Fix**

- Specify properties explicitly:
  ```css
  a, button {
    transition-property: color, background-color, border-color, box-shadow, transform;
    transition-duration: 160ms;
    transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  }
  ```
- Exclude `outline-color` so focus appears instantly.
- Consider removing the global rule and using Tailwind `transition` utilities per component.

#### F21. `<aside>` inside `<main>` triggers an axe best-practice warning

**Severity:** Low  
**Files:** `components/portfolio.tsx:357`, `app/projects/[slug]/page.tsx:89`

**Evidence**

- axe `landmark-complementary-is-top-level` on home, about, and project detail.
- The aside is a complementary landmark inside the main landmark.

**Fix**

- Use a `div` if it is just a sidebar, or move the `aside` outside `main` if it is truly complementary.

#### F22. Z-index and scanline stacking are inconsistent

**Severity:** Low  
**Files:** `app/globals.css:58-67`, `components/portfolio.tsx:139,176`, `components/admin-project-manager.tsx:412`

**Evidence**

- Header z-50, scanline z-60, profile modal z-70 inside header, admin modal z-50 inside main.
- Scanline paints above the header and modals.
- Header paints above the admin modal backdrop.

**Fix**

- Define a z-index scale: `--z-header: 40`, `--z-overlay: 60`, `--z-modal: 70`, `--z-toast: 80`.
- Keep scanline below header/modal (e.g. z-30) or make it part of the background.
- Portal modals to body so they are not trapped in a lower stacking context.

---

### P2/P3 — polish and theme completeness

| ID | Finding | File | Fix |
|---|---|---|---|
| F23 | No favicon; `/favicon.ico` 404 | `public/`, `app/` | Add `app/icon.svg` or `favicon.ico` |
| F24 | Root OG image missing; page titles duplicated | `app/layout.tsx` | Add `opengraph-image`, per-page metadata |
| F25 | File input uses native browser chrome | `admin-project-manager.tsx:303-309` | Build a styled dropzone/file button with a hidden input |
| F26 | Required fields are not marked | `admin-project-manager.tsx:49-86` | Add `*`/“required” and mark optional fields |
| F27 | Disabled buttons have no visual state | admin forms | Add `disabled:opacity-50 disabled:cursor-not-allowed` |
| F28 | Long project titles can overflow | project pages/cards | Add `break-words`/`min-w-0` |
| F29 | Placeholder SVG hardcodes theme colours | `public/uploads/projects/placeholder.svg` | Use a neutral placeholder or generate a theme-aware one |
| F30 | Tailwind default border colour is light gray | `tailwind.config.ts` | Set `borderColor.DEFAULT` to a theme token |
| F31 | `themeColor` is hardcoded dark | `app/layout.tsx:35` | Update it with a theme toggle, or document dark-only |
| F32 | Underlined “React and Next.js” looks like a link | `portfolio.tsx:34` | Use a subtle background highlight or make it a real link |
| F33 | `BACK_TO_PROJECTS` stretches full width on mobile | `projects/[slug]/page.tsx:59-64` | Add `self-start` |
| F34 | Project grid leaves a large empty area with one project | `portfolio.tsx:406` | Use `auto-fit`/`minmax` or centre the single card |
| F35 | No skip link | `site-shell.tsx` | Add “Skip to content” + `id="main-content"` |
| F36 | No `autoComplete` on password | `admin-login-form.tsx:65` | Add `autoComplete="current-password"` |
| F37 | Default Tailwind red/white/black/shadow used | admin components | Replace with semantic danger/surface tokens |
| F38 | No `aria-live` on admin messages | admin manager | Add `role="status"`/`alert` |
| F39 | Admin list has no section heading | admin manager | Add H2 “PROJECT_RECORDS” |
| F40 | Page titles for about/projects/logs are identical | page files | Add `export const metadata` per page |

---

## 5. Responsive audit

### 5.1 Horizontal overflow

| Width | `/` | `/about` | `/projects` | `/projects/first` | `/logs` | `/admin/login` |
|---:|---|---|---|---|---|---|
| 320 | OK | OK | OK | OK | **341/320** | OK |
| 360 | OK | OK | OK | OK | **377/360** | OK |
| 375 | OK | OK | OK | OK | **393/375** | OK |
| 414 | OK | OK | OK | OK | **434/414** | OK |
| 720 | OK | OK | OK | OK | OK | OK |
| 768 | OK | OK | OK | OK | OK | OK |
| 1024 | OK | OK | OK | OK | OK | OK |
| 1280 | OK | OK | OK | OK | OK | OK |
| 1440 | OK | OK | OK | OK | OK | OK |

The logs page is the only overflow source. At 320 px it fails WCAG 1.4.10 reflow. At 720 px (roughly 200% zoom on a 1440 px screen) it passes, so the failure is specifically small-phone width, not general zoom.

### 5.2 Header and rail

| Viewport | Header | Rail | Notes |
|---:|---:|---:|---|
| 375 | 113 px | 351 px | 12 px side margins |
| 320 | 113 px | 296 px | 12 px side margins |
| 768 | 71 px | 736 px | Desktop nav appears at `md` |
| 1440 | 71 px | 1232 px | 104 px side margins |

At 641–767 px the mobile nav is still visible, but `-mx-3` only cancels 12 px while the rail margin is 16 px, so the nav border is 4 px inset. Minor.

### 5.3 Layout observations

- **375:** Home hero fits; social icons fit beside the 204 px CTA. Admin form is usable but very long. Project detail stacks cleanly. Logs heading clips.
- **768:** Desktop nav appears; profile section stacks; project grid becomes 2 columns; admin form full width. No overflow.
- **1024:** Profile grid becomes 1fr/389; project detail 1fr/360; admin 430/1fr. No overflow.
- **1440:** All grids comfortable; home H1 is 74.88 px and visually strong.
- **One-project data:** The projects page and admin list look sparse; test with 0, 1, 3, 6, and long-text projects.

### 5.4 Mobile-specific issues

- Logs heading overflow.
- Modals off-screen / not full-viewport.
- 14 px inputs trigger iOS zoom.
- Tap targets under 44 px.
- Admin edit action does not bring the form into view.
- Project detail back button becomes a full-width primary-looking button.

---

## 6. Accessibility audit

### 6.1 Automated axe results

14 runs (7 pages × desktop/mobile), WCAG 2.1 A/AA + best practice:

| Page | Violations |
|---|---|
| Home | `landmark-complementary-is-top-level` (aside inside main) |
| About | `page-has-heading-one`, `landmark-complementary-is-top-level` |
| Projects | `page-has-heading-one` |
| Project detail | `landmark-complementary-is-top-level` |
| Logs | `page-has-heading-one` |
| Admin login | None |
| Admin projects | None |

`color-contrast` was **incomplete** because axe could not determine the background over the gradient. Manual checks found the red delete button failure and the border contrast issues.

### 6.2 Manual keyboard findings

- No skip link; keyboard users tab through the full header on every page.
- Duplicate nav tab stops (wrapper `div` + link).
- Active nav state is colour-only; no `aria-current`.
- Focus ring is green and visible on most controls, but fades in over 160 ms because of `transition: all`.
- Inputs have no visible outline; focus is a 1 px border.
- Admin delete modal does not trap focus, does not close on Escape, and leaves focus behind the dialog.
- Profile modal does trap focus and closes on Escape (good), but is visually mispositioned and does not lock body scroll.
- Header remains focusable above the admin modal backdrop.

### 6.3 Screen-reader / semantics

- Good: `lang="en"`, one `main`, labelled primary nav, form labels wrap inputs, images have alt text, login error has `role="alert"`, profile modal has `aria-labelledby`/`aria-describedby`, decorative scanline is `aria-hidden`.
- Missing: H1 on about/projects/logs; heading for `SYSTEM_PROFILE`; `aria-current`; `aria-live` for admin status; `aria-describedby` for delete dialog; skip link; `inert` background.
- `aside` inside `main` is flagged as a complementary landmark issue.
- Admin project list H3s are not under an H2 list heading.

### 6.4 Contrast summary

| Element | Ratio | Status |
|---|---:|---|
| Muted text on panel | 4.98:1 | Pass (AA normal text) |
| Primary text on panel | 16.94:1 | Pass |
| Green on panel | 13.79:1 | Pass |
| Black on green button | 14.92:1 | Pass |
| Login error red on panel | 6.78:1 | Pass |
| Delete button white on red-500 | **3.76:1** | **Fail** |
| Delete hover white on red-400 | **~2.7:1** | **Fail** |
| Input border white/12 | **1.30–1.38:1** | **Fail 3:1** |
| Secondary button border white/15 | **1.55:1** | **Fail 3:1** |

### 6.5 Motion and resilience

- `prefers-reduced-motion` CSS exists, but Framer Motion ignores it.
- No-JS: entire page invisible.
- First paint: blank/blurred for ~420 ms.
- `whileInView` sections stay invisible until scrolled into view; print/no-JS may omit them.
- No themed 404/error/loading states.
- No favicon.

---

## 7. How to change the theme

### 7.1 Mental model

There are three layers:

1. **Tailwind config** generates utility classes (`bg-shell-panel`, `text-shell-green`).
2. **Global CSS** styles things Tailwind does not: body gradient, rail, card borders, scanline, focus ring, selection.
3. **Component classes** combine utilities and sometimes hardcode values.

Changing layer 1 alone is not enough. A theme change is complete only when layers 1, 2, and 3 agree.

### 7.2 Recommended target architecture

#### CSS variables

```css
/* app/globals.css */
:root {
  color-scheme: dark;

  --shell-black: 5 6 5;
  --shell-base: 9 10 10;
  --shell-panel: 17 18 19;
  --shell-soft: 21 23 24;
  --shell-border: 42 44 46;
  --shell-muted: 125 132 144;
  --shell-text: 242 244 240;
  --shell-green: 0 255 87;
  --shell-danger: 185 28 28;
  --shell-danger-contrast: 255 255 255;

  --rail: 1232px;
  --header-height: 113px;
  --radius: 4px;
}

@media (min-width: 768px) {
  :root {
    --header-height: 71px;
  }
}

[data-theme="light"] {
  color-scheme: light;
  --shell-black: 247 248 245;
  --shell-base: 241 243 238;
  --shell-panel: 255 255 255;
  --shell-soft: 236 239 233;
  --shell-border: 190 196 188;
  --shell-muted: 82 91 84;
  --shell-text: 18 24 20;
  --shell-green: 0 122 43;
  --shell-danger: 185 28 28;
}
```

#### Tailwind mapping

```ts
// tailwind.config.ts — inside theme.extend
colors: {
  shell: {
    black: "rgb(var(--shell-black) / <alpha-value>)",
    base: "rgb(var(--shell-base) / <alpha-value>)",
    panel: "rgb(var(--shell-panel) / <alpha-value>)",
    soft: "rgb(var(--shell-soft) / <alpha-value>)",
    border: "rgb(var(--shell-border) / <alpha-value>)",
    muted: "rgb(var(--shell-muted) / <alpha-value>)",
    text: "rgb(var(--shell-text) / <alpha-value>)",
    green: "rgb(var(--shell-green) / <alpha-value>)"
  },
  danger: {
    DEFAULT: "rgb(var(--shell-danger) / <alpha-value>)",
    contrast: "rgb(var(--shell-danger-contrast) / <alpha-value>)"
  }
},
borderColor: {
  DEFAULT: "rgb(var(--shell-border) / <alpha-value>)"
},
```

Then `bg-shell-black/[0.92]`, `text-shell-muted`, and `border-shell-border` all work with opacity and follow the theme.

One caveat: the `--shell-border` values above are decorative (cards, dividers). Form controls and secondary buttons need a separate **`--shell-border-strong`** that reaches 3:1 against its surface (for example `100 104 108` on the dark panel, `110 118 110` on white). Do not use the subtle decorative border as the only input boundary.

#### Fonts

```tsx
// app/layout.tsx
import { Inter, IBM_Plex_Mono } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap"
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap"
});

<html lang="en" className={`${inter.variable} ${mono.variable}`}>
```

```ts
// tailwind.config.ts
fontFamily: {
  sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
  mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"]
}
```

Remove the old `--font-inter`/`--font-space-mono` declarations from `:root` or keep them only as fallbacks. If you cannot download Google fonts at build time, use `next/font/local` with self-hosted `.woff2` files.

#### Shared page shell

```css
.page-shell {
  width: min(100% - 32px, var(--rail));
  margin-inline: auto;
  padding-top: calc(var(--header-height) + 2rem);
}
```

Use it on every page instead of `pt-[150px] md:pt-[122px]` etc.

#### Button variants

```tsx
const button = {
  primary:
    "inline-flex h-11 items-center justify-center rounded bg-shell-green px-5 font-mono text-sm font-bold text-shell-black transition hover:shadow-glow disabled:opacity-50 disabled:cursor-not-allowed",
  secondary:
    "inline-flex h-11 items-center justify-center rounded border border-shell-border px-5 font-mono text-sm font-bold text-shell-text transition hover:border-shell-green hover:text-shell-green disabled:opacity-50 disabled:cursor-not-allowed",
  danger:
    "inline-flex h-11 items-center justify-center rounded bg-danger px-5 font-mono text-sm font-bold text-danger-contrast transition hover:bg-danger/90 disabled:opacity-50 disabled:cursor-not-allowed"
} as const;
```

### 7.3 Change the accent colour in 10 minutes

1. Change `shell.green` in `tailwind.config.ts`.
2. Change `--shell-green` in `globals.css` if you adopt variables.
3. Change the body radial glow in `globals.css:25`.
4. Change `::selection` in `globals.css:49`.
5. Change `.focus-ring:focus-visible` in `globals.css:85`.
6. Change `boxShadow.glow` in `tailwind.config.ts:40`.
7. Change `themeColor` in `app/layout.tsx:35`.
8. Change the placeholder SVG stroke if you want it to follow the accent.
9. Check contrast: dark text on a bright accent is safest; avoid white text on neon green.

### 7.4 Change the background/surfaces

Edit all of these together:

- `html` background (`globals.css:17`)
- body gradient (`globals.css:24-26`)
- `.terminal-border` background/border (`globals.css:69-72`)
- `.dashed-panel` background/border (`globals.css:74-77`)
- header background/alpha (`portfolio.tsx:139`)
- input backgrounds (`admin-login-form.tsx:68`, `admin-project-manager.tsx:482,511`)
- modal backdrops (`portfolio.tsx:176`, `admin-project-manager.tsx:412`)
- `themeColor` (`layout.tsx:35`)
- 404/error pages once added

### 7.5 Change spacing and radius

- Replace arbitrary top paddings with `.page-shell`.
- Standardise section spacing.
- Add `borderRadius.shell` and use it for buttons/cards.
- Decide whether cards are square (terminal) or softly rounded (modern); do not mix accidentally.
- Keep the content rail in one place.

### 7.6 Add a light theme

1. Add `data-theme="light"` overrides for every CSS variable.
2. Update `color-scheme` in the override.
3. Update the scanline opacity/blend mode (overlay lines on white need different values).
4. Update `shadow-glow` and `shadow-panel` for light surfaces.
5. Replace hardcoded dark-only colours (`#d4d6db`, `#aeb5bd`, `#101814`, `rgba` panels).
6. Add a theme toggle that sets `data-theme` and persists the choice.
7. Update `<meta name="theme-color">` client-side.
8. Test both themes at 320/375/768/1440 and with forced colours.

If you want to stay dark-only, say so explicitly in the README and keep `color-scheme: dark`; that is a valid design decision.

### 7.7 Verify the change

```bash
# Find remaining hardcoded colours
grep -rnE '#[0-9a-fA-F]{3,8}|rgba?\(' app components

# Build and lint
npm run build
npm run lint
```

Then check:

- 320, 360, 375, 414, 768, 1024, 1440 widths.
- No horizontal overflow.
- Keyboard-only tab order; focus visible on every control.
- Both modals: open, Tab, Shift+Tab, Escape, backdrop click, restore focus.
- Reduced motion: no blur/translate; content visible immediately.
- JavaScript disabled: content visible.
- 404, error, loading pages.
- Contrast for all text and UI boundaries.
- Real fonts loaded (DevTools → Computed → Rendered Fonts).

---

## 8. Prioritised roadmap

### P0 — before visual redesign (1–2 days)

1. **F1** Portal both modals; remove `filter` from `main`; fix z-index/scroll lock/focus trap.
2. **F2** Fix `/logs` mobile overflow; test 320 px.
3. **F3** Make first paint/no-JS visible; honour reduced motion.
4. **F4** Add themed 404/error/loading.
5. **F5** Load Inter + IBM Plex Mono with `next/font`.
6. **F6** Fix delete modal accessibility and danger contrast.

### P1 — theme foundation (2–4 days)

7. **F7** Heading hierarchy/H1s.
8. **F8/F9** `aria-current`, remove duplicate tab stops.
9. **F10/F11** Tap targets, input borders/focus, 16 px mobile inputs.
10. **F12/F13** Admin message tones/live regions; edit scroll.
11. **F14/F15** Type/spacing tokens and consistent page shell.
12. **F16** Semantic colour tokens; replace hardcoded values.
13. **F17/F18** Shorter transitions, image priority, shared modal behaviour.
14. **F19/F20** Remove overflow masking; scope transitions.
15. **F21/F22** Landmark and z-index cleanup.

### P2 — polish (1–2 days)

16. **F23–F40** Favicon/OG/page titles, file input, required markers, disabled states, long-text handling, placeholder, skip link, autocomplete, admin list heading.

### P3 — optional design evolution

- Add a footer with contact/social links.
- Add a real “logs” content type or rename the nav item to `CONTACT`.
- Add featured projects to the home page.
- Add a scanline toggle and a light “blueprint” theme.
- Add visual regression tests for the 7 routes × 3 viewports.

---

## 9. Design-direction options

If you are about to redesign, here are four coherent directions that fit the existing code:

1. **Refine the terminal (lowest risk, recommended)**
   - Keep near-black, green accent, mono labels, dashed panels.
   - Fix fonts, tokens, hierarchy, spacing, and modals.
   - Reduce green usage to CTAs/status; use text colour for values.
   - Keep scanline optional.

2. **High-contrast neon**
   - Push the green accent and glow further.
   - Risk: glare, contrast fatigue, accessibility failures.
   - Only if you add a “reduce effects” toggle.

3. **Blueprint / light**
   - Off-white paper, ink text, green or blue accent, grid lines instead of scanlines.
   - Requires the full light-theme token work in §7.6.
   - The placeholder SVG and traffic lights need light variants.

4. **Editorial engineering**
   - Sans-serif display headings, mono only for metadata.
   - Fewer terminal metaphors; more whitespace and project imagery.
   - Keeps the engineering identity but feels less like a hacker theme.

The current identity is strong enough that option 1 is the best value. Redesigning before fixing the foundation will multiply manual work.

---

## 10. Appendix

### 10.1 Key files

```text
tailwind.config.ts
app/globals.css
app/layout.tsx
components/site-shell.tsx
components/portfolio.tsx
components/admin-login-form.tsx
components/admin-project-manager.tsx
app/page.tsx
app/about/page.tsx
app/projects/page.tsx
app/projects/[slug]/page.tsx
app/logs/page.tsx
app/admin/login/page.tsx
app/admin/page.tsx
app/admin/projects/page.tsx
public/uploads/logo.jpeg
public/uploads/projects/placeholder.svg
```

### 10.2 Reproduction commands

```bash
# Start the app with test admin credentials
ADMIN_PASSWORD='audit-password-123' \
ADMIN_SESSION_SECRET='audit-session-secret-0123456789abcdef' \
npm run dev -- --port 3100
```

The audit used Playwright + axe-core from a temporary folder; no audit dependencies were added to the project.

### 10.3 Limitations

- The app was tested in **Chromium only**; Safari/Firefox differences (especially `backdrop-filter`, file input styling, and iOS input zoom) were not directly measured.
- The data set contains **one project**; empty/three/six-project layouts and long-text edge cases were not visually tested.
- axe cannot compute contrast over the gradient background; contrast values were calculated manually.
- No real screen-reader session (NVDA/VoiceOver) was run.
- Screenshots were taken against the **dev server**; the Next.js dev indicator appears in some images. Production layout is the same, but performance numbers would differ.
- No Lighthouse/WebPageTest performance score was produced.

### 10.4 What was not changed

No application code, styles, configuration, or data were modified. The only new file is this report.
