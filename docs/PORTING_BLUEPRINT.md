# Gate — Technology-Agnostic Porting & Re-Implementation Blueprint

**Purpose:** Everything required to rebuild **Gate** in any backend/frontend stack (e.g., Spring Boot, Go, FastAPI, .NET, Laravel, React/Vue/Angular/Flutter) with 100% functional parity.  
**Companion Docs:** [SRS.md](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/docs/SRS.md) · [USER_STORIES_AND_TASKS.md](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/docs/USER_STORIES_AND_TASKS.md)

---

## 1. Core Domain Model & Relationships

### 1.1 Identity & Multi-Tenancy
- **`User`**: `id`, `name`, `email` (unique), `phone`, `passwordHash` (`scrypt`), `role` (`customer | seller | host | admin`), `area`, `city`, `address`, `bio`, `settings` (`orderAlerts`, `offers`, `sms`), `active`.
- **`Session`**: `token`, `userId`, `activeOrganizationId`, `expires`.
- **`Organization`**: `id`, `slug` (unique, lowercase, reserved-slug checked), `name`, `orgType` (`business | organizer | hybrid`), `status` (`active | suspended | pending_review`), `planId` (`plan_free | plan_pro | plan_enterprise`), `ownerUserId`, `linkedShopId`, `linkedHostId`, `storageQuotaBytes`, `storageUsedBytes`, `gstNumber`, `city`.
- **`OrganizationMembership`**: `id`, `organizationId`, `userId`, `role` (`owner | admin | manager | staff | cashier | designer | inventory_clerk | event_coordinator`), `permissions` (`canManageProducts`, `canViewFinances`, `canOperatePOS`, `canEditDesign`, `canManageOrders`), `status`.
- **`OrganizationInvitation`**: `id`, `organizationId`, `email`, `name`, `role`, `permissions`, `token`, `status` (`pending | accepted | revoked`), `expiresAt`.

### 1.2 Commerce, Websites & Media
- **`Shop`**: `id`, `organizationId`, `slug`, `name`, `category`, `area`, `city`, `phone`, `about`, `shelves[]`, `websiteConfig`, `brandKit`, `coupons[]`, `expenses[]`, `counterSales[]`, `payoutConfig` (`legalName`, `upiId`, `bankAccount`, `ifsc`, `gstin`).
- **`Product`**: `id`, `organizationId`, `shopId`, `name`, `price`, `discountPrice`, `costPrice`, `stock`, `lowStockAlert`, `shelfId`, `category`, `sku`, `barcode`, `image`, `attributes`, `active`, `status`.
- **`ShopOrder`**: `id`, `organizationId`, `shopId`, `customerId`, `customerName`, `customerPhone`, `address`, `area`, `note`, `lines[]`, `couponCode`, `discountAmount`, `total`, `status`, `courierName`, `trackingCode`, `returnRequest`.
- **`Invoice` (POS)**: `id`, `invoiceNumber` (`INV-YYYY-XXXX`), `organizationId`, `shopId`, `items[]`, `subtotal`, `taxTotal`, `grandTotal`, `paymentMode` (`cash | upi | card`), `status`.
- **`MediaAsset`**: `id`, `organizationId`, `fileName`, `storageKey`, `publicUrl`, `mimeType`, `byteSize`, `source`.
- **`DesignProject`**: `id`, `organizationId`, `title`, `presetId`, `width`, `height`, `canvasState`.

### 1.3 Events, Stalls, Tickets & Payments
- **`EventPlan`**: `id`, `ownerId`, `orgId`, `name`, `type`, `date`, `location`, `venueWidthFt`, `venueDepthFt`, `snapFt`, `expectedAttendees`, `gstRatePct`, `status`, `linkedEventSlug`.
- **`LayoutItem` (CAD)**: `id`, `planId`, `kind` (`stage | gate | exit | road | stall | deco | seat | food | park | wc | box | oval`), `x`, `y`, `w`, `h`, `label`, `status` (`available | reserved | booked`), `price` (paise), `paid` (paise), `vendorOrgId`, `holdExpiresAt`.
- **`Pass` / `Offer` / `BookingOrder`**: Pass tiers (`price` paise, `quantity`), promo codes (`percent | flat`), ticket bookings (`ticketNo` `T-XXXX`, `checkedInCount`, `organizerOrgId`, `buyerUserId`).
- **`PaymentIntent`**: `id`, `organizationId`, `targetType` (`stall_booking | stall_balance | ticket_booking | shop_order`), `targetId`, `expectedAmountPaise`, `providerOrderId`, `providerPaymentId`, `status` (`created | paid | failed`).
- **`ActivityHistoryEntry`**: `id`, `organizationId`, `actorUserId`, `actorName`, `entityType`, `entityId`, `action`, `summary`, `diffPayload`, `createdAt` (append-only, unbounded).

---

## 2. State Machines & Business Rules

1. **Order Lifecycle (`ShopOrder.status`):**
   - `placed` → `accepted` | `declined`
   - `accepted` → `ready` | `out` | `delivered` | `declined`
   - `ready` → `out` | `delivered`
   - `out` → `delivered`
   - Stock is decremented and `StockMovement` (`type: "sale"`) is recorded on order creation and POS invoice creation.
2. **Stall Booking & Payment Integrity:**
   -Timed cart hold sets `status = "reserved"` + `holdExpiresAt = now + 8 min`.
   - Confirming a paid stall (`paid > oldPaid`) by a non-manager **must** reference a server-verified `PaymentIntent` with `status === "paid"` and `expectedAmountPaise >= diff`.
3. **Storage Quota & Overage Billing:**
   - Plans: `plan_free` (250 MB, ₹0), `plan_pro` (5 GB, ₹999), `plan_enterprise` (50 GB, ₹4,999).
   - `storageUsedBytes` = sum of `mediaAssets.byteSize` + inline image weight.
   - Upload rejected (`413`) if `storageUsedBytes + fileSize > storageQuotaBytes` or `fileSize > 5 MB`.
   - Overage fee: `ceil(max(0, used - quota) / 100 MB) * ₹5/mo`.
4. **Reserved Root Slugs:**
   - Organization slugs (`>= 3` chars, `[a-z0-9-]`) must not collide with `SYSTEM_RESERVED_SLUGS` (`admin`, `api`, `app`, `auth`, `account`, `bookings`, `crm`, `dashboard`, `events`, `finance`, `host`, `login`, `marketplace`, `orders`, `pos`, `receipts`, `sell`, `shops`, `store`, `studio`, `website-studio`, `workspace`, etc.).

---

## 3. API & Action Contract Summary

| Endpoint | Method | Auth | Responsibility |
|---|---|---|---|
| `/api/boot` | `GET` | Optional | Returns projected app state; strips `expenses`, `counterSales`, `payoutConfig`, `costPrice` for non-members. |
| `/api/auth` | `POST` | Public | `signup`, `login`, `logout` with same-origin & rate-limit checks. |
| `/api/act` | `POST` | Required | Dispatches all tenant/org/commerce/studio mutations (`createOrganization`, `switchOrganization`, `inviteOrgMember`, `acceptOrgInvitation`, `addProduct`, `placeOrder`, `createInvoice`, `saveDesignProject`, `deleteMediaAsset`, `updateOrgPlan`, `updateOrgStatus`, etc.). |
| `/api/v1/orgs/:orgSlug/media` | `GET` / `POST` | Org Member | Lists media & usage, issues S3 presigned URL (`?presign=1`), or uploads image enforcing quota. |
| `/api/event-planner` | `GET` / `POST` | Mixed | Public sanitized plan read + self-serve ticket/stall checkout; Host/Admin CRUD for plans, CAD items, passes, offers, expenses, and check-in. |
| `/api/payments/razorpay/order` | `POST` | Public/Auth | Computes authoritative `expectedAmountPaise` and creates `PaymentIntent`. |
| `/api/payments/razorpay/verify` | `POST` | Public/Auth | Verifies HMAC-SHA256 signature and marks `PaymentIntent` `paid`. |
| `/api/payments/razorpay/webhook` | `POST` | Webhook Sig | Idempotent webhook deduplication + `PaymentIntent` & ledger reconciliation. |
| `/api/receipts/:id` | `GET` | Optional | Resolves POS `Invoice` or `ShopOrder` with PII masking for unauthenticated callers. |

---

## 4. Security & Isolation Requirements
- **Database Isolation:** Every tenant-scoped query runs inside a transaction with `SET LOCAL app.current_org_id = :orgId` and `app.bypass_rls = 'off'` (PostgreSQL RLS policies in `db/migrations/0001_rls_policies.sql`).
- **RBAC:** `owner`/`admin` bypasses granular checks; staff roles check `permissions[perm]` before any mutation.
- **Staging Preview Auth:** `?env=dev|uat` on websites/events is only served to authenticated org members or admins; public visitors always receive `prod`.
- **Return-Path Auth:** `?next=` must be validated to start with `/` and not `//`.
