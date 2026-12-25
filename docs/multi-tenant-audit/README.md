# Gate Multi-Tenant Architecture Audit & Blueprint

> **Audit Mode:** Read-Only Architectural Inspection (no application code, routes, or runtime data were modified for this audit).
> **Strategic Direction Reflected:** Gate provides **path-based hosted websites under `gate.com`** (e.g., `gate.com/shops/chocoelite`, `gate.com/chocoelite/website`, `gate.com/events/<slug>`) instead of provisioning or managing external third-party domains (`chocoelite.in` / `.com`). Admin centrally monitors **per-organization storage consumption, asset/SKU/page quotas, usage billing, and full immutable activity/financial history**, while Stall Owners and Event Organizers view complete tenant-scoped analytics, reports, and history inside their own logins.

## Audit Suite Index

1. **This Document (`README.md`)** — Executive Summary, Technology Stack, **Deliverable 1** (Existing Architecture & 6-State Classification), **Deliverable 2** (Existing Database Audit), Multi-Tenant Readiness Assessment, and **15 Architectural Questions Answered**.
2. [`02-multi-tenant-architecture-and-erd.md`](./02-multi-tenant-architecture-and-erd.md) — **Deliverable 3** (Organization-Based Multi-Tenant Architecture, DB Strategy Comparison, Ownership Matrix, Tenant Isolation & PostgreSQL RLS) & **Deliverable 4** (Comprehensive Mermaid ERD, Recommended Normalized PostgreSQL DDL, Storage/Usage Metering & Immutable History).
3. [`03-websites-studio-events-marketplace.md`](./03-websites-studio-events-marketplace.md) — **Deliverable 5** (Common Path-Based Website Engine replacing external custom domain management), **Deliverable 6** (Unified Design Studio w/ Object Storage & Byte Quotas), **Deliverable 7** (Independent Org Event & Multi-Event Vendor Participation), and **Marketplace & Central Customer Identity Architecture**.
4. [`04-security-audit.md`](./04-security-audit.md) — **Deliverable 8** (Complete Security Audit classified Critical / High / Medium / Low / Informational with exact file paths, evidence, impact, and fixes).
5. [`05-migration-and-roadmap.md`](./05-migration-and-roadmap.md) — **Deliverable 9** (7-Stage Non-Destructive Migration & Backward Compatibility Plan), **Deliverable 10** (Prioritized P0–P3 Production Roadmap), Retention/Consolidation Inventories, Deployment Requirements, Acceptance Criteria, and Missing Information.

---

## Section 1 — Executive Summary

Gate is currently a **single-tenant-shaped modular monolith** built on Next.js 16 (App Router) and React 19 with a rich UI surface (**49 UI pages**, **9 API route handlers**, 2D CAD floor planning, a 75/76-section Website Studio, Canva-style Banner Studio, POS, Inventory, CRM 360, Razorpay helpers, and GST breakdowns).

However, inspecting the actual persistence and authorization implementation proves that **Gate cannot safely host thousands of independent organizations in its current state**:

1. **Persistence Bottleneck (Observed):** Runtime database writes do **not** use normalized PostgreSQL tables. `lib/server/db.ts` stores the entire platform state inside a single JSON file (`data/gate.json`), and `lib/server/postgres-adapter.ts` stores the **entire database inside one single JSONB row** (`gate_app_state WHERE id = 'primary'`) locked via `SELECT ... FOR UPDATE`. Although an aspirational DDL file (`db/postgres-schema.sql` with 13 `CREATE TABLE` statements) exists in the repo, **zero runtime code queries any of those tables**, no ORM (`Prisma`/`Drizzle`) or `pg` dependency is installed in `package.json`, and no migration runner exists.
2. **Singleton Ownership Model (Observed):** Users (`DbUser`) are directly mapped `1:0..1` to a shop (`db.shops.find(s => s.ownerId === user.id)` in `lib/server/act.ts` and `lib/server/project.ts`) and `hostId` on the user record. There is **no `organizations` entity**, **no multi-user `organization_memberships` join**, **no active-org switcher**, and **no `organization_id` boundary** across business tables. Invited staff (`db.staff`) cannot even log in or authenticate as organization members (`lib/server/act.ts:116`, `db.ts:54`).
3. **Browser-Local & Unmetered Base64 Media Blobs (Observed):** `ImageUploadPicker` (`components/builder/image-upload-picker.tsx:77-101`) embeds files up to **10 MB** directly as base64 `data:image/*` URLs into the monolithic JSON blob, and `BannerStudio` (`components/banner-studio/banner-studio.tsx`) writes multi-page Canva design projects (`gate_canva_projects_v1` / `gate_canva_draft_*`) to browser `localStorage` instead of PostgreSQL/S3. There is zero per-tenant storage byte tracking or usage-based billing enforcement.
4. **Domain Strategy Misalignment (Observed vs Business Direction):** Legacy routing (`proxy.ts`, `lib/routing/custom-domains.ts`, `app/api/domains/route.ts`, `Shop.addressMode`) implements external CNAME custom-domain resolution (`custom_domains`). Per your product requirement, **Gate does not sell or manage external domains**—instead, businesses and events receive canonical clean path URLs under `gate.com` (e.g., `gate.com/shops/chocoelite`, `gate.com/chocoelite/website`, `gate.com/events/<slug>`), making TLS, DNS verification, and CNAME routing unnecessary overhead while focusing engineering on per-route SaaS storage metering, analytics, and history.
5. **Recommended Architecture:** Retain the Next.js App Router **modular monolith** and move from the single-row JSON blob to a **Shared PostgreSQL Database with strict `organization_id` tenant isolation + PostgreSQL Row-Level Security (RLS) + S3/R2 external object storage for uploaded media**, introducing `organizations`, `organization_memberships`, clean `gate.com` path slugs (`slug` + aliases), metered storage/usage ledgers, and immutable append-only history & financial tables.

---

## Section 2 — Project Technology Stack

Verified directly in `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `.env.example`, `lib/`, and `db/`:

| Layer | Observed Implementation | Verification Evidence |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.4.6` (App Router, `proxy.ts` edge/node proxy, React Server + `"use client"` pages) | `package.json:12`, `proxy.ts` |
| **UI & Styling** | React `19.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Google Fonts (`Outfit`, `Noto Sans Devanagari`), inline SVGs | `package.json:13-22`, `app/layout.tsx:2-17`, `next.config.ts` |
| **Language** | TypeScript `^5` (`tsc --noEmit` verified) | `package.json:24` |
| **Runtime Persistence** | File-backed JSON (`data/gate.json`) via queued in-memory clone + atomic rename, OR optional single-row Postgres JSONB (`gate_app_state`) via dynamic `import("pg")` | `lib/server/db.ts:99,441-482`, `lib/server/postgres-adapter.ts:15-120` |
| **ORM / Migrations** | **None installed** (`package.json` has only `next`, `react`, `react-dom`; `pg` is not even declared in dependencies); `db/postgres-schema.sql` is an unexecuted reference DDL | `package.json`, `.env.example:1-3`, `db/postgres-schema.sql` |
| **Auth & Sessions** | Random 24-byte opaque cookie token (`gate_session`), HTTP-only `SameSite=Lax` cookie, Node `crypto.scryptSync` + 16-byte salt + `timingSafeEqual` | `lib/server/session.ts:5-31`, `lib/server/passwords.ts:1-20` |
| **Client State** | Single global React Context (`MarketProvider`) hydrating full projected `PreviewState` from `GET /api/boot` + re-syncing entire snapshot after `POST /api/act`; plus browser `localStorage` / `sessionStorage` in Studio/Map/Stalls | `components/market-provider.tsx`, `app/api/boot/route.ts` |
| **Payments** | Direct Razorpay REST `fetch` + Node `crypto` HMAC-SHA256 verification helpers; local sandbox fallback when keys are unset | `lib/payments/razorpay.ts`, `lib/payments/client-checkout.ts`, `app/api/payments/razorpay/*` |
| **QR & CAD / Exports** | Pure TS ISO/IEC 18004 QR encoder (`lib/event-planner/qr-encoder.ts`), HTML-to-SVG/Canvas exporter (`lib/creative-export.ts`), CSV/TSV export, print CSS | `lib/event-planner/qr-encoder.ts`, `lib/creative-export.ts` |
| **Testing** | Node native test runner (`node:test` via `npx tsx --test`) with unit suites in `lib/event-planner/calculations.test.ts` and `lib/builder/versioning.test.ts` (`lib/rules.test.ts`) | Verified test files in `lib/` |

---

## Section 3 — Existing Architecture Report (Deliverable 1)

### 3.1 Architectural Summary (Observed)
- **Frontend:** 49 Next.js App Router pages wrapped by `app/layout.tsx` (`MarketProvider` -> `SiteHeader` -> `<main>` -> `SiteFooter`). Admin/SaaS dashboards additionally wrap views in `components/layouts/dashboard-layout.tsx` (12 pages), though 12 other workspace/reporting routes (`/host`, `/host/new`, `/host/[slug]`, `/events/manage`, `/reports`, `/websites`, `/orders`, `/bookings`, `/receipts*`, `/support`, `/host/profile`) bypass `DashboardLayout`, causing inconsistent chrome and 14 stacked-header collisions (documented in detail in [design/routes inventory](../design-audit/screens-checklist.md)).
- **Backend / API:** 9 Route Handlers (`route.ts`):
  1. `GET /api/boot` (`app/api/boot/route.ts`) — projects `PreviewState` for current session user.
  2. `POST /api/auth` (`app/api/auth/route.ts`) — `signup`, `login`, `logout`.
  3. `POST /api/act` (`app/api/act/route.ts`) — monolithic dispatcher executing ~38 command strings in `perform(db, live, body)` inside `lib/server/act.ts` and returning the full re-projected `PreviewState`.
  4. `GET/POST /api/event-planner` (`app/api/event-planner/route.ts`) — ~35 actions in `lib/server/event-planner-act.ts` handling plans, CAD items, passes, offers, ticket bookings, gate check-in, expenses, vendors, staff, guests, sponsors, tasks, risks, schedule, blueprints, CRM 360, and live-event publish.
  5. `GET/POST /api/domains` (`app/api/domains/route.ts`) — reads/binds custom hostnames for `proxy.ts`.
  6. `GET /api/receipts/[id]` (`app/api/receipts/[id]/route.ts`) — returns POS invoice or online order receipt JSON with role-scoped PII masking.
  7. `POST /api/payments/razorpay/order` (`app/api/payments/razorpay/order/route.ts`) — initializes Razorpay or sandbox order.
  8. `POST /api/payments/razorpay/verify` (`app/api/payments/razorpay/verify/route.ts`) — HMAC checkout signature verification.
  9. `POST /api/payments/razorpay/webhook` (`app/api/payments/razorpay/webhook/route.ts`) — HMAC webhook capture + `razorpayWebhookEvents` dedup.

### 3.2 Major Feature Classification Matrix

Status Legend: **1** Fully implemented & verified · **2** Partially implemented · **3** UI only · **4** Demo/mock · **5** Not implemented · **6** Cannot be verified.

| Module / Capability | Status | Evidence (Files & Lines) | Architectural Gap |
| :--- | :---: | :--- | :--- |
| **User Signup / Login / Logout** | **1 (Single-User) / 2 (SaaS)** | `app/api/auth/route.ts`, `lib/server/act.ts:54-114`, `lib/server/passwords.ts`, `lib/server/session.ts` | Strong `scrypt` + opaque cookie sessions exist, but **missing** email verification, password reset/OTP, MFA, rate limiting, and `secure` cookie flag in prod. |
| **Organizations & Multi-User Membership** | **5** | `lib/types.ts:543-566`, `lib/server/db.ts:53-97` | Zero `Organization` / `Membership` tables; `user.role` is global (`seller`/`host`/`customer`/`admin`), 1 user = max 1 shop. |
| **Team / Employee Accounts & RBAC** | **4 (Write Only / Dead Auth)** | `app/team/page.tsx`, `lib/server/act.ts:116,1200-1240` | `db.staff` stores employee records & permission flags in DB, **cannot** log in (`sessions` query `db.users` only), and permissions are never checked at runtime. |
| **Business Profiles & Storefronts (`/shops/[slug]`)** | **2** | `app/shops/[slug]/page.tsx`, `lib/server/act.ts:212-289`, `lib/shops.ts` | Works for single-owner shops, but splits data across 3 storefront pages (`/shops/[slug]`, `/store/[slug]`, `/catalogue/[slug]`); `redirect` external embed mode is unhandled UI. |
| **Products, Categories, Shelves & Inventory** | **2** | `app/products/page.tsx`, `app/inventory/page.tsx`, `lib/orders.ts`, `lib/server/act.ts:345-485,1250-1370` | CRUD, stock adjustments, stock movements, and online/POS deduction work in `data/gate.json`, **but** lack variant inventory SKUs, negative-stock locking in relational DB, and tenant quotas. |
| **Retail POS & Digital Receipts** | **2** | `app/pos/page.tsx`, `app/receipts/[id]/page.tsx`, `app/api/receipts/[id]/route.ts`, `lib/server/act.ts:1310-1390` | POS invoice generation, QR receipts, GST math, and counter-sale sync work; **but** `/finance`, `/sell`, `/reports` compute inconsistent revenue totals; POS hardcodes 5% tax. |
| **Orders, Coupons, Tracking & Returns** | **2** | `lib/orders.ts`, `components/staller-dashboard.tsx`, `app/orders/page.tsx`, `app/shops/[slug]/page.tsx` | Coupons, AWB tracking, and returns work end-to-end on `/shops/[slug]`, `/orders`, and `/sell`; **lacks** coupon checkout on `/` & `/marketplace` drawers and idempotent stock reservation. |
| **Website Studio (75/76 Sections + Versioning)** | **2** | `components/builder/studio-customizer.tsx`, `lib/builder/versioning.ts`, `lib/builder/types.ts` | Rich DEV/UAT/PROD checkpointing & rollback work (`versioning.test.ts` verified), **but** 1 shop = 1 `websiteConfig` inline JSON, `StudioWizardModal` is unused/dead, and base64 uploads bloat DB. |
| **Design Studio (`BannerStudio`)** | **4 (Browser Local)** | `components/banner-studio/banner-studio.tsx:1311-1354,1783,2148` | Canvas editor works in browser, **but** saved projects (`gate_canva_projects_v1`) and drafts (`gate_canva_draft_*`) live ONLY in client `localStorage`, lost across devices/teammates. |
| **Social Marketing Hub (`/marketing/social`)** | **4** | `app/marketing/social/page.tsx` | Hardcoded metrics (`8.1K` reach) and ephemeral `useState` post array; zero server persistence or third-party social API integration. |
| **Storage Metering & Usage Billing** | **5** | — (`ImageUploadPicker` reads 10MB base64 strings uncounted) | Zero byte-usage tracking, zero asset repository table, zero storage quota gates, and zero Stripe/Razorpay Subscription billing engine. |
| **Event Planner, 2D CAD, Passes & Check-In** | **2** | `app/events/[slug]/*`, `app/host/*`, `lib/server/event-planner-act.ts` | Rich CAD layouts, blueprints, 8-min stall holds, unified pass booking (`createTicketBooking`) -> Turnstile scanner (`checkInTicket`) work on JSON store; **but** split across `db.bookings` vs `db.layoutItems`, recurring events share `linkedPlanId`, and `host/page.tsx` inbox uses `INITIAL_APPLICANTS` mock state. |
| **Unified CRM 360 & Leads** | **2** | `app/crm/customers/page.tsx`, `app/crm/leads/page.tsx`, `lib/crm/customer-360.ts` | Merges orders, POS invoices, event passes & booked stalls cleanly (`customer-360` verified); `leads` Kanban persists per shop, **but** no `customer_org_relationships` join table or email/WhatsApp delivery integration. |
| **Razorpay Payments & Webhooks** | **2** | `lib/payments/razorpay.ts`, `app/api/payments/razorpay/*` | HMAC checkout & webhook verification + dedup implemented & Batch-2 hardened; **however**, server never verifies `payment.amount` against expected stall/order amount, and no payout/transfer or automated refund API exists (`RAZORPAY_KEY_ID` & `SECRET` live keys are not verifiable locally as `.env` is unset). |
| **Domain Management (`/api/domains`, `proxy.ts`)** | **2 (Misaligned w/ New Model)** | `proxy.ts`, `lib/routing/custom-domains.ts`, `app/api/domains/route.ts` | Built for external CNAMEs & wildcard subdomains without automated DNS TXT verification/SSL provisioning; conflicts with new **path-based `gate.com/<slug>`** direction. |
| **Platform Admin Governance (`/admin`)** | **2** | `app/admin/page.tsx`, `lib/server/act.ts` | Manages users, complaints, audit trail, persisted taxonomy (`platformCategories`), and plan overrides (`platformPlans`), **but** lacks tenant usage/storage inspection, org suspension, and real automated billing. |

---

## Section 4 — Existing Database Audit (Deliverable 2)

### 4.1 Critical Discovery: Runtime JSON Blob vs Reference SQL File
Gate currently has **two completely disconnected database artifacts**:
1. **Actual Runtime Storage (`lib/server/db.ts` + `lib/server/postgres-adapter.ts`):**
   - When `DATABASE_URL` is unset: reads/writes entire state as a single file `data/gate.json` (`lib/server/db.ts:99`).
   - When `DATABASE_URL` is set: auto-creates **one** PostgreSQL table:
     - `gate_app_state(id TEXT PRIMARY KEY, state_json JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())` holding **one row** (`id = 'primary'`) serialized from the entire `Database` TypeScript object (`postgres-adapter.ts:38-112`).
   - Every write executes `SELECT state_json ... FOR UPDATE` across the **entire application** (locking all 1,000+ tenants globally on a single cart order, stall click, or check-in!), mutates in Node memory, and re-serializes the entire database JSON back to Postgres!
2. **Unexecuted Aspirational Schema (`db/postgres-schema.sql`):**
   - Defines 13 relational tables (`users`, `custom_domains`, `shops`, `products`, `shop_orders`, `events`, `event_plans`, `event_halls`, `layout_items`, `event_passes`, `event_bookings`, `payment_records`, `razorpay_webhook_events`).
   - **Zero code reads/writes these 13 tables.** No migrations folder exists. Notice also schema drift between `db/postgres-schema.sql` and runtime TypeScript (`lib/server/db.ts` / `lib/types.ts`) — e.g. `shop_orders` has `delivery_mode` and `total_paise`, whereas runtime `ShopOrder` stores prices in **rupees** (`price`, `total`), has no `delivery_mode` field, and relies on `address`/`area`/`lines`/`returnRequest`/`trackingCode`/`couponCode`; `products` in runtime stores rupees (`price`) and has `category`, `shelfId`, `sku`, `barcode`, `discountPrice`, `costPrice`, `lowStockAlert`, `attributes`, whereas `db/postgres-schema.sql` only models `price_paise`, `stock`, `in_stock`!

### 4.2 Existing Collections Audit (`Database` in `lib/server/db.ts` & `db/postgres-schema.sql`)

| Existing Runtime Collection (`db.ts`) | SQL Table in `db/postgres-schema.sql`? | Responsibility | Current Owner Key (Observed) | Tenant Isolation & Constraint Gaps |
| :--- | :--- | :--- | :--- | :--- |
| `users` | Yes (`users`) | Auth accounts, sellers, hosts, admins | Global (`id`) | **No `email_verified_at`**, stores shop-like fields directly on user (`businessName`, `category`, `hostId`, `hostKind`, `payoutConfig`). Cannot separate User from Organization. |
| `sessions` | **No** | Login cookie tokens | `userId` | Ephemeral in JSON/no index; no `active_organization_id`, `ip_address`, `user_agent`, or `revoked_at`. |
| `shops` | Yes (`shops`) | Storefronts, websiteConfig, brandKit, coupons, expenses, counterSales, customCategories, payoutConfig | `ownerId` (`DbUser.id`) | **1:1 user bottleneck.** Embeds nested arrays (`shelves`, `expenses`, `counterSales`, `coupons`, giant `websiteConfig` JSON w/ base64 images) instead of normalized child tables. SQL draft omits `website_config`, `coupons`, `brand_kit`, `shelves`, `expenses`, `counter_sales`, `payout_config`. |
| `products` | Yes (`products`, partial) | Store & marketplace items | `shopId` | No `organization_id`; SQL mixes `price_paise` vs runtime rupees; missing `variants`, `categories`, `sku` uniqueness `(organization_id, sku)`, `shelves`, `deleted_at`. |
| `orders` | Yes (`shop_orders`, mismatched) | Doorstep / marketplace orders | `shopId` + `customerId` | **Critical:** `submitOrder` falls back to `customerId = "guest-<phone>"` for guest context without strict FK; returns/tracking/coupons exist in JSON, **missing** in SQL DDL. |
| `reviews` | **No** | Ratings for products, stalls, hosts, app | `userId`, `shopId`, `hostId`, `productId` | No unique constraint preventing duplicate reviews per order line; not in SQL DDL. |
| `tickets` | **No** | Support complaints + `replies[]` | `userId`, `shopId`, `orderId` | Uses embedded `replies` array; not in SQL DDL. |
| `places` | **No** | Physical event venues | `ownerId` | Flat entity on user (`ownerId`); missing capacity/address/docs structure & SQL table. |
| `bookings` | **No** *(Split!)* | Legacy/Simple Stall Applications | `sellerId`, `hostId`, `eventId` | **Split-Brain Conflict:** Coexists alongside `layoutItems` (`status='booked'`) in `event-planner-act.ts`; `/host/[slug]` reads `bookings`, `/events/[slug]/stalls` writes `layoutItems`. |
| `customEvents` | Yes (`events`, partial) | Organizer-published `MarketEvent` objects | `host.id` | Built-in `EVENTS` (`lib/catalog.ts`) live in **TypeScript source code** rather than DB (`withCustomEvents` merges them dynamically at read time!), preventing relational FKs on catalog events! |
| `announcements` | **No** | Host stall broadcasts | `eventId` | Not in SQL DDL; no recipient audit. |
| `audit` | **No** | Super Admin activity log | `actorId` | Capped to **`slice(0, 200)`** (`lib/server/act.ts:165`) — loses historical entries after 200 actions! **Unacceptable for immutable business/admin history.** |
| `seedStatus`, `arrivals`, `blocked`, `showBooked` | **No** | Key-value maps for legacy demo seeded events | Implicit `eventId`/`bookingId` strings | Unnormalized hash maps tied to in-code mock slugs (`amanora-saturday-*`); must migrate to real relational event rows. |
| `staff` | **No** | Business staff directory & permissions | `shopId` | Dead auth (`users` vs `staff` disconnected); not in SQL DDL. |
| `stockMovements` | **No** | Stock ledger (`received`, `sale`, `adjustment`, `return`, `waste`) | `shopId`, `productId` | No `organization_id` / `actor_user_id`; not in SQL DDL. |
| `invoices` | **No** | POS counter invoices | `shopId` | No FKs, no sequential atomic DB numbering guarantees across concurrent POS counters (`invoices.length + 1`), not in SQL DDL. |
| `leads` | **No** | Sales CRM Kanban | `shopId` | Not in SQL DDL; no `organization_id`. |
| `eventPlans` | Yes (`event_plans`) | Planner projects, dimensions, GST rate | `ownerId` (`host_id` or `user_id`) | Inconsistent `ownerId` (`user_host` vs `host_amanora` vs `user_host_amanora` requiring workaround mapping in `userCanManagePlan`). |
| `layoutItems` | Yes (`layout_items`) | 2D CAD stalls, stages, gates, holds, vendor hub | `planId` | Overloads physical architecture (walls/gates/roads), commercial inventory (stall booths), AND vendor booking/payment/crew passes into a single mutable row! Also lacks `vendor_org_id` FK. |
| `eventPasses` & `eventOffers` | Partial (`event_passes` only) | Ticket tiers & promo codes | `planId` | `event_offers` missing in SQL DDL; `event_bookings` ticket numbering (`planBookings.length + 1`) races if two tickets book simultaneously. |
| `eventBookings` & `eventPayments` | Yes (`event_bookings`, `payment_records`) | Ticket orders, QR check-in counts, payment records | `planId` | Missing `customer_user_id` FK on ticket orders, missing `refunds`, missing `settlements`/`commissions` tables. |
| `eventExpenses`, `eventVendors`, `eventStaff`, `eventGuests`, `eventSponsors`, `eventRisks`, `eventTasks`, `eventSchedule`, `venueBlueprints` | **No** | Organizer ops, CRM, P&L, reusable templates | `planId` / `ownerId` | Zero SQL tables in `db/postgres-schema.sql`; only persisted in JSON blob. |
| `customDomains` | Yes (`custom_domains`) | Hostname rewrites | None! | Global domain table with no `organization_id` column in SQL; slated for deprecation under path-based `gate.com/<slug>` model. |
| `razorpayWebhookEvents` | Yes (`razorpay_webhook_events`) | Webhook dedup strings | Global `eventId` string | Runtime stores `string[]`, SQL DDL defines full `payload JSONB` table. |
| `platformCategories`, `platformPlans` | **No** | Admin category list & user tier map | Global | Added in Batch 3 JSON; should move into relational `categories` / `subscription_plans` / `subscriptions`. |
| **Missing Production Entities** | **No** | — | — | `organizations`, `organization_memberships`, `organization_invitations`, `websites`, `website_pages`, `website_sections`, `website_versions`, `design_projects`, `design_versions`, `media_assets` (w/ byte sizes!), `storage_quotas` / `usage_records`, `subscription_plans`, `subscriptions`, `event_vendor_participation`, `commissions`, `settlements`, `refunds`, `activity_history_logs`. |

---

## Section 5 — Current Multi-Tenant Readiness & 15 Architectural Questions

### 5.1 Phase-by-Phase Readiness Summary
- **Database Readiness:** **Not Ready.** Single-row JSON (`gate_app_state`) causes global lock contention, lacks indexes, lacks tenant FKs, and crashes on large base64 uploads.
- **Identity & Tenancy Readiness:** **Not Ready.** No organization abstraction; single-owner 1:1 coupling (`Shop.ownerId === DbUser.id`); staff cannot log in; host ownership checks rely on mixed `user.id`/`user.hostId` conventions.
- **Storage, Usage Billing & History Readiness:** **Not Implemented.** Admin cannot measure per-tenant MB/GB storage or bill overages; audit history caps at 200 records (`act.ts:165`); Canva projects sit only in browser `localStorage`.

### 5.2 Explicit Answers to All 15 Architectural Questions

| # | Architectural Question | Current State | Evidence & Technical Answer |
| :-: | :--- | :---: | :--- |
| **1** | **Can Gate currently support 100 / 1,000 / 10,000 independent orgs? What are the bottlenecks?** | **Missing** | **No — breaks around ~50–200 active orgs.** Bottlenecks: (a) global lock on 1 row (`gate_app_state WHERE id='primary' FOR UPDATE` in `postgres-adapter.ts:86`) serializes all checkouts/POS/holds platform-wide; (b) `GET /api/boot` (`project.ts:61-95`) downloads **every shop, every product, every review, and every event globally** to every browser session; (c) 10MB base64 strings inside JSON inflate payload to tens/hundreds of MBs. |
| **2** | **Can one user own or manage multiple organizations?** | **Missing** | **No.** `db.shops.find(s => s.ownerId === user.id)` (`project.ts:40`, `act.ts:152`) always selects a single shop, and `DbUser` stores scalar `role`, `businessName`, `hostId`. Requires `organization_memberships`. |
| **3** | **Can one organization have multiple employees with different permissions?** | **Partially Implemented (Dead Login)** | `db.staff` (`app/team/page.tsx`) writes staff records and 5 boolean permissions, **but** employees cannot log in (`userForToken` checks `db.users` only) and `perform()` never checks `StaffPermissions`. |
| **4** | **Can an independent stall owner participate in multiple events?** | **Partially Implemented (Split)** | A seller can create multiple records in `db.bookings`, and multiple stalls in `db.layoutItems` can hold their `storefrontSlug`/`vendorPhone`, **but** there is no normalized `event_vendor_participations` bridge linking `(organization_id, event_id)` cleanly across maps, inventory, and settlements. |
| **5** | **Can an event organizer manage multiple events without separate accounts?** | **Implemented (w/ Fragile Ownership)** | One host (`user_host`) owns multiple `EventPlan` and `MarketEvent` records, **but** recurring dates in `/host/new` reuse `linkedPlanId` (causing Week 1 stalls to collide with Week 2+) and `user.hostId` scoping mixes host IDs. |
| **6** | **Can a business create multiple websites?** | **Missing** | **No.** `Shop` embeds a single optional `websiteConfig?: WebsiteConfig` field (`lib/types.ts:425`). Requires separating `websites` (`1:N` from `organizations`) from `shops`. |
| **7** | **Can an event have a separate website without a separate app?** | **Implemented (Basic)** | `MarketEvent.websiteConfig` powers `<SectionRenderer>` on `/events/[slug]` (`app/events/[slug]/page.tsx`). Needs unification into a single `websites` table with `owner_type = 'event'` and path routing (`/events/<slug>`). |
| **8** | **Can customers use one Gate account across every business & event?** | **Implemented (Partially Unlinked)** | Central `DbUser` (`role = "customer"`) works across `/shops/*`, `/marketplace`, `/orders`. **Gap:** event ticket checkouts on `/events/[slug]/tickets` & `/checkin` accept free-text phone without linking `customer_user_id`, so `/orders` and customer history don't unify them automatically (`crm360` merges heuristically by phone). |
| **9** | **Can the same product appear on the seller's site, marketplace, & event directory without duplicating the product?** | **Implemented (UI/Read Level)** | `db.products` stores canonical items by `shopId`; `/shops/[slug]`, `/marketplace`, `/`, and `/events/[slug]` all read `products` + map confirmed stall exhibitors to show those products on event pages (`app/events/[slug]/page.tsx`). Needs explicit `event_featured_products` curation & channel visibility flags (`marketplace_visible`, `website_visible`). |
| **10** | **Can Gate manage business/organizer subscriptions, commissions, & payment settlements?** | **Partially Implemented (Tracked, Not Automated)** | `quote()` computes 8% Gate stall fee (`lib/money.ts`), GST 9%+9% invoices render (`calculations.ts`), and `admin` saves tier labels (`platformPlans`). **Missing:** recurring SaaS billing, metered storage overage charges, automated commission ledger entries, Razorpay Route/split transfers, and payout settlement runs. |
| **11** | **Can organization data be exported or deleted safely (GDPR/compliance)?** | **Partially Implemented** | JSON export exists only for single `EventPlan` (`event-planner-suite.tsx`) and CSV for CRM/Admin directory; **missing** org-wide structured data export, cascade anonymization preserving legal tax/financial ledgers, and soft-delete retention schedules. |
| **12** | **Can a business be suspended without affecting unrelated organizations?** | **Partially Implemented** | `setActive` (`act.ts:1104`) pauses a `DbUser` login and clears `sessions`, **but** does **not** unpublish or gate their public storefront `/shops/[slug]` or marketplace listings (`db.shops` lacks `status: 'suspended'`). |
| **13** | **Can Gate migrate a high-volume org to dedicated infrastructure later?** | **Architectural Gap Today -> Ready Under Recommended Model** | Under today's single-row JSON blob, **no**. Under the recommended `organization_id`-keyed PostgreSQL + S3 key-prefix architecture (`org_<id>/...`), high-volume orgs can be extracted via `WHERE organization_id = $1` into dedicated DB shards or read replicas without rewriting business logic. |
| **14** | **Can the current architecture support custom domains for many independent sites?** *(Note: Deprecated per new direction)* | **Partially Implemented (Insecure/Incomplete)** | `proxy.ts` + `/api/domains` resolve hostnames, **but** lack CNAME TXT verification, automated SSL/TLS cert issuance (Vercel/Cloudflare API), Edge caching (every lookup hits `/api/domains` uncached), and `custom_domains` lacks `organization_id`. **Per your updated directive, Gate will NOT manage external custom domains**, instead issuing clean shared-domain paths (`gate.com/shops/<slug>`, `gate.com/<slug>/website`). |
| **15** | **What should be shared vs tenant-specific?** | **Architectural Spec Defined** | **Shared:** Central `users`, `sessions`, marketplace `categories`/`taxonomy`, `subscription_plans`, global discovery index, platform webhook dedup, and `activity_history_logs` infrastructure. **Tenant-Specific (`organization_id`):** `organizations`, `organization_memberships`, `shops`/`business_profiles`, `products`, `inventory`/`movements`, `orders`, `websites` & pages/versions, `design_projects`, `media_assets` & storage usage bytes, `events`, `tickets`/`passes`, `invoices`, `leads`, `expenses`, `payouts`, and `reports`. |
