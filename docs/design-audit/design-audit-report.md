# Gate Platform — Codebase UI/UX Design Audit Report

**Audit Date:** 2026-12-04  
**Scope Audited:** `app/` (49 page routes), `components/` (67 `.tsx` component files), `lib/` (UI/formatting/QR helpers), `public/` (5 SVG starter icons + 44 media `.jpg` files in `public/media/`), and `docs/brand-style-guide.md` (`171` source files scanned; no `styles/` dir and no `tailwind.config.*` exist — Tailwind CSS v4.3.3 runs via `app/globals.css`).  
**Method:** Static extraction + manual inspection of layouts, UI primitives, print views, CAD editors, Event Suite, checkout drawers, CRM, and portals. Where `docs/brand-style-guide.md` conflicts with actual code, **code wins** and the conflict is noted explicitly.

---

## A. Foundations

### 1. Colors
- **System Mechanism:** CSS variables in `app/globals.css:4–50` + partial Tailwind v4 `@theme inline` mapping in `app/globals.css:52–61` + inline utility hex literals across 171 files (`226` unique hex codes, `708` unique Tailwind color utility classes). **[INCONSISTENT]**
- **Brand Colors:**
  - **Gate Crimson (`#E23744`):** `1,406` hex literal occurrences across `96` files (`bg-[#E23744]` `375x/70f`, `text-[#E23744]` `525x/72f`, `border-[#E23744]` `303x/51f`), plus CSS vars `--primary`, `--zomato-red`, `--clay`. Hover `#CB202D` (`123x/43f`), dark pressed `#B81D2A` (`app/globals.css:9`), crimson text accent `#C81E2B` (`57x/17f`), soft tint `#FFF0F1` (`56x/15f`), `#FEF2F2` (`22x/7f`), `bg-red-50` (`86x/36f`). **[CONSISTENT — Primary Brand CTA]**
  - **Festival Marigold (`#F59E0B`):** CSS `--marigold`, SVG accent dot on logos (`components/brand-logo.tsx:29,62,107,119`, `app/icon.svg:4`), `25` hex occurrences across `14` files + `#D97706` (`25x/13f`). **[CONSISTENT for logo dot / ONE-OFF for UI calls]**
- **Surfaces & Borders (Near-Duplicate Proliferation):**
  - App background `--bg-app`: `#FCF7EF` (`25x/12f`) in `app/globals.css:26`, `app/host/new/page.tsx`, `components/site-footer.tsx:40`. However, standalone pages frequently override it with cool gray `bg-[#F8FAFC]` (`app/events/[slug]/checkin/page.tsx:113`, `app/events/[slug]/stalls/manage/page.tsx:197`), `bg-slate-50` (`250x/40f`), `bg-slate-100` (`241x/41f`), `bg-zinc-50` (`187x/37f`), `bg-[#FFFAF4]` (`21x/5f`), `bg-[#FFFDF8]` (`components/host-revenue.tsx:16`). **[INCONSISTENT]**
  - Borders split across warm `#ECE5D8` (`31x/12f`, `app/globals.css:31`), cool `border-slate-200` (`717x/42f`) / `border-[#E2E8F0]` (`108x/14f`, `components/ui.tsx:8,10,16,62`), and neutral zinc `border-zinc-200` (`555x/41f`) / `#E4E4E7` (`181x/12f`). **[INCONSISTENT]**
- **Text Ink Near-Duplicates:** `#0F172A` (`211x/24f`, `text-slate-900` `681x/40f`), `#1C1C1C` (`245x/15f`), `#18181B` (`19x/8f`, `text-zinc-900` `424x/41f`); secondary muted text splits between `#64748B` (`135x/19f`), `#71717A` (`140x/12f`), `#52525B` (`111x/8f`), `#57534E` (`app/globals.css:35`), and `#696969` (`23x/8f`). **[INCONSISTENT]**
- **Status Colors:**
  - Success/Available/Admitted: Emerald (`#059669` `39x/13f`, `text-emerald-700` `192x/59f`, `bg-emerald-50` `144x/57f`, `border-emerald-200` `108x/51f`). **[CONSISTENT]**
  - Warning/Hold/Deposit Due: Amber (`amber-50/100/200/700/800`, `#F59E0B`, `#D97706`). **[CONSISTENT]**
  - Error/Destructive/Emergency: Rose/Red (`rose-50/200/600/700`, `red-50`, `#E23744`). **[CONSISTENT]**
  - Held-by-session (`mine`) stall state: Cyan (`cyan-50/500/700`) in `components/event-planner/public-interactive-map.tsx`. **[ONE-OFF]**
  - WhatsApp action accent: `#25D366` (`18x/7f`) vs `bg-emerald-600` (`app/events/[slug]/stalls/manage/page.tsx:406`). **[INCONSISTENT]**
- **CRITICAL — Unmapped CSS Tokens Broken in Tailwind v4:**
  `app/globals.css:39–49` defines `--paper`, `--ink`, `--muted`, `--line`, `--card`, `--marigold`, `--pine`, `--pine-soft`, `--clay`, `--olive`, `--night` inside `:root`, **but omits `--color-*` aliases from `@theme inline` (`app/globals.css:52–61`)**. Consequently, `12` utility references across `app/orders/page.tsx` (`bg-card`, `border-line`, `text-muted`, `bg-pine-soft`, `text-pine`, `bg-pine`), `components/pass.tsx` (`bg-ink`, `text-paper`, `bg-marigold`), `components/book-panel.tsx` (`text-ink`, `text-clay`), and `app/hosts/*/page.tsx` / `app/places/page.tsx` (`border-ink`) compile to **zero CSS rules**. **[INCONSISTENT / BROKEN]**
- **CONFLICT WITH DOCS — Dark & Black Backgrounds Still Active:**
  `docs/brand-style-guide.md:46` prohibits `#0F172A`, `#070B14`, `#000000`, `slate-900`, `zinc-900` backgrounds. Codebase scan finds **`446` dark-background lines across `57` files**, notably:
  - `components/banner-studio/banner-studio.tsx` (`51` occurrences)
  - `components/builder/studio-customizer.tsx` (`46`), `section-structure-panel.tsx` (`25`), `studio-property-inspector.tsx` (`23`)
  - `components/cad-floor-planner.tsx` (`30` floating dark toolbars `bg-slate-900`)
  - `app/shops/[slug]/page.tsx` (`25`), `app/page.tsx` (`22`, e.g., dark `bg-slate-900` card CTAs at line `424, 1139`), `components/event-planner/public-interactive-map.tsx` (`20`, dark theme branch), `app/events/[slug]/page.tsx` (`18`), `components/ui.tsx:9,81` (`btnOlive` & `Badge olive` = `bg-[#0F172A]`), `components/receipts/receipt-modal.tsx:75,95,368` (`bg-slate-900` header & `Done` button). **[INCONSISTENT]**

### 2. Typography
- **Loading Method:**
  - `next/font/google` loads **`Outfit`** (`subsets: ["latin"]`, variable `--font-outfit`) in `app/layout.tsx:8–11`.
  - External Google Fonts `@import url(...)` in `app/globals.css:1` loads **`Bebas Neue`**, **`Caveat`** (600), **`Montserrat`** (400, 600, 700, 800), **`Oswald`** (500, 700), and **`Playfair Display`** (600, 800, italic 600) — used for website builder templates. **[INCONSISTENT loading split between `next/font` and render-blocking CSS `@import`]**
- **Devanagari / Marathi / Hindi Handling:** `app/globals.css:66` puts `'Noto Sans Devanagari'` in the `body` CSS fallback stack, **but no Devanagari font is imported or hosted** (`NOT FOUND` in `next/font` and CSS `@import`). Across all 171 code files, only **1 line** contains Devanagari script (`components/host-floor-planner.tsx:733`: `"Category Reservation (कॅटेगरी रिझर्व्हेशन)"`). **[ONE-OFF / DOC CONFLICT]**
- **Font Families in JSX:** `font-mono` (`484x/60f` for stall IDs, prices, GSTINs, tickets, dimensions), `font-display` (`143x/31f` — note: `.font-display` has no `font-family` override in `globals.css:70`, only `letter-spacing: -0.02em`), `font-sans` (`29x/22f`), `font-serif` (`11x/3f`, heavily used on `app/page.tsx:906` hero H1 and homepage section H2s). **[INCONSISTENT]**
- **Size Scale:** Micro labels dominate (`text-xs` `2,604x/101f`, `text-[10px]` `861x/72f`, `text-[11px]` `583x/72f`, `text-[9px]` `158x/24f`, `text-sm` `551x/91f`). Display/headings: `text-base` (`177x`), `text-2xl` (`162x`), `text-xl`, `text-lg`, `text-3xl`, `text-[44px]` (`app/page.tsx:906`). **[CONSISTENT density bias toward `10px–12px`]**
- **Weights:** `font-bold` (`~1,800+`), `font-semibold`, `font-black`, `font-medium`, `font-extrabold`, `font-normal`. **[CONSISTENT]**
- **Line Heights & Tracking:** `leading-tight`, `leading-none`, `leading-relaxed`, `leading-[1.15]`, `leading-5/6`; `tracking-wider`, `tracking-widest`, `tracking-tight` (`-0.02em` applied globally to `h1, h2, h3, .font-display` in `app/globals.css:70–72`). **[CONSISTENT]**

### 3. Spacing, Sizing & Layout
- **Spacing Scale:** Standard 4px Tailwind scale: top utilities are `gap-2`, `gap-3` (`357x/86f`), `gap-4` (`192x/67f`), `px-3`, `px-4`, `py-1.5`, `py-2` (`182x+`), `py-2.5` (`182x/45f`), `py-3` (`230x/49f`), `p-4` (`330x/79f`), `p-3` (`232x/57f`), `p-6` (`223x/65f`), `space-y-4` (`202x/60f`), `space-y-3` (`191x/56f`). **[CONSISTENT]**
- **Container Max-Widths:** Mixed across `max-w-7xl` (primary app shell, `app/page.tsx`, `SiteHeader`, `EventPlannerSuite`), `max-w-6xl` (`app/crm/customers/page.tsx:122`), `max-w-5xl`, `max-w-4xl` (`EventPlanPrintDoc`), `max-w-3xl` (`app/orders/page.tsx:32`), `max-w-2xl`, `max-w-lg`, `max-w-[1440px]` / `max-w-[1640px]` (`app/host/new/page.tsx:1485,1562`). **[INCONSISTENT]**
- **Breakpoints & Grids:** `sm:` -> `md:` -> `lg:` -> `xl:` -> `2xl:`. Grid patterns span `grid-cols-1`, `sm:grid-cols-2`, `md:grid-cols-3`, `grid-cols-4`, `lg:grid-cols-12`. **[CONSISTENT]**

### 4. Shape & Elevation
- **Border Radius:** Heavily rounded UI language: `rounded-xl` (12px — standard for inputs & buttons, `components/ui.tsx:5,16`), `rounded-2xl` (16px — cards, `components/ui.tsx:62`), `rounded-3xl` (24px — modals & banners), `rounded-lg` (8px), `rounded-full` (pills/avatars). **[CONSISTENT]**
- **Elevation & Blur:** Flat `1px` borders + subtle shadows (`shadow-xs`, `shadow-2xs`, `shadow-sm`, `shadow-md`, `shadow-xl`, `shadow-2xl`). Glassy blur on sticky headers & modal overlays: `backdrop-blur-md`, `backdrop-blur-sm`, `backdrop-blur-xs`, `bg-white/95`, `bg-black/50`, `bg-black/60`. **[CONSISTENT]**

### 5. Iconography
- **Library:** **No external icon library installed** (`package.json` contains only `next`, `react`, `react-dom`). All icons are hand-authored inline `<svg>` paths (`strokeWidth` `1.75` or `1.85` or `2`). **[CONSISTENT stroke language, INCONSISTENT distribution]**
- **Duplicated Icon Sets (3 parallel files):**
  1. `components/standard-icons.tsx` (`296` lines, `37` icons — marketplace & category icons, `w-6 h-6` / `w-4 h-4`, `strokeWidth={1.75}`).
  2. `components/events/icons.tsx` (`331` lines, `30` icons — event portal icons).
  3. `components/event-planner/suite-icons.tsx` (`362` lines, `SuiteIcon` — `35` icons, `w-4 h-4`, `strokeWidth={1.85}`).
  Plus ad-hoc inline SVGs inside `components/layouts/dashboard-layout.tsx`, `components/site-header.tsx`, `components/cad-floor-planner.tsx`, `app/orders/page.tsx`. **[INCONSISTENT]**
- **Raw Unicode Emojis Still in UI:** While `EventPlannerSuite` & `/host/new` were cleaned, emojis remain in older/other routes & components (e.g., `🖨️` in `stalls/page.tsx:623`, `stalls/manage/page.tsx:488`; `⏱️` `⚡` `💳` `🏦` in `stalls/page.tsx:834,984`; `💾` `💬` `🏷️` in `stalls/manage/page.tsx:316,354,408`; `🏬` `🌐` in `receipt-modal.tsx:84`; plus emojis in `banner-studio.tsx`, `cad-floor-planner.tsx`, `studio-left-panel.tsx`, `events-board.tsx`). **[INCONSISTENT]**

### 6. Imagery & Illustration
- **Files in `public/`:** `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` (unused Next.js starter SVGs) + `44` local raster images in `public/media/*.jpg` (`3.8 KB` to `333.7 KB`, e.g., `hero-banner-main.jpg`, `category-*.jpg`, `flea-*.jpg`, `product-*.jpg`).
- **Image Rendering:** **`0` files use `next/image`**. **`62` raw `<img>` tags** appear across `app/` and `components/` (plus Unsplash external URLs in `app/page.tsx:1153` and `lib/media.ts`). Ratios use `aspect-[4/3]`, `aspect-square`, `aspect-16/10` + `object-cover`. **[CONSISTENT pattern, TECHNICAL DEBT for performance]**
- **Logo Files & Variants:**
  - Active: `components/brand-logo.tsx` (`DoorwayGMark`, `TicketGateMark`, `BrandLogo` with `variant="lockup"|"wordmark"|"mark"|"ticket"`, `size="sm"|"md"|"lg"`, `tone="ink"|"crimson"`) + `app/icon.svg` (40×40 `DoorwayGMark`).
  - Legacy Orphan: `components/gate-mark.tsx` (`GateMark` awning SVG, unused). **[INCONSISTENT]**

### 7. Motion
- **Transitions:** `transition`, `transition-all`, `duration-150`, `duration-200`, `duration-300`, `duration-500`, `ease-out`, `active:scale-[0.98]` (`components/ui.tsx:7–12`), `active:scale-95`, `group-hover:scale-105`.
- **Animations & Loaders:** Spinner (`animate-spin` border-4 circle), status pulses (`animate-pulse`, `animate-ping`), scanner laser (`animate-[bounce_2s_infinite]` in `camera-gate-scanner.tsx:451`), modal entry (`animate-in zoom-in-95` / `fade-in` / `slide-in-from-bottom-6`).
- **Skeletons:** Mostly absent (`NOT FOUND` systematic skeleton library; only 1 placeholder `animate-pulse` container in `app/events/[slug]/map/page.tsx:563`; other views use centered spinners).
- **Reduced Motion Handling:** **`NOT FOUND`** (`0` occurrences of `prefers-reduced-motion` or `motion-reduce:` across all 171 files). **[ONE-OFF / MISSING]**

---

## B. Component Inventory Summary
*(Full 68-row breakdown exported in [`component-inventory.csv`](./component-inventory.csv).)*

- **Primitives (`components/ui.tsx`):** Exports `btn`, `btnPrimary`, `btnSecondary`, `btnOlive`, `btnOutline`, `btnGhost`, `btnDanger`, `btnAccent`, `field`, `chip()`, `Note`, `dye()`, `statusClass()`, `Card`, `Badge`. Used by ~30 routes/components, **but most newer pages (`app/host/new`, `app/page.tsx`, `app/events/[slug]/*`, `components/event-planner/*`) bypass `ui.tsx` and inline raw Tailwind button/card strings**, creating parallel radii (`rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-full`) and padding (`px-2.5` to `px-7`). **[INCONSISTENT]**
- **Global Chrome:**
  - `SiteHeader` (`components/site-header.tsx`) + `SiteFooter` (`components/site-footer.tsx`) mount in `RootLayout`, then **self-suppress via hardcoded `pathname` allow/block lists** on `13–14` routes (`app/page.tsx`, `/shops/*`, `/sell`, `/host/new`, `/studio`, `/crm`, `/admin`, etc.) where custom headers take over. **[INCONSISTENT]**
  - `DashboardLayout` (`components/layouts/dashboard-layout.tsx`, `523` lines) provides collapsible Admin/Host/Seller sidebar + mobile drawer across `12` SaaS routes, **excluding `/host/new` and `/events/manage`**.
- **Duplicated / Near-Duplicate Subsystems:**
  1. **3 CAD / Floorplan Editors:** `CadFloorPlanner` (`5,667` lines), `LayoutCanvas2D` (`1,309` lines), `HostFloorPlanner` (`992` lines — orphaned).
  2. **2 Gate Check-In Scanners:** `GateAccessScanner` (`908` lines) vs `CameraGateScanner` (`675` lines) — **both** used inside `app/host/new/page.tsx`.
  3. **3 QR Code Renderers:** `SvgQrCode` (`components/gate-access-scanner.tsx:18`), `QrCodeSvg` (`lib/event-planner/qr-code.tsx:17`), `Pass` 5×5 grid (`components/pass.tsx:29`).
  4. **3 Inline SVG Icon Libraries:** `standard-icons.tsx`, `events/icons.tsx`, `suite-icons.tsx`.
  5. **2 Brand Marks:** `BrandLogo` (`brand-logo.tsx`) vs `GateMark` (`gate-mark.tsx` — orphaned).
- **Oversized Monoliths:** `components/cad-floor-planner.tsx` (`5,667L`), `components/builder/studio-customizer.tsx` (`4,581L`), `app/host/new/page.tsx` (`3,409L`), `components/builder/studio-property-inspector.tsx` (`3,401L`), `components/builder/section-registry.tsx` (`3,352L`), `app/page.tsx` (`3,137L`), `components/banner-studio/banner-studio.tsx` (`2,959L`).

---

## C. Product-Specific UI

### 1. Stall Map & CAD Builder
- **Public Map (`components/event-planner/public-interactive-map.tsx`):** Supports `theme="dark" | "light"` (`app/events/[slug]/stalls/page.tsx` passes `"light"`) and `mode="booking" | "tickets" | "overview"`.
  - **Stall States:**
    - Available: white bg, emerald-500 border, emerald-700 text.
    - Selected: red-50 bg, `#E23744` border + ring, `scale-[1.03]`, triggers sticky bottom drawer.
    - Held by current session (`mine`): cyan-50 bg, cyan-500 border, 8-minute countdown (`480s`).
    - Held by another vendor (`held`): amber-50 bg, amber-400 border, `cursor-not-allowed`, lock countdown.
    - Booked: zinc-100 bg, zinc-300 border, zinc-600 text.
  - **Controls:** Explicit zoom/pan controls + category/zone filters + bottom sheet checkout bar.
- **2D CAD Editors (`CadFloorPlanner` & `LayoutCanvas2D`):** Grid snap (`2 ft`, `5 ft`), Pointer vs Hand (Pan), Rotate 90°, Duplicate, Lock/Unlock, Overlap detection banners, 1-click Smart Layout generator (`9` presets), BOQ/Elevation/Section/Structural sub-tabs in `CadFloorPlanner`. Wait: CAD canvas uses semantic category colors while modal/toolbar chrome was updated to Gate Crimson (`#E23744`), except `cad-floor-planner.tsx` floating selection bars (`bg-slate-900`). **[INCONSISTENT across the two CAD implementations]**

### 2. Ticketing & QR
- **Pass Layout:** Two different implementations:
  1. `EventTicketTiers` (`components/events/event-ticket-tiers.tsx`) & `/events/[slug]/checkin` render confirmation cards with `TicketGateMark` + `SvgQrCode` (`180px` / `84px` / `90px`, `p-1.5` quiet zone).
  2. `Pass` (`components/pass.tsx`, used on `/bookings`) still uses broken `bg-ink text-paper` CSS tokens and a non-scannable `5×5` grid (`aria-hidden="true"`). **[INCONSISTENT]**
- **Critical Technical Finding on QR Codes:** Neither `SvgQrCode` (`components/gate-access-scanner.tsx:18–63`) nor `QrCodeSvg` (`lib/event-planner/qr-code.tsx:17–60`) implements real ISO/IEC 18004 QR encoding or Reed-Solomon error correction; both draw **deterministic pseudo-random 25×25 matrices** inside 7×7 finder corners using `Math.sin(hash * ...)`.
- **Scan Result Screens (`CameraGateScanner` vs `GateAccessScanner`):**
  - `CameraGateScanner` (`components/event-planner/camera-gate-scanner.tsx`) uses `navigator.mediaDevices.getUserMedia`, Web Audio API chimes (`gate-audio.ts`), torch toggle, front/rear camera flip, manual `T-0001` input + 4 quick-test buttons (works offline in browser state / API fallback). Light-themed (`bg-emerald-50` Valid, `bg-rose-50` Duplicate, `bg-amber-50` Invalid).
  - `GateAccessScanner` (`components/gate-access-scanner.tsx`) provides 5 sub-tabs (`scan`, `standee`, `walkin`, `directory`, `broadcast`) with manual/simulated lookup. **[INCONSISTENT — two scanners]**

### 3. Printables (Standees, Crew Badges, GST Invoices, Receipts)
- **Tabletop Counter Standee (A4/A5):** `app/events/[slug]/stalls/manage/page.tsx:199–224,474–530` isolates `#print-standee-section` via `@media print` (`visibility: hidden` on `body *`, `position: absolute; width: 100vw; height: 100vh; padding: 30px; background: #ffffff; color: #000000`). Includes `BrandLogo variant="ticket" + "wordmark"`, event badge, vendor name, crimson `STALL X` badge, and `200×200` `QrCodeSvg`.
- **Crew Badges:** `app/events/[slug]/stalls/manage/page.tsx:360–465` renders Crew Badge #1 & #2 cards (`110×110` `QrCodeSvg`, WhatsApp share deep link `wa.me/91...`), without dedicated `@media print` isolation (unlike `#print-standee-section`).
- **GST Tax Invoice & Stall Allotment Modal:** `app/events/[slug]/stalls/page.tsx:503–625` prints via `window.print()`, displaying HSN/SAC `998596`, `104×104` QR, GSTIN, Taxable Base, CGST (9%), SGST (9%), Paid vs Balance Due, and `30% Advance Locked` vs `Paid in Full` pill.
- **Event Plan Summary Document:** `components/event-planner/event-plan-print-doc.tsx` (`max-w-4xl`, `print:p-0 print:max-w-none`, `print:hidden` action bar) summarizes KPIs, CAD specs, stall table, pass tiers, P&L, and compliance checklist.
- **POS Receipt / Thermal Slip:** `components/receipts/receipt-modal.tsx` toggles between `Standard` and `Thermal Slip` (`max-w-[340px]` `80mm` width simulation, `font-mono`, dashed separators, `90px` `SvgQrCode`), plus standalone printable page `/receipts/[id]` (`app/receipts/[id]/page.tsx`). No explicit `@page { size: 80mm auto; }` thermal print CSS exists (`NOT FOUND`). **[INCONSISTENT print isolation across printables]**

### 4. Dashboards & CRM
- **KPI Cards & Tables:** Metric cards (`grid-cols-1 sm:grid-cols-4` or `grid-cols-3`) + horizontally scrollable `overflow-x-auto` tables with uppercase monospace/xs headers (`bg-slate-50` or `bg-zinc-50/70`).
- **Charts:** **No charting library** (`recharts`, `chart.js`, `visx`, `echarts` = `NOT FOUND`). All visualizations use CSS progress bars / div width percentages (e.g., `components/event-planner/finance-pnl-view.tsx:335–337`, `alerts-dashboard-view.tsx:232`) or SVG vector CAD/section projections (`cad-section-view.tsx`).
- **Customer 360 (`app/crm/customers/page.tsx` + `lib/crm/customer-360.ts`):** Consolidates E-Commerce orders, Retail POS invoices, Event Passes, and Exhibitor Stall bookings. Includes KPI cards, search input, channel filter tabs (`All Contacts`, `Product Buyers`, `Event & Exhibitors`, `VIP & Cross-Channel`), and CSV export (`gate-customer-360-crm.csv`). Uses legacy `bg-zinc-900` active tab pill (`line 178`). **[INCONSISTENT]**

### 5. Checkout, Payments & Indian Formatting
- **Stall Booking Checkout (`app/events/[slug]/stalls/page.tsx:826–1035`):** Supports `UPI`, `Card`, `Bank transfer` buttons (`lines 973–986`), Payment Schedule selector (`100% Full Payment` vs `30% Booking Deposit`), Company GSTIN input, and live 18% inclusive CGST/SGST breakdown (`Taxable Value`, `CGST 9%`, `SGST 9%`, `Amount Due Now`). Razorpay integration referenced (`84` mentions across `lib/` and API verification tests).
- **Currency & Number Formatting:** Mixed between two utilities + `.toLocaleString()`:
  - `inr()` in `lib/format.ts:3–9` (`Intl.NumberFormat("en-IN", { currency: "INR", maximumFractionDigits: 0 })` — takes **rupees**).
  - `formatPaise()` / `inr()` in `lib/event-planner/calculations.ts` (takes **paise** and formats `en-IN`).
  - Having two functions named `inr()` with different unit contracts (rupees vs paise!) is a serious engineering hazard. **[INCONSISTENT]**

### 6. Marketplace & Orders
- **Marketplace (`app/marketplace/page.tsx`, `app/page.tsx`):** Township selector (`8` Pune neighborhoods), vertical icon sidebar (`13` categories with `Icon*`), search bar, 4:3 product cards (`% OFF`, `35m Gate` pill, rating `4.8`), variant/color configurator modal, WhatsApp direct inquiry link, slide-over Shopping Bag drawer, COD / Pay-on-delivery order placement (`each order is one stall`).
- **Order Tracking & Returns (`app/orders/page.tsx`):** Lists single-stall COD orders, `Digital E-Receipt & QR ->` link, dispatch courier/AWB tracking box, status step tracker (`Track`), and customer return request / seller resolution flow (`requestOrderReturn`, `resolveOrderReturn`). Visual theme broken by unmapped CSS classes (`border-line`, `bg-card`, `bg-pine-soft`). **[INCONSISTENT]**

---

## D. UX Patterns

- **Navigation & Role Separation:**
  - `SiteHeader` swaps links dynamically (`navFor(role, signedIn)` in `components/site-header.tsx:124–146`): `customer` -> Stalls & Brands, Flea Markets & Events, Seller Platform, Host an Event; `seller` -> Stall Dashboard, Inventory, Retail POS, Apply to Fleas; `host` -> Host Desk, Market Dates, Stall Roster.
  - However, `13` primary routes bypass `SiteHeader` and render custom headers, `12` SaaS routes use `DashboardLayout`, and `/host/new` uses its own 6-mode launchpad header + 6-tab Event Suite sub-header (`12` simultaneous navigation tabs!). **[INCONSISTENT]**
- **Key Flows (Step Counts & Friction):**
  1. **Create Event (`/host/new`):** `5`-step Wizard (*1. Identity & Ingress -> 2. Stalls & Quotas -> 3. Amenities & Power -> 4. P&L Break-Even -> 5. Compliance & NOC*), **OR** parallel `6`-tab Event Suite, **OR** `2D CAD`. *Friction:* Hosts face overlapping dual workflows (Wizard vs Event Suite) in the same view.
  2. **Book a Stall (`/events/[slug]/stalls`):** `3` steps (Select available stall on 2D map -> 8-minute hold starts -> Fill Exhibitor drawer + select 30%/100% & UPI/Card/Bank -> Pay & view GST Invoice/QR). *Friction:* Low; clear bottom sticky bar.
  3. **Buy a Visitor Ticket (`/events/[slug]` or `/events/[slug]/tickets`):** `2` steps (Increment tier quantities -> Fill name/phone/email -> Submit -> Instant QR Pass). *Friction:* Missing validation feedback uses native `alert()` (`event-ticket-tiers.tsx:113`).
  4. **Scan Gate Entry (`/events/[slug]/scan` or `/host/new` Tab 4):** `1` step (Point camera OR enter/tap `T-0001` ticket -> Instant pass/duplicate/invalid card + chime).
  5. **List a Product (`/sell` or `/products`):** `2–3` steps (Open Merchant Hub -> Select `Menu`/`Catalog` tab or CSV `BulkProductImporter` -> Fill name, price, category, detail -> Save).
  6. **Place Marketplace Order (`/` or `/marketplace`):** `3` steps (Open product configurator modal -> Pick color/variant & Add to Bag -> Open Bag drawer -> Confirm delivery address/slot -> Place COD order).
- **Forms & Validation:** Native HTML5 `required` + inline React `Note` alerts (`components/ui.tsx:24`) + **`27` blocking browser `alert()` / `confirm()` calls** (e.g., `event-planner-suite.tsx:191–401`, `staller-dashboard.tsx:148,601,625,994,1199`, `event-ticket-tiers.tsx:113`, `camera-gate-scanner.tsx:139`, `studio-property-inspector.tsx:3384`). Required markers (`*`) appear only on newer checkout forms (`stalls/page.tsx:851,882`), omitted on `sell`, `orders`, `login`. Autosave exists inside CAD/Event Suite (`debounce`/API dispatch) while `/sell` uses manual `Save`. **[INCONSISTENT]**
- **Status Vocabulary:** Exact labels differ across subsystems:
  - Booking (`lib/format.ts:46`): `Confirmed`, `Waiting for the host`, `Deposit due`, `Waitlist`, `Cancelled`, `Declined`.
  - Event Stall (`stalls-roster-view.tsx` / `stalls/page.tsx`): `Available`, `Reserved`, `Booked`, `Paid in Full · Gate Verified`, `30% Advance Locked · Balance Due`.
  - Marketplace Order (`lib/format.ts:63`): `Placed`, `Accepted`, `Ready for Dispatch`, `Out for delivery`, `Delivered`, `Declined`.
  - Compliance (`documents-compliance-vault.tsx`): `verified`, `active`, `pending_review`. **[INCONSISTENT casing & labels]**

---

## E. Content and Language

- **Tone of Voice (Real Copy Examples Across Platform):**
  1. Hero Headline (`app/page.tsx:906–908`): `"Your Local World. One Connected Marketplace."` *(Marketing SaaS/marketplace tone)*
  2. Navbar Micro-Tagline (`app/page.tsx:736`): `"OPEN ALL YEAR"` *(Derived from locked tagline)*
  3. Homepage Subtitle (`app/page.tsx:912–913`): `"Enjoy 35-minute gate handover with open-box verification and zero buyer markup."` *(E-commerce promise)*
  4. Urgent Pill (`app/page.tsx:899`): `"MEGA TOWNSHIP FESTIVAL · ENDS IN 04h : 28m : 45s"`
  5. Product CTA (`app/page.tsx:426`): `"Configure & Buy →"`
  6. Order Tracking Helper (`app/orders/page.tsx:37`): `"Each order is one stall. The staller delivers. You pay them when it arrives."` *(Short, direct, neighbourhood tone)*
  7. Order Empty State (`app/orders/page.tsx:47`): `"No orders yet. Browse shops"`
  8. Scanner Empty State (`camera-gate-scanner.tsx:591–593`): `"Ready to Scan — Point the camera at an attendee's ticket QR code or type their ticket number below."`
  9. Scanner Error (`camera-gate-scanner.tsx:102`): `"Camera permission denied. Allow camera access or use manual check-in."`
  10. Ticket Validation Alert (`event-ticket-tiers.tsx:113`): `"Please provide your name and phone number for the digital QR pass."`
  11. Destructive Confirm (`event-planner-suite.tsx:334`): `"Are you sure you want to delete this event plan? This cannot be undone."`
  12. Booking Hold Timer (`stalls/page.tsx:834`): `"⏱️ 07:45 left"`
  13. Invoice Badge (`stalls/page.tsx:565`): `"Paid in Full · Gate Verified"` / `"30% Advance Locked · Balance Due"`
  14. Crew Badge Empty Note (`stalls/manage/page.tsx:345`): `"Every booked stall receives 2 complimentary entry passes with scannable gate QR codes."`
  15. Host Revenue Disclaimer (`host-revenue.tsx:14`): `"Hosts, by their own buyer estimate"`
- **Tagline Conflict (`docs/brand-style-guide.md` vs Codebase):**
  `docs/brand-style-guide.md:14` locks `"Every market, open all year."` — yet **that exact string does NOT appear in `app/page.tsx`** (which displays `"OPEN ALL YEAR"` in the header at line `736` and `"Your Local World. One Connected Marketplace."` in the hero at lines `906–908`).
- **Languages & i18n:** `NOT FOUND` (`0` i18n libraries, `0` locale files, `<html lang="en">` hardcoded in `app/layout.tsx:21`). All copy is hard-coded English with Indian English commerce idioms (`Lakhs`? No, `₹` + `en-IN` grouping, `Townships`, `Flea`, `Melas`, `GSTIN`, `Pan/Aadhaar`). Devanagari coverage = **`1` string total** (`components/host-floor-planner.tsx:733`, an orphan file!). Hinglish/Marathi coverage = **0% live UI**. **[ONE-OFF / DOC CONFLICT]**
- **Terminology Inconsistencies (Exact Counts Across `app/`, `components/`, `lib/`):**
  - Space unit: **`stall` (`1,650`)** vs **`booth` (`66`)** — e.g., `"Tabletop Booth Standee"` on `/events/[slug]/stalls/manage`.
  - Event creator: **`host` (`507`)** vs **`hoster` (`41`, e.g., `Hoster Organizations` in `dashboard-layout.tsx:50`)** vs **`organizer` (`33`, e.g., `EVENT ORGANIZERS` in `site-footer.tsx:83`)**.
  - Merchant persona: **`vendor` (`170`)** vs **`seller` (`142`)** vs **`staller` (`79`)** vs **`exhibitor` (`48`)** vs **`merchant` (`45`)**. **[HEAVILY INCONSISTENT]**

---

## F. Responsiveness and Accessibility

- **Approach & Breakpoints:** Mobile-first Tailwind (`sm:` `1,203x`, `md:` `460x`, `lg:` `235x`, `xl:` `85x`, `2xl:` `13x`).
- **360–390px Mobile Breakage Risks:**
  - `components/cad-floor-planner.tsx` & `components/event-planner/layout-canvas-2d.tsx`: Pixel-scaled 2D architectural canvas + floating side property inspector (`w-72`/`w-80`) crams horizontal viewports at 360px.
  - `components/builder/studio-customizer.tsx` & `components/banner-studio/banner-studio.tsx`: Multi-pane desktop editors without compact mobile drawer parity.
  - `app/host/new/page.tsx`: Header + 6-tab Event Suite bar forces horizontal scroll (`overflow-x-auto`) on 360px phones; dense micro-buttons (`py-1`, `px-2.5` ~24–28px height) fail 44×44px touch targets.
  - `app/events/[slug]/stalls/manage/page.tsx:496`: Fixed `p-8` standee preview card slightly crowds 360px screens.
- **Accessibility Metrics:**
  - `focus-visible:` usage across ALL 171 files: **`0`** (`NOT FOUND`). Meanwhile, `outline-none` / `focus:outline-none` appears **`181` times**, stripping browser focus rings wherever a `focus:ring-*` isn't manually paired! **[HIGH-SEVERITY A11Y FAILURE]**
  - Multiline clickable non-interactive `<div onClick=` / `<span onClick=`: **`62` occurrences** across `app/page.tsx`, `app/marketplace/page.tsx`, `app/events/[slug]/map/page.tsx`, `app/events/[slug]/tickets/page.tsx`, `components/builder/nested-block-renderer.tsx`, `components/banner-studio/banner-studio.tsx` (without `role="button"`, `tabIndex`, or `onKeyDown` — only **`4` `onKeyDown` handlers** exist in the whole repo!).
  - `aria-*` attributes: `335` matches across `44` files; `<label>` tags: `344`, `htmlFor=`: only `14` (most labels wrap inputs or omit `for`/`id` association). Native `<img>` tags without `alt`: `0` (`imgMissingAlt: []` — good!).
- **Top 10 Worst Color Contrast Pairs Measured:**
  1. `#FFFFFF` on `#F59E0B` (`amber-500` badges/buttons, e.g., `app/host/new/page.tsx:2411`) → **2.15 : 1** (Fail AA & AAA)
  2. `#A1A1AA` (`zinc-400`) on `#F4F4F5` (`zinc-100`) → **2.33 : 1** (Fail)
  3. `#94A3B8` (`slate-400`) on `#FCF7EF` (Warm Bazaar Cream, e.g., `app/globals.css:36`) → **2.40 : 1** (Fail)
  4. `#94A3B8` (`slate-400`) on `#F8FAFC` (`slate-50`) → **2.45 : 1** (Fail)
  5. `#FFFFFF` on `#10B981` (`emerald-500` badges/chips) → **2.54 : 1** (Fail)
  6. `#94A3B8` (`slate-400`) on `#FFFFFF` (timestamps/captions/placeholders across 37 files) → **2.56 : 1** (Fail)
  7. `#A1A1AA` (`zinc-400`) on `#FFFFFF` (captions across 32 files) → **2.56 : 1** (Fail)
  8. `#F87171` (`red-400`) on `#FFFFFF` → **2.77 : 1** (Fail)
  9. `#059669` (`emerald-600`) on `#ECFDF5` (`emerald-50`, `components/ui.tsx:27,45,77`) → **3.58 : 1** (Fails 4.5:1 AA normal text!)
  10. `#E23744` (`Gate Crimson`) on `#FFF0F1` (blush pill) / `#FFFFFF` button (`4.32 : 1` white-on-`#E23744`) → **3.90 : 1** / **4.32 : 1** (Both fail 4.5:1 AA normal text at `10px–12px` bold; `#CB202D` or `#C81E2B` is needed for AA small text!).

---

## G. Performance and Technical UI

- **Styling & Component Libraries:** Pure **Tailwind CSS `4.3.3`** via `@tailwindcss/turbopack` + custom React components (`next 16.4.6`, `react 19.3.0`). Zero external UI component kits (`shadcn/ui`, MUI, Radix, Headless UI, Lucide, Chart.js = `NOT FOUND`). Zero extra npm runtime UI bloat! **[CONSISTENT lightweight stack]**
- **Image Optimization:** **Critical gap** — **`0` usages of `next/image`** (`62` raw `<img>` tags load unoptimized JPEGs up to `333 KB` in `public/media/` and external `images.unsplash.com` URLs without responsive `srcSet`, AVIF/WebP negotiation, or automatic CLS dimension locks unless inside fixed-height containers). **[CONSISTENT debt]**
- **Font Loading Risk:** `Outfit` uses `next/font/google` cleanly, whereas `app/globals.css:1` blocks CSS parsing with a synchronous Google Fonts `@import url(...)` for 5 builder fonts, causing potential FOUT/network waterfall on initial render.
- **Bundle Size / Monolith Risk:** Because `/host/new` (`3,409L`) directly imports `CadFloorPlanner` (`5,667L`) and `EventPlannerSuite` (`1,236L`) synchronously without `next/dynamic` lazy chunks on inactive tabs, initial client hydration parses very large JS graphs.
- **Skeletons & CLS:** Skeletons barely exist (1 file); loading states mostly use centered spinners, creating visible layout swaps when async fetches resolve.

---

## H. Brand Assets in Use

| Asset | File / Implementation | Variants / Sizes | Where Used Today | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Doorway G Mark (Concept A)** | `components/brand-logo.tsx:8–32` (`DoorwayGMark`) | Squircle `#E23744`, white arch-G, `#F59E0B` marigold dot (`sm` 28px, `md` 32px, `lg` 40px) | `SiteHeader`, `SiteFooter`, Homepage (`/`), `/host/new`, `/host/[slug]`, `/events/[slug]/stalls` | **CONSISTENT** |
| **Marigold Dot Wordmark (Concept B)** | `components/brand-logo.tsx:101–121` (`BrandLogo`) | Lowercase bold `gate` (`#0F172A` or `#E23744`) + `#F59E0B` marigold period dot | Homepage header, `SiteHeader`, `SiteFooter`, Tabletop Standee (`stalls/manage`) | **CONSISTENT** |
| **Ticket Gate Mark (Concept C)** | `components/brand-logo.tsx:39–65` (`TicketGateMark`) | Side-notched `#E23744` ticket silhouette + arch + `#F59E0B` dot | Visitor Tickets (`event-ticket-tiers.tsx`), GST Allotment Invoice (`stalls/page.tsx`), Tabletop Standee (`stalls/manage`) | **CONSISTENT** |
| **Favicon / App Icon** | `app/icon.svg`, `app/favicon.ico` | 40×40 vector `DoorwayGMark` SVG | App metadata / browser tabs | **CONSISTENT** |
| **Legacy GateMark** | `components/gate-mark.tsx` | 32×32 stroke awning icon | `0` pages/components (**ORPHAN**) | **ONE-OFF (Orphan)** |
| **Email Templates** | — | `NOT FOUND` | Communication relies on `wa.me` WhatsApp deep links (`317` matches) instead of HTML email templates | **NOT FOUND** |
| **Invoices & Printables** | `stalls/page.tsx`, `stalls/manage/page.tsx`, `receipt-modal.tsx`, `receipts/[id]/page.tsx`, `event-plan-print-doc.tsx` | A4/A5 Tabletop Standee, 80mm Thermal Slip, SAC 998596 GST Tax Invoice, Event Plan PDF | Exhibitor Portal, POS, Finance Ledger, Event Suite | **INCONSISTENT (only some use `BrandLogo`)** |
