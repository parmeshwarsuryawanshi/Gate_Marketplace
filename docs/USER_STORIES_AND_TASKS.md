# Gate — Reverse-Engineered Epics, User Stories & Tasks

**Generated from:** Gate implemented codebase (`app/`, `components/`, `lib/`, `db/`)  
**Date:** 2026-12-08

---

## Epic 1: Multi-Tenant Identity, Auth & Organization RBAC

### US-1.1 — Single Cross-Platform Registration & Login
**As a** user (Shopper, Stall Owner, Event Host, or Admin),  
**I want** to register and log in once with email/password,  
**So that** I can use one Gate account across storefronts, events, and workspaces.
- **Acceptance Criteria:**
  - `POST /api/auth` validates email, 10-digit phone, and password (`>= 6` chars) with `scrypt` hashing.
  - `gate_session` cookie is `httpOnly`, `sameSite=lax`, and `secure` in production.
  - `?next=` return path brings shoppers back to the exact store/website page, while `seller`/`host`/`admin` logins from customer-only pages route to their workspace/admin desk.
- **Tasks:**
  - `[DONE]` Implement `signup`, `login`, `logout` in `lib/server/act.ts` and `app/api/auth/route.ts`.
  - `[DONE]` Add `safeNextPath` & role-aware redirect in `app/login/page.tsx` and `app/signup/page.tsx`.
  - `[DONE]` Gate 1-click demo login behind non-production / `NEXT_PUBLIC_ENABLE_DEMO`.

### US-1.2 — Organization Creation & Workspace Switching
**As a** Business Owner or Event Organizer,  
**I want** to create an organization with a unique slug and switch between my organizations,  
**So that** I can manage multiple brands or event agencies from one login.
- **Acceptance Criteria:**
  - `createOrganization` validates slugs against `SYSTEM_RESERVED_SLUGS` (`lib/routing/public-routes.ts`).
  - Creates `Organization`, `OrganizationMembership` (`owner`), and linked `Shop` or `hostId`.
  - `switchOrganization` updates `session.activeOrganizationId` and routes to `/workspace/[orgSlug]`.
- **Tasks:**
  - `[DONE]` Implement `createOrganization` and `switchOrganization` in `lib/server/act.ts`.
  - `[DONE]` Build `/workspace` and `/workspace/[orgSlug]` shell in `components/workspace/workspace-shell.tsx`.

### US-1.3 — Staff Invitations & Granular RBAC
**As an** Organization Owner,  
**I want** to invite employees (`manager`, `cashier`, `designer`, `inventory_clerk`, `event_coordinator`) with specific permissions,  
**So that** staff can run POS or design tasks without accessing unauthorized financial or catalog controls.
- **Acceptance Criteria:**
  - `inviteOrgMember` creates an `OrganizationInvitation` (or activates existing users directly).
  - `acceptOrgInvitation` on `/account` joins the user to the organization.
  - `hasOrgPermission` blocks unauthorized mutations (e.g., `cashier` denied `addProduct`).
- **Tasks:**
  - `[DONE]` Implement `inviteOrgMember`, `acceptOrgInvitation`, `updateOrgMemberRole`, `removeOrgMember` in `lib/server/act.ts`.
  - `[DONE]` Build `/workspace/[orgSlug]/team` and pending invites UI in `app/account/page.tsx`.

---

## Epic 2: Path-Based Business Websites & Dedicated Digital Stores

### US-2.1 — Shareable Business Website Route (`/{orgSlug}/website`)
**As a** Business Owner,  
**I want** a shareable website URL under `gate.com/{orgSlug}/website` without buying or configuring external DNS,  
**So that** I can share my brand website on Instagram, WhatsApp, and visiting cards immediately.
- **Acceptance Criteria:**
  - `/{orgSlug}` and `/{orgSlug}/website` render the business website (`ShopWebsiteClient`).
  - Reserved system routes (`/admin`, `/api`, `/sell`, `/workspace`, etc.) are protected via `isReservedOrgSlug`.
  - Only one canonical website view renders per URL (no dual-mode toggle).
- **Tasks:**
  - `[DONE]` Build catch-all route `app/[orgSlug]/[[...sitePath]]/page.tsx`.
  - `[DONE]` Deprecate external CNAME `POST /api/domains` (`410`) and gate `proxy.ts` behind `ENABLE_CUSTOM_DOMAIN_PROXY`.

### US-2.2 — Dedicated Digital Storefront (`/{orgSlug}/store`)
**As a** Shopper,  
**I want** a dedicated shopping store at `/{orgSlug}/store` (and `/store/{slug}`) with category shelves, search, and Grid/List/Minimal views,  
**So that** I can quickly browse and buy products from a stall.
- **Acceptance Criteria:**
  - `/{orgSlug}/store` and `/store/{slug}` render `DedicatedStoreClient` with shelf tabs, search, Store QR, and Cart drawer.
  - Bidirectional links connect `/{orgSlug}/website` (`Shop Digital Store`) and `/{orgSlug}/store` (`Business Website`).
  - Displays each product's seller-uploaded image (`productImage(prod.category || shop.category, prod.id, prod.image)`).
- **Tasks:**
  - `[DONE]` Extract `components/storefront/dedicated-store-client.tsx` and wire `/{orgSlug}/store`.
  - `[DONE]` Add standardized `btnBackPill` / `btnForwardPill` / `btnForwardLink` cross-links.

---

## Epic 3: Website Studio, Design Studio & Media Vault Quotas

### US-3.1 — Live Product Sync in Website Studio
**As a** Business Owner,  
**I want** Website Studio product grids to display my real live products from Seller Hub,  
**So that** price or catalog updates appear automatically on my public website.
- **Acceptance Criteria:**
  - `SectionRenderer` (`ProductGridSection`) renders `liveProducts` from `productsFor(state, shop.id)` when available.
  - Staging preview `?env=dev|uat` is restricted to authenticated members of the owning organization or admins.
- **Tasks:**
  - `[DONE]` Pass `liveProducts` into `SectionRenderer` in `components/builder/section-registry.tsx` and `shop-website-client.tsx`.
  - `[DONE]` Enforce staging preview authorization in `shop-website-client.tsx` and `app/events/[slug]/page.tsx`.

### US-3.2 — Cloud-Synced Creative Design Studio
**As a** Designer or Owner,  
**I want** my flyers, banners, and QR standees in `/studio` to save to my organization workspace,  
**So that** designs are preserved across devices and metered under my org.
- **Acceptance Criteria:**
  - `BannerStudio` calls `saveDesignProject` and `deleteDesignProject` via `/api/act`.
  - Saved projects appear in `/workspace/[orgSlug]/websites`.
- **Tasks:**
  - `[DONE]` Add `saveDesignProject` / `deleteDesignProject` in `lib/server/act.ts` and wire `components/banner-studio/banner-studio.tsx`.

### US-3.3 — Organization Media Vault & Storage Quota Enforcement
**As a** Platform Operator,  
**I want** uploaded media files stored in S3/R2 or `/uploads/orgs/<orgId>/` and metered against each organization's byte quota,  
**So that** tenants do not bloat JSON state and can be billed by storage tier.
- **Acceptance Criteria:**
  - `POST /api/v1/orgs/[orgSlug]/media` enforces MIME whitelist, 5 MB file limit, and `storageUsedBytes + byteSize <= storageQuotaBytes` (`413` on exceed).
  - `GET ...?presign=1` issues S3/R2 presigned URLs when configured.
  - `deleteMediaAsset` removes the physical object and frees org quota.
- **Tasks:**
  - `[DONE]` Build `lib/server/object-storage.ts` and `app/api/v1/orgs/[orgSlug]/media/route.ts`.
  - `[DONE]` Update `components/builder/image-upload-picker.tsx` and write `scripts/migrate-base64-media.ts`.

---

## Epic 4: Business Operations, POS, Reports & Activity History

### US-4.1 — Unified Tenant P&L Reports & Analytics
**As a** Business Owner or Event Organizer,  
**I want** a reports dashboard in `/workspace/[orgSlug]/reports`,  
**So that** I can track online revenue, POS counter sales, event stalls, expenses, net profit, and CSV exports.
- **Acceptance Criteria:**
  - Displays Gross Revenue, Delivered Settlement, Operating Expenses, Net Profit, Channel Breakdown, and Storage Metering.
  - Supports 1-click CSV export.
- **Tasks:**
  - `[DONE]` Build `app/workspace/[orgSlug]/reports/page.tsx` and `app/workspace/[orgSlug]/page.tsx`.

### US-4.2 — Unbounded Immutable Activity History
**As an** Organization Owner,  
**I want** an unbounded, searchable audit log at `/workspace/[orgSlug]/history`,  
**So that** I can trace every team, catalog, website, media, and payout change.
- **Acceptance Criteria:**
  - `recordActivityHistory` appends to `db.activityHistory` without truncating at 200 items.
  - Filterable by entity type and search query.
- **Tasks:**
  - `[DONE]` Implement `recordActivityHistory` in `lib/server/tenancy.ts` and UI in `app/workspace/[orgSlug]/history/page.tsx`.

---

## Epic 5: Event Organizer, 2D CAD Floor Plans, Stalls & Check-in

### US-5.1 — Recurring Event Plan Isolation & CAD Floor Planning
**As an** Event Organizer,  
**I want** each weekly edition of a recurring event to have its own floor plan and booking ledger,  
**So that** Week 1 stall bookings never collide with Week 2.
- **Acceptance Criteria:**
  - Multi-week publish in `app/host/new/page.tsx` duplicates `linkedPlanId` per edition (`editionIdx > 0`).
- **Tasks:**
  - `[DONE]` Update `app/host/new/page.tsx` to call `duplicatePlan` for each recurring edition.

### US-5.2 — Cross-Org Event Participation Bridge
**As a** Business Owner booking a stall at an event,  
**I want** my booking linked to my `vendorOrgId` and confirmed booth shown on my website,  
**So that** customers can locate my real booth on the event map without exposing my private shop finances to the organizer.
- **Acceptance Criteria:**
  - `placeBooking` and `updateStallBooking` record `vendorOrgId` and `organizerOrgId`.
  - `ShopWebsiteClient` displays the exhibitor banner only when a real `confirmed` booking exists.
- **Tasks:**
  - `[DONE]` Wire `vendorOrgId` / `organizerOrgId` in `lib/server/act.ts` and `lib/server/event-planner-act.ts`.
  - `[DONE]` Replace hardcoded `Booth A-04` banner in `components/storefront/shop-website-client.tsx`.

---

## Epic 6: Central Marketplace, Orders, Digital E-Receipts & Account Hub

### US-6.1 — Marketplace Checkout & Real Order Receipts
**As a** Shopper,  
**I want** to place `35m Home Gate` or `Pick up at Flea (Free)` orders and open my real Digital E-Receipt & QR,  
**So that** my order ID always resolves in `/receipts` and `/orders`.
- **Acceptance Criteria:**
  - `app/marketplace/page.tsx` uses the real `order.id` (`res.bookingId`) instead of a client-generated placeholder.
  - Fulfillment selectors use standard `<TruckIcon />` and `<StorefrontIcon />` SVGs.
- **Tasks:**
  - `[DONE]` Fix `handleCheckout` in `app/marketplace/page.tsx` and ID matching in `app/api/receipts/[id]/route.ts`.

### US-6.2 — Filterable Orders & Spend History List Views
**As a** Customer or Seller,  
**I want** KPI cards, status/fulfillment filters, and search on `/orders` and a complete spend history list on `/receipts`,  
**So that** I can find any past order or POS receipt immediately.
- **Acceptance Criteria:**
  - `/orders` supports status pills, fulfillment filter (`Delivery` / `Flea Pickup`), search, and copyable Order IDs.
  - `/receipts` lists all online/flea orders and POS invoices with total spend KPIs.
- **Tasks:**
  - `[DONE]` Upgrade `app/orders/page.tsx` and `app/receipts/page.tsx`.

### US-6.3 — Account Hub & Mobile Navigation Polish
**As a** User,  
**I want** a clean `/account` hub and a mobile sidebar drawer that never gets covered by sticky page headers,  
**So that** navigation works reliably on both desktop and mobile.
- **Acceptance Criteria:**
  - `/account` displays profile, notifications, organizations, and pending invites.
  - Mobile `<aside>` uses `z-[70]` with a `z-[65]` backdrop.
- **Tasks:**
  - `[DONE]` Upgrade `app/account/page.tsx` and fix `z-index` in `components/layouts/dashboard-layout.tsx`.

---

## Epic 7: Payments & Platform Admin Storage Metering

### US-7.1 — Server-Bound Razorpay PaymentIntents
**As a** Platform Operator,  
**I want** Razorpay orders, verifications, and webhooks bound to server-side `paymentIntents`,  
**So that** unauthenticated callers cannot spoof paid stall bookings.
- **Acceptance Criteria:**
  - `/api/payments/razorpay/order` computes authoritative `expectedAmountPaise` and creates a `PaymentIntent`.
  - `/verify` and `/webhook` mark `paymentIntents` as `paid`.
  - Non-manager `updateStallBooking` rejects `paid > oldPaid` without a verified `PaymentIntent`.
- **Tasks:**
  - `[DONE]` Update `order/route.ts`, `verify/route.ts`, `webhook/route.ts`, `client-checkout.ts`, and `event-planner-act.ts`.

### US-7.2 — Admin Storage Metering & Quota Governance
**As a** Platform Super Admin,  
**I want** `/admin?tab=metering` (and `/admin/metering`) to show every organization's storage used vs quota, overages, and plan controls,  
**So that** I can bill tenants accurately and suspend abusive accounts.
- **Acceptance Criteria:**
  - Lists all organizations with storage MB/quota, SKU/file/event counts, overage INR, plan selector (`updateOrgPlan`), and suspend toggle (`updateOrgStatus`).
- **Tasks:**
  - `[DONE]` Add `Storage & Metering` tab in `app/admin/page.tsx` and redirect in `app/admin/metering/page.tsx`.

---

## Epic 8: PostgreSQL Schema, RLS & Security Hardening

### US-8.1 — Normalized 26-Table PostgreSQL Schema & Row-Level Security
**As a** Platform Architect,  
**I want** a normalized Drizzle PostgreSQL schema with `ROW LEVEL SECURITY` policies and relational read/write sync,  
**So that** tenant data is isolated at the database layer when `USE_RELATIONAL_DB=true`.
- **Acceptance Criteria:**
  - `db/schema.ts` defines all 26 tables with SQL migrations `0000_puzzling_ben_grimm.sql` and `0001_rls_policies.sql`.
  - `withTenantTx` binds `app.current_org_id` via `SET LOCAL`.
  - `readDb` and `changeDb` support `loadRelationalSnapshotFromPostgres` and `syncMultiTenantSnapshotToPostgres`.
- **Tasks:**
  - `[DONE]` Author `db/schema.ts`, `lib/server/postgres-tx.ts`, `lib/server/postgres-relational.ts`, and `scripts/pg-setup-and-test.ts`.

### US-8.2 — Public Boot Redaction (`H-8`), CSRF & Rate Limiting
**As a** Security Engineer,  
**I want** `/api/boot` to strip private shop financials and `costPrice` from public visitors, and API routes to enforce same-origin and rate limits,  
**So that** sensitive business data cannot leak or be brute-forced.
- **Acceptance Criteria:**
  - `project(db, null)` strips `expenses`, `counterSales`, `payoutConfig`, and `costPrice`.
  - `/api/auth`, `/api/act`, `/api/event-planner`, and `/api/v1/orgs/[orgSlug]/media` enforce `assertSameOrigin` and `checkRateLimit`.
- **Tasks:**
  - `[DONE]` Update `lib/server/project.ts` and `lib/server/rate-limit.ts`.
  - `[DONE]` Verify with `lib/multi-tenant.test.ts` (`21/21` passing, `TSC_EXIT:0`).
