# Gate — 100% Manual QA Test Plan & Checklist

**Environment:** `http://localhost:3000` (`npm run dev`)  
**Demo Accounts (Password: `gate123`):**
- **Shopper:** `riya@gate.test`
- **Stall Owner:** `kaju@gate.test` (`kaju-katli-co`)
- **Event Host:** `amanora@gate.test`
- **Platform Admin:** `admin@gate.test`

---

## Module 1: Authentication, Redirects & Account Hub
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-1.1** | Customer Signup | Go to `/signup?role=customer`, fill name, email, 10-digit phone, password (`>= 6` chars), submit. | Account created, redirected to `/`, `ProfileMenu` shows user name. | `[ ]` |
| **M-1.2** | `?next=` Return-Path on Checkout | Log out. Open `/kaju-katli-co/store`, add an item, open Bag, click **Log in to place order**. Log in as `riya@gate.test`. | Returns directly to `/kaju-katli-co/store` (not `/`). | `[ ]` |
| **M-1.3** | Role Redirect Override | On `/receipts/ord_seed_riya`, log out, then log in as `kaju@gate.test`. | Redirects to `/workspace/kaju-katli-co` (does not stay on customer receipt). | `[ ]` |
| **M-1.4** | `/account` Profile & Settings | Open `/account`, update delivery address & notification toggles, click **Save Profile**. Refresh page. | Changes persist after reload; org cards & links render cleanly. | `[ ]` |

---

## Module 2: Multi-Tenant Organizations, Team & RBAC
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-2.1** | Create New Organization | In `/workspace/kaju-katli-co`, click **+ New Org**, enter Name `ChocoElite`, Slug `chocoelite`, Type `Business`, submit. | Workspace switches to `/workspace/chocoelite`; `/chocoelite/website` & `/chocoelite/store` load HTTP 200. | `[ ]` |
| **M-2.2** | Reserved Slug Protection | Try creating an org with slug `admin`, `api`, `workspace`, or `shops`. | Rejected with reserved route error message. | `[ ]` |
| **M-2.3** | Invite Staff & Accept | On `/workspace/kaju-katli-co/team`, invite `riya@gate.test` as `cashier`. Log in as `riya@gate.test` and open `/account`. | `riya@gate.test` sees/accepts membership (`cashier`). | `[ ]` |
| **M-2.4** | RBAC Permission Enforcement | As `cashier`, try adding a product in `/sell/products` vs creating a POS receipt in `/sell/pos`. | Product creation is denied (`Permission denied`); POS invoice succeeds. | `[ ]` |
| **M-2.5** | Organization Switcher | Switch organizations using the top-right dropdown in `/workspace/[orgSlug]`. | Active workspace, reports, history, and live site URL update immediately. | `[ ]` |

---

## Module 3: Path-Based Websites, Digital Stores & Studio Sync
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-3.1** | Business Website vs Digital Store | Open `/kaju-katli-co/website`, click **Shop Digital Store**. On `/kaju-katli-co/store`, click **← Business Website**. | Both routes load cleanly, cross-link bidirectionally, and show `Kaju Katli Co` real products. | `[ ]` |
| **M-3.2** | Live Product & Image Sync | Log in as `kaju@gate.test`, add/edit a product with a custom image in `/sell/products`. Check `/marketplace`, `/kaju-katli-co/store`, and `/kaju-katli-co/website`. | Same product name, price, and uploaded image appear across all 3 pages. | `[ ]` |
| **M-3.3** | Staging Preview Auth (`?env=dev`) | Log out and open `/kaju-katli-co/website?env=dev`. Then log in as `kaju@gate.test` and reload. | Public visitors see `prod` only; logged-in org owner/admin sees `dev` staging. | `[ ]` |
| **M-3.4** | Design Studio Cloud Sync | Open `/studio`, edit a banner, click **Save**. Open `/workspace/kaju-katli-co/websites`. | Saved design project appears under **Saved Design Studio Projects**. | `[ ]` |

---

## Module 4: Media Vault, Storage Quotas & Admin Metering
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-4.1** | Media Upload & Quota | On `/workspace/kaju-katli-co/websites`, upload a PNG/JPG image (`< 5 MB`). | File uploads to `/uploads/orgs/...`, appears in Media Vault, and increments storage bar. | `[ ]` |
| **M-4.2** | Delete Media & Free Quota | Click **Delete & Free Quota** on the uploaded image. | Asset is removed and `storageUsedBytes` decreases. | `[ ]` |
| **M-4.3** | Admin Storage Metering | Log in as `admin@gate.test`, open `/admin/metering` (or `/admin?tab=metering`). Change an org's plan tier and toggle Suspend/Active. | Storage used/quota, overages, and monthly bill update; suspended orgs show Workspace Paused on `/{orgSlug}/website`. | `[ ]` |

---

## Module 5: Marketplace, Orders & Digital E-Receipts
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-5.1** | Marketplace Flea Pickup Order | Log in as `riya@gate.test`, go to `/marketplace`, add an item, select **Pick up at Flea (Free)**, and place order. | Modal shows real `ord-...` ID with **View Receipt & QR** and **All Orders** buttons. | `[ ]` |
| **M-5.2** | `/orders` Filters & Cards | Open `/orders`. Test search, **Status** pills (`Placed`, `Delivered`), and **Fulfillment** filter (`Flea Pickup`, `Doorstep Delivery`). | Standard order cards filter accurately; clicking Order ID copies it. | `[ ]` |
| **M-5.3** | `/receipts` Spend History & Lookup | Open `/receipts`. Check Spend KPIs, filter tabs (`All`, `Online & Flea`, `POS Counter`), and paste the `ord-...` ID in **Find Receipt**. | Spend history lists all orders/invoices; lookup opens `/receipts/[id]` with QR code. | `[ ]` |

---

## Module 6: Event Organizer, 2D CAD, Stalls & Payments
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-6.1** | Recurring Event Plan Split | Log in as `amanora@gate.test`, go to `/host/new`, select **Weekly (4 Editions)**, and publish. | 4 separate event editions are created with independent stall/ticket ledgers. | `[ ]` |
| **M-6.2** | Stall Booking & PaymentIntent | Open `/events/[slug]/stalls`, select an available stall, complete Razorpay sandbox checkout. | PaymentIntent is created & verified on server; stall switches to `booked`. | `[ ]` |
| **M-6.3** | Ticket Booking & QR Check-in | Open `/events/[slug]/tickets`, book a pass (`T-XXXX`), then check it in via `/events/[slug]/scan`. | Ticket issues cleanly and check-in increments `checkedInCount`. | `[ ]` |

---

## Module 7: Mobile Responsive & Security Smoke Checks
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-7.1** | Mobile Sidebar Z-Index | Resize browser to mobile (`375px`), open `/website-studio`, tap hamburger menu. | Sidebar drawer & backdrop sit cleanly above Website Studio's sticky header. | `[ ]` |
| **M-7.2** | Public `/api/boot` Redaction | Log out and open `/api/boot` in browser. | `shops[].expenses`, `counterSales`, `payoutConfig`, and `products[].costPrice` are absent. | `[ ]` |

---

## Module 8: Seller POS, Inventory, CRM & Finance (`/sell/*`)
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-8.1** | Offline POS Receipt & Stock Deduction | Log in as `kaju@gate.test`, open `/sell/pos`, add a product, select payment mode (`Cash` / `UPI`), generate receipt. | `INV-YYYY-XXXX` receipt is created, counter sale is logged, and product stock decrements. | `[ ]` |
| **M-8.2** | Inventory Stock Adjustment | Open `/sell/inventory`, adjust stock (`+10 received` or `-2 waste`) with a reason. | Product stock updates and a `stockMovements` entry is recorded. | `[ ]` |
| **M-8.3** | CRM Leads Pipeline | Open `/sell/crm`, create a new lead, and move its stage (`new` → `contacted` → `converted`). | Lead persists and updates stage cleanly. | `[ ]` |
| **M-8.4** | Payout UPI & GSTIN Config | Open `/sell/finance`, update Legal Name, UPI VPA, Bank Account, IFSC, and GSTIN, and save. | Saved to shop/user `payoutConfig` and reflected in `/workspace/[orgSlug]/reports`. | `[ ]` |

---

## Module 9: Design Studio, Support & Admin Governance (`/studio`, `/support`, `/admin`)
| ID | Scenario | Steps | Expected Result | Status |
|---|---|---|---|---|
| **M-9.1** | BannerStudio Shapes, Masks & Export | Open `/studio`, add a `wave` or `splatter` shape and an image with `circle` / `arch` `imageMask`, then export PNG/SVG. | Canvas renders clipping masks cleanly and downloads valid PNG/SVG. | `[ ]` |
| **M-9.2** | Support Tickets Lifecycle | Log in as `riya@gate.test`, open `/support`, create a ticket. Log in as `kaju@gate.test` or `admin@gate.test`, reply & resolve. | Ticket status moves `open` → `in_progress` → `resolved` with replies persisted. | `[ ]` |
| **M-9.3** | Admin Taxonomy & Account Pause | Log in as `admin@gate.test`, open `/admin`, add/update a marketplace category, and pause/reactivate a user account. | Category updates across marketplace; paused user is blocked from logging in until reactivated. | `[ ]` |

---

## QA Execution & Defect Sign-Off Log

### Execution Summary
| Field | Value |
|---|---|
| **Tester Name** | |
| **Test Date** | |
| **Environment / Branch** | `http://localhost:3000` |
| **Total Cases / Passed / Failed** | `29 / ___ / ___` |
| **Release Decision** | `[ ] Approved` · `[ ] Blocked` |

### Defect / Issue Tracker
| Defect ID | Test ID (e.g. M-5.1) | Severity (`P0`/`P1`/`P2`) | Description & Steps to Reproduce | Status |
|---|---|---|---|---|
| `BUG-01` | | | | `[ ] Open` |
| `BUG-02` | | | | `[ ] Open` |
| `BUG-03` | | | | `[ ] Open` |
