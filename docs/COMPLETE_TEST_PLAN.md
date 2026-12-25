# Gate — Complete Application Test Plan

**Version:** 1.0  
**Scope:** End-to-End Verification across UI, APIs, Multi-Tenancy, Payments, Storage Quotas, and PostgreSQL RLS  
**Companion Checklist:** [MANUAL_TEST_PLAN.md](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/docs/MANUAL_TEST_PLAN.md)

---

## 1. Test Strategy & Environments
| Layer | Tool / Runner | Command / Location |
|---|---|---|
| **Static Type Safety** | TypeScript 5 | `node node_modules/typescript/bin/tsc --noEmit` (`TSC_EXIT:0`) |
| **Unit & Multi-Tenant Logic** | Node `--test` via `tsx` | `npx tsx --test lib/event-planner/calculations.test.ts lib/builder/versioning.test.ts lib/multi-tenant.test.ts` |
| **PostgreSQL RLS & Migrations** | Drizzle + `pg` | `npx tsx scripts/pg-setup-and-test.ts` (`POSTGRES_RLS_VERIFIED:OK`) |
| **Manual & Exploratory QA** | Browser (`localhost:3000`) | [docs/MANUAL_TEST_PLAN.md](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/docs/MANUAL_TEST_PLAN.md) |

---

## 2. Automated Test Coverage Matrix

### 2.1 Event Planner & Financial Calculations (`lib/event-planner/calculations.test.ts`)
- Venue capacity & gate entry throughput (`calculateComfortableCapacity`, `calculateEntryTimeMinutes`).
- Promo code discounts (`percent` / `flat` with pass restrictions).
- 2D CAD overlap detection (`doItemsOverlap`), section slicing, and elevation metrics.
- P&L, GST 30/70 balance invoices, blueprint reuse, and Razorpay HMAC signature verification.

### 2.2 Website Versioning & Responsive Isolation (`lib/builder/versioning.test.ts`)
- `dev` / `uat` / `prod` environment isolation until promoted.
- Responsive tablet/mobile style overrides isolated unless synced.

### 2.3 Multi-Tenancy, RBAC, Quotas & Security (`lib/multi-tenant.test.ts`)
- Reserved system slug rejection (`admin`, `api`, `workspace`, `shops`).
- `H-8` `/api/boot` public redaction (`expenses`, `counterSales`, `payoutConfig`, `costPrice` stripped).
- `createOrganization` (`/{orgSlug}/website`) + active session switching.
- Staff invite + RBAC enforcement (`cashier` allowed POS `createInvoice`, denied `addProduct`).
- Unbounded `activityHistory` (`> 200` entries).
- Storage quota overage calculation & admin `updateOrgPlan` quota upgrades.
- `saveDesignProject` persistence to organization workspace.

---

## 3. API & Security Test Matrix

| Endpoint | Test Case | Expected Result |
|---|---|---|
| `GET /api/boot` | Unauthenticated request | `200`, `shops[].expenses` & `products[].costPrice` absent. |
| `POST /api/auth` | Wrong origin header | `403 Forbidden origin`. |
| `POST /api/auth` | > 25 requests/min | `429 Too many authentication attempts`. |
| `GET /api/v1/orgs/:slug/media` | Unauthenticated | `401 Authentication required`. |
| `POST /api/v1/orgs/:slug/media` | File `> 5 MB` or quota exceeded | `413 Payload Too Large` / `STORAGE_QUOTA_EXCEEDED`. |
| `POST /api/payments/razorpay/order` | Client tampers `amountPaise` | Server recomputes authoritative DB amount & creates `PaymentIntent`. |
| `POST /api/event-planner` (`updateStallBooking`) | Non-manager `paid > oldPaid` without `paymentIntentId` | Rejected (`Payment verification required`). |
| `POST /api/domains` | Default (`ENABLE_CUSTOM_DOMAIN_PROXY !== "true"`) | `410 Gone` (shared-origin `/{orgSlug}/website` enforced). |

---

## 4. Functional Manual Test Modules
Execute all 7 modules in [docs/MANUAL_TEST_PLAN.md](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/docs/MANUAL_TEST_PLAN.md):
1. **Module 1:** Auth, `?next=` return-path, role redirects, `/account`.
2. **Module 2:** Multi-tenant org creation, reserved slugs, staff invites, RBAC.
3. **Module 3:** `/{orgSlug}/website` vs `/{orgSlug}/store`, live product/image sync, staging preview auth, Design Studio sync.
4. **Module 4:** Media Vault uploads, quota freeing, `/admin/metering`.
5. **Module 5:** Marketplace Flea Pickup checkout, `/orders` filters, `/receipts` spend history & QR lookup.
6. **Module 6:** Recurring event plan splits, 2D CAD stall booking, ticket QR check-in.
7. **Module 7:** Mobile sidebar `z-index` & public `/api/boot` redaction.

---

## 5. Production Release Sign-Off Criteria
- [ ] `node node_modules/typescript/bin/tsc --noEmit` exits `0`.
- [ ] `npx tsx --test lib/event-planner/calculations.test.ts lib/builder/versioning.test.ts lib/multi-tenant.test.ts` passes `100%` (`0` failures).
- [ ] `npx tsx scripts/pg-setup-and-test.ts` outputs `POSTGRES_RLS_VERIFIED:OK` against target PostgreSQL.
- [ ] `npm run build` completes without errors with `NEXT_PUBLIC_ENABLE_DEMO=false`.
- [ ] All P0/P1 items in [MANUAL_TEST_PLAN.md](file:///c:/Users/ParmeshwarSuryawansh/M/Gate/docs/MANUAL_TEST_PLAN.md) marked `[x]`.
