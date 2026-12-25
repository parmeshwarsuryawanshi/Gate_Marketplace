# Gate Complete URL Architecture & Next-Step Execution Plan

> **Document Purpose:** Companion specification to [`README.md`](./README.md) through [`05-migration-and-roadmap.md`](./05-migration-and-roadmap.md). Defines a **single, clean, multi-tenant URL pattern standard across every Gate module** (replacing legacy custom-domain complexity and consolidating fragmented routes) alongside an actionable **Phase-by-Phase Implementation Plan**.
> **Status:** Architectural Blueprint Only (no code edited yet; ready for Phase 1 kickoff upon approval).

---

## Part 1 — Standard Multi-Tenant URL Architecture (All Modules)

### 1.1 Design Principles
1. **One Origin (`www.gate.com`), Zero Custom Domain Overhead:** Businesses and organizers do not configure DNS records, CNAMEs, or external SSL. Every business and event receives a clean, deterministic, shareable URL under `gate.com`.
2. **Clean Public Brand URLs vs Authenticated Workspace URLs:**
   - **Public Websites & Discovery** use semantic human slugs (`gate.com/<orgSlug>`, `gate.com/events/<eventSlug>`).
   - **Private Dashboards & Ops** live under role/workspace namespaces (`gate.com/dashboard/...` or `gate.com/org/[orgSlug]/...`) so a single user managing **2+ businesses or organizer teams** has explicit tenant context in the URL (`?org=` eliminated / zero local-state guesswork, shareable deep links!).
3. **Zero Slug Collisions:** Enforce a strict **Reserved Top-Level Slug Blocklist** (`SYSTEM_RESERVED_SLUGS`) whenever a business creates an organization or website slug (`chocoelite`, `kaju-katli-co`), backed by a global `public_routes(slug PRIMARY KEY, target_type, target_id)` index or scoped prefixes.
4. **100% Backward Compatibility:** Existing URLs (`/shops/kaju-katli-co`, `/store/...`, `/catalogue/...`, `/sell`, `/host/new`) redirect (`301`/`308`) or render via shared Next.js route wrappers until legacy routes are retired.

---

### 1.2 Recommended Canonical URL Pattern (Namespace Decision)

There are two clean ways to format public business website URLs under `gate.com`. Here is the comparison and recommendation:

| Pattern | Example (`ChocoElite`) | Pros | Trade-off | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **Root-Prefix Business Site + `/shops/` Alias** *(Recommended)* | **Canonical Share Link:** `gate.com/chocoelite` (and `gate.com/chocoelite/website`, `/menu`, `/products`, `/catalogue`, `/contact`)<br>**Marketplace Link:** `gate.com/shops/chocoelite` -> `301` or canonical alias | Shortest, cleanest brand URL to put on WhatsApp, Instagram bio, QR standees, and visiting cards; fulfills `gate.com/chocoelite/website` directly | Requires checking `SYSTEM_RESERVED_SLUGS` + dynamic root catch-all `app/[orgSlug]/[[...sitePath]]/page.tsx` | **Recommended as Shareable Brand URL** (with `/shops/[slug]` preserved or redirecting cleanly) |
| **Prefixed `/s/` or `/shops/` Only** | `gate.com/shops/chocoelite` | Zero root collision risk | Slightly longer; doesn't give the exact `gate.com/chocoelite/website` feel | Use `/shops` as Marketplace Directory index (`/shops`), and map `/shops/[slug]` cleanly to the same renderer! |

---

### 1.3 Master URL Map Across Every Gate Module

#### A. Public Marketplace, Editorial & Discovery (`/`)

| Module | Canonical URL Pattern | Features & Purpose | Replaces / Consolidates |
| :--- | :--- | :--- | :--- |
| **Platform Home** | `/` | Central marketplace spotlight, featured flea markets, product configurator, Gate SaaS overview | `/` (unchanged) |
| **Marketplace Product Directory** | `/marketplace` (filters: `?cat=&area=&event=&q=&sort=`) | Cross-stall product discovery, category aisles, township delivery filter | `/marketplace` |
| **Businesses & Stalls Directory** | `/shops` (filters: `?cat=&area=&q=`) | Discover verified local businesses & stall brands | `/shops`, `/websites?samples=1` |
| **Events & Flea Markets Directory** | `/events` (filters: `?cat=&area=&date=&vibe=&q=`) | BookMyShow-style event/expo/flea discovery carousel & filters | `/events` |
| **Event Venues & Places** | `/places` & `/places/[placeSlug]` | Venue showcase, amenities, upcoming markets at venue | `/places`, `/places/[id]` |
| **Event Organizers Directory** | `/hosts` & `/hosts/[hostSlug]` | Organizer public profile, past/upcoming markets, staller reviews | `/hosts`, `/hosts/[id]` |
| **Live Entertainment Partners** | `/entertainment` | Stage artists, workshops, open calls for markets | `/entertainment` |
| **Platform Guide** | `/how-it-works` | Pricing (8% stall platform fee, SaaS plans), trust & workflow explanation | `/how-it-works` |

#### B. Public Business Websites (`ChocoElite` Example — No External Domain Required)

| Route Pattern | Page / Function | Legacy Routes Mapped Here |
| :--- | :--- | :--- |
| `gate.com/chocoelite` *(or `/shops/chocoelite`)* | **Flagship Website Home** (renders unified `websites` + `website_versions` PROD snapshot or fallback boutique layout, live products, cart drawer + coupons) | `/shops/[slug]`, `/store/[slug]` |
| `gate.com/chocoelite/website` | Direct shareable **Website** alias (resolves same canonical site / sub-pages without duplicate SEO content via `<link rel="canonical">`) | User requested shareable URL |
| `gate.com/chocoelite/[pageSlug]` *(e.g. `/menu`, `/products`, `/story`, `/contact`, `/reviews`, `/offers`)* | Multi-page storefront navigation inside the business's website | `/shops/[slug]/[page]` |
| `gate.com/chocoelite/catalogue` | Print-friendly / quick WhatsApp catalogue view w/ real `<SvgQrCode>` (plus optional add-to-bag) | `/catalogue/[slug]` |
| `gate.com/chocoelite/s/[micrositeSlug]` *(Optional for Pro/Enterprise multi-site)* | Secondary campaign / seasonal landing page owned by the same organization (e.g., `/chocoelite/s/diwali-2026`) | *New Multi-Website Support* |
| `?preview=dev` / `?preview=uat` *(Authenticated Org Member Only)* | Safe draft/staging preview URL checked strictly against `organization_memberships` | `?env=dev\|uat` |

#### C. Public Event Websites, Tickets, Stalls & Turnstiles

| Route Pattern | Features & Purpose | Replaces / Notes |
| :--- | :--- | :--- |
| `gate.com/events/[eventSlug]` | **Public Event Website** (Event Organizer's custom sections OR structured Hub + passes + stall booking + participating stall showcase + compliance docs) | `/events/[slug]` |
| `gate.com/events/[eventSlug]/tickets` | Dedicated Pass Selection, Promo Codes (`event_promo_codes`), Razorpay Checkout & QR Ticket Issuance | `/events/[slug]/tickets` |
| `gate.com/events/[eventSlug]/stalls` | Exhibitor Stall Application / Interactive 2D Map Hold & Stall Booking + GST Allotment Invoice | `/events/[slug]/stalls` |
| `gate.com/events/[eventSlug]/map` | Attendee Live Festival Map, Booth Finder, Walking Tour & Wishlist | `/events/[slug]/map` |
| `gate.com/events/[eventSlug]/pass` *(or `/checkin`)* | Self-Serve Visitor Gate Pass Desk & Digital QR Wallet | `/events/[slug]/checkin` |

#### D. Auth & Global Customer Account (`/account/...` — Single Identity Across All Businesses & Events)

| Route Pattern | Features & Purpose | Replaces / Consolidates |
| :--- | :--- | :--- |
| `/login` | Sign-in (Email/Phone + Password, future OTP/Reset, role/org aware redirect) | `/login` |
| `/signup` | Central account creation (`Shopper`, `Register Business`, `Register Event Organizer`) + email verification | `/signup` |
| `/account` | Central profile, addresses, password/MFA/session security, notification preferences, **My Organizations Switcher** | `/account` |
| `/account/orders` *(alias `/orders`)* | Unified Product Order tracker across all stalls, AWB tracking, return/refund requests, product reviews, receipts | `/orders` |
| `/account/passes` *(alias `/passes`)* | Customer Event Ticket & Digital QR Pass Wallet across all events attended | *New unified customer pass hub* |
| `/receipts` & `/receipts/[receiptId]` | Digital Receipt & Tax Invoice Lookup + Verification QR Page (role-scoped PII masking) | `/receipts`, `/receipts/[id]` |
| `/support` | Central Helpdesk & Complaint Desk (buyer <-> seller/organizer <-> admin) | `/support` |

#### E. Multi-Tenant Organization Workspace (`/workspace/[orgSlug]/...`)
> **Why `/workspace/[orgSlug]/...` instead of un-scoped `/sell` + `/inventory` + `/host`?**
> Because one user can belong to **multiple organizations** (e.g. owns *ChocoElite* AND manages *Amanora Flea Team* OR works as cashier at *Aai's Kitchen*), putting `[orgSlug]` in the path makes every bookmark, browser tab, permission guard, and API call **explicitly tenant-isolated**! Legacy routes like `/sell`, `/pos`, `/host` simply redirect to `/workspace/<activeOrgSlug>/...`!

| Module | Canonical URL Pattern | Target Users / Permissions | Replaces / Consolidates |
| :--- | :--- | :--- | :--- |
| **Workspace Home / Overview** | `/workspace/[orgSlug]` | All active org members (`DashboardLayout` unified!) | `/sell` (overview), `/host` |
| **Orders & Dispatch CRM** | `/workspace/[orgSlug]/orders` | Business org (`orders:read/write`) | `/sell?tab=orders` |
| **Catalog, Categories & Shelves** | `/workspace/[orgSlug]/products` | Business org (`products:write`) | `/products`, `/sell?tab=menu` |
| **Inventory & Stock Ledger** | `/workspace/[orgSlug]/inventory` | Business / Clerk (`inventory:write`) | `/inventory` |
| **Retail POS Register** | `/workspace/[orgSlug]/pos` | Business / Cashier (`pos:operate`) | `/pos` |
| **Coupons & Promotions** | `/workspace/[orgSlug]/offers` | Business (`marketing:write`) | `/sell?tab=offers` |
| **Event Participations (Vendor View)** | `/workspace/[orgSlug]/participations` | Business staller applying to external events, managing crew badges & booth standees | `/bookings`, `/events/[slug]/stalls/manage` (vendor side) |
| **Websites & 75-Section Studio** | `/workspace/[orgSlug]/websites` & `/workspace/[orgSlug]/websites/[websiteId]/studio` | Business or Organizer (`website:edit/publish`) | `/studio`, `/sell?tab=pages`, `/websites` (`PlatformDesk` / `StallStudio`) |
| **Design Studio (Canva-style) & Assets** | `/workspace/[orgSlug]/design` & `/workspace/[orgSlug]/assets` | Business or Organizer (`design:edit` — S3/R2 storage meter visible!) | `/marketing`, **new** Asset Vault |
| **Social Campaigns** | `/workspace/[orgSlug]/marketing` | Business or Organizer | `/marketing/social` |
| **Customer 360 & Sales Leads** | `/workspace/[orgSlug]/crm/customers` & `/workspace/[orgSlug]/crm/leads` | Business or Organizer (`crm:read/write`) | `/crm/customers`, `/crm/leads` |
| **Finance, Invoices, Expenses & Storage Usage** | `/workspace/[orgSlug]/finance` | Owner / Manager (`finance:read` — unified revenue, P&L, GST GSTR-1/3B, payouts, Gate SaaS usage/storage meter!) | `/finance`, `/sell?tab=ledger` |
| **Business Analytics, Reports & History** | `/workspace/[orgSlug]/reports` & `/workspace/[orgSlug]/history` | Owner / Manager (channel sales, cohort retention, SKU margins, immutable org activity/version history!) | `/reports` (unified & complete!) |
| **Team & Permissions** | `/workspace/[orgSlug]/team` | Owner / Admin (invite via email, assign role/permissions, suspend staff) | `/team` |
| **Org Settings & Billing** | `/workspace/[orgSlug]/settings` | Owner / Admin (profile, GSTIN, payout config, active storage quota & plan upgrade) | `/sell?tab=profile`, `/host/profile` |
| **Organizer: Events List & Launchpad** | `/workspace/[orgSlug]/events` & `/workspace/[orgSlug]/events/new` | Organizer org (`event:create`) | `/host`, `/host/new`, `/events/manage` |
| **Organizer: Single Event Command Center** | `/workspace/[orgSlug]/events/[eventId]` (sub-views: `/layout`, `/vendors`, `/stalls`, `/passes`, `/finance`, `/team`, `/reports`, `/history`) | Organizer org (`event:manage`) | `/host/[slug]`, `/events/manage`, `/events/[slug]/admin` |
| **Organizer: Turnstile Gate Scanner** | `/workspace/[orgSlug]/events/[eventId]/scan` *(alias `/events/[slug]/scan` for logged-in scanners)* | Organizer + `gate_scanner` role | `/events/[slug]/scan` |

#### F. Platform Administration (`/admin/...` — Gate Super Admin Only)

| Route Pattern | Features & Purpose | Replaces / Enhancements |
| :--- | :--- | :--- |
| `/admin` | Executive Platform Health, GMV, Storage Footprint Overview, Alerts | `/admin?tab=overview` |
| `/admin/organizations` | Tenant Directory (Businesses & Organizers), Org Detail, Suspend/Restore Org (`org.status`), Storage Used vs Quota bars, Plan Tier Management | `/admin?tab=stallers,hosters` (unified & upgraded!) |
| `/admin/metering` *(New)* | **Per-Organization Storage & Usage Metering** (`media_assets` MB/GB, websites count, SKUs, events/tickets, monthly overage billing invoices) | *New per user request* |
| `/admin/users` | Central Users Directory, Force Logout / Pause User, Impersonation Audit | `/admin?tab=customers` |
| `/admin/taxonomy` | Marketplace Categories, Subscription Plan Quotas & Pricing Rules | `/admin?tab=taxonomy` |
| `/admin/finance` | Platform Commissions (8% stall fees + SaaS storage billing), Payout Reconciliation, Platform Tax Summary | *New admin financial control* |
| `/admin/support` | Cross-Tenant Escalated Tickets & Dispute Resolution | `/admin?tab=audits` |
| `/admin/history` | Platform-Wide Immutable Audit & Security Activity Logs (`activity_history_logs`) | `/admin?tab=audits` |

#### G. Backend API Pattern (`/api/v1/...`)

| API Namespace | Ownership / Auth Boundary | Purpose |
| :--- | :--- | :--- |
| `/api/v1/auth/*` | Public (`login`, `signup`, `verify-email`, `reset-password`, `logout`) | Cookie sessions, active org switch (`POST /api/v1/auth/switch-org`) |
| `/api/v1/me/*` | Authenticated User (`user.id`) | Profile, memberships list, `/orders`, `/passes`, pending org invitations |
| `/api/v1/public/*` | Public (stripped of private PII/costs/drafts!) | `/marketplace`, `/shops`, `/sites/[slug]`, `/events`, `/events/[slug]`, paginated catalog |
| `/api/v1/orgs/[orgSlug]/*` | Member Auth + RBAC + Postgres RLS (`withTenantTx`) | Sub-resources: `/products`, `/inventory`, `/pos/invoices`, `/orders`, `/coupons`, `/websites`, `/designs`, `/media/upload-url`, `/events`, `/crm`, `/finance`, `/reports`, `/history`, `/team`, `/usage` |
| `/api/v1/payments/razorpay/*` | Order/Verify (Authenticated + server `payment_intents`); Webhook (Signed HMAC + idempotent) | Unified payment intents, capture verify, refunds |
| `/api/v1/admin/*` | `is_platform_admin === true` | Org suspension, storage quotas, overage invoices, taxonomy, plans, platform audit logs |

---

### 1.4 Reserved Root Slug Blocklist (`SYSTEM_RESERVED_SLUGS`)
To prevent an organization named `"Admin"` or `"Events"` from hijacking `gate.com/admin` or `gate.com/events`, `createOrganization` / `updateOrgSlug` MUST reject any slug matching Next.js system routes or common web paths:
`admin`, `api`, `app`, `auth`, `account`, `accounts`, `bookings`, `catalogue`, `catalog`, `crm`, `dashboard`, `design`, `docs`, `entertainment`, `event`, `events`, `explore`, `finance`, `gate`, `help`, `host`, `hosts`, `how-it-works`, `inventory`, `legal`, `login`, `logout`, `manage`, `marketing`, `marketplace`, `media`, `notifications`, `orders`, `org`, `orgs`, `passes`, `payments`, `places`, `pos`, `pricing`, `privacy`, `products`, `public`, `receipts`, `register`, `reports`, `s`, `search`, `sell`, `settings`, `shop`, `shops`, `signin`, `signup`, `site`, `sites`, `static`, `store`, `stores`, `studio`, `support`, `team`, `terms`, `u`, `user`, `users`, `w`, `website`, `websites`, `workspace`, `www`.

---

## Part 2 — Next-Step Implementation Execution Plan

Based on [`README.md`](./README.md)–[`05-migration-and-roadmap.md`](./05-migration-and-roadmap.md), we execute cleanly in **6 sequential, non-breaking phases** (`Phase 0` -> `Phase 5`). Each phase leaves the live Next.js app compiling, tested, and working without disrupting existing flows.

```
Phase 0 (Prerequisites & Tooling)
  └─> Phase 1 (PostgreSQL Core, Organizations, Memberships, Auth & RLS)
        └─> Phase 2 (S3/R2 Media Storage, Byte Quotas & Admin Metering)
              └─> Phase 3 (Unified Path-Based Websites + Design Studio Migration)
                    └─> Phase 4 (Event Participation, Split-Brain Cleanup, Orders & Immutable History)
                          └─> Phase 5 (Unified /workspace/[orgSlug] UI, Analytics Reports, Usage Billing & Chrome Polish)
```

### Phase 0 — Environment, Tooling & Baseline Backup *(~1–2 Days)*
- **Objective:** Lock in external providers and database tooling before altering schema/code.
- **Tasks:**
  1. Provision PostgreSQL 15+ (`DATABASE_URL`), S3/Cloudflare R2 bucket (`S3_*` creds), Redis (`REDIS_URL`), and email/OTP creds (`RESEND_API_KEY`).
  2. Confirm URL convention (`gate.com/<slug>` + `/shops/<slug>` alias vs `/shops/<slug>` primary) and SaaS storage quota tiers (e.g., Free `250 MB`, Pro `5 GB`, Enterprise `50 GB`).
  3. Install dependencies (`pg`, `drizzle-orm`, `drizzle-kit`, `zod`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`).
  4. Snapshot existing `data/gate.json` and `gate_app_state` row counts as a verification baseline.
- **Done Criteria:** `drizzle-kit` connects cleanly to Postgres; baseline snapshot saved.

### Phase 1 — Database Foundation, Auth Hardening & Multi-Tenant RLS *(~1.5 Weeks, P0)*
- **Objective:** Eliminate the single-row `gate_app_state` global lock, add `organizations` & `organization_memberships`, enable employee login, and close Critical/High security holes (`C-1`, `C-3`, `H-1`–`H-8`).
- **Tasks:**
  1. Write Drizzle schema + SQL migrations for `users`, `sessions` (w/ `active_organization_id`), `user_tokens`, `organizations`, `organization_memberships`, `organization_invitations`, `subscription_plans`, `organization_subscriptions`, and `activity_history_logs`.
  2. Implement `withTenantTx(orgId, userId, fn)` setting `SET LOCAL app.current_org_id` + PostgreSQL RLS policies.
  3. Fix `session.ts` (`secure: process.env.NODE_ENV === "production"`), add CSRF `Origin` checks, Redis rate limiting on `/api/auth`, hide hardcoded `gate123` demo logins in production, add email verification & password reset endpoints.
  4. Replace `GET /api/boot` full-DB dump with lightweight `/api/v1/me` + `/api/v1/public/*` (eliminating `payoutConfig`/`expenses`/`costPrice` leakage).
  5. Write backfill script converting existing `db.users`, `db.shops`, `db.staff`, and `hostId` entities into `organizations` + `organization_memberships` and run cross-tenant IDOR + RLS test suite.

### Phase 2 — Object Storage Pipeline, Storage Metering & Payment Intent Integrity *(~1 Week, P0/P1)*
- **Objective:** Stop saving 10MB base64 blobs in JSON (`C-5`), lock Razorpay amounts server-side (`C-2`, `C-4`), and start tracking real per-tenant storage bytes for Admin billing.
- **Tasks:**
  1. Build `media_assets` table + `POST /api/v1/orgs/[orgSlug]/media/upload-url` & `/confirm` issuing presigned S3/R2 PUT URLs scoped to `orgs/{org_id}/...`, validating MIME magic bytes and atomically incrementing `organizations.storage_used_bytes` against `storage_quota_bytes`.
  2. Update `ImageUploadPicker` to upload directly to S3/R2 instead of `FileReader.readAsDataURL`.
  3. Write base64 migration script extracting legacy data URLs from `shops.websiteConfig`, `products`, and `brandKit` into S3/R2 + `media_assets`.
  4. Build `payment_intents` + `payment_transactions` + `refunds` tables; update `/api/payments/razorpay/order`, `/verify`, and `/webhook` to derive amounts server-side, assert `captured_amount === expected_amount`, and require authenticated ownership/verified webhook before mutating `paid` balances (`updateStallBooking`).

### Phase 3 — Unified Path-Based Website Engine & Design Studio Persistence *(~1.5 Weeks, P1)*
- **Objective:** Launch clean `gate.com` shareable websites (`gate.com/chocoelite`, `gate.com/chocoelite/website`, `gate.com/events/<slug>`), retire custom-domain registrar logic cleanly, and move Design Studio out of `localStorage`.
- **Tasks:**
  1. Create `websites`, `website_pages`, `website_sections`, `website_versions`, `brand_kits`, `design_projects`, `design_versions`, and `design_templates` tables with `SYSTEM_RESERVED_SLUGS` constraint.
  2. Implement canonical path routing (`app/[orgSlug]/[[...sitePath]]/page.tsx` + `/shops/[slug]` alias + `/events/[slug]` event site) using one shared `<SectionRenderer>` engine, authenticated `?preview=dev|uat` checks, and Redis/tag cache invalidation on publish/rollback.
  3. Consolidate `/store/[slug]` and `/catalogue/[slug]` into canonical storefront routes (`301`/shared view) and unify `SiteBuilder`/`StallStudio` into `/studio`.
  4. Wire `BannerStudio` (`/marketing`) to save/load `design_projects` + `design_versions` from Postgres and `StudioLeftPanel` to pull `media_assets` directly via API (replacing `localStorage`), logging every publish/rollback into `activity_history_logs`.
  5. Deprecate `proxy.ts` external CNAME lookup & `/api/domains` self-fetch safely (returning clean deprecation status).

### Phase 4 — Event Participation, Commerce Normalization & Financial Reporting *(~1.5 Weeks, P1)*
- **Objective:** Unify split stall records (`db.bookings` vs `db.layoutItems`), normalize all currency to integer `paise`, support multi-event vendors cleanly, and guarantee accurate reports & full history for Stall Owners and Event Organizers.
- **Tasks:**
  1. Migrate `products`, `shop_shelves`, `stall_coupons`, `shop_orders`, `shop_order_items`, `pos_invoices`, `stock_movements`, `crm_leads`, `org_customer_profiles`, `events`, `event_halls`, `event_layout_items`, `event_vendor_participations`, `event_stall_allocations`, `event_featured_products`, `event_passes`, `event_promo_codes`, `event_bookings`, `ticket_checkins`, `platform_commissions`, `settlements`, and `tax_records` to Postgres (`amount_paise BIGINT`).
  2. Seed `EVENTS` (`lib/catalog.ts`) cleanly into Postgres `events` table; split recurring weekly dates into independent `event_id` rows; drop in-memory `bookings` vs `layoutItems` duplication.
  3. Link all customer orders & event pass bookings (`createTicketBooking`) by `buyer_user_id` when signed in.
  4. Build canonical PostgreSQL analytics & report queries powering unified Storefront + POS + Event P&L, GSTR-1/3B tax summaries, SKU turnover, and immutable `activity_history_logs` timelines.

### Phase 5 — Unified `/workspace/[orgSlug]` Shell, Admin Storage Billing UI & Polish *(~1 Week, P2)*
- **Objective:** Eliminate double navbars, unify Seller & Organizer portals into tenant-scoped workspace routes, and ship Admin metering/billing controls.
- **Tasks:**
  1. Introduce `/workspace/[orgSlug]/...` App Router tree with server-side layout checking `organization_memberships`, active org switcher in `DashboardLayout`, and graceful `307` redirects from legacy `/sell`, `/products`, `/inventory`, `/pos`, `/finance`, `/team`, `/host`, `/host/[slug]`, `/events/manage`.
  2. Build **Stall Owner & Event Organizer History + Reports** tabs inside `/workspace/[orgSlug]/reports` & `/history`.
  3. Build **Admin Metering & Usage Billing** (`/admin/metering` & `/admin/organizations`) displaying real `storage_used_bytes / storage_quota_bytes`, website/SKU/seat counts, `usage_meters_monthly` overage billing, and org suspend/restore controls.
  4. Remove `SiteHeader`/`SiteFooter` double-stacking collisions across inline-header routes, replace remaining `alert()`/`confirm()` dialogs, and execute full E2E + security + load smoke tests before setting `USE_RELATIONAL_DB=true` in production.
