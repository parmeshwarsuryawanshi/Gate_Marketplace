# Gate Multi-Tenant Architecture & Database ERD (Deliverables 3 & 4)

> **Scope:** Target organization-based multi-tenant SaaS architecture (**Deliverable 3**) and full normalized PostgreSQL Entity Relationship Diagram + DDL (**Deliverable 4**), explicitly incorporating **path-based hosted URLs on `gate.com`**, **admin storage & usage-based billing**, and **tenant-scoped reporting + immutable history**.

---

## 1. Tenancy Strategy Comparison (Why Shared PostgreSQL Wins)

| Dimension | **Shared DB + `organization_id` + RLS (Recommended)** | Schema-per-Tenant (`org_<id>.tables`) | Database-per-Tenant (`db_org_<id>`) |
| :--- | :--- | :--- | :--- |
| **Operational Cost (1,000–10,000 orgs)** | **Lowest.** 1 connection pool (`pgbouncer`), 1 schema migration, predictable RAM/CPU | **High.** 10,000× table catalog entries bloat Postgres `pg_class`/`pg_attribute` & autovacuum; slow migrations | **Prohibitive.** 10,000 DB instances/pools cannot scale cost-effectively for SMB stalls & weekend markets |
| **Marketplace & Cross-Org Events** | **Native SQL JOINs.** One query aggregates central `/marketplace` catalog or joins an Event with 60 independent vendor orgs | **Complex/Slow.** Requires cross-schema `UNION ALL` or app-side fan-out | **Very Hard.** Requires ETL sync or distributed cross-DB queries just to show stall products on marketplace |
| **Customer Shared Identity** | **Seamless FK** from `shop_orders` / `event_bookings` to central `users(id)` | Cross-schema FKs fragile | Requires distributed user sync |
| **Tenant Isolation Safety** | Enforced twice: Server `Membership` guard + **PostgreSQL Row-Level Security (`RLS`)** using `app.current_org_id` | Namespace separation at schema level | Physical isolation |
| **Enterprise Escape Hatch** | Clean `WHERE organization_id = $1` dump lets Gate move any whale tenant to dedicated DB later | Easy dump per schema | Already isolated |

**Verdict for Gate:** Adopt a **Shared PostgreSQL Database with explicit `organization_id` on every tenant table + PostgreSQL Row-Level Security (RLS) + S3/R2 object storage (`orgs/<organization_id>/...`)**, running inside the **Next.js modular monolith** (no premature microservices).

---

## 2. Deliverable 3 — Organization-Based Multi-Tenant Architecture

### 2.1 Identity & Organization Lifecycle
- **Central `users`:** Represents a human login (`id`, `email`, `phone`, `password_hash`, `email_verified_at`, `mfa_enabled`, `is_platform_admin`, `active`). A user registers once and keeps a single customer identity (`orders`, `tickets`, `reviews`) across all of Gate.
- **`organizations`:** Every Stall/Brand business (`org_type = 'business'`), Event Organizer (`org_type = 'organizer'`), or Hybrid organization (`org_type = 'hybrid'`) is an `Organization` row with immutable `id`, unique URL `slug` (e.g., `chocoelite`, `amanora-events`), `status` (`active`, `suspended`, `archived`), and `storage_limit_bytes` / active `subscription_id`.
- **`organization_memberships`:** Join table `(user_id, organization_id)` replacing the legacy `Shop.ownerId` 1:1 link. Supports:
  - One user owning/managing **N organizations** (switching via server-validated `active_organization_id` stored on `sessions` or signed route context).
  - One organization having **N employees** (`owner`, `admin`, `manager`, `cashier`, `inventory_clerk`, `designer`, `gate_scanner`, `viewer`) + fine-grained `permissions` (`JSONB` or `role_permissions` table).
- **`organization_invitations`:** Email/token invite flow (`token_hash`, `expires_at`, `accepted_at`) so invited staff create or link a real `users` account and gain membership cleanly (fixing today's dead `db.staff` flow).

### 2.2 Explicit Ownership Matrix (Every Gate Resource)

| Domain Resource | Primary Owner FK | Secondary Association | Access Boundary |
| :--- | :--- | :--- | :--- |
| **Business Profile / Shop (`shops`)** | `organization_id` | `primary_website_id` | Only active members w/ shop perms edit; public read if `org.status = 'active'` |
| **Products, Variants, Categories, Shelves** | `organization_id`, `shop_id` | `event_featured_products` | Stall org owns 100%; Event organizers can **only curate** approved vendors' catalog items—never mutate prices/stock |
| **Inventory & Stock Movements** | `organization_id`, `product_id` | `order_id` / `invoice_id` | Strictly scoped to owning seller org; immutable append-only `stock_movements` |
| **Employees / Memberships** | `organization_id`, `user_id` | — | Only org `owner`/`admin` can invite, update roles, or suspend; staff log in via own `users` row |
| **Customers & CRM Relationships** | Global `user_id` (identity); **`organization_customer_profiles`** (`organization_id`) | `orders`, `event_bookings` | Customers own their global account; orgs own their private CRM tags, notes, leads, and interaction history with that customer |
| **Orders & Order Items** | `seller_org_id`, `shop_id` | `buyer_user_id`, optional `event_id` | Both `buyer_user_id` (for tracking/returns) and `seller_org_id` members can view; only `seller_org_id` updates dispatch/returns |
| **Websites, Pages, Sections, Versions** | `organization_id` | `owner_scope` (`'business'` \| `'event'`), optional `event_id` | Same unified table & engine; org can own multiple websites routed cleanly on `gate.com` paths |
| **Design Projects, Versions, Assets, Brand Kits** | `organization_id` | optional `event_id`, `website_id` | Assets live in `s3://gate-media/orgs/{org_id}/...`; tracked in `media_assets` with exact `size_bytes` billed against org storage quota |
| **Events, Layouts, Booths, Passes, Promo Codes** | `organizer_org_id` | — | Owned strictly by the Event Organizer org; independent of participating stall orgs |
| **Stall Participation & Allocations** | `organizer_org_id` (event slot) + `vendor_org_id` (stall business) | `event_vendor_participations` | Dual-visibility contract: Organizer manages layout/fees/arrival; Vendor org manages crew badges/fascia/exhibitor profile |
| **Tickets, Passes, Bookings, Gate Check-Ins** | `organizer_org_id` (`event_id`) | `buyer_user_id` | Organizer + `gate_scanner` staff validate QR & check-in; Buyer sees passes in global customer wallet (`/orders` or `/passes`) |
| **Payments, Refunds, Commissions, Settlements, Invoices, Expenses** | `organization_id` (`payer_org_id` / `payee_org_id`) | `platform_transactions` | Immutable append-only financial ledger; commissions belong to Platform, net proceeds settle to `organization_id`; full history visible in org login |
| **Platform Storage & Usage Billing** | `organization_id` | `subscription_id` | Admin tracks `storage_used_bytes`, bandwidth/exports, SKU count, active seats, events/tickets; generates monthly SaaS/overage invoices |
| **Reports & Activity History** | `organization_id` | `actor_user_id` | Unified `activity_logs` + financial/sales analytics materialized per `organization_id`; zero cross-tenant leakage |

### 2.3 Tenant Isolation Architecture (Defense in Depth)

```
Incoming Request (Next.js App Router / API Route / Cron Job)
   │
   ▼
1. Session Middleware: Verify `gate_session` token hash -> load `user` + `is_platform_admin`
   │
   ▼
2. Tenant Context Resolution (NEVER trust raw client `shopId`/`orgId` unverified):
   - Resolve `targetOrgId` from route param / session `active_organization_id` / verified resource slug
   - Query `organization_memberships WHERE user_id = $1 AND organization_id = $2 AND status = 'active'`
   - Assert org `status = 'active'` and RBAC permission check (`can(membership, 'orders:write')`)
   │
   ▼
3. Database Isolation (PostgreSQL RLS Wrapper `withTenantTx(orgId, userId, fn)`):
   - Inside SQL transaction: `SET LOCAL app.current_org_id = '<orgId>';`
   - `SET LOCAL app.current_user_id = '<userId>';`
   - `SET LOCAL app.bypass_rls = 'off';` (enabled ONLY for audited admin/marketplace public queries)
   - Even if a developer forgets `WHERE organization_id = $1`, PostgreSQL RLS blocks cross-tenant reads/writes!
```

- **Background Jobs (Webhook handlers, Hold Expiry Sweeper, Daily Storage Rollup, Usage Invoicing):**
  - Webhooks look up the canonical `payment_intent`/`order_id` first, derive `organization_id` strictly from the DB row, and open `withTenantTx(derivedOrgId, systemActorId, ...)` so jobs never mutate outside the verified tenant.
  - Platform-wide crons (like expiring 8-minute stall holds or aggregating `media_assets.size_bytes` per org) run under a restricted `worker_system` DB role setting `organization_id` batch-by-batch cleanly.
- **How Tenant Isolation Is Tested:**
  - Automated Vitest/`node:test` integration suite against real PostgreSQL with two orgs (`Org A`, `Org B`): assert `GET/POST/PATCH/DELETE` by Org A member targeting Org B IDs returns HTTP `403` **AND** assert direct SQL query inside `withTenantTx(OrgA)` selecting `OrgB` UUID returns **0 rows** via RLS.

---

## 3. Deliverable 4 — Comprehensive Entity Relationship Diagram (ERD)

> **Legend:** All entities below use `(Existing Runtime)` / `(Draft SQL Only)` / `(Recommended)` markers so you can distinguish what exists today vs what should be created.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "holds (Existing Runtime)"
    USERS ||--o{ ORGANIZATION_MEMBERSHIPS : "belongs to (Recommended)"
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : "has staff/owners (Recommended)"
    ORGANIZATIONS ||--o{ ORGANIZATION_INVITATIONS : "sends invites (Recommended)"
    ROLE_DEFINITIONS ||--o{ ORGANIZATION_MEMBERSHIPS : "grants permissions (Recommended)"

    SUBSCRIPTION_PLANS ||--o{ ORGANIZATION_SUBSCRIPTIONS : "subscribed by (Recommended)"
    ORGANIZATIONS ||--o{ ORGANIZATION_SUBSCRIPTIONS : "billed on (Recommended)"
    ORGANIZATIONS ||--o{ USAGE_METERS_MONTHLY : "meters storage & usage (Recommended)"
    ORGANIZATIONS ||--o{ ACTIVITY_HISTORY_LOGS : "records immutable history (Recommended)"

    ORGANIZATIONS ||--o| BUSINESS_SHOPS : "operates storefront (Existing shops -> Org-owned)"
    ORGANIZATIONS ||--o{ WEBSITES : "publishes gate.com path sites (Recommended)"
    WEBSITES ||--o{ WEBSITE_PAGES : "contains pages (Recommended)"
    WEBSITE_PAGES ||--o{ WEBSITE_SECTIONS : "contains sections (Recommended)"
    WEBSITES ||--o{ WEBSITE_VERSIONS : "stores snapshots DEV/UAT/PROD (Recommended)"

    ORGANIZATIONS ||--o{ BRAND_KITS : "owns identity (Existing on Shop/User -> Table)"
    ORGANIZATIONS ||--o{ DESIGN_PROJECTS : "creates graphics (Recommended)"
    DESIGN_PROJECTS ||--o{ DESIGN_VERSIONS : "stores canvas history (Recommended)"
    ORGANIZATIONS ||--o{ MEDIA_ASSETS : "uploads & counts storage_bytes (Recommended)"

    BUSINESS_SHOPS ||--o{ SHOP_SHELVES : "organizes (Existing nested)"
    BUSINESS_SHOPS ||--o{ PRODUCTS : "lists SKUs (Existing)"
    CATEGORIES ||--o{ PRODUCTS : "classifies (Recommended)"
    PRODUCTS ||--o{ PRODUCT_VARIANTS : "defines variants (Recommended)"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "tracks ledger (Existing)"
    BUSINESS_SHOPS ||--o{ STALL_COUPONS : "offers discounts (Existing nested)"

    BUSINESS_SHOPS ||--o{ SHOP_ORDERS : "receives online orders (Existing)"
    USERS ||--o{ SHOP_ORDERS : "places as buyer (Existing)"
    SHOP_ORDERS ||--o{ SHOP_ORDER_ITEMS : "contains lines (Recommended)"
    SHOP_ORDERS ||--o{ POS_INVOICES : "or generated by POS (Existing invoices)"
    ORGANIZATIONS ||--o{ CRM_LEADS : "tracks pipeline (Existing leads)"
    ORGANIZATIONS ||--o{ ORG_CUSTOMER_PROFILES : "maintains tenant CRM (Recommended)"
    USERS ||--o{ ORG_CUSTOMER_PROFILES : "global customer ref (Recommended)"

    ORGANIZATIONS ||--o{ VENUES_PLACES : "owns venues (Existing places)"
    ORGANIZATIONS ||--o{ EVENTS : "organizes events (Existing customEvents + Draft SQL)"
    EVENTS ||--o| WEBSITES : "renders dedicated event site (Recommended)"
    EVENTS ||--o{ EVENT_HALLS : "subdivides CAD halls (Draft SQL)"
    EVENT_HALLS ||--o{ EVENT_LAYOUT_ITEMS : "places stalls/stages/gates (Existing layoutItems)"

    EVENTS ||--o{ EVENT_VENDOR_PARTICIPATIONS : "invites/approves vendors (Recommended)"
    ORGANIZATIONS ||--o{ EVENT_VENDOR_PARTICIPATIONS : "participates as vendor (Recommended)"
    EVENT_VENDOR_PARTICIPATIONS ||--o{ EVENT_STALL_ALLOCATIONS : "assigned stalls & holds (Recommended)"
    EVENT_VENDOR_PARTICIPATIONS ||--o{ EVENT_FEATURED_PRODUCTS : "showcases stall catalog at event (Recommended)"

    EVENTS ||--o{ EVENT_PASSES : "defines ticket tiers (Existing)"
    EVENTS ||--o{ EVENT_PROMO_CODES : "defines pass promos (Existing eventOffers)"
    EVENTS ||--o{ EVENT_BOOKINGS : "issues tickets (Existing)"
    USERS ||--o{ EVENT_BOOKINGS : "books as attendee (Recommended FK)"
    EVENT_BOOKINGS ||--o{ TICKET_CHECKINS : "records turnstile scans (Recommended)"
    EVENTS ||--o{ EVENT_EXPENSES : "tracks ops expenses (Existing)"
    EVENTS ||--o{ EVENT_VENDORS_OPERATIONS : "vendors/staff/guests/sponsors/tasks/schedule (Existing)"

    ORGANIZATIONS ||--o{ PAYMENT_TRANSACTIONS : "transacts via Razorpay/POS (Draft SQL + Existing)"
    PAYMENT_TRANSACTIONS ||--o{ REFUNDS : "reverses funds (Recommended)"
    PAYMENT_TRANSACTIONS ||--o{ PLATFORM_COMMISSIONS : "splits Gate 8% / ticket fee (Recommended)"
    ORGANIZATIONS ||--o{ SETTLEMENTS : "receives T+0 / periodic payouts (Recommended)"
    ORGANIZATIONS ||--o{ TAX_RECORDS : "tracks GST CGST/SGST/IGST & GSTR (Recommended)"
```

### Important Relationship Semantics
- **Central Buyer + Tenant CRM (`N:M` via `org_customer_profiles`):** `users` holds a shopper's login once; each business org accumulates orders/invoices and private CRM notes under `org_customer_profiles(organization_id, customer_user_id)` so Org B never sees Org A's private tags or VIP notes on the same customer.
- **Independent Event + Vendor Bridge (`event_vendor_participations`):** `events` belongs strictly to `organizer_org_id`. When `ChocoElite` (`vendor_org_id`) applies to `Amanora Flea` (`organizer_org_id`), a participation row (`pending`, `approved`, `waitlisted`, `rejected`, `checked_in`, `blocked`) links both organizations without transferring shop/product/website ownership to Amanora.
- **Unified Website Engine (`websites`):** `websites` has `organization_id` AND `site_kind ('business' | 'event')` + optional `event_id` or `shop_id`. Every site resolves cleanly via `gate.com` path routes (`gate.com/shops/<slug>`, `gate.com/<slug>/website`, `gate.com/events/<slug>`) without external domain overhead.

---

## 4. Recommended PostgreSQL DDL Highlights (Target Core Tables)

Below are concrete production PostgreSQL 15+ patterns covering Tenancy, Path-Routed Websites, Storage Metering, and Immutable History:

```sql
-- 1. ORGANIZATIONS & MULTI-USER MEMBERSHIPS
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{2,48}[a-z0-9]$'),
  name TEXT NOT NULL,
  org_type TEXT NOT NULL CHECK (org_type IN ('business', 'organizer', 'hybrid')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
  subscription_plan_id TEXT NOT NULL DEFAULT 'free',
  storage_quota_bytes BIGINT NOT NULL DEFAULT 524288000, -- 500 MB default
  storage_used_bytes BIGINT NOT NULL DEFAULT 0 CHECK (storage_used_bytes >= 0),
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'cashier', 'inventory_clerk', 'designer', 'gate_scanner', 'viewer')),
  permissions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);
CREATE INDEX idx_memberships_user ON organization_memberships (user_id, status);

-- 2. UNIFIED PATH-ROUTED WEBSITES (No External Domain Registrar/DNS Complexity)
CREATE TABLE websites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_kind TEXT NOT NULL CHECK (site_kind IN ('business', 'event')),
  shop_id UUID REFERENCES business_shops(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  -- Canonical shareable path slug on gate.com (e.g. "chocoelite" -> gate.com/chocoelite/website & gate.com/shops/chocoelite)
  route_slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'suspended')),
  published_version_id UUID,
  storage_bytes BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((site_kind = 'business' AND shop_id IS NOT NULL) OR (site_kind = 'event' AND event_id IS NOT NULL))
);

-- 3. BINARY OBJECT STORAGE REGISTRY & METERING (Replaces Base64 Blobs in JSON!)
CREATE TABLE media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id),
  scope TEXT NOT NULL CHECK (scope IN ('website', 'design_studio', 'product', 'event', 'compliance')),
  storage_key TEXT NOT NULL UNIQUE, -- S3/R2 path: orgs/{org_id}/{scope}/{asset_id}.webp
  public_url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  sha256 TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_media_assets_org_active ON media_assets (organization_id, created_at DESC) WHERE deleted_at IS NULL;

-- 4. USAGE METERING & BILLING SNAPSHOTS (For Admin Storage/Usage Monetization)
CREATE TABLE usage_meters_monthly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  billing_period DATE NOT NULL, -- First day of month e.g. '2026-12-01'
  peak_storage_bytes BIGINT NOT NULL DEFAULT 0,
  cdn_bandwidth_bytes BIGINT NOT NULL DEFAULT 0,
  products_count INTEGER NOT NULL DEFAULT 0,
  websites_count INTEGER NOT NULL DEFAULT 0,
  design_projects_count INTEGER NOT NULL DEFAULT 0,
  orders_count INTEGER NOT NULL DEFAULT 0,
  tickets_issued_count INTEGER NOT NULL DEFAULT 0,
  computed_overage_paise BIGINT NOT NULL DEFAULT 0,
  invoice_status TEXT NOT NULL DEFAULT 'open' CHECK (invoice_status IN ('open', 'invoiced', 'paid', 'waived')),
  UNIQUE (organization_id, billing_period)
);

-- 5. IMMUTABLE APPEND-ONLY AUDIT & HISTORY LOG (Replaces 200-item slice!)
CREATE TABLE activity_history_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL, -- 'order', 'product', 'website_version', 'stall_allocation', 'ticket_checkin', 'payout', 'plan'
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,      -- 'created', 'published', 'rolled_back', 'stock_adjusted', 'refunded', 'checked_in'
  before_snapshot JSONB,
  after_snapshot JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_history_org_time ON activity_history_logs (organization_id, created_at DESC);
CREATE INDEX idx_history_entity ON activity_history_logs (entity_type, entity_id, created_at DESC);

-- 6. POSTGRESQL ROW-LEVEL SECURITY EXAMPLE
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_products ON products
  USING (
    current_setting('app.bypass_rls', true) = 'on'
    OR organization_id = current_setting('app.current_org_id', true)::uuid
  )
  WITH CHECK (
    organization_id = current_setting('app.current_org_id', true)::uuid
  );
```
