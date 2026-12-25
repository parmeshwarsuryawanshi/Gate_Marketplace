# Gate Platform — Design & UX Inconsistencies and Issues (Prioritized)

All issues below were verified directly in source files on `2026-12-04`.

---

## High Priority (Visual Breakage, Accessibility Failures, Brand & Functional Hazards)

### 1. Broken Tailwind v4 Custom Color Utilities (`12` dead utility classes)
- **Evidence:** `app/globals.css:39–49` declares `--paper`, `--ink`, `--muted`, `--line`, `--card`, `--marigold`, `--pine`, `--pine-soft`, `--clay`, `--olive`, `--night` in `:root`, but omits `--color-paper`, `--color-ink`, `--color-card`, `--color-line`, `--color-pine`, `--color-pine-soft`, `--color-marigold`, `--color-clay` from `@theme inline` (`app/globals.css:52–61`).
- **Impact:**
  - `components/pass.tsx:11,31`: `bg-ink text-paper` and `bg-marigold` fail to render dark background / cream text / marigold QR squares.
  - `app/orders/page.tsx:55,67`: `border-line bg-card`, `bg-pine-soft text-pine` render without border/card fill/status pill tint.
  - `components/book-panel.tsx`, `app/hosts/page.tsx`, `app/hosts/[id]/page.tsx`, `app/places/page.tsx`: `border-ink`, `text-ink`, `text-clay` compile to nothing.

### 2. Zero Keyboard Focus Indicators (`focus-visible: 0` vs `181` `outline-none`)
- **Evidence:** Across all `171` scanned files, `focus-visible:` appears **`0` times**, while `outline-none` / `focus:outline-none` appears **`181` times**, including inside `components/ui.tsx:16` (`field`), `components/site-header.tsx:64`, and `app/events/[slug]/stalls/page.tsx:859–964`. Only `4` `onKeyDown` handlers exist codebase-wide.
- **Impact:** Keyboard and switch-control users cannot see focused buttons, links, tabs, or custom cards (`62` multiline clickable `<div>`/`<span>` elements in `app/page.tsx`, `app/marketplace/page.tsx`, `app/events/[slug]/map/page.tsx`, `components/builder/nested-block-renderer.tsx`).

### 3. Non-Standard Pseudo-Random QR Code Generators (`3` separate implementations)
- **Evidence:**
  - `components/gate-access-scanner.tsx:18–85` (`SvgQrCode`) uses `Math.abs(Math.sin(hash * (r + 1) * (c + 1))) > 0.45`.
  - `lib/event-planner/qr-code.tsx:17–120` (`QrCodeSvg`) generates its own 25×25 hash matrix.
  - `components/pass.tsx:5–33` draws a decorative 5×5 CSS grid (`aria-hidden="true"`).
- **Impact:** Physical QR standees (`200px`), crew badges (`110px`), receipts (`90px`), and passes look scannable **but cannot actually be decoded by third-party phone cameras or `BarcodeDetector`** for real-world event entry or UPI payments.

### 4. `446` Dark-Background Usages Violating Locked Brand Style Guide
- **Evidence:** `docs/brand-style-guide.md:46` bans `#0F172A`, `#070B14`, `#000000`, `slate-900`, `zinc-900` section/header/card backgrounds. Static scan found **`446` lines across `57` files** still using dark backgrounds:
  - `components/banner-studio/banner-studio.tsx` (`51` lines)
  - `components/builder/studio-customizer.tsx` (`46`), `section-structure-panel.tsx` (`25`), `studio-property-inspector.tsx` (`23`)
  - `components/cad-floor-planner.tsx` (`30` floating dark toolbars)
  - `app/shops/[slug]/page.tsx` (`25`), `app/page.tsx` (`22`, e.g., dark product card CTAs at `424, 1139`), `components/event-planner/public-interactive-map.tsx` (`20`), `app/events/[slug]/page.tsx` (`18`), `components/receipts/receipt-modal.tsx:75,95,368` (`bg-slate-900` top bar & button), `components/site-footer.tsx:100` (`border-slate-800` inside `#FCF7EF` footer), `app/crm/customers/page.tsx:178` (`bg-zinc-900` active filter tab), `components/ui.tsx:9,81` (`btnOlive`, `Badge olive` using `bg-[#0F172A]`).

### 5. Severe WCAG AA Contrast Failures on Primary/Caption Pairs
- **Evidence:**
  - `#FFFFFF` on `#F59E0B` (Marigold badge): **2.15 : 1**
  - `#94A3B8` (`slate-400`) on `#FCF7EF` (`bg-app`): **2.40 : 1** (`app/globals.css:36`)
  - `#94A3B8` (`slate-400`) / `#A1A1AA` (`zinc-400`) on `#FFFFFF`: **2.56 : 1** (used across `37` + `32` files)
  - `#059669` on `#ECFDF5` (`components/ui.tsx:27,45,77` `Note`/`statusClass`/`Badge`): **3.58 : 1** (below 4.5:1 AA)
  - `#FFFFFF` on `#E23744` (`Gate Crimson` 12px buttons): **4.32 : 1** (below 4.5:1 AA for normal/small text; requires `#CB202D` `5.47:1` or `#C81E2B` `5.65:1` for small text)

### 6. Dual `inr()` Currency Functions with Incompatible Units (Rupees vs Paise)
- **Evidence:** `lib/format.ts:3–9` exports `inr(amount: number)` expecting **rupees**, while `lib/event-planner/calculations.ts` exports `inr(paise)` expecting **paise** (`formatPaise()`).
- **Impact:** Calling the wrong `inr()` helper silently scales currency figures by `100×` off.

---

## Medium Priority (Duplicated Subsystems, UX Friction, Performance Debt)

### 7. Massive Subsystem & Icon Duplication
- **CAD Editors (`3` files, `7,968` total lines):** `components/cad-floor-planner.tsx` (`5,667L`), `components/event-planner/layout-canvas-2d.tsx` (`1,309L`), and orphaned `components/host-floor-planner.tsx` (`992L`).
- **Gate Scanners (`2` files, `1,583` lines):** `components/gate-access-scanner.tsx` (`908L`) and `components/event-planner/camera-gate-scanner.tsx` (`675L`), both mounted inside `app/host/new/page.tsx`.
- **Inline SVG Icon Libraries (`3` files, `989` lines):** `components/standard-icons.tsx` (`37` icons), `components/events/icons.tsx` (`30` icons), `components/event-planner/suite-icons.tsx` (`35` icons) — overlapping `MapPin`, `Calendar`, `Ticket`, `ShieldCheck`, `Users`, `Sparkles`, `Store`.
- **Orphan Components:** `components/gate-mark.tsx` (old logo), `components/builder/studio-wizard.tsx` (`600L`), `components/host-floor-planner.tsx` (`992L`).

### 8. Zero `next/image` Optimization (`62` Raw `<img>` Tags) + Render-Blocking `@import` Fonts
- **Evidence:** `0` files import `next/image`. `62` raw `<img>` elements load full `.jpg` files (`up to 333 KB` in `public/media/`) and external `images.unsplash.com` URLs without automatic WebP/AVIF resizing. `app/globals.css:1` blocks CSS parsing with a synchronous Google Fonts `@import url(...)` for 5 display/serif fonts.

### 9. Inconsistent Chrome & Header/Footer Exclusion Lists
- **Evidence:** `components/site-header.tsx:21–35` suppresses global header on `13` routes; `components/site-footer.tsx:21–36` suppresses footer on `14` routes (`/store` excluded from footer but not header!). Meanwhile `DashboardLayout` wraps `12` SaaS routes, leaving `/host/new`, `/events/manage`, `/marketplace`, `/orders` using bespoke headers with mismatched heights, search inputs, and nav items.

### 10. Intrusive Browser `alert()` / `confirm()` (`27` occurrences) & Weak Form Labeling
- **Evidence:** `event-planner-suite.tsx` (`14` calls), `staller-dashboard.tsx` (`5` calls), `event-ticket-tiers.tsx:113`, `camera-gate-scanner.tsx:139`, `layout-canvas-2d.tsx:404`, `passes-offers-view.tsx:557` call blocking `window.alert` / `confirm` instead of inline `Note` or accessible modal dialogs.
- Only `14` `htmlFor=` attributes exist across `344` `<label>` tags; clicking labels on most forms does not focus the associated input.

### 11. Mixed Terminology & Surface Colors Across Personas
- **Evidence:** `stall` (`1,650`) vs `booth` (`66`); `host` (`507`) vs `hoster` (`41`) vs `organizer` (`33`); `vendor` (`170`) vs `seller` (`142`) vs `staller` (`79`) vs `exhibitor` (`48`) vs `merchant` (`45`).
- Surface/border split between warm `#FCF7EF`/`#ECE5D8` (`app/globals.css`, `/host/new`), cool `slate-50`/`#E2E8F0` (`components/ui.tsx`, `/events/[slug]/checkin`), and neutral `zinc-50`/`#E4E4E7` (`app/crm/customers`, `host-revenue.tsx`).

---

## Low Priority (Polish, Typography, Print & Localization Completeness)

### 12. Style-Guide Conflicts: Tagline, Devanagari Font & Surface Hierarchy
- `docs/brand-style-guide.md:14` defines locked tagline `"Every market, open all year."`, which does not appear verbatim in `app/page.tsx` (`"OPEN ALL YEAR"` at line `736`; `"Your Local World. One Connected Marketplace."` at lines `906–908`).
- `Noto Sans Devanagari` is named in `app/globals.css:66` CSS stack without being loaded; only `1` line of Devanagari exists in the codebase (`host-floor-planner.tsx:733`, orphaned), and `0` i18n tooling exists.

### 13. Print Styling Inconsistency & Missing Reduced Motion
- Only `app/events/[slug]/stalls/manage/page.tsx:199–224` (`#print-standee-section`) isolates print output cleanly (`visibility: hidden`). Crew badges, `/host/new` standee (`line 3188`), and `ReceiptModal` `80mm` thermal view rely on raw `window.print()` without dedicated `@page` thermal sizing.
- `0` uses of `prefers-reduced-motion` / `motion-reduce:` despite extensive `animate-ping`, `animate-pulse`, `animate-bounce`, and `scale-105` hover zooms.
- `public/` retains `5` default Next.js starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).
- Raw Unicode emojis (`🖨️`, `💾`, `💬`, `⏱️`, `⚡`, `💳`, `🏦`) persist outside `EventPlannerSuite` (e.g., `stalls/page.tsx`, `stalls/manage/page.tsx`, `receipt-modal.tsx`).
