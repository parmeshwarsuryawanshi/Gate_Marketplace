# Gate Platform Security Audit (Deliverable 8 / Section 16)

> **Scope:** Source-verified inspection of Authentication, Authorization, Tenant Isolation, Payments, Storage/Uploads, Secrets, XSS/CSRF/Rate-Limiting, PII Exposure, and History/Audit Integrity across `app/`, `components/`, `lib/`, `proxy.ts`, and `db/`.
> **Note:** Batch 2 closed several immediate API gaps (`event-planner` synthetic host fallback, `/api/domains` ownership check, `/api/act` cross-shop & arrival ownership checks, Razorpay verify/webhook secret enforcement, and `/api/receipts/[id]` PII masking). Remaining structural and production-security findings below are verified against the current codebase.

---

## Severity Summary

| Severity | Count | Primary Categories |
| :--- | :---: | :--- |
| **CRITICAL** | **5** | Missing Multi-Tenant Membership/RLS Boundary, Unauthenticated Public Stall Booking Financial Mutation (`updateStallBooking`), Dead Employee Auth & Unchecked RBAC, Unverified Payment Amount vs DB Order on Razorpay Order/Webhook, Unbounded Base64 Upload Payload DoS |
| **HIGH** | **8** | Client-Side Route Auth Absence on Admin/SaaS Pages, Missing CSRF Origin/Token Validation, Missing Auth Rate Limiting / Brute-Force Protection, Missing Session Cookie `Secure` Flag & `active` Expiry Sweeps, Guest `createTicketBooking` Stock Exhaustion/Spam Risk, Unlinked `guest-<phone>` Order IDOR/Spoofing Edge Cases, Missing Email/Phone Verification & Account Recovery, Truncated 200-Entry Security Audit Log |
| **MEDIUM** | **6** | Stored XSS / SSRF Vector via Arbitrary `externalWebsiteUrl` `<iframe sandbox="allow-scripts allow-same-origin">` & Unsanitized URLs, Unverified Razorpay `refund` API / Missing Idempotency Keys on `order` Creation, Global `GET /api/boot` Multi-Tenant Data Over-Exposure, Inline `<svg>` / Browser `alert()` Patterns & Print Data Exposure, Environment Validation & SSL Flag `{ rejectUnauthorized: false }` in Postgres Adapter |
| **LOW / INFO** | **3** | Simulated 5×5 QR in Legacy Store/Catalogue Pages, Inconsistent Password Complexity Rules (`min 6`), Console/Telemetry Logging & No Security Headers (`CSP`, `HSTS`, `X-Frame-Options`) |

---

## 1. CRITICAL Findings

### C-1: Absence of Organization Membership Layer & PostgreSQL RLS
- **Category:** Tenant Isolation / Data Architecture
- **Affected Files:** [lib/server/db.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/db.ts#L53-L97), [lib/server/postgres-adapter.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/postgres-adapter.ts#L38-L115), [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L147-L153), [lib/server/project.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/project.ts#L5-L100)
- **Evidence:** All records sit inside one global JSON snapshot (`data/gate.json` / `gate_app_state.state_json`). Isolation depends solely on JS array `.filter()` checks matching `shop.ownerId === user.id` or `hostOwns()`. There is no `organization_id` column, no `organization_memberships` verification, and zero database-level Row-Level Security.
- **Impact:** Any missed `.filter()` in a future handler or raw SQL report exposes every business's orders, customer phones, GSTINs, and financials cross-tenant; globally locked JSON writes degrade under concurrent load.
- **Recommended Fix:** Migrate to normalized PostgreSQL tables with mandatory `organization_id UUID NOT NULL`, validate `organization_memberships` on every request, and enforce PostgreSQL RLS policies keyed off `SET LOCAL app.current_org_id`.

### C-2: Public `updateStallBooking` & `holdStall` Unauthenticated Stall/Balance Mutation Risk
- **Category:** Authorization / Payment Integrity
- **Affected Files:** [app/api/event-planner/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/event-planner/route.ts#L229-L265), [lib/server/event-planner-act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/event-planner-act.ts#L455-L530)
- **Evidence:** To allow `/events/[slug]/stalls` public checkout, `PUBLIC_SELF_SERVE_ACTIONS` currently permits unauthenticated callers to invoke `holdStall`, `releaseStallHold`, and `updateStallBooking` (including passing `input.paid` up to `item.price` for balance settlement!). Neither `route.ts` nor `updateStallBooking` verifies with Razorpay on the server that `input.paid` corresponds to a captured `payment_id`!
- **Impact:** An unauthenticated attacker can call `POST /api/event-planner` `{ action: "updateStallBooking", planId, itemId, input: { status: "booked", paid: 500000, vendorName: "Fake", vendorPhone: "9999999999" } }` to lock every stall on an event and forge `paid = full fee` without paying ₹1! Likewise `holdStall` can be scripted to lock all available stalls (`DoS`).
- **Recommended Fix:** Require authenticated merchant/user login for exhibitor stall booking + settlement; **never accept client-supplied `paid` amounts**. Only mark a stall `"booked"` / increment `paid_paise` inside a verified Razorpay checkout-verify transaction (checking captured `amount_paise` from Razorpay API) or authenticated host manual cash confirmation.

### C-3: Dead Employee Authentication & Unenforced Staff RBAC (`db.staff`)
- **Category:** Authorization / Access Control
- **Affected Files:** [app/team/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/team/page.tsx), [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L116-L122,L1200-L1245)
- **Evidence:** `addStaff` pushes employee entries into `db.staff` with 5 boolean permissions (`canOperatePOS`, `canManageOrders`, `canManageProducts`, `canEditDesign`, `canViewFinances`). However, `userForToken` only queries `db.users`, and `perform()` never checks `db.staff`.
- **Impact:** Invited employees cannot log into their own accounts; to let staff work at a POS or booth, owners must share master owner credentials (`user.email`/`password`), violating accountability and preventing granular revocation/audit attribution.
- **Recommended Fix:** Replace `db.staff` with `organization_invitations` + `organization_memberships` tied to real `users` rows, and enforce permission assertions (e.g. `requirePermission(membership, 'pos:operate')`) inside every API action.

### C-4: Razorpay Payment Amount & Order Tampering Risk (No Server Payment Intent Binding)
- **Category:** Payments / Financial Integrity
- **Affected Files:** [app/api/payments/razorpay/order/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/payments/razorpay/order/route.ts#L5-L39), [app/api/payments/razorpay/verify/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/payments/razorpay/verify/route.ts), [app/api/payments/razorpay/webhook/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/payments/razorpay/webhook/route.ts#L54-L105)
- **Evidence:** `POST /api/payments/razorpay/order` accepts arbitrary `body.amountPaise` directly from the client without reading the stall price or ticket price from the database, nor does it persist a `payment_intents` record binding `(razorpay_order_id -> entity_id, expected_amount_paise)`. Notice also `webhook/route.ts` reads `notes.planId` / `notes.itemId` without verifying whether a valid user-owned intent initiated it, and `createTicketBooking` trusts `input.amountPaid` from the client on `/events/[slug]/tickets`!
- **Impact:** A malicious user can create a ₹1 (`100` paise) Razorpay order or tamper with client state and attach a valid ₹1 signature or forged `amountPaid` to book a ₹5,000 stall or ₹1,199 pass.
- **Recommended Fix:** Compute `amount_paise` **strictly server-side** from `event_layout_items` / `event_passes` + `event_promo_codes`, persist `payment_intents(razorpay_order_id, organization_id, target_type, target_id, expected_amount_paise, status)`, and verify `captured_amount_paise === expected_amount_paise` inside `/verify` and `/webhook` before updating bookings.

### C-5: Unbounded Base64 Media Uploads Embedded in Global Database JSON
- **Category:** Availability (DoS) / Storage Security
- **Affected Files:** [components/builder/image-upload-picker.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/components/builder/image-upload-picker.tsx#L84-L101), [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L291-L331)
- **Evidence:** `ImageUploadPicker` accepts up to 10MB image files (including SVG!) encoded as `~13.3MB` base64 data URLs and persists them inside `WebsiteConfig` via `POST /api/act` (`saveWebsiteConfig`). `/api/act` has no payload-size cap, no MIME magic-byte verification, no SVG sanitization (script tags inside `image/svg+xml`!), and no per-tenant byte quota.
- **Impact:** A few large uploads inflate `data/gate.json` / `gate_app_state` and `GET /api/boot` payloads for all users, risking OOM crashes; uploading raw SVG data URLs opens stored-XSS avenues if rendered directly.
- **Recommended Fix:** Move binary uploads to presigned S3/R2 object storage (`media_assets` table), enforce magic-byte MIME validation (strip/rasterize untrusted SVGs or serve on isolated media origin with `Content-Security-Policy: sandbox`), and atomically enforce `organizations.storage_quota_bytes`.

---

## 2. HIGH Findings

### H-1: Client-Side SaaS & Admin Routes Lack Authentication / Role Guards
- **Affected Files:** [app/admin/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/admin/page.tsx), [app/products/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/products/page.tsx), [app/inventory/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/inventory/page.tsx), [app/pos/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/pos/page.tsx), [app/finance/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/finance/page.tsx), [app/team/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/team/page.tsx), [app/crm/customers/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/crm/customers/page.tsx), [app/crm/leads/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/crm/leads/page.tsx), [app/marketing/social/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/marketing/social/page.tsx), [app/bookings/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/bookings/page.tsx)
- **Evidence:** Direct scan verified zero `state.account?.role` / `!state.account` gate checks in these pages. For example, unauthenticated visitors opening `/admin` see the hardcoded `allPeople` fallback list (`app/admin/page.tsx:78-87`) including seed user names/emails/phones.
- **Impact:** Confusing UX and exposes static SaaS shells/fallback names to unauthorized visitors (though server API mutations already reject unauthorized calls).
- **Recommended Fix:** Gate `/admin`, Seller, and Host consoles centrally in Next.js middleware (`proxy.ts`) + React Server Components / layout guards checking session role & active org membership, and remove hardcoded `allPeople` PII fallbacks from client bundles.

### H-2: Missing CSRF Protection & Loose Session Cookie Attributes
- **Affected Files:** [lib/server/session.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/session.ts#L12-L20), [app/api/act/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/act/route.ts)
- **Evidence:** `writeSessionToken` sets `{ httpOnly: true, sameSite: "lax", path: "/", maxAge: 30d }` — missing `secure: process.env.NODE_ENV === "production"`. Mutation endpoints (`/api/act`, `/api/auth`, `/api/event-planner`, `/api/domains`) do not verify `Origin`/`Referer` headers or double-submit CSRF tokens.
- **Impact:** On HTTP or permissive subdomain scenarios, `SameSite=Lax` can still be vulnerable to certain top-level navigation/cross-subdomain attacks or cookie leakage over non-HTTPS transport.
- **Recommended Fix:** Set `secure: process.env.NODE_ENV === "production"` (`sameSite: "strict"` or `"lax"` + explicit `Origin` header allowlist verification on all state-changing `POST`/`PUT`/`PATCH`/`DELETE` handlers).

### H-3: Zero Rate Limiting / Brute-Force / Pass-Inventory Exhaustion Controls
- **Affected Files:** [app/api/auth/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/auth/route.ts), [app/api/event-planner/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/event-planner/route.ts), [app/api/payments/razorpay/order/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/payments/razorpay/order/route.ts)
- **Evidence:** No IP/account rate limiter (`Upstash Redis`, edge limiter, or sliding window) exists anywhere in `app/api/` or `proxy.ts`. Furthermore, `createTicketBooking` allows unauthenticated visitors to book unlimited free passes (`price === 0`), draining `pass.quantity` cleanly (`lib/server/event-planner-act.ts:725-732`).
- **Impact:** Password brute-forcing on `/api/auth`, automated bot exhaustion of free event tickets (`createTicketBooking`) and 8-minute stall holds (`holdStall`), and Razorpay order creation flooding.
- **Recommended Fix:** Add Redis-backed sliding-window rate limiting per IP & email on `/api/auth`, per IP/phone on public `createTicketBooking` (plus optional Turnstile/OTP challenge for free passes), and require verified login for stall holds.

### H-4: Guest / Unlinked `placeOrder` & `createTicketBooking` Bypass Customer Linkage
- **Affected Files:** [lib/orders.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/orders.ts#L101), [lib/server/event-planner-act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/event-planner-act.ts#L697-L802)
- **Evidence:** Public event pass booking runs with `PUBLIC_GUEST_CONTEXT` (`id: "public_visitor"`) and stores only raw `buyerName`/`phone`/`buyerEmail` without linking `buyer_user_id`. Meanwhile, `submitOrder` allows `customerId = state.actorId || guest-<phone>`.
- **Impact:** Logged-in customers who book passes on `/events/[slug]` cannot reliably see them in `/orders` or prove ownership on `/api/receipts/[id]` if their session phone wasn't synced.
- **Recommended Fix:** Persist `buyer_user_id` (`REFERENCES users(id)`) whenever `currentUser()` exists on `createTicketBooking` and `shop_orders`, and consider lightweight OTP/session linking for guest-to-account pass claims.

### H-5: Missing Email Verification, Password Reset / Account Recovery & Token Rotation
- **Affected Files:** [app/login/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/login/page.tsx#L104), [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L54-L106)
- **Evidence:** `signup` accepts any email/phone string immediately (`!email.includes("@")`) without sending verification codes/links; `login/page.tsx` `Forgot password?` button only displays a static demo password notice (`gate123`!). Sessions never rotate tokens on privilege/password change, and `db.sessions` retains expired rows indefinitely.
- **Impact:** Account takeover via typo/unverified email pre-squatting, no production password reset flow, and stale session accumulation.
- **Recommended Fix:** Add hashed single-use email verification & password-reset tokens (`user_tokens` table with 15-min TTL), invalidate all sessions upon password reset, and prune expired sessions cleanly.

### H-6: Demo Credentials Seeded in Plain Application Code (`gate123`) & Admin Demo Bypass Hints
- **Affected Files:** [lib/server/db.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/db.ts#L137), [app/login/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/login/page.tsx#L40-L45), [app/studio/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/studio/page.tsx)
- **Evidence:** `db.ts:137` seeds `admin@gate.test`, `kaju@gate.test`, `amanora@gate.test`, and `riya@gate.test` with password `"gate123"`, and `login/page.tsx` renders 1-click demo login buttons unconditionally (not gated behind `NODE_ENV !== 'production'`).
- **Impact:** If deployed to production without stripping/disabling seed demo accounts, anyone can log into `admin@gate.test` in 1 click!
- **Recommended Fix:** Guard all demo login UI & default seed passwords behind explicit `ENABLE_DEMO_SEED=true` / `NODE_ENV !== 'production'` checks; enforce fail-closed startup in production if seed credentials exist.

### H-7: Truncated Audit Trail (`slice(0, 200)`) Violates Financial & Compliance History Requirements
- **Affected Files:** [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L155-L166), [app/admin/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/admin/page.tsx)
- **Evidence:** `note()` in `lib/server/act.ts:165` executes `db.audit = db.audit.slice(0, 200)` and stores no `organization_id`, no IP/user-agent, and no before/after diff snapshots. `event-planner-act.ts` writes zero entries to `db.audit`.
- **Impact:** After 200 platform actions, older admin, order, stock, website-publish, and payout history is permanently destroyed. Tenants have no historical log in their own login.
- **Recommended Fix:** Create an append-only `activity_history_logs` PostgreSQL table scoped by `organization_id` (plus platform admin view) retaining immutable before/after JSONB diffs cleanly.

### H-8: Public `GET /api/boot` Over-Fetches Entire Platform Directory to All Clients
- **Affected Files:** [app/api/boot/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/boot/route.ts), [lib/server/project.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/project.ts#L60-L95)
- **Evidence:** `project(db, user)` returns **all** `db.shops` (including `expenses`, `counterSales`, `payoutConfig`, `coupons`, giant `websiteConfig` JSON), **all** `db.products`, **all** `db.bookings` (only deleting `.fssai`), **all** `db.customEvents`, and **all** `db.places` to every anonymous visitor on initial page load!
- **Impact:** Severe **PII & business intelligence leakage**: unauthenticated visitors downloading `/api/boot` receive private merchant expenses (`Shop.expenses`), POS counter sales (`Shop.counterSales`), bank account/IFSC/UPI payout credentials (`Shop.payoutConfig`), and wholesale `Product.costPrice`!
- **Recommended Fix (High Priority):** Split `GET /api/boot` cleanly! Public marketplace reads MUST strip sensitive business fields (`expenses`, `counterSales`, `payoutConfig`, `costPrice`, `customCategories`, draft `websiteConfig`, unpublished `bookings`), and load private tenant financials ONLY inside authenticated org-scoped endpoints!

---

## 3. MEDIUM Findings

### M-1: External Website Embed `<iframe>` Sandbox + Unvalidated URLs
- **Affected Files:** [app/shops/[slug]/page.tsx](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/shops/%5Bslug%5D/page.tsx#L414-L420), [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L238)
- **Evidence:** `<iframe src={formattedUrl} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads" />`. Allowing both `allow-scripts` and `allow-same-origin` together lets embedded content bypass iframe sandbox isolation if pointing at same-origin paths, and `externalWebsiteUrl` is not validated against `javascript:` / private RFC1918 URLs beyond prefixing `https://` in UI.
- **Fix:** Validate `http:`/`https:` protocol server-side, reject local/internal IPs, and remove `allow-same-origin` or replace external iframe mode cleanly since Gate hosts websites natively on `gate.com`.

### M-2: PostgreSQL Adapter TLS Verification Disabled (`rejectUnauthorized: false`)
- **Affected Files:** [lib/server/postgres-adapter.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/postgres-adapter.ts#L28-L31)
- **Evidence:** `ssl: useSsl ? { rejectUnauthorized: false } : false` bypasses CA certificate verification on Postgres TLS connections.
- **Fix:** Support `PGSSL_ROOT_CERT` / standard CA verification (`rejectUnauthorized: true` by default in production unless explicitly overridden for self-signed local test).

### M-3: Missing Security Response Headers (`CSP`, `X-Frame-Options`, `HSTS`, `Referrer-Policy`)
- **Affected Files:** [next.config.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/next.config.ts), [proxy.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/proxy.ts)
- **Evidence:** Neither `next.config.ts` nor `proxy.ts` configures HTTP security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`).
- **Fix:** Configure strict headers in `next.config.ts` `headers()` + `proxy.ts`.

### M-4: Duplicate `payment_records` / Unchecked Refunds / Lack of Idempotency Keys
- **Affected Files:** [app/api/payments/razorpay/order/route.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/app/api/payments/razorpay/order/route.ts), [lib/server/act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/act.ts#L718-L735)
- **Evidence:** Order creation has no `Idempotency-Key` header handling; `resolveOrderReturn({ status: "refunded" })` only updates a string flag on `ShopOrder.returnRequest` without calling Razorpay's Refund API or recording an immutable `refunds` ledger transaction.
- **Fix:** Implement transactional `refunds` records + Razorpay refund API integration for online-paid orders and bookings.

### M-5: Sensitive `passwordHash` / Financial Fields Returned in Shared Helpers (`DbUser`)
- **Affected Files:** [lib/server/db.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/db.ts#L484-L487), [lib/server/event-planner-act.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/lib/server/event-planner-act.ts#L161-L162)
- **Evidence:** While `publicUser()` strips `passwordHash`, `project()` returns `db.shops` raw (see **H-8** leaking `payoutConfig`/`expenses`/`counterSales`), and `event-planner-act.ts` mutations mutate arrays in-place without field allowlists (`Object.assign(plan, patch, ...)` at line 383 lets any key on `EventPlan` except `ownerId` be patched!).
- **Fix:** Replace `Object.assign(plan, patch)` with explicit Zod schemas picking allowlisted editable fields cleanly.

### M-6: Legacy `proxy.ts` + `/api/domains` SSRF / Self-Fetch Overhead (Deprecated under Path Routing)
- **Affected Files:** [proxy.ts](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/proxy.ts#L29-L35)
- **Evidence:** Every non-primary hostname triggers an uncached internal `fetch(/api/domains?host=...)` inside Next.js middleware on every page hit.
- **Fix:** Deprecate custom domain rewrites cleanly when migrating to path-based `gate.com/<slug>` URLs.

---

## 4. LOW & Informational Findings

- **L-1:** Legacy `app/store/[slug]/page.tsx` and `app/catalogue/[slug]/page.tsx` render a fake 5×5 CSS grid instead of `<SvgQrCode>`, misleading merchants testing printable QR standees.
- **L-2:** Password policy in `lib/server/act.ts:63` only checks `password.length < 6` without breach/complexity checks or account lockout.
- **L-3:** Native `alert()` / `confirm()` dialogs still appear in ~25 secondary UI handlers across `/products`, `/finance`, `/team`, `/host`, `/marketing/social`, and planner sub-views.
