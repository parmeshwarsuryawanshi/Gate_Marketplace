# Performance, Non-Destructive Migration Plan & Production Roadmap (Deliverables 9 & 10)

> Covers **Sections 17–22** of the Final Report: Scalability Assessment, Safe 7-Stage Migration Plan from `data/gate.json`/`gate_app_state` to Multi-Tenant PostgreSQL + S3/R2 + Path Routing, Production Deployment Specs, Prioritized Roadmap (`P0`–`P3`), Feature Consolidation Matrix, Acceptance Criteria, and Missing Information.

---

## 1. Performance & Scalability Assessment (Section 17)

| Bottleneck (Observed in Code) | Breakdown Threshold | Production Target Architecture |
| :--- | :--- | :--- |
| **Single-Row JSON Lock (`postgres-adapter.ts:86`)** | Serializes every write across the entire platform under 1 `FOR UPDATE` row lock; breaks cleanly past ~10–25 concurrent writes/sec | Row-level transactions per tenant / per item in normalized Postgres tables (`products`, `layout_items`, `shop_orders`) w/ `PgBouncer` pooling |
| **Global Payload Hydration (`GET /api/boot` + `project.ts`)** | Downloads all shops, products, reviews, bookings, and base64 assets on every boot & every `POST /api/act` response | Paginated, filtered REST/RSC queries (`/api/marketplace?...`, `/api/org/[orgId]/...`) returning only requested slices; HTTP cache headers on public catalogs |
| **Base64 Images in DB (`image-upload-picker.tsx`)** | 10MB files become ~13.3MB JSON strings; 500 tenants × 5MB = 2.5GB JSON blob crashing Node memory | Binary assets in S3 / Cloudflare R2 behind CDN (`orgs/{org_id}/...`); PostgreSQL stores lightweight HTTPS URLs + `size_bytes` metadata |
| **In-Memory JS Filters vs Indexes** | Full array scans `.filter()` over `db.orders`, `db.layoutItems`, `db.eventBookings` | Composite B-Tree & Partial Indexes (`(organization_id, created_at DESC)`, `(plan_id, status, hold_expires_at)`, GIN on product search) |
| **Event Website Revalidation Caching** | Zero `revalidateTag` caching; re-reads entire DB per request | Cache published path sites (`gate.com/shops/<slug>`, `gate.com/events/<slug>`) via Next.js `unstable_cache` / Redis invalidated on publish/rollback |

---

## 2. Deliverable 9 — 7-Stage Non-Destructive Migration Plan (Section 18)

> **Golden Rule:** Zero destructive schema drops or overwrites during live migration. Maintain verified snapshots of `data/gate.json` and `gate_app_state` at every stage with documented rollback.

### Stage 1 — Existing System Baseline & Backup
- **Actions:** Export full `data/gate.json` + `SELECT state_json FROM gate_app_state WHERE id='primary'` SHA-256 checksummed snapshots; record baseline counts (`users`, `shops`, `products`, `orders`, `invoices`, `eventPlans`, `layoutItems`, `eventBookings`, `eventPayments`).
- **Install Infrastructure:** Add `pg` + chosen query builder/ORM (**Drizzle ORM** recommended for lightweight typed SQL + explicit PostgreSQL RLS support) and migration runner (`drizzle-kit` / `node-pg-migrate`).
- **Rollback:** Keep existing single-blob JSON adapter untouched behind `USE_RELATIONAL_DB=false` feature flag.

### Stage 2 — Identity & Organization Foundation
- **New Tables:** `users` (enhanced from draft SQL), `sessions` (w/ `active_organization_id`), `user_tokens` (email verify / password reset), `organizations`, `organization_memberships`, `organization_invitations`, `role_definitions`, `subscription_plans`, `organization_subscriptions`, `activity_history_logs`.
- **Backfill:** Create one `Organization` per existing `seller` (`shop.slug`, `org_type='business'`) and per existing `host` (`hostId`, `org_type='organizer'`), and insert `owner` rows into `organization_memberships`. Convert valid `db.staff` rows into pending `organization_invitations` (or user+membership if email doesn't collide).
- **Validation:** Every seller `user` and host `user` resolves at least one active membership (`COUNT >= 1`).
- **Rollback:** Drop newly introduced auth/org tables; existing app continues using `db.users` untouched.

### Stage 3 — Tenant Ownership Backfill (`organization_id`)
- **Affected Entities:** `business_shops` (from `db.shops`), `products`, `shop_shelves`, `stall_coupons`, `shop_expenses`, `shop_counter_sales`, `shop_orders`, `shop_order_items`, `pos_invoices`, `stock_movements`, `crm_leads`, `org_customer_profiles`, `reviews`, `tickets`, `places`.
- **Conversion:**
  - Normalize currency: convert rupee prices (`Shop`, `Product`, `ShopOrder`, `Invoice`) strictly to `*_paise BIGINT` (`price * 100`) so the entire platform uses one uniform integer unit!
  - Link `shop_orders.buyer_user_id` to `users.id` when `customerId` matches a real user (null-safe for legacy `"guest-*"` rows preserved via `buyer_phone`).
  - Backfill `organization_id` from each row's `shop_id -> business_shops.organization_id`. Add `NOT NULL` constraints & RLS policies only **after** 100% row backfill passes verification.
- **Validation:** Sum of migrated `orders.total_paise`, `invoices.grand_total_paise`, and `products` counts match baseline export exact to the paisa.
- **Rollback:** Keep dual-write / shadow-read parity checks until relational tables verify 100% match.

### Stage 4 — Path-Based Websites, Design Studio & Object Storage Migration
- **New Tables:** `websites`, `website_pages`, `website_sections`, `website_versions`, `brand_kits`, `design_projects`, `design_versions`, `media_assets`, `usage_meters_monthly`.
- **Conversion:**
  - Migrate every `Shop.websiteConfig` (`site_kind='business'`) and `MarketEvent.websiteConfig` (`site_kind='event'`) into `websites` + `website_versions` (`DEV`/`UAT`/`PROD` checkpoints preserved!) with canonical `route_slug` (`chocoelite` -> `/shops/chocoelite` & `/chocoelite/website`).
  - **Base64 Extractor Job:** Scan every `data:image/...` string across `products.image`, `websiteConfig`, and `brandKit`, decode bytes, upload to S3/R2 `orgs/{org_id}/migrated/...`, insert `media_assets(size_bytes)`, rewrite URL in DB, and compute initial `organizations.storage_used_bytes`!
  - Deprecate `custom_domains` / `proxy.ts` CNAME rewrites cleanly (preserving a soft notice/migration map if any demo links existed).
  - Add server sync endpoint for `BannerStudio` so local browser projects (`gate_canva_projects_v1`) migrate cleanly into `design_projects` on user login.
- **Validation:** Automated HTTP check renders all migrated `/shops/<slug>` and `/events/<slug>` routes with 0 broken images (`200 OK`) and exact `storage_used_bytes` sums.

### Stage 5 — Event & Multi-Vendor Participation Migration
- **Affected Entities:** Move hardcoded `EVENTS` (`lib/catalog.ts`) out of code into `events` rows in PostgreSQL! Migrate `db.customEvents`, `db.eventPlans`, `event_halls`, `event_layout_items`, `event_passes`, `event_offers` (`event_promo_codes`), `event_bookings`, `event_expenses`, `event_vendors`, `event_staff`, `event_guests`, `event_sponsors`, `event_risks`, `event_tasks`, `event_schedule`, `venue_blueprints`.
- **Consolidation:** Merge split `db.bookings` + booked `layoutItems` into `event_vendor_participations` + `event_stall_allocations` (resolving `vendor_org_id` cleanly by `sellerId`, `storefrontSlug`, or `vendorPhone`). Separate recurring series instances into independent `event_id` rows.
- **Validation:** Every event's stall count, booked stall revenue, pass inventory (`quantity - sold`), and check-in counts match baseline snapshot cleanly.

### Stage 6 — Financial Ledger, Commissions, Security & RLS Hardening
- **New/Updated Tables:** `payment_intents`, `payment_transactions` (replacing `event_payments`), `refunds`, `platform_commissions`, `settlements`, `tax_records`, `razorpay_webhook_events` (full JSONB payload), immutable `activity_history_logs`.
- **Hardening:**
  - Enable `ENABLE ROW LEVEL SECURITY` + tenant isolation policies across all org-owned tables (`withTenantTx` wrapper).
  - Bind all Razorpay checkouts to server-computed `payment_intents`.
  - Add B-tree & partial indexes + unique constraints (`(event_id, ticket_no)` via Postgres `SEQUENCE` or atomic counter, `(organization_id, sku)`).
  - Remove `allPeople` hardcoded client fallbacks, lock `H-8` global `/api/boot` leaks, enable `secure` cookies, add Redis rate limiting and CSRF `Origin` validation.

### Stage 7 — Validation & Incremental Rollout
- Run dual-read comparison script verifying JSON baseline == PostgreSQL views.
- Execute multi-tenant isolation integration test suite (`Org A` vs `Org B` IDOR + RLS verification).
- Canary rollout (`USE_RELATIONAL_DB=true`) in staging -> smoke tests -> production switch -> keep read-only encrypted archive backup of final `gate_app_state` row for 30 days before archiving.

---

## 3. Existing Features Categorization (Required Inventories)

### Retained as Core Domain Assets
- ISO QR matrix generator (`lib/event-planner/qr-encoder.ts`), Gate audio/turnstile scanner (`CameraGateScanner`), CAD math/BOQ/section projections (`lib/event-planner/cad-projection.ts`, `calculations.ts`, `smart-layouts.ts`), Website Studio 75/76-section library & registry (`components/builder/section-registry.tsx`), Razorpay HMAC crypto helpers (`lib/payments/razorpay.ts`), Unified Customer 360 aggregator (`lib/crm/customer-360.ts`), 8% fee quote helper (`lib/money.ts`), GST invoice calculator (`computeGstInvoiceBreakdown`).

### Requires Architectural Modification
- Persistence (`lib/server/db.ts` -> Drizzle + PostgreSQL tables + `withTenantTx` RLS), Auth/Sessions (`lib/server/session.ts` + `organizations` + `memberships`), API Boot/Actions (`GET /api/boot` & `POST /api/act` -> split domain REST routes with server-derived `orgId` & paginated responses), Website/Event Config (`WebsiteConfig` JSON -> `websites`/`website_pages`/`website_versions`), Image Uploads (`ImageUploadPicker` -> S3/R2 signed upload + byte metering), Storefronts (`shops/[slug]` + `/chocoelite/website` aliases), Payments (`order/verify/webhook` -> server `payment_intents` amount check), Admin (`/admin` -> org suspension, storage meters, usage invoicing, immutable audit log).

### Genuinely Missing Today
- `organizations` + `organization_memberships` + staff invite/login flow.
- S3/R2 binary object storage pipeline + `media_assets` + `storage_used_bytes` enforcement + monthly usage metering & overage billing.
- Automated recurring subscriptions (SaaS billing), automated payout settlements & Razorpay refund execution.
- Email verification, OTP/password reset, MFA (for admin/owners), API rate limiting, CSRF headers, HTTP security headers.
- Real-time social publishing (`app/marketing/social/page.tsx` currently mock UI) & real notification delivery (email/WhatsApp BSP).
- Normalized immutable `activity_history_logs` (replacing 200-entry capped array) & tenant data export/archive workflows.

### Duplicated Systems to Consolidate
1. **3 Storefronts -> 1:** `/shops/[slug]`, `/store/[slug]`, `/catalogue/[slug]`.
2. **3 Website Editors -> 1:** `/studio` (`StudioCustomizer`), `/sell?tab=pages` (`SiteBuilder`), `/websites` (`StallStudio`).
3. **3 Event Planning Entry Points -> 1:** `/host/new`, `/host/[slug]`, `/events/manage` (`EventPlannerSuite`) + fix 14 double-header stacks across portal routes.
4. **2 Stall Booking Stores -> 1:** `db.bookings` vs `db.layoutItems`.
5. **2 Pass/Product Checkout Flows -> unified components:** `/` vs `/marketplace` product configurator & bag drawer; `/` vs `/events/[slug]/tickets` vs `/events/[slug]/checkin`.

---

## 4. Production Deployment Requirements (Section 19)

- **Compute:** Stateless Node.js / Next.js 16 runtime (Vercel / AWS ECS / Railway / Fly.io) running with `DATABASE_URL`, Redis, and S3 credentials; remove local `data/gate.json` filesystem dependency completely in production!
- **Database:** Managed PostgreSQL 15+ (Neon, Supabase, AWS RDS) with `PgBouncer` transaction pooling, automated daily point-in-time recovery (PITR) snapshots, and SSL CA verification enabled (`PGSSL_ROOT_CERT`).
- **Object Storage & CDN:** Cloudflare R2 or AWS S3 with Cloudflare/CloudFront CDN, private compliance bucket + public CDN media bucket (`orgs/{org_id}/...`), lifecycle policies for deleted drafts.
- **Redis / Queue:** Managed Redis (Upstash / Elasticache) for auth/API rate limiting, distributed cron locks, background webhook retries, and nightly storage metering jobs.
- **Background Workers:** Cron/Queue processor (Inngest / Trigger.dev / BullMQ) for expiring 8-minute stall holds, daily `usage_meters_monthly` rollups, monthly SaaS overage invoice generation, and transactional email/WhatsApp dispatch.
- **Observability:** Structured JSON logging (Pino + correlation `request_id` + `org_id`), Sentry error tracking, OpenTelemetry slow-query alerts.

---

## 5. Deliverable 10 — Prioritized Implementation Roadmap (Sections 20 & 21)

| Priority | Workstream | Description & Reason | Dependencies | Affected Modules | Effort | Acceptance Criteria & Verification |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **P0** | **PostgreSQL + Drizzle + Migration Pipeline** | Replace `data/gate.json` & `gate_app_state` single JSON row with normalized Postgres tables + indexes | Managed Postgres, Drizzle | `lib/server/db.ts`, `db/` | 5–7d | Zero `FOR UPDATE` global locks; Stage 1–5 migrations reversible; `db:migrate` clean on fresh DB |
| **P0** | **Organizations, Memberships & Staff Auth** | Add `organizations`, `organization_memberships`, active org switching, real employee invites & RBAC enforcement | Postgres schema | `lib/server/session.ts`, `act.ts`, `/team` | 4–5d | Staff logs in w/ own creds; 1 user switches 2+ orgs; RBAC blocks cashier from `/finance` & payouts |
| **P0** | **PostgreSQL RLS & Strict API Auth** | `withTenantTx` setting `app.current_org_id`; strip `/api/boot` leaks (**H-8**); remove demo passwords from prod; lock `updateStallBooking` (**C-2**) | Org memberships | `app/api/*`, `lib/server/*`, UI route guards | 4–5d | Cross-tenant IDOR & RLS test suite passes (`403` HTTP + 0 rows in SQL) |
| **P0** | **Payment Intent Integrity & Refunds** | Compute Razorpay amounts server-side (`payment_intents`); check `paid == expected`; add `refunds` ledger & Razorpay refund calls | Postgres + Razorpay keys | `app/api/payments/*`, `event-planner-act.ts` | 3–4d | Tampered ₹1 signature rejected (`400`); duplicate webhook ignored idempotently; refunds logged cleanly |
| **P0** | **Security Controls (Cookies, CSRF, Rate Limit, Headers)** | `secure` cookies, `Origin`/CSRF checks, Redis rate limiters on auth/tickets/holds, Next.js CSP/HSTS headers, Zod input allowlists | Redis | `session.ts`, `proxy.ts`, `next.config.ts` | 3d | Security scan shows 0 unthrottled login attempts, `Secure` flag in prod, CSP active |
| **P1** | **Path-Based Website Engine (`gate.com/<slug>`)** | Unify Business & Event websites onto shared `websites`/`website_pages`/`website_versions`, route `/shops/<slug>` & `/<slug>/website`, deprecate external domain proxy | Org tables | `app/shops/*`, `app/events/*`, `/studio`, `proxy.ts` | 5–6d | Publishing `chocoelite` serves live SSR on `gate.com/shops/chocoelite` + `/chocoelite/website`; `?env=dev` blocked for non-members |
| **P1** | **S3/R2 Storage, Byte Quotas & Metering** | Replace base64 uploads (`ImageUploadPicker`) w/ presigned S3/R2 uploads, extract legacy blobs, enforce quota & `usage_meters_monthly`, expose in `/admin` | S3/R2 bucket | `image-upload-picker.tsx`, `banner-studio`, `/admin` | 4–5d | Upload updates `storage_used_bytes`; exceeds quota blocked; Admin views per-org MB/SKU usage & invoices |
| **P1** | **Unified Design Studio Persistence** | Persist `BannerStudio` projects, versions & `brand_kits` to Postgres + S3; replace `localStorage` primary storage | Media assets table | `banner-studio.tsx`, `studio-left-panel.tsx` | 3–4d | Two teammates on same org see shared Canvas projects & history across browsers |
| **P1** | **Event Participation, Settlements & Reports** | Merge `bookings` + `layoutItems` into `event_vendor_participations` + `allocations`, split recurring dates, unify revenue/P&L queries + immutable `activity_history_logs` | Core Postgres | `host/*`, `events/*`, `finance`, `sell`, `reports` | 5–6d | Vendor attends 2+ events cleanly; Organizer reports & Seller P&L balance exact to the paisa; full history retained |
| **P2** | **Subscriptions, Usage Billing & Chrome Cleanup** | Razorpay Subscriptions/Invoices for storage overages & tiers; email verify/OTP recovery (`Resend`/SES); consolidate `/store`/`/catalogue`/double headers | P1 complete | `app/admin`, `app/account`, UI layouts | 4–5d | Auto-generated monthly usage invoice for over-quota org; verified email signup & password reset |
| **P3** | **Search, Read Caching, Analytics & Whale Extraction** | Postgres full-text search / Meilisearch for marketplace, Redis SSR cache for published websites, exportable GDPR bundles, optional dedicated shard tooling | P2 stable | `/marketplace`, `/events`, `/reports` | Ongoing | Sub-100ms TTFB on cached `/shops/<slug>` under load spikes |

---

## 6. Target Production Architecture Diagram

```mermaid
flowchart TB
    Browser["Browser / Turnstile Mobile / Storefront Visitor (www.gate.com)"] --> Edge["Next.js 16 Edge & App Router (proxy.ts + Security Headers + Rate Limiter)"]
    Edge -->|"Path Routing: /shops/<slug>, /<slug>/website, /events/<slug>"| PublicSSR["Public SSR + Redis Cache (Dynamic Live Products/Passes)"]
    Edge -->|"Authenticated Org APIs & Dashboards"| AppCore["Modular Monolith Core (Zod Validation + Org Membership + RBAC)"]
    AppCore -->|"SET LOCAL app.current_org_id"| Postgres["PostgreSQL 15+ (PgBouncer + Normalized Tables + RLS + Immutable Audit/Finance Ledger)"]
    AppCore -->|"Presigned PUT/GET + Quota Check"| ObjectStorage["S3 / Cloudflare R2 + CDN (orgs/{org_id}/...)"]
    AppCore -->|"Order/Webhook HMAC + Intent Check"| Razorpay["Razorpay Payments, Webhooks & Refunds"]
    Worker["Background Worker (Redis Queue/Cron)"] --> Postgres
    Worker --> ObjectStorage
```

---

## 7. Outstanding Questions & Missing Inputs (Rule #15 Checklist)

Before starting implementation Stage 1, please confirm these missing environment & business details (none are verifiable from the workspace ZIP):
1. **Production PostgreSQL & Hosting Target:** Confirm exact managed PostgreSQL provider (Neon / Supabase / AWS RDS) and hosting platform (`Vercel` vs `Docker/VPS`), plus whether `.env` values exist for `DATABASE_URL`.
2. **Object Storage Choice:** Confirm preferred S3-compatible provider (**Cloudflare R2** vs **AWS S3** vs **Supabase Storage**) and CDN origin hostname for storing uploaded merchant website & Design Studio assets under `gate.com`.
3. **URL Convention Preference:** Confirm your exact preferred canonical path pattern for business websites (`www.gate.com/shops/chocoelite` vs `www.gate.com/chocoelite/website` vs keeping `/shops/[slug]` canonical with `/[slug]/website` redirecting/aliasing to it) — and reserve system slugs (`admin`, `sell`, `host`, `events`, `shops`, `marketplace`, `api`, `studio`, `marketing`, `login`, `signup`, etc.)!
4. **Pricing & Storage Quota Tiers:** Provide your exact Free / Pro / Enterprise storage limits (e.g., 250MB / 5GB / 50GB) and overage billing rate (e.g., ₹ per extra GB/month, SKU/website caps) for the Admin metering engine.
5. **Payment Gateway & Marketplace Settlement Mode:** Confirm whether Razorpay credentials (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) support **Razorpay Route (linked accounts / split transfers)** for automated T+0 organizer/seller payouts, or if Gate collects funds and disburses manually/batch-wise.
6. **Notification Providers:** Confirm email (Resend / AWS SES / SendGrid) and WhatsApp BSP / SMS OTP provider credentials (Interakt / Gupshup / Twilio) needed for email verification, password recovery, and staff invitations.
