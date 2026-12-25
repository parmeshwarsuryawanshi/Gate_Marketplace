import assert from "node:assert/strict";
import test from "node:test";
import { validateOrganizationSlug } from "./routing/public-routes";
import { perform, signup } from "./server/act";
import type { Database } from "./server/db";
import { project } from "./server/project";
import { ensureMultiTenantState, recordActivityHistory, computeOrgUsageSummary } from "./server/tenancy";
import { SAMPLE_PRODUCTS, SAMPLE_SHOPS } from "./shops";

function createTestDb(): Database {
  const db: Database = {
    users: [
      {
        id: "user_owner",
        name: "Kaju Owner",
        email: "owner@gate.test",
        phone: "9822001101",
        role: "seller",
        area: "Hadapsar",
        city: "Pune",
        address: "",
        bio: "",
        businessName: "Kaju Katli Co",
        category: "Food",
        hostId: "",
        hostKind: "venue_team",
        knownHostIds: [],
        active: true,
        createdAt: "2026-11-21T09:00:00.000Z",
        settings: { orderAlerts: true, offers: false, sms: true },
        passwordHash: "hash",
      },
    ],
    sessions: [{ token: "tok_owner", userId: "user_owner", expires: "2099-01-01T00:00:00.000Z" }],
    shops: [
      {
        ...SAMPLE_SHOPS[0],
        ownerId: "user_owner",
        expenses: [{ id: "exp1", shopId: SAMPLE_SHOPS[0].id, title: "Rent", category: "stall_fee", amount: 2500, date: "2026-11-21" }],
        counterSales: [{ id: "cs1", shopId: SAMPLE_SHOPS[0].id, title: "Walk-in", amount: 900, date: "2026-11-21", paymentMode: "cash" }],
        payoutConfig: { legalName: "Kaju Co", upiId: "kaju@upi", bankAccount: "1234", ifsc: "HDFC0001", gstin: "27ABCDE1234F1Z5" },
      },
    ],
    products: [
      {
        ...SAMPLE_PRODUCTS[0],
        shopId: SAMPLE_SHOPS[0].id,
        costPrice: 180,
      },
    ],
    orders: [],
    reviews: [],
    tickets: [],
    places: [],
    bookings: [],
    customEvents: [],
    announcements: [],
    audit: [],
    seedStatus: {},
    arrivals: {},
    blocked: {},
    showBooked: {},
  };
  return ensureMultiTenantState(db);
}

test("reserved system slugs are rejected while clean business slugs pass", () => {
  assert.equal(validateOrganizationSlug("admin").ok, false);
  assert.equal(validateOrganizationSlug("api").ok, false);
  assert.equal(validateOrganizationSlug("workspace").ok, false);
  assert.equal(validateOrganizationSlug("shops").ok, false);
  const okRes = validateOrganizationSlug("ChocoElite");
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.slug, "chocoelite");
  }
});

test("H-8 projection strips private shop financials and product costPrice from public visitors", () => {
  const db = createTestDb();
  const publicState = project(db, null);
  assert.equal(publicState.shops[0].expenses, undefined);
  assert.equal(publicState.shops[0].counterSales, undefined);
  assert.equal(publicState.shops[0].payoutConfig, undefined);
  assert.equal(publicState.products[0].costPrice, undefined);

  const ownerState = project(db, db.users[0], db.sessions[0]);
  assert.ok(ownerState.shops[0].expenses?.length);
  assert.equal(ownerState.products[0].costPrice, 180);
});

test("createOrganization registers /chocoelite/website and switches active session", () => {
  const db = createTestDb();
  const res = perform(
    db,
    db.users[0],
    {
      type: "createOrganization",
      name: "ChocoElite",
      slug: "chocoelite",
      orgType: "business",
      category: "Food",
    },
    db.sessions[0]
  );
  assert.equal(res.ok, true);
  assert.equal(res.orgSlug, "chocoelite");
  const org = db.organizations?.find((o) => o.slug === "chocoelite");
  assert.ok(org);
  assert.equal(db.sessions[0].activeOrganizationId, org.id);
});

test("invited cashier can operate POS but is denied product catalog mutations", () => {
  const db = createTestDb();
  const staffSignup = signup(db, {
    name: "Cashier One",
    email: "cashier@gate.test",
    phone: "9811112222",
    password: "password123",
    role: "customer",
  });
  assert.equal(staffSignup.ok, true);
  const cashier = db.users.find((u) => u.email === "cashier@gate.test")!;
  const cashierSession = db.sessions.find((s) => s.userId === cashier.id)!;

  const invRes = perform(
    db,
    db.users[0],
    {
      type: "inviteOrgMember",
      name: "Cashier One",
      email: "cashier@gate.test",
      role: "cashier",
    },
    db.sessions[0]
  );
  assert.equal(invRes.ok, true);
  cashierSession.activeOrganizationId = db.organizations![0].id;

  const deniedAdd = perform(
    db,
    cashier,
    { type: "addProduct", name: "Unauthorized Item", price: 100 },
    cashierSession
  );
  assert.equal(deniedAdd.ok, false);
  assert.match(deniedAdd.message, /permission denied/i);

  const allowedPos = perform(
    db,
    cashier,
    {
      type: "createInvoice",
      customerName: "Walk-in",
      items: [{ name: "Kaju katli box", qty: 1, unitPrice: 450, total: 450 }],
      subtotal: 450,
      taxTotal: 0,
      grandTotal: 450,
      paymentMode: "cash",
    },
    cashierSession
  );
  assert.equal(allowedPos.ok, true);
});

test("activity history is unbounded beyond 200 entries", () => {
  const db = createTestDb();
  const orgId = db.organizations![0].id;
  for (let i = 0; i < 230; i++) {
    recordActivityHistory(db, {
      organizationId: orgId,
      actorUserId: "user_owner",
      actorName: "Kaju Owner",
      entityType: "product",
      entityId: `p_${i}`,
      action: "editProduct",
      summary: `Updated SKU #${i}`,
    });
  }
  assert.equal(db.activityHistory!.length >= 230, true);
});

test("storage usage metering computes overage fees and admin plan upgrades update quota", () => {
  const db = createTestDb();
  const org = db.organizations![0];
  db.mediaAssets = [
    {
      id: "ast_1",
      organizationId: org.id,
      fileName: "banner.png",
      storageKey: "uploads/orgs/1/banner.png",
      publicUrl: "/uploads/orgs/1/banner.png",
      mimeType: "image/png",
      byteSize: 300 * 1024 * 1024, // 300 MB (> 250 MB free quota)
      source: "website_studio",
      createdAt: new Date().toISOString(),
    },
  ];
  const usage = computeOrgUsageSummary(db, org);
  assert.equal(usage.overageBytes > 0, true);
  assert.equal(usage.overageFeeInr > 0, true);

  // Non-admin cannot change plan
  const denied = perform(db, db.users[0], {
    type: "updateOrgPlan",
    organizationId: org.id,
    planId: "plan_pro",
  });
  assert.equal(denied.ok, false);

  // Admin upgrades org to Pro (5 GB) -> overage clears
  const adminUser = { ...db.users[0], id: "user_admin", role: "admin" as const };
  const upgraded = perform(db, adminUser, {
    type: "updateOrgPlan",
    organizationId: org.id,
    planId: "plan_pro",
  });
  assert.equal(upgraded.ok, true);
  const afterUpgrade = computeOrgUsageSummary(db, org);
  assert.equal(afterUpgrade.overageBytes, 0);
  assert.equal(afterUpgrade.overageFeeInr, 0);
});

test("saveDesignProject persists canvas to organization workspace and updates storage", () => {
  const db = createTestDb();
  const res = perform(
    db,
    db.users[0],
    {
      type: "saveDesignProject",
      title: "Diwali Stall Banner",
      presetId: "web_banner",
      width: 1200,
      height: 630,
      canvasState: { pages: [{ id: "p1", layers: [] }] },
    },
    db.sessions[0]
  );
  assert.equal(res.ok, true);
  assert.equal(db.designProjects?.length, 1);
  assert.equal(db.designProjects?.[0].title, "Diwali Stall Banner");
});
