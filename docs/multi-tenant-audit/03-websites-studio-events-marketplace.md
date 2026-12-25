# Website, Design Studio, Event Participation, Marketplace & Financial Architecture (Deliverables 5–7)

> Covers **Sections 10–15** of the Final Report, explicitly aligned with your product decision: **clean shareable routes on `gate.com`** (e.g., `gate.com/shops/chocoelite`, `gate.com/chocoelite/website`, `gate.com/events/<slug>`) + **Admin storage/usage metering & billing** + **full tenant-scoped analytics & history inside Seller and Organizer logins**.

---

## 1. Deliverable 5 — Shared Path-Based Website Architecture (Section 10 & 11)

### 1.1 Business & Routing Simplification (Replacing Custom Domain Provisioning)
Today, Gate carries incomplete, complex multi-domain plumbing (`proxy.ts`, `lib/routing/custom-domains.ts`, `app/api/domains/route.ts`, `Shop.addressMode` `"gate" | "subdomain" | "connect" | "request"`, and `custom_domains` in SQL) without automated DNS TXT verification or automated TLS/SSL issuance.

Under your clarified product model:
- **Zero Custom Domain Burden:** Gate does **not** buy, register, verify, or proxy third-party external domains (`chocoelite.in`, `chocoelite.com`). All TLS certificates, CDN edge rules, and security headers remain under **one wildcard platform origin (`gate.com` / `www.gate.com`)**.
- **Clean Canonical Shareable URLs:** When an organization (e.g. `ChocoElite`, `slug = "chocoelite"`) registers a stall or event on Gate, they automatically receive clean shareable routes under `gate.com`:
  - **Primary Storefront Route:** `www.gate.com/shops/chocoelite` (and alias route `www.gate.com/chocoelite/website` or `www.gate.com/chocoelite` rewriting cleanly via a reserved-slug-safe dynamic route `[orgSlug]/website`!).
  - **Event Portal Route:** `www.gate.com/events/<event-slug>` (owned by the Event Organizer org).
  - **Multi-Site Support:** Because `websites` is `1:N` under `organizations`, `ChocoElite` can publish `gate.com/shops/chocoelite` (flagship storefront) AND `gate.com/chocoelite/diwali-hamper` (microsite) without extra DNS/SSL setup.
  - **Legacy Compatibility:** Existing `/store/[slug]` and `/catalogue/[slug]` routes should 301-redirect or render views backed by the same canonical `websites` / `business_shops` data (consolidating 3 disconnected storefront codepaths into 1).

### 1.2 Shared Data-Driven Website Rendering Engine
Both **Business Websites** and **Event Websites** already partially share `<SectionRenderer>` (`components/builder/section-registry.tsx`, `lib/builder/types.ts`). They **should share a single data-driven website engine** stored in PostgreSQL:

- **Ownership:** `websites(id, organization_id, site_kind ['business'|'event'], shop_id, event_id, route_slug, status, published_version_id, storage_bytes)`.
- **Pages & Sections:** Replace monolithic JSON blob inside `Shop.websiteConfig` / `MarketEvent.websiteConfig` with `website_pages` (`id, website_id, slug, name, seo_title, seo_description, sort_order`) and `website_sections` (`id, page_id, type_key, enabled, locked, sort_order, content_json, style_json, interaction_json, responsive_overrides_json`) **OR** structured page-JSON rows indexed by `(website_id, page_slug)`. Storing per-page rows keeps queries fast without rewriting the whole site when editing one section.
- **Templates:** Retain `lib/builder/presets.ts` (`getPresetForIndustry`) and `lib/event-planner/website-sync.ts` (`buildSyncedEventWebsiteConfig`) as pure server-side template compilers hydrating initial `website_pages`/`website_sections`.
- **Dynamic Content Injection:** At SSR time, `/shops/[slug]` and `/events/[slug]` hydrate **live tenant data** from PostgreSQL (`products`, `coupons`, `events`, `event_passes`, `event_layout_items`) into catalog/ticketing/map sections dynamically—so product price edits or stall bookings update the public site immediately without republishing static layout JSON.
- **Drafts, Versioning, Preview & Rollback:** Move `lib/builder/versioning.ts` (`DEV` / `UAT` / `PROD` checkpoints, currently embedded JSON capped at 40 snapshots inside `WebsiteConfig`) into `website_versions(id, website_id, version_number, short_hash, env ['dev'|'uat'|'prod'], commit_message, snapshot_json, created_by_user_id, created_at)` + update pointer `websites.published_version_id`. Preview (`?env=dev` / `?env=uat`) requires an authenticated member of `organization_id` (preventing unreleased draft leaks to competitors!), while **one-click rollback** simply updates `published_version_id` and records an entry in `activity_history_logs` + invalidates Next.js cache (`revalidateTag('site:' + route_slug)`).

### 1.3 Admin Storage & Usage Metering (Gate Monetization Engine)
Because every merchant/organizer website hosts images, assets, pages, versions, and catalogs on Gate's infrastructure under `gate.com`, Gate Admin (`/admin`) can track **exact per-tenant resource usage** and monetize tiers cleanly:

| Metered Dimension | Source of Truth | Plan Quota Example (Free / Pro / Enterprise) | Admin Billing Control |
| :--- | :--- | :--- | :--- |
| **Media & Site Storage (`storage_used_bytes`)** | `SUM(media_assets.size_bytes)` + `SUM(website_versions payload)` + `design_projects` | `250 MB` / `5 GB` / `50 GB` | Enforce quota on upload (`413 Payload Too Large / Upgrade Required`) or bill overage per GB/month via `usage_meters_monthly` |
| **Active Websites / Microsites** | `COUNT(websites WHERE status != 'archived')` | `1` / `5` / `Unlimited` | Gate `/studio` "Create Site" by `subscription_plans.max_websites` |
| **Catalog SKUs / Event Passes** | `COUNT(products)` / `COUNT(events)` | `25 SKUs` / `500 SKUs` / `Unlimited` | Tracked in monthly meter + Admin quota usage bars |
| **Team Seats** | `COUNT(organization_memberships WHERE status='active')` | `1 seat` / `5 seats` / `25 seats` | Seat overage or tier upgrade |
| **Website History & Version Retention** | `COUNT(website_versions)` + `activity_history_logs` retention window | `Last 5 versions (30 days)` / `40 versions (1 yr)` / `Unlimited` | Archiving older drafts frees billed storage |

---

## 2. Duplicated Website Builders & Storefronts to Consolidate (Verified in Code)

| Area | Duplicate Implementations Observed | Target Consolidation |
| :--- | :--- | :--- |
| **Storefront Renderers (3 routes)** | `app/shops/[slug]/page.tsx` (custom 75-sec + fallback), `app/store/[slug]/page.tsx` (ignores `websiteConfig`, sends `item-*`, CSS fake QR), `app/catalogue/[slug]/page.tsx` (no checkout, CSS fake QR) | Consolidate onto **one** storefront rendering engine (`/shops/[slug]` + optional `/shops/[slug]/catalogue` view + canonical `/chocoelite/website` rewrite) backed by live `business_shops` & real `<SvgQrCode>`. |
| **Website Editors (3 places)** | `StudioCustomizer` (`/studio`), `SiteBuilder` (`/sell?tab=pages`), `StallStudio`/`PlatformDesk` (`/websites`) + dead `StudioWizardModal` (`components/builder/studio-wizard.tsx`) | Retire `SiteBuilder` legacy `SitePlan` toggles & `StallStudio` into unified `/studio` (with optional compact Quick Setup modal using cleaned `StudioWizardModal`), storing one `websites` schema. |
| **?env= Staging Preview** | Duplicated inline in `app/shops/[slug]/page.tsx` and `app/events/[slug]/page.tsx` | Shared server helper `resolvePublishedOrPreviewWebsite(siteSlug, env, sessionUser)` verifying org membership before serving `dev`/`uat`. |

---

## 3. Deliverable 6 — Reusable Design Studio Architecture (Section 12)

Currently `components/banner-studio/banner-studio.tsx` (`BannerStudio`) persists saved multi-page projects (`gate_canva_projects_v1`) and drafts (`gate_canva_draft_*`) **strictly in browser `localStorage`**, and `ImageUploadPicker` saves multi-megabyte data URLs directly in app state/DB JSON.

### Target Multi-Tenant Design Studio Architecture
- **Database Tables:**
  - `brand_kits(id, organization_id, logo_asset_id, primary_color, secondary_color, accent_color, heading_font, body_font, tone_preset, updated_at)`
  - `design_projects(id, organization_id, event_id NULLABLE, website_id NULLABLE, scope ['business'|'event'], title, format_key, width_px, height_px, current_version_id, status ['draft'|'published'|'archived'], created_by_user_id, updated_at)`
  - `design_versions(id, project_id, organization_id, version_number, pages_json, thumbnail_asset_id, created_by_user_id, created_at)`
  - `design_templates(id, organization_id NULLABLE, is_platform_public BOOLEAN, category, format_key, template_json)` — platform-curated public presets (`organization_id IS NULL`) alongside org-private reusable templates!
- **Object Storage + Signed Upload Pipeline (Replaces Base64):**
  1. Client selects image / exports PNG -> requests `POST /api/media/upload-url` with `{ fileName, mimeType, sizeBytes, scope }`.
  2. Server verifies authenticated `organization_membership` + checks `(org.storage_used_bytes + sizeBytes) <= org.storage_quota_bytes` (returning `402/413` if over quota without an overage billing plan).
  3. Server issues a short-lived presigned **S3 / Cloudflare R2 PUT URL** scoped strictly to `orgs/{org_id}/{scope}/{asset_id}.{ext}`.
  4. On upload completion, `POST /api/media/confirm` verifies object existence/size (`HEAD` check), inserts `media_assets`, and atomically increments `organizations.storage_used_bytes` inside PostgreSQL!
- **Asset Isolation & Permissions:** Never expose raw S3 listing; CDN serves immutable hashed keys (`.../orgs/{org_id}/...`) for `published` public storefront/design assets, while private compliance documents (`NOCs`, `FSSAI` PDFs, unapproved drafts) remain in a private bucket served only via short-lived signed `GET` URLs after verifying `organization_memberships`.
- **Seamless Website Studio Integration:** Instead of `localStorage.getItem("gate_studio_hero_asset_v1")`, pushing a Design Studio graphic creates a real `media_assets` row + links `asset_id` cleanly in `website_assets` / `website_sections` (`Website Studio` Assets tab reads `GET /api/media?orgId=...`).

---

## 4. Deliverable 7 — Independent Event & Vendor Participation Architecture (Section 13)

### 4.1 Ownership Separation Principle (`Org A` Event vs `Orgs B, C, D` Vendors)
When **Organization A (`Amanora Events`)** organizes a flea/expo and **Organization B (`ChocoElite Food Stall`)**, **Organization C (`Thread & Loom`)**, etc. participate:
- **Event Organizer (`Org A`) Owns:** `events`, `event_halls`, `event_layout_items`, `event_passes`, `event_promo_codes`, `event_bookings`, `ticket_checkins`, `event_expenses`, `event_staff`, `event_guests`, `event_sponsors`, `event_risks`, `event_schedule`, and the Event Website (`/events/<slug>`).
- **Vendor Business (`Org B`) Retains:** Its `organizations` record, `business_shops` storefront (`gate.com/shops/chocoelite`), `products`, `inventory`, `customer_profiles`, `orders`, `design_projects`, and independent financial reports. **Participation NEVER grants Org A admin/write access to Org B's storefront, pricing, stock, or unrelated orders.**

### 4.2 Participation, Allocation & Multi-Event Relational Model

```
ORGANIZATIONS (Vendor Org B) ──1:N──> EVENT_VENDOR_PARTICIPATIONS <──N:1── EVENTS (Organizer Org A)
                                              │          │
                        ┌─────────────────────┘          └─────────────────────┐
                        ▼                                                        ▼
          EVENT_STALL_ALLOCATIONS                                   EVENT_FEATURED_PRODUCTS
   (layout_item_id, hold_expires_at, held_by_user,              (product_id, event_special_price_paise,
    scheme, fascia, power_load, fee_paise, paid_paise,           stall_qty_allocated)
    gate_fee_paise, status, crew_passes_json)
```

- **Lifecycle States on `event_vendor_participations`:** `invited` -> `applied` -> `under_review` -> `approved` / `waitlisted` / `rejected` -> `confirmed` -> `checked_in` / `no_show` / `completed` (plus `organizer_blocked_vendors(organizer_org_id, vendor_org_id)` replacing string-based `blocked` businessName maps!).
- **Multi-Event Vendor Capability:** Because `event_vendor_participations` is keyed by `(event_id, vendor_org_id)`, `ChocoElite` can participate in **5 different events across 5 different organizers simultaneously**, manage all upcoming stall bookings/crew badges/balances inside its own Vendor Login (`/bookings` / `/sell`), and reuse the same core `products` catalog via `event_featured_products` without duplicating SKUs.
- **Unifying Split Stall Records (`db.bookings` vs `db.layoutItems`):** Merge both into `event_vendor_participations` + `event_stall_allocations` linked to `layout_item_id` (unique partial index `WHERE status IN ('reserved', 'booked')` guaranteeing two vendors can NEVER double-book or race on the same booth slot!). Ensure each recurring date (`weekly_4`, `weekly_8`) instantiates its own distinct `event_id` and `event_halls` copy so Week 1 stalls never collide with Week 2+.

### 4.3 Marketplace & Central Customer Identity Architecture (Section 14)
- **Marketplace (`/marketplace` & `/`):** Acts purely as a **read-only discovery & routing index** querying `products JOIN business_shops JOIN organizations WHERE org.status = 'active' AND product.marketplace_visible = true`. When a customer adds items from 3 stalls to cart, checkout splits cleanly into **one `shop_orders` row per `seller_org_id`** (never commingling two businesses' line items inside one order or settlement).
- **Central Customer Account:** Customers log in once (`users`). All their storefront `shop_orders`, event `event_bookings` (passes & QR tickets), `reviews`, and `tickets` link by `buyer_user_id` (`REFERENCES users(id)`), giving customers one unified `/orders` & `/passes` history across every stall and event on Gate.

---

## 5. Financial, Settlement, Tax & Reporting Architecture (Section 15)

### 5.1 Separating Financial Authority
1. **Immutable Financial Ledger (`payment_transactions`, `refunds`, `platform_commissions`, `settlements`, `tax_records`):**
   - **Never derive financial totals dynamically from mutable cart objects or mixed rupee/paise fields.** Standardize **every** financial column in PostgreSQL as integer **`amount_paise BIGINT`** (`1 INR = 100 paise`) to eliminate floating-point rounding drift!
   - Currently `ShopOrder` / `Product` / `Invoice` use **rupees** (`price: 450`) while `EventPlanner` (`Pass`, `LayoutItem`, `BookingOrder`, `PaymentRecord`, `Razorpay`) uses **paise** (`price: 49900`). Normalize all server storage to `_paise` with display formatters converting to INR at UI boundaries.
2. **Payment Integrity & Webhook Idempotency:**
   - Look up `expected_amount_paise` from DB when creating `/api/payments/razorpay/order` and store a server-side `payment_intents(id, organization_id, entity_type, entity_id, amount_paise, razorpay_order_id, status)`.
   - On `/api/payments/razorpay/verify` and `/api/payments/razorpay/webhook`, verify HMAC-SHA256 **AND assert `paid_amount_paise === payment_intent.amount_paise`** inside a serializable/locked SQL transaction alongside `razorpay_webhook_events` deduplication before marking any stall/ticket/order `paid`.
3. **Revenue Sharing & Commissions:**
   - For **Stall Bookings**: `total_paise = stall_fee_paise + gate_platform_fee_paise (8% via lib/money.ts:quote)`, recording `platform_commissions` (8% -> Gate) and `settlements` (`stall_fee_paise` -> `organizer_org_id`).
   - For **SaaS Storage & Plan Billing**: `usage_meters_monthly` computes subscription base + storage/usage overage into `platform_invoices` billed cleanly to `organization_id`.
4. **Unified Reporting & Full Business History (Tenant Logins + Admin):**
   - **Fix Split Revenue Math:** Define canonical SQL/server report views so `/sell`, `/finance`, and `/reports` match 100%:
     `Net Sales = SUM(shop_orders WHERE status = 'delivered' AND return_status != 'refunded') + SUM(pos_invoices WHERE status = 'paid')` (deduplicating POS counter-sales vs `counter_sales` manual entries cleanly via `invoice_id` FK).
   - **Stall Owner Reports & History:** Inside Seller login (`/finance` & `/reports`), query scoped strictly by `organization_id`: Revenue/P&L by channel (Online vs POS vs Flea Event), GSTR-1/3B tax summaries, SKU margin/inventory movement history, customer LTV (`org_customer_profiles`), coupon redemption ROI, and immutable `activity_history_logs`.
   - **Event Organizer Reports & History:** Inside Organizer login (`/events/[slug]/admin` & `/host/[slug]?tab=reports`), query scoped by `organizer_org_id` + `event_id`: Stall occupancy %, revenue collected vs due, ticket conversion & turnstile hourly throughput, expense P&L break-even, SAC 998596 GST ledger, and full attendee/vendor check-in audit history.
