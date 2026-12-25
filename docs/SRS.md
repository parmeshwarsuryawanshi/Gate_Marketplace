# Software Requirements Specification (SRS)
## Gate — Multi-Tenant Commerce, Website Studio & Event Platform

**Version:** 1.0  
**Date:** 2026-12-08  
**Standard:** IEEE 830 / ISO/IEC/IEEE 29148  
**Repository:** `Gate` (Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM, PostgreSQL 15+)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional, architectural, data, security, and interface requirements for **Gate**, a multi-tenant SaaS platform that enables independent businesses (stall owners/merchants), event organizers, staff members, and shoppers to operate on a single shared application and database without per-tenant deployments.

### 1.2 Scope
Gate unifies six core capabilities:
1. **Multi-Tenant Organizations & RBAC Workspaces (`/workspace/[orgSlug]`)**
2. **Path-Based Business Websites (`/{orgSlug}/website`) & Dedicated Digital Stores (`/{orgSlug}/store`)**
3. **Website Studio & Creative Design Studio (`/website-studio`, `/studio`)**
4. **Media Vault & Domain Storage Metering (`/api/v1/orgs/[orgSlug]/media`, `/admin?tab=metering`)**
5. **Event Organizer & 2D CAD Floor-Plan Suite (`/host`, `/events/[slug]`)**
6. **Central Marketplace, Orders, E-Receipts & Settlements (`/marketplace`, `/orders`, `/receipts`, `/account`)**

### 1.3 User Roles & Personas
| Role | Scope | Primary Responsibilities |
|---|---|---|
| **Platform Super Admin (`admin`)** | Global | Platform governance, organization status (`active`/`suspended`), storage quota & plan billing (`/admin?tab=metering`), taxonomy, and audit oversight. |
| **Business / Stall Owner (`seller`)** | Organization | Owns `business` or `hybrid` organization, manages products, inventory, POS, finances, Website Studio, Design Studio, staff invites, and event stall participations. |
| **Organization Staff (`manager`, `cashier`, `designer`, `inventory_clerk`, `event_coordinator`)** | Organization | Operates within assigned RBAC permissions (`canManageProducts`, `canViewFinances`, `canOperatePOS`, `canEditDesign`, `canManageOrders`). |
| **Event Organizer / Host (`host`)** | Organization | Owns `organizer` or `hybrid` organization, creates events, 2D CAD floor plans, stall allocations, ticket passes, check-in scanning, and event P&L. |
| **Customer / Shopper (`customer`)** | Global | Single cross-platform identity for discovering stalls/events, placing doorstep or flea-pickup orders, booking event passes, and viewing E-Receipts & spend history. |

### 1.4 Definitions & Acronyms
- **Organization (`org`):** Top-level tenant boundary (`business`, `organizer`, or `hybrid`) identified by a unique URL-safe `slug`.
- **RLS:** PostgreSQL Row-Level Security enforced per transaction via `SET LOCAL app.current_org_id`.
- **PaymentIntent:** Server-created payment record binding authoritative DB `expectedAmountPaise` to Razorpay orders/webhooks.
- **FCFS:** First-Come-First-Served stall reservation with timed holds.

---

## 2. System Architecture & Canonical URL Routing

### 2.1 Technology Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.
- **Backend:** Next.js Route Handlers (`runtime = "nodejs"`), Zod validation.
- **Database:** PostgreSQL 15+ via Drizzle ORM (`db/schema.ts`, `db/migrations/0000_puzzling_ben_grimm.sql`, `db/migrations/0001_rls_policies.sql`) with dual JSON/JSONB compatibility (`USE_RELATIONAL_DB=true`).
- **Object Storage:** S3 / Cloudflare R2 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) with automatic local disk fallback (`public/uploads/orgs/<orgId>/`).
- **Payments:** Razorpay Checkout & Webhook HMAC-SHA256 verification.

### 2.2 Canonical URL Structure
| Route Pattern | Access | Purpose |
|---|---|---|
| `/` | Public | Gate landing page, discovery, and marketplace overview. |
| `/marketplace` | Public | Multi-merchant product discovery, configurator, and cart (`35m Home Gate` / `Pick up at Flea`). |
| `/{orgSlug}` & `/{orgSlug}/website` | Public | Organization's primary Brand Website (guarded by `SYSTEM_RESERVED_SLUGS`). |
| `/{orgSlug}/store` & `/store/{slug}` | Public | Dedicated Digital Storefront (category shelves, search, Grid/List/Minimal views, bag checkout). |
| `/shops/{slug}` | Public | Storefront alias. |
| `/events/{slug}` | Public | Event portal, `/map`, `/stalls`, `/tickets`, `/checkin`, `/scan`, `/admin`. |
| `/workspace/{orgSlug}` | Authenticated Member | Tenant Workspace (`overview`, `/reports`, `/history`, `/team`, `/websites`, plus aliases `/orders`, `/products`, `/pos`, `/finance`, `/events`). |
| `/orders` | Authenticated | Order management & tracking with status, fulfillment, and search filters. |
| `/receipts` & `/receipts/{id}` | Public / Auth | Spend history list view and verified QR Digital E-Receipt lookup. |
| `/account` | Authenticated | User profile, delivery details, notification preferences, organizations, and pending invites. |
| `/login` & `/signup` | Public | Authentication with safe `?next=` return-path preservation. |
| `/admin` & `/admin/metering` | Platform Admin | Super Admin desk & Domain Storage Metering. |

---

## 3. Functional Requirements

### FR-1: Identity, Authentication & Multi-Tenant RBAC
- **FR-1.1:** Users register once (`/signup`) and authenticate (`/login`) using `scrypt` password hashes and `httpOnly`, `sameSite=lax` (and `secure` in production) session cookies (`gate_session`).
- **FR-1.2:** `?next=` return paths (validated to internal `/` paths) return shoppers to their exact store/website after login, while routing `seller`, `host`, and `admin` logins away from customer-only pages (`/receipts`, `/orders`, `/account`) to their workspace.
- **FR-1.3:** Users may belong to multiple organizations via `organization_memberships` and switch active context via `switchOrganization`.
- **FR-1.4:** Owners/Admins can invite staff (`inviteOrgMember`), update roles (`updateOrgMemberRole`), revoke invitations (`revokeOrgInvitation`), and remove members (`removeOrgMember`, preventing removal of the last owner).
- **FR-1.5:** Every sensitive server action (`addProduct`, `editProduct`, `removeProduct`, `adjustStock`, `createInvoice`, `saveShop`, `saveWebsiteConfig`, `savePayoutConfig`, `saveDesignProject`) enforces `hasOrgPermission`.

### FR-2: Business & Stall Operations
- **FR-2.1:** Businesses manage products (`db.products`), shelves (`shop.shelves`), inventory movements (`stock_movements`), POS invoices (`pos_invoices`), CRM leads (`leads`), expenses, and counter sales.
- **FR-2.2:** Each product retains its seller-uploaded image (`product.image`) and category across Seller Hub, Marketplace (`/marketplace`), Digital Store (`/{orgSlug}/store`), and Website Studio (`SectionRenderer`).

### FR-3: Website Studio & Creative Design Studio
- **FR-3.1:** Website Studio edits `websiteConfig` with `dev`, `uat`, and `prod` versioning checkpoints; `?env=dev|uat` preview access is restricted to authenticated members of the owning organization or admins.
- **FR-3.2:** `SectionRenderer` product grids (`best_sellers`, `new_arrivals`, `featured_products`, `product_listing_grid`) render live merchant products (`liveProducts`) when present.
- **FR-3.3:** `BannerStudio` (`/studio`) syncs design projects (`saveDesignProject`, `deleteDesignProject`) to the active organization's `design_projects` collection.

### FR-4: Media Vault & Domain Storage Metering
- **FR-4.1:** Organizations are assigned a subscription plan and storage quota:
  - `plan_free` (**Starter Free**): 250 MB, ₹0/mo
  - `plan_pro` (**Growth Pro**): 5 GB, ₹999/mo
  - `plan_enterprise` (**Enterprise Fleet**): 50 GB, ₹4,999/mo
- **FR-4.2:** `POST /api/v1/orgs/[orgSlug]/media` validates MIME types (`png`, `jpg`, `webp`, `gif`, `svg`), enforces a 5 MB per-file cap, and rejects uploads with HTTP `413` when `storageUsedBytes + byteSize > storageQuotaBytes`.
- **FR-4.3:** `GET /api/v1/orgs/[orgSlug]/media?presign=1` returns a presigned S3/R2 upload URL when S3 is configured, or `mode: "direct"` for local storage.
- **FR-4.4:** `/admin?tab=metering` displays per-organization storage footprint, SKU/media/event counts, overage fees, plan upgrades (`updateOrgPlan`), and suspension controls (`updateOrgStatus`).

### FR-5: Event Organizer & 2D CAD Suite
- **FR-5.1:** Organizers create events with 2D CAD floor layouts, stall tiers, attendee passes, promo offers, and compliance documents.
- **FR-5.2:** Multi-week recurring events duplicate `linkedPlanId` per edition so each date maintains an independent booking and payment ledger.
- **FR-5.3:** Stall bookings link `vendorOrgId` and `organizerOrgId` (`event_vendor_participations`), keeping vendor private financials isolated from organizers.
- **FR-5.4:** Attendee check-in (`/events/[slug]/scan`, `/checkin`) validates ticket QR codes and tracks `checkedInCount`.

### FR-6: Central Marketplace, Orders & Digital E-Receipts
- **FR-6.1:** Marketplace checkout (`/marketplace`) creates real server orders (`ord-...`), supports `35m Home Gate` delivery and `Pick up at Flea (Free)`, and links directly to `/receipts/{orderId}` and `/orders`.
- **FR-6.2:** `/orders` provides KPI cards, status filter pills, fulfillment filters, search, and copyable Order IDs.
- **FR-6.3:** `/receipts` provides a spend history ledger combining online/flea orders and POS invoices alongside instant receipt lookup (`/receipts/{id}`).

### FR-7: Payments & Settlements
- **FR-7.1:** `/api/payments/razorpay/order` computes authoritative `expectedAmountPaise` from DB records and persists a `PaymentIntent`.
- **FR-7.2:** `/api/payments/razorpay/verify` and `/api/payments/razorpay/webhook` verify HMAC-SHA256 signatures and mark `paymentIntents` as `paid`.
- **FR-7.3:** Non-manager stall payments in `updateStallBooking` require a verified `paid` `PaymentIntent` matching `expectedAmountPaise >= diff`.

### FR-8: Immutable Activity History
- **FR-8.1:** All significant mutations append to `activityHistory` (`activity_history_logs`) without fixed-length truncation, viewable and filterable at `/workspace/[orgSlug]/history`.

---

## 4. Non-Functional Requirements

### 4.1 Security & Tenant Isolation
- **PostgreSQL RLS:** `withTenantTx` binds `app.current_org_id` via `SET LOCAL` inside every tenant transaction (`db/migrations/0001_rls_policies.sql`).
- **Public Projection Redaction (`H-8`):** `/api/boot` (`lib/server/project.ts`) strips `expenses`, `counterSales`, `payoutConfig`, and `costPrice` from public visitors and non-members.
- **CSRF & Rate Limiting:** Mutation endpoints enforce `assertSameOrigin` and `checkRateLimit` (`lib/server/rate-limit.ts`).
- **Security Headers:** `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and production `Strict-Transport-Security`.

### 4.2 Database Schema Summary (26 Tables)
Defined in [db/schema.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/db/schema.ts):
- **Identity & Tenancy:** `users`, `sessions`, `user_tokens`, `subscription_plans`, `organizations`, `organization_memberships`, `organization_invitations`
- **Websites & Media:** `business_shops`, `brand_kits`, `websites`, `website_versions`, `media_assets`, `design_projects`, `usage_meters_monthly`
- **Commerce & CRM:** `products`, `stock_movements`, `stall_coupons`, `shop_orders`, `pos_invoices`, `org_customer_profiles`
- **Events & Payments:** `events`, `event_vendor_participations`, `event_bookings`, `payment_intents`, `razorpay_webhook_events`, `activity_history_logs`
