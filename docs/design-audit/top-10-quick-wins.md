# Gate Platform — Top 10 Quick Wins for Maximum Visual & UX Consistency

Sorted by highest impact per unit of effort. Zero logic rewrites required for items 1–8.

---

### 1. Fix Broken Tailwind v4 `@theme inline` Variable Mapping
- **File:** `app/globals.css:52–61`
- **Problem:** `--paper`, `--ink`, `--muted`, `--line`, `--card`, `--pine`, `--pine-soft`, `--marigold`, `--clay` are defined in `:root` but omitted from `@theme inline`, making `12` utility classes (`bg-ink`, `text-paper`, `bg-card`, `border-line`, `bg-pine-soft`, `bg-marigold`) compile to nothing in `/orders`, `/hosts`, `/places`, `components/pass.tsx`, and `components/book-panel.tsx`.
- **Change:** Add `--color-paper: var(--paper);`, `--color-ink: var(--ink);`, `--color-card: var(--card);`, `--color-line: var(--line);`, `--color-muted: var(--muted);`, `--color-pine: var(--pine);`, `--color-pine-soft: var(--pine-soft);`, `--color-marigold: var(--marigold);`, `--color-clay: var(--clay);` to `@theme inline`.

### 2. Add Global `:focus-visible` Ring & Stop Stripping Accessibility Outlines
- **Files:** `app/globals.css`, `components/ui.tsx:16`
- **Problem:** `0` instances of `focus-visible:` exist across 171 files while `181` `outline-none` calls strip keyboard focus rings.
- **Change:** Add a global base rule in `app/globals.css`:
  `button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid #E23744; outline-offset: 2px; }`

### 3. Normalize `components/ui.tsx` Primitives to Canonical `#ECE5D8` Borders & No Dark `btnOlive`
- **File:** `components/ui.tsx:8–16,60–88`
- **Problem:** Shared primitives hardcode cool `#E2E8F0` borders (`slate`) and dark `#0F172A` `btnOlive` / `Badge variant="olive"` backgrounds while `globals.css` uses warm `#ECE5D8`.
- **Change:** Switch `border-[#E2E8F0]` → `border-[#ECE5D8]` (`var(--border)`), `bg-slate-100` → `bg-[#F5EFE4]`, and change `btnOlive` / `Badge olive` to Warm Ink-on-Cream or `#C81E2B` Crimson so `30+` consumer pages align automatically.

### 4. Remove Dark Chrome in `ReceiptModal`, `SiteFooter`, `HomePage` Product Cards & `CRM Customers`
- **Files:**
  - `components/receipts/receipt-modal.tsx:75,95,368`: Convert `bg-slate-900` modal header & `Done` button to Warm Cream (`bg-[#FCF7EF] text-slate-900 border-[#ECE5D8]`) + Gate Crimson (`bg-[#E23744]`).
  - `components/site-footer.tsx:100`: Fix `border-slate-800` → `border-[#ECE5D8]`.
  - `app/page.tsx:424,1139`: Replace dark `bg-slate-900` product card buttons with `bg-[#E23744] hover:bg-[#CB202D]`.
  - `app/crm/customers/page.tsx:178`: Change `bg-zinc-900` active tab pill to `bg-[#E23744] text-white border-[#E23744]`.

### 5. Fix Worst WCAG AA Color Contrast Offenders in One CSS/Utility Sweep
- **Files:** `app/globals.css:36`, `components/ui.tsx:27,45,77`, `app/host/new/page.tsx:2411`
- **Changes:**
  - Darken `--text-light` / micro captions from `#94A3B8` (`2.40:1` on cream) to `#64748B` (`4.65:1` on white) or `#57534E` (`7.1:1`).
  - Darken small white-on-red text CTA buttons (`10–12px`) to `#CB202D` (`5.47:1` contrast) or `#C81E2B`, and replace `#FFFFFF` text on `#F59E0B` (`2.15:1`) with `#0F172A` text on `#F59E0B` (`9.45:1`)!
  - Use `#047857` (`emerald-700`, `5.1:1`) instead of `#059669` (`3.58:1`) inside `bg-emerald-50` status badges.

### 6. Load `Noto Sans Devanagari` Properly & Clean Render-Blocking `@import`
- **Files:** `app/layout.tsx`, `app/globals.css:1`
- **Problem:** `globals.css:66` falls back to `'Noto Sans Devanagari'` without loading it, and `@import url(...)` on line `1` blocks CSS parsing for 5 builder fonts.
- **Change:** Load `Montserrat`, `Playfair_Display`, and `Noto_Sans_Devanagari` cleanly via `next/font/google` in `app/layout.tsx` (eliminating blocking CSS network waterfall and making Marathi/Hindi copy render consistently).

### 7. Replace Pseudo-Random QR Hash Generators (`3` files) with One Real ISO-18004 QR SVG Component
- **Files:** `lib/event-planner/qr-code.tsx`, `components/gate-access-scanner.tsx:18–85`, `components/pass.tsx:5–33`
- **Problem:** Three separate fake QR grids fail real smartphone camera & UPI scans.
- **Change:** Standardize on one tiny zero-network QR encoder (e.g., `qrcode` SVG string or minimal ISO-18004 Reed-Solomon helper inside `lib/event-planner/qr-code.tsx`), import it everywhere, and delete `SvgQrCode` duplication & `Pass`'s decorative 5×5 grid.

### 8. Standardize Persona Copy Vocabulary (`Host`, `Vendor`, `Stall`)
- **Files:** `components/site-footer.tsx:71,83`, `components/layouts/dashboard-layout.tsx:50`, `app/events/[slug]/stalls/manage/page.tsx:478`
- **Change:** Standardize user-facing labels to **Stall** (drop `booth`), **Host** (drop `hoster` / `organizer`), and **Seller** (commerce) / **Exhibitor** (event stall booking), removing ambiguous `staller`/`vendor`/`merchant` mixing.

### 9. Clean Remaining Starter Assets & Dead Orphan Components
- **Files:**
  - Delete unused Next.js defaults (`public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`).
  - Remove or archive orphan components (`components/gate-mark.tsx`, `components/builder/studio-wizard.tsx`, `components/host-floor-planner.tsx` — saves ~1,606 dead lines).
  - Add `prefers-reduced-motion: reduce` safety rule in `app/globals.css` disabling `animate-ping`, `animate-bounce`, and `scale-*` transitions.

### 10. Consolidate the `3` Inline Icon Files & Convert Remaining Emojis (`stalls/page.tsx`, `stalls/manage/page.tsx`)
- **Files:** `components/standard-icons.tsx`, `components/events/icons.tsx`, `components/event-planner/suite-icons.tsx`, `app/events/[slug]/stalls/page.tsx:623,834,984`, `app/events/[slug]/stalls/manage/page.tsx:316,354,408,488`
- **Change:** Merge overlapping icons (`MapPin`, `Calendar`, `Ticket`, `ShieldCheck`, `Users`, `Sparkles`, `Store`) into one canonical `components/icons.tsx` barrel and replace raw `🖨️` / `💾` / `💬` / `⚡` / `💳` / `🏦` emojis in booking/checkout modals with uniform `1.75px` stroke SVGs.
