# Gate — Brand Foundation & Style Guide

**Status:** Locked Foundation & Visual Upgrade (v1.1) · **Platform Rule:** Crisp Warm Light Surfaces Always (`#FFFFFF` / `#FCF7EF` sections & navbars; dark `#0F172A` reserved strictly for typography & contrast icons).

---

## 1. Brand Foundation & Logo System (Locked)

- **Product Name:** `gate.` (Wordmark lowercase with **Marigold `#F59E0B` period dot**)
- **3-Part Modular Logo System (`components/brand-logo.tsx` & `app/icon.svg`):**
  - **Concept A — Doorway G (`DoorwayGMark`):** Rounded Gate Crimson (`#E23744`) squircle containing a clean architectural doorway arch + G crossbar + subtle marigold dot. Primary app icon, favicon (`app/icon.svg`), and studio badge.
  - **Concept B — Marigold Dot Wordmark (`BrandLogo variant="wordmark"`):** Deep ink (`#0F172A`) or Crimson (`#E23744`) `gate` paired with the `#F59E0B` marigold period dot.
  - **Concept C — Ticket Gate (`TicketGateMark`):** Side-notched crimson ticket silhouette with central arch + marigold accent. Dedicated emblem for Visitor Passes, Gate Check-in Turnstiles, Crew Badges, GST Allotment Invoices & A4/A5 Stall Counter Standees.
- **Tagline (Locked):** **Every market, open all year.**
- **Positioning Line:** **Gate is the operating system for local events, exhibition stalls, and neighbourhood commerce — connecting organizers, stall owners, and shoppers before, during, and long after the market closes.**
- **Primary Launch Wedge:** Event Organizers, Flea Curators & Society/Mall Hosts (who bring 20–100+ stall owners and hundreds/thousands of visitors per event).
- **Personality & Guardrails:**
  - **Feels like:** Vibrant, Organised, Trustworthy
  - **Never feels like:** Dark/Heavy, Cluttered, Corporate-cold
  - **Voice:** Warm mix of *friendly neighbour + efficient pro + festive host*

---

## 2. Color Palette (Exact Values)

All values align with `app/globals.css` CSS variables and Tailwind utilities.

### 2.1 Brand & Surface Tokens

| Token / Role | CSS Variable / Key | Hex Value | Tailwind Equivalent | Usage Rules |
| :--- | :--- | :--- | :--- | :--- |
| **Gate Crimson (Primary)** | `--primary`, `--zomato-red` | `#E23744` | `bg-[#E23744]` / `text-[#E23744]` | Primary CTAs, active tabs, logo badge |
| **Crimson Hover** | `--primary-hover` | `#CB202D` | `hover:bg-[#CB202D]` | Hover state on primary buttons |
| **Crimson Pressed** | `--primary-dark` | `#B81D2A` | `active:bg-[#B81D2A]` | Pressed/active CTA feedback |
| **Crimson Tint (Soft)** | `--primary-light` | `#FEF2F2` | `bg-red-50` | Highlight pills, selected category/map rings, subtle callouts |
| **Warm Bazaar Cream (App Canvas)** | `--bg-app`, `--paper`, `--slate-canvas` | `#FCF7EF` | `bg-[#FCF7EF]` | Warm ivory canvas across homepage, marketplace, event portals, and host studio |
| **Card & Header Surface** | `--surface` | `#FFFFFF` | `bg-white` | Sticky navbars, cards, modals, standees, invoices |
| **Warm Sand Surface** | `--surface-sand` | `#F5EFE4` | `bg-[#F5EFE4]` | Segmented controls, unselected filters, subtle secondary chips |
| **Warm Hairline Border** | `--border`, `--line` | `#ECE5D8` | `border-[#ECE5D8]` / `border-slate-200` | Cards, tables, dividers, header/footer bottom borders |
| **Ink / Primary Text** | `--text-main`, `--royal-midnight` | `#0F172A` | `text-slate-900` | Headings, prices, key labels *(never used as section/navbar backgrounds)* |
| **Secondary Text** | `--text-muted` | `#57534E` | `text-slate-600` | Subtitles, metadata, form helper text |
| **Muted / Caption Text** | `--text-light` | `#94A3B8` | `text-slate-400` | Placeholders, subtle timestamps, separator dots |
| **Festival Marigold** *(Accent / Wordmark Dot)* | `--marigold` | `#F59E0B` | `bg-[#F59E0B]` / `amber-500` | Wordmark period dot, live status pulses, hold timers, break-even metrics, Dandiya/Diwali/Holi highlights |
| **Gate Flame Gradient** *(Featured Launch & Suite CTAs)* | — | `#E23744` → `#EA580C` → `#D97706` | `bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706]` | `Launch Event Suite`, `Event Suite` active pill, `Publish & Launch Portal`, `Sync Event Website` |
| **Crimson Coral Gradient** *(Primary UI & Nav Pills)* | — | `#C81E2B` → `#E23744` → `#F43F5E` | `bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E]` | `Publish & Go Live`, `btnPrimary`, active studio tabs |
| **Warm Marigold Sunset** *(Secondary Tool & CAD Buttons)* | `--surface-sand` | `#FFF1F2` → `#FFF7ED` → `#FEF3C7` | `bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 text-[#9A3412] border-[#FDBA74]/60` | `Open 2D CAD Studio`, `Venue Blueprints`, `Sync Tiers`, `Add Visitor Pass Tier`, `btnSecondary` *(never use flat red everywhere or indigo/blue)* |

> **Strict Rule on Dark Colors:** Section backgrounds, cards, headers, navbars, and footers must **never** use `#0F172A`, `#070B14`, `#000000`, `slate-900`, or `zinc-900` backgrounds. High-contrast `#0F172A` is strictly for foreground text and crisp iconography (except modal backdrop scrims like `bg-black/50`).

---

## 3. Functional State Colors

### 3.1 Interactive Stall Floor Map (`PublicInteractiveMap` Light Mode)

| Stall State | Background | Border | Text / Badge | Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Available / Open** | `#FFFFFF` (`bg-white`) | `#10B981` (`border-emerald-500`) | `#047857` (`text-emerald-700`) | Clickable; hovers to `#E23744` border |
| **Selected by User** | `#FEF2F2` (`bg-red-50`) | `#E23744` + `ring-[#E23744]/25` | `#0F172A` / `#E23744` | Scales subtly (`1.03`), reveals bottom checkout bar |
| **Held by Current Session (`mine`)** | `#ECFEFF` (`bg-cyan-50`) | `#06B6D4` (`border-cyan-500`) | `#0E7490` (`text-cyan-700`) | 8-minute countdown hold owned by active tab |
| **Held by Another Vendor (`held`)** | `#FFFBEB` (`bg-amber-50`) | `#FBBF24` (`border-amber-400`) | `#B45309` (`text-amber-700`) | `cursor-not-allowed`, `opacity-85`, lock timer badge |
| **Booked / Occupied** | `#F4F4F5` (`bg-zinc-100`) | `#D4D4D8` (`border-zinc-300`) | `#52525B` (`text-zinc-600`) | Locked on stall booking view; browsable on attendee tour map |
| **Entry Gate (`gate`)** | `#D1FAE5` (`bg-emerald-100`) | `#059669` (`border-emerald-600`) | `#064E3B` (`text-emerald-900`) | Marked with gate icon + label |
| **Emergency Exit** | `#FFE4E6` (`bg-rose-100`) | `#F43F5E` (`border-rose-500`) | `#881337` (`text-rose-900`) | Marked with safety exit indicator |
| **Stage Rig** | `#FFF1F2` → `#FFFFFF` gradient | `#E23744` | `#E23744` / `#18181B` | Clickable in ticket mode for stage-front zones |

### 3.2 Gate QR Turnstile Scanner & Validation States (`GateAccessScanner` & `/events/[slug]/scan`)

| Scan Result | Surface | Border | Text Color | Status Label |
| :--- | :--- | :--- | :--- | :--- |
| **Valid Entry (`success`)** | `#ECFDF5` (`bg-emerald-50`) | `#6EE7B7` (`border-emerald-300`) | `#064E3B` (`text-emerald-950`) | `✓ ACCESS GRANTED` |
| **Already Checked In (`duplicate`)** | `#FFFBEB` (`bg-amber-50`) | `#FCD34D` (`border-amber-300`) | `#78350F` (`text-amber-950`) | `⚠ PASS ALERT` (Duplicate scan / used count reached) |
| **Invalid / Not Found (`not_found`)** | `#FFF1F2` (`bg-rose-50`) | `#FDA4AF` (`border-rose-300`) | `#881337` (`text-rose-950`) | `⚠ PASS ALERT` (Unrecognized ticket ID / phone) |
| **Scanner Online Pill** | `#ECFDF5` (`bg-emerald-50`) | `#A7F3D0` (`border-emerald-200`) | `#047857` (`text-emerald-700`) | `● SCANNER ONLINE` |

### 3.3 GST Payment & Order Fulfillment Pills

- **Paid in Full / Verified QR:** `#ECFDF5` bg · `#A7F3D0` border · `#047857` text (`Paid in Full`)
- **30% Advance / Balance Due:** `#FFFBEB` bg · `#FDE68A` border · `#92400E` text (`30% Advance Locked · Balance Due`)
- **Urgent / Cancelled:** `#FFF1F2` bg · `#FECDD3` border · `#BE123C` text

---

## 4. Typography Scale (English + Devanagari)

### Font Families
- **Display & UI Headings:** `Outfit` (`--font-outfit`, configured in `app/layout.tsx`)
- **UI Body & Editorial:** `Montserrat` (`app/globals.css`)
- **Devanagari Companion (Marathi / Hindi):** `Noto Sans Devanagari` (fallback: `Kohinoor Devanagari`, `Nirmala UI`, `sans-serif`) — paired cleanly at `line-height: 1.45`–`1.6` so vowel marks (*matras*) never clip on mobile cards or printed QR standees.
- **Technical / Codes (Stall IDs, Pass Codes, GSTIN, CAD Measurements):** Monospace stack (`ui-monospace`, `SFMono-Regular`, `Menlo`, `Consolas`)

```css
/* Recommended Devanagari-ready CSS stack for bilingual surfaces */
font-family: var(--font-outfit), 'Montserrat', 'Noto Sans Devanagari', system-ui, sans-serif;
```

### Type Hierarchy

| Role | English Size / Weight | Devanagari Adjustment | Line Height | Tracking | Example |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Headline (`H1`)** | `40px` (`2.5rem`) / `900` | `36px` (`2.25rem`) / `800` | `1.15` (EN) · `1.3` (HI/MR) | `-0.02em` | *"Every market, open all year."* / *"प्रत्येक बाजार, वर्षभर खुला."* |
| **Section Title (`H2`)** | `28px` (`1.75rem`) / `800` | `26px` (`1.625rem`) / `700` | `1.2` (EN) · `1.35` (HI/MR) | `-0.02em` | *"Host. Manage. Grow."* |
| **Card Title (`H3`)** | `18px` (`1.125rem`) / `700` | `18px` (`1.125rem`) / `700` | `1.3` (EN) · `1.4` (HI/MR) | `-0.01em` | *"Sunday Sunset Flea Exhibition"* |
| **Body Copy** | `14px` (`0.875rem`) / `500` | `15px` (`0.9375rem`) / `500` | `1.5` (EN) · `1.6` (HI/MR) | `0` | Store descriptions, event guides |
| **UI Control / Nav** | `12px–13px` / `600–700` | `13px–14px` / `600` | `1.25` (EN) · `1.4` (HI/MR) | `0` | Buttons, tabs, filter pills |
| **Micro Label / Monospace** | `10px–11px` / `700` | `11px–12px` / `600` | `1.3` | `+0.06em` (caps EN only; `0` for Devanagari) | `STALL A-04` · `HSN 998596` |

> **Devanagari Rule:** Never apply uppercase CSS (`uppercase`) or tight negative tracking (`-0.02em`) to Hindi/Marathi strings; keep `letter-spacing: 0` and generous vertical padding (`py-1.5+`) inside pills and buttons.

---

## 5. Layout, Elevation & Print Specs

- **Corner Radii:** Cards & modals `rounded-2xl` (`16px`) or `rounded-3xl` (`24px`); buttons & inputs `rounded-xl` (`12px`); pills & status badges `rounded-full`.
- **Elevation:** Crisp `1px solid #E2E8F0` border + ultra-soft shadow (`shadow-xs` / `shadow-sm`) instead of heavy drop shadows or dark cards.
- **Print Standard (GST Invoices & A4/A5 Tabletop Standees):**
  - Force pure `#FFFFFF` canvas and `#0F172A` high-contrast text (`#000000` inside `@media print`).
  - Keep QR code minimum `104px` on allotment invoices and `200px` (`~52mm`) on counter standees with `#F4F4F5` / `#FFFFFF` quiet zone border for instant phone scanning under outdoor or tent lighting.

---

## 6. Brand Voice & Messaging Examples

### Voice Matrix

| Context | Instead of (Generic / Cold) | Use Gate Voice (Warm, Clear, Action-Oriented) |
| :--- | :--- | :--- |
| **Hero / Main Promise** | *"End-to-end omnichannel retail and experiential space orchestration platform."* | *"Every market, open all year. Book a stall, scan at the gate, and keep selling online long after Sunday."* |
| **Event Organizer CTA** | *"Configure spatial venue hierarchy and SKU inventory."* | *"Draw your floor plan in minutes, set stall rates, and open bookings with live availability."* |
| **Stall Checkout (30% Hold)** | *"Partial remittance accepted; residual balance payable post-allotment."* | *"Lock Stall A-04 with 30% today — get your GST invoice & crew badges immediately, pay the balance later."* |
| **Visitor Pass Confirmation** | *"Registration ID #8912 recorded in database."* | *"You're in! Show this QR at Gate 01 for instant entry — and browse every stall's shop anytime."* |
| **Gate Scanner Alert (Duplicate)** | *"ERR_409: Token already consumed."* | *"Already checked in at 04:15 PM (Main Gate 01). Ask attendee to verify guest count."* |
| **Vendor Empty State** | *"No records returned for current merchant filter."* | *"Your stall storefront is ready. Add your first 3 products so market visitors can keep ordering all year."* |

---

## 7. Founding Story & Core Narratives (Drafted from Gate's Origin)

### A. Website "About Gate" Section
> **Every market ends on Sunday night. Your business shouldn't.**
>
> Gate started with a simple observation at local expos like Moshi Expo and weekend township markets: Indian commerce comes alive at physical events — flea markets, society fairs, B2B trade expos, Holi colour fests, and Dandiya nights — yet everything behind the scenes still runs on scattered WhatsApp groups, printed spreadsheets, and manual UPI screenshots.
>
> Organizers spend weeks chasing stall bookings and counting entry passes by hand. Stall owners pay for two days of footfall, pack up their canopy on Sunday night, and lose 90% of the buyers who walked past their booth.
>
> So we built **Gate**. We named it after the place where every gathering and local delivery begins — the physical entry **gate** where tickets are scanned and parcels are checked open-box, and the digital **gateway** that keeps every temporary stall open online all year long.
>
> One platform where organizers lay out grounds in 2D, exhibitors book stalls and launch permanent storefronts, and communities keep discovering and buying from local makers 365 days a year.

### B. 30-Second Pitch Opener
> "Every weekend across India, thousands of creators and local merchants set up stalls at flea markets, society fairs, and trade expos — and on Monday morning, they disappear back into scattered WhatsApp chats. Organizers run floor plans on Excel, vendors lose repeat customers, and shoppers can't find their favourite booths once the tents come down.
>
> **Gate** solves all three at once. Organizers design interactive stall maps and sell tickets, stall owners book spots and automatically get a year-round online store with POS and CRM, and neighbours shop local events and products in one place. We start at the venue gate — and keep **every market, open all year.**"

### C. Organizer Deck — Slide 1 (Hero Slide Copy)
- **Title:** `gate.` — **Every market, open all year.**
- **Subtitle:** The complete operating system for expos, flea markets, society fairs, and festive nights.
- **3 Bullets:**
  1. **Design & Fill Stalls Faster:** Interactive 2D/CAD floor maps, 8-minute stall holds, 30%/70% GST invoices, and 1-click WhatsApp vendor dispatch.
  2. **Ticketing to Gate Turnstile:** Custom ticket tiers, QR pass generation, and fast mobile gate scanning in one flow.
  3. **Turn One Weekend Into 365 Days:** Every booked stall gets a live online storefront and Customer 360 profile — making your market the reason vendors come back every season.

