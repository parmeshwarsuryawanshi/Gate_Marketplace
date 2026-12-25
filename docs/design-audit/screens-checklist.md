# Gate Platform — Complete Screens & Routes Checklist (49 Routes)

Audited on `2026-12-04` across `app/**/page.tsx`. Every route below maps 1:1 to a Next.js App Router page file.

---

## Visitor & Shopper Screens (17 Routes)

| Route | Source File | Purpose | Main Components Used |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Primary Gate marketplace, township selector, flea market discovery & bag drawer | `MarketProvider`, `BrandLogo`, `standard-icons`, `ui` |
| `/marketplace` | `app/marketplace/page.tsx` | Full filterable multi-shop catalog, category sidebar & variant configurator | `MarketProvider`, `ui`, `standard-icons` |
| `/shops` | `app/shops/page.tsx` | Directory of active neighbourhood stalls and artisan boutiques | `ShopsBoard` (`ShopCard`) |
| `/shops/[slug]` | `app/shops/[slug]/page.tsx` | Custom or dynamic seller storefront powered by builder sections & reviews | `section-registry`, `MarketProvider`, `ReviewForm`, `ui` |
| `/shops/[slug]/[page]` | `app/shops/[slug]/[page]/page.tsx` | Sub-page route for seller multi-page storefront websites | *(Custom storefront resolver — minimal wrapper)* |
| `/store/[slug]` | `app/store/[slug]/page.tsx` | Lightweight direct seller shopfront & print QR standee view | `MarketProvider`, `ReviewForm`, `ui` |
| `/catalogue/[slug]` | `app/catalogue/[slug]/page.tsx` | Shareable WhatsApp-friendly shop product catalogue & standee print page | `MarketProvider`, `ui` |
| `/orders` | `app/orders/page.tsx` | Customer order tracking, courier dispatch tracking, receipts & return requests | `MarketProvider`, `ui` |
| `/events` | `app/events/page.tsx` | Flea markets & exhibition discovery board | `EventsBoard` (`EventCard`, `BmsHeroCarousel`, `WeekendVibeMatcher`) |
| `/events/[slug]` | `app/events/[slug]/page.tsx` | Event portal landing page with hero, tickets, compliance vault & artist/sponsor modals | `BookPanel`, `section-registry`, `EventTicketTiers`, `DocumentsComplianceVault`, modals |
| `/events/[slug]/map` | `app/events/[slug]/map/page.tsx` | Interactive attendee floor explorer showing stalls, stages, food & amenities | `MarketProvider`, `PublicInteractiveMap` |
| `/events/[slug]/tickets` | `app/events/[slug]/tickets/page.tsx` | Visitor pass checkout, stage-zone seat/map selection & booking flow | `MarketProvider`, `PublicInteractiveMap`, `BmsHeroCarousel` |
| `/events/[slug]/checkin` | `app/events/[slug]/checkin/page.tsx` | Visitor self-serve walk-in QR pass generator & merchant arrival roster | `MarketProvider`, `GateAccessScanner`, `SvgQrCode`, `standard-icons` |
| `/entertainment` | `app/entertainment/page.tsx` | Live shows, DJ & artist stage schedule directory across upcoming events | `MarketProvider` |
| `/places` | `app/places/page.tsx` | Partner malls, housing societies, corporate campuses & lawns directory | `MarketProvider`, `ui` |
| `/places/[id]` | `app/places/[id]/page.tsx` | Venue detail page showing scheduled market dates at a specific location | `EventCard`, `MarketProvider` |
| `/how-it-works` | `app/how-it-works/page.tsx` | Explainer walkthrough covering shopper, staller, and host workflows | *(Static editorial layout — no custom imports)* |

## Exhibitor & Merchant / Staller SaaS Screens (17 Routes)

| Route | Source File | Purpose | Main Components Used |
| :--- | :--- | :--- | :--- |
| `/sell` | `app/sell/page.tsx` | Main merchant hub: incoming orders, product menu, ledger, coupons, pages & preview | `OrdersTrackerCRM`, `InvestmentProfitLedger`, `OffersCouponsManager`, `SiteBuilder`, `DashboardLayout` |
| `/products` | `app/products/page.tsx` | Central product catalog & multi-variant SKU manager | `DashboardLayout`, `AdvancedCatalogModal`, `ProductCustomerViewModal`, `ui` |
| `/inventory` | `app/inventory/page.tsx` | Stock quantity management, low-stock alerts & warehouse adjustments | `DashboardLayout`, `MarketProvider`, `ui` |
| `/pos` | `app/pos/page.tsx` | Retail walk-in counter billing register with receipt & UPI QR output | `DashboardLayout`, `SvgQrCode`, `MarketProvider`, `ui` |
| `/finance` | `app/finance/page.tsx` | Storefront & POS P&L ledger, expense tracking & receipt modal viewer | `DashboardLayout`, `ReceiptModal`, `MarketProvider`, `ui` |
| `/crm/customers` | `app/crm/customers/page.tsx` | Unified Customer 360 directory combining products, POS, passes & exhibitors | `DashboardLayout`, `MarketProvider`, `ui` |
| `/crm/leads` | `app/crm/leads/page.tsx` | Lead capture pipeline from storefront bulk orders & inquiries | `DashboardLayout`, `MarketProvider`, `ui` |
| `/marketing` | `app/marketing/page.tsx` | Canvas-based poster & 5×7 countertop UPI QR standee designer | `BannerStudio`, `DashboardLayout` |
| `/marketing/social` | `app/marketing/social/page.tsx` | Social drop & campaign post manager for WhatsApp/Instagram promotions | `DashboardLayout`, `MarketProvider`, `ui` |
| `/studio` | `app/studio/page.tsx` | 75-section drag-and-drop website builder with DEV/UAT/PROD checkpoints | `StudioCustomizer`, `DashboardLayout`, `MarketProvider`, `ui` |
| `/websites` | `app/websites/page.tsx` | Storefront domain & theme quick-management desk | `PlatformDesk`, `StallStudio`, `MarketProvider`, `ui` |
| `/team` | `app/team/page.tsx` | Seller store staff roles, permissions & shift roster | `DashboardLayout`, `MarketProvider`, `ui` |
| `/bookings` | `app/bookings/page.tsx` | Staller's applied/confirmed flea market bookings & entry passes | `MarketProvider`, `Pass`, `ui` |
| `/events/[slug]/stalls` | `app/events/[slug]/stalls/page.tsx` | Exhibitor stall booking interactive map, 8-min hold checkout & GST invoice | `PublicInteractiveMap`, `BrandLogo`, `QrCodeSvg` |
| `/events/[slug]/stalls/manage` | `app/events/[slug]/stalls/manage/page.tsx` | Exhibitor self-serve hub: crew QR badges, A4/A5 standee print & load-in rules | `MarketProvider`, `BrandLogo`, `QrCodeSvg` |
| `/receipts` | `app/receipts/page.tsx` | Receipt lookup landing page | *(Minimal lookup page — no external components)* |
| `/receipts/[id]` | `app/receipts/[id]/page.tsx` | Shareable/printable official e-receipt & itemized QR bill | `SvgQrCode` |

## Event Host, Organizer & Platform Admin Screens (15 Routes)

| Route | Source File | Purpose | Main Components Used |
| :--- | :--- | :--- | :--- |
| `/host/new` | `app/host/new/page.tsx` | Primary Event Creation Studio: 5-step Wizard, 2D CAD, Event Suite, Roster, Scanner & GST | `CadFloorPlanner`, `EventPlannerSuite`, `CameraGateScanner`, `GateAccessScanner`, `DocumentsComplianceVault`, `BrandLogo` |
| `/host` | `app/host/page.tsx` | Host organizer desk listing scheduled events & stall occupancy overview | `MarketProvider`, `standard-icons` |
| `/host/profile` | `app/host/profile/page.tsx` | Organizer brand profile, bank details & hosting identity setup | `MarketProvider`, `ui` |
| `/host/[slug]` | `app/host/[slug]/page.tsx` | Live host command center for a published event slug (CAD, check-ins, revenue) | `BrandLogo`, `CadFloorPlanner`, `GateAccessScanner`, `MarketProvider`, `ui` |
| `/hosts` | `app/hosts/page.tsx` | Public directory of event organizers & curators | `MarketProvider`, `ui` |
| `/hosts/[id]` | `app/hosts/[id]/page.tsx` | Public host profile page with hosted markets and ratings | `EventCard`, `ReviewForm`, `MarketProvider` |
| `/events/manage` | `app/events/manage/page.tsx` | Dedicated full-screen Event Management Suite (`Overview`, `CAD`, `Roster`, `Passes`, `P&L`, `Team`) | `EventPlannerSuite` |
| `/events/[slug]/admin` | `app/events/[slug]/admin/page.tsx` | Event admin broadcast hub (WhatsApp allotment/load-in advisories & exhibitor roster) | `MarketProvider` |
| `/events/[slug]/scan` | `app/events/[slug]/scan/page.tsx` | Full-screen mobile camera turnstile QR scanner for gate staff | `CameraGateScanner`, `MarketProvider` |
| `/admin` | `app/admin/page.tsx` | Super-admin platform governance: tenant KYC, host orgs, taxonomy & audits | `DashboardLayout`, `MarketProvider`, `ui` |
| `/reports` | `app/reports/page.tsx` | Financial revenue, booking fees & SaaS monetization report table | `MarketProvider` |
| `/account` | `app/account/page.tsx` | Signed-in user account summary, active role & session controls | `MarketProvider`, `ui` |
| `/login` | `app/login/page.tsx` | Passwordless/demo role-aware login page | `MarketProvider`, `ui` |
| `/signup` | `app/signup/page.tsx` | Seller/host/shopper registration entrypoint | `MarketProvider`, `ui` |
| `/support` | `app/support/page.tsx` | Helpdesk, contact directory & merchant onboarding FAQs | `MarketProvider`, `ui` |

---

## Top 10 Recommended Screens to Screenshot for Brand Review

1. **Homepage (`/`):** Baseline customer brand impression, `BrandLogo`, Warm Bazaar Cream vs cool gray card drift, dark `bg-slate-900` CTA buttons.
2. **Host Creation Studio (`/host/new` — Tab 1 Wizard & Tab `Event Suite`):** Evaluates primary host UX, newly cleaned Warm Cream banners, and density/clutter across 12 navigation items.
3. **2D CAD Floor Planner (`/host/new` — Tab 2 CAD):** Inspects remaining dark floating toolbars (`bg-slate-900`), blue/indigo selection accents, and mobile responsiveness.
4. **Exhibitor Stall Booking Map & Checkout Drawer (`/events/sunset-flea/stalls`):** Evaluates stall state tokens (`emerald`, `cyan`, `amber`, `red`), 8-minute timer, 30%/70% GST invoice modal, and `TicketGateMark`.
5. **Exhibitor Self-Serve Hub (`/events/sunset-flea/stalls/manage` — Crew Badges & Tabletop Standee Tab):** Evaluates physical print identity (`200px` QR standee, `#E23744` stall badge, `BrandLogo`).
6. **Public Event Portal (`/events/sunset-flea`):** Verifies compliance vault cards, ticket tiers, and contrast between `icons.tsx` and dark/gradient sections.
7. **Mobile Gate Turnstile Scanner (`/events/sunset-flea/scan`):** Confirms recently light-themed `CameraGateScanner` status cards (`emerald-50`/`rose-50`/`amber-50`) on 375px viewports.
8. **Customer Order Tracking (`/orders`):** Exposes broken Tailwind v4 utilities (`bg-card`, `border-line`, `bg-pine-soft`) and digital receipt trigger.
9. **Merchant Dashboard & CRM (`/crm/customers` & `/sell`):** Audits `DashboardLayout` sidebar parity, dark `bg-zinc-900` tabs, and unified table density.
10. **Website Builder & Receipt Modal (`/studio` & `/finance`):** Surfaces remaining dark/violet (`bg-violet-600`, `bg-slate-900`) studio/receipt chrome vs light Gate brand rules.
