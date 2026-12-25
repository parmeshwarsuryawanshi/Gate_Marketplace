import { randomUUID } from "node:crypto";
import { normalizeOrgSlug, validateOrganizationSlug } from "../routing/public-routes";
import {
  ActivityHistoryEntry,
  OrgMemberRole,
  OrgUsageSummary,
  Organization,
  OrganizationMembership,
  PlanId,
  PublicUser,
  SUBSCRIPTION_PLANS,
  StaffPermissions,
} from "../types";
import type { Database, DbUser, Session } from "./db";

const FULL_PERMISSIONS: StaffPermissions = {
  canManageProducts: true,
  canViewFinances: true,
  canOperatePOS: true,
  canEditDesign: true,
  canManageOrders: true,
};

export function roleDefaultPermissions(role: OrgMemberRole): StaffPermissions {
  if (role === "owner" || role === "admin" || role === "manager") {
    return { ...FULL_PERMISSIONS };
  }
  if (role === "cashier") {
    return {
      canManageProducts: false,
      canViewFinances: false,
      canOperatePOS: true,
      canEditDesign: false,
      canManageOrders: true,
    };
  }
  if (role === "designer") {
    return {
      canManageProducts: false,
      canViewFinances: false,
      canOperatePOS: false,
      canEditDesign: true,
      canManageOrders: false,
    };
  }
  if (role === "inventory_clerk") {
    return {
      canManageProducts: true,
      canViewFinances: false,
      canOperatePOS: false,
      canEditDesign: false,
      canManageOrders: true,
    };
  }
  return {
    canManageProducts: false,
    canViewFinances: false,
    canOperatePOS: false,
    canEditDesign: false,
    canManageOrders: true,
  };
}

function legacyPlanToPlanId(planName?: string): PlanId {
  const lower = (planName || "").toLowerCase();
  if (lower.includes("enterprise")) return "plan_enterprise";
  if (lower.includes("pro")) return "plan_pro";
  return "plan_free";
}

function estimateJsonImageBytes(value: unknown): number {
  if (!value) return 0;
  try {
    const raw = JSON.stringify(value);
    // Approximate real media weight stored inside inline JSON data URIs / configs
    let total = 0;
    const matches = raw.match(/data:image\/[^"']+/g);
    if (matches) {
      for (const m of matches) {
        total += Math.floor(m.length * 0.75);
      }
    }
    return total + Math.min(raw.length, 48_000);
  } catch {
    return 0;
  }
}

function uniqueSlugForOrg(baseRaw: string, usedSlugs: Set<string>, fallbackPrefix: string): string {
  const candidate = normalizeOrgSlug(baseRaw);
  const check = validateOrganizationSlug(candidate);
  const base = check.ok ? check.slug : `${fallbackPrefix}-${candidate || "org"}`;
  let slug = base;
  let counter = 2;
  while (usedSlugs.has(slug) || !validateOrganizationSlug(slug).ok) {
    slug = `${base.slice(0, 40)}-${counter}`;
    counter += 1;
  }
  usedSlugs.add(slug);
  return slug;
}

/**
 * Ensures multi-tenant collections exist and backfills legacy shops, hosts, staff,
 * products, orders, and plans into normalized multi-tenant records idempotently.
 */
export function ensureMultiTenantState(db: Database): Database {
  if (!Array.isArray(db.organizations)) db.organizations = [];
  if (!Array.isArray(db.organizationMemberships)) db.organizationMemberships = [];
  if (!Array.isArray(db.organizationInvitations)) db.organizationInvitations = [];
  if (!Array.isArray(db.mediaAssets)) db.mediaAssets = [];
  if (!Array.isArray(db.designProjects)) db.designProjects = [];
  if (!Array.isArray(db.paymentIntents)) db.paymentIntents = [];
  if (!Array.isArray(db.activityHistory)) db.activityHistory = [];

  const usedSlugs = new Set(db.organizations.map((o) => o.slug));

  const ensureMembership = (
    orgId: string,
    userId: string,
    role: OrgMemberRole,
    perms?: StaffPermissions
  ) => {
    const existing = db.organizationMemberships!.find(
      (m) => m.organizationId === orgId && m.userId === userId
    );
    if (existing) return existing;
    const u = db.users.find((item) => item.id === userId);
    const membership: OrganizationMembership = {
      id: `mem_${orgId}_${userId}`.slice(0, 64),
      organizationId: orgId,
      userId,
      userName: u?.name ?? "Member",
      userEmail: u?.email ?? "",
      role,
      permissions: perms ?? roleDefaultPermissions(role),
      status: u?.active === false ? "suspended" : "active",
      createdAt: u?.createdAt ?? "2026-11-21T09:00:00.000Z",
    };
    db.organizationMemberships!.push(membership);
    return membership;
  };

  // 1. Backfill one organization per Shop
  for (const shop of db.shops) {
    let org =
      db.organizations.find((o) => o.id === shop.organizationId || o.linkedShopId === shop.id) ??
      null;
    const ownerId = shop.ownerId || "user_admin";
    const planId = legacyPlanToPlanId(db.platformPlans?.[ownerId]);
    const plan = SUBSCRIPTION_PLANS[planId];

    if (!org) {
      const slug = uniqueSlugForOrg(shop.slug || shop.name, usedSlugs, "shop");
      org = {
        id: `org_${shop.id}`,
        slug,
        name: shop.name,
        orgType: "business",
        status: "active",
        planId,
        ownerUserId: ownerId,
        linkedShopId: shop.id,
        storageQuotaBytes: plan.storageQuotaBytes,
        storageUsedBytes: 0,
        gstNumber: shop.payoutConfig?.gstin || undefined,
        city: shop.city,
        createdAt: "2026-11-21T09:00:00.000Z",
      };
      db.organizations.push(org);
    }

    shop.organizationId = org.id;
    ensureMembership(org.id, ownerId, "owner");
  }

  // 2. Backfill one organization per Event Organizer (`role === "host"`)
  for (const u of db.users) {
    if (u.role !== "host" && !u.hostId) continue;
    let org =
      db.organizations.find(
        (o) =>
          o.ownerUserId === u.id ||
          (u.hostId && o.linkedHostId === u.hostId)
      ) ?? null;
    const planId = legacyPlanToPlanId(db.platformPlans?.[u.id]);
    const plan = SUBSCRIPTION_PLANS[planId];

    if (!org) {
      const slug = uniqueSlugForOrg(u.businessName || u.name, usedSlugs, "host");
      org = {
        id: `org_${u.hostId || u.id}`,
        slug,
        name: u.businessName || u.name,
        orgType: "organizer",
        status: u.active === false ? "suspended" : "active",
        planId,
        ownerUserId: u.id,
        linkedHostId: u.hostId || u.id,
        storageQuotaBytes: plan.storageQuotaBytes,
        storageUsedBytes: 0,
        city: u.city,
        createdAt: u.createdAt,
      };
      db.organizations.push(org);
    } else if (u.hostId && !org.linkedHostId) {
      org.linkedHostId = u.hostId;
      if (org.orgType === "business") org.orgType = "hybrid";
    }

    ensureMembership(org.id, u.id, "owner");
  }

  // 3. Tag Products, Orders, StockMovements, Invoices, Leads with organizationId
  const shopOrgMap = new Map(db.shops.map((s) => [s.id, s.organizationId!]));
  for (const p of db.products) {
    if (!p.organizationId) p.organizationId = shopOrgMap.get(p.shopId);
  }
  for (const o of db.orders) {
    if (!o.organizationId) o.organizationId = shopOrgMap.get(o.shopId);
  }
  for (const m of db.stockMovements ?? []) {
    if (!m.organizationId) m.organizationId = shopOrgMap.get(m.shopId);
  }
  for (const inv of db.invoices ?? []) {
    if (!inv.organizationId) inv.organizationId = shopOrgMap.get(inv.shopId);
  }
  for (const lead of db.leads ?? []) {
    if (!lead.organizationId) lead.organizationId = shopOrgMap.get(lead.shopId);
  }

  // 4. Sync legacy StaffMember entries into organizationMemberships/Invitations
  for (const st of db.staff ?? []) {
    const orgId = st.organizationId || shopOrgMap.get(st.shopId);
    if (!orgId) continue;
    st.organizationId = orgId;
    const matchedUser = db.users.find(
      (u) => u.email.toLowerCase() === st.email.toLowerCase()
    );
    if (matchedUser) {
      ensureMembership(orgId, matchedUser.id, st.role, st.permissions);
    }
  }

  // 5. Tag EventPlans and MarketEvents with organizer organizationId
  const hostOrgMap = new Map(
    db.organizations
      .filter((o) => o.linkedHostId)
      .map((o) => [o.linkedHostId!, o.id])
  );
  const ownerOrgMap = new Map(
    db.organizations.map((o) => [o.ownerUserId, o.id])
  );
  for (const ev of db.customEvents) {
    if (!ev.organizationId) {
      ev.organizationId = hostOrgMap.get(ev.host.id);
    }
  }
  for (const plan of db.eventPlans ?? []) {
    if (!plan.orgId) {
      plan.orgId = ownerOrgMap.get(plan.ownerId) || hostOrgMap.get(plan.ownerId);
    }
  }

  // 6. Recompute storageUsedBytes accurately for every org
  for (const org of db.organizations) {
    org.storageUsedBytes = computeOrgStorageBytes(db, org.id);
  }

  return db;
}

export function computeOrgStorageBytes(db: Database, organizationId: string): number {
  const mediaBytes = (db.mediaAssets ?? [])
    .filter((a) => a.organizationId === organizationId)
    .reduce((sum, a) => sum + Math.max(0, Number(a.byteSize || 0)), 0);

  const orgShops = db.shops.filter((s) => s.organizationId === organizationId);
  const shopIds = new Set(orgShops.map((s) => s.id));
  const websiteBytes = orgShops.reduce(
    (sum, s) => sum + estimateJsonImageBytes(s.websiteConfig),
    0
  );
  const productImageBytes = db.products
    .filter((p) => shopIds.has(p.shopId))
    .reduce((sum, p) => sum + (p.image?.startsWith("data:") ? Math.floor(p.image.length * 0.75) : 0), 0);

  const designBytes = (db.designProjects ?? [])
    .filter((d) => d.organizationId === organizationId)
    .reduce((sum, d) => sum + estimateJsonImageBytes(d.canvasState), 0);

  return mediaBytes + websiteBytes + productImageBytes + designBytes;
}

export function computeOrgUsageSummary(db: Database, org: Organization): OrgUsageSummary {
  const plan = SUBSCRIPTION_PLANS[org.planId] ?? SUBSCRIPTION_PLANS.plan_free;
  const storageUsedBytes = computeOrgStorageBytes(db, org.id);
  const storageQuotaBytes = Math.max(plan.storageQuotaBytes, org.storageQuotaBytes || 0);
  const overageBytes = Math.max(0, storageUsedBytes - storageQuotaBytes);
  // ₹50 per extra GB (rounded up per 100 MB chunk for transparent billing)
  const overageChunks = overageBytes > 0 ? Math.ceil(overageBytes / (100 * 1024 * 1024)) : 0;
  const overageFeeInr = overageChunks * 5;

  const orgShops = db.shops.filter((s) => s.organizationId === org.id);
  const shopIds = new Set(orgShops.map((s) => s.id));
  const mediaCount = (db.mediaAssets ?? []).filter((a) => a.organizationId === org.id).length;
  const designProjectCount = (db.designProjects ?? []).filter(
    (d) => d.organizationId === org.id
  ).length;
  const productCount = db.products.filter((p) => shopIds.has(p.shopId)).length;
  const websiteCount = orgShops.filter((s) => Boolean(s.websiteConfig)).length;
  const orderCount = db.orders.filter((o) => shopIds.has(o.shopId)).length;
  const eventCount =
    db.customEvents.filter((e) => e.organizationId === org.id).length +
    (db.eventPlans ?? []).filter((p) => p.orgId === org.id && !p.deletedAt).length;
  const memberCount = (db.organizationMemberships ?? []).filter(
    (m) => m.organizationId === org.id && m.status === "active"
  ).length;

  return {
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    orgType: org.orgType,
    planId: org.planId,
    status: org.status,
    storageUsedBytes,
    storageQuotaBytes,
    mediaCount,
    designProjectCount,
    productCount,
    websiteCount,
    orderCount,
    eventCount,
    memberCount,
    estimatedMonthlyInr: plan.monthlyPriceInr + overageFeeInr,
    overageBytes,
    overageFeeInr,
  };
}

export function userOrganizations(db: Database, userId: string): Organization[] {
  const memberOrgIds = new Set(
    (db.organizationMemberships ?? [])
      .filter((m) => m.userId === userId && m.status === "active")
      .map((m) => m.organizationId)
  );
  return (db.organizations ?? []).filter(
    (o) => memberOrgIds.has(o.id) || o.ownerUserId === userId
  );
}

export function userOrgMembership(
  db: Database,
  userId: string,
  organizationId: string
): OrganizationMembership | null {
  return (
    (db.organizationMemberships ?? []).find(
      (m) =>
        m.organizationId === organizationId &&
        m.userId === userId &&
        m.status === "active"
    ) ?? null
  );
}

export function resolveActiveOrganization(
  db: Database,
  user: PublicUser | DbUser | null,
  session?: Session | null
): Organization | null {
  if (!user) return null;
  const orgs = userOrganizations(db, user.id);
  if (session?.activeOrganizationId) {
    const explicit = orgs.find((o) => o.id === session.activeOrganizationId);
    if (explicit) return explicit;
    if (user.role === "admin") {
      const adminTarget = (db.organizations ?? []).find(
        (o) => o.id === session.activeOrganizationId
      );
      if (adminTarget) return adminTarget;
    }
  }
  return orgs[0] ?? null;
}

export function hasOrgPermission(
  user: PublicUser | DbUser | null,
  membership: OrganizationMembership | null,
  permission: keyof StaffPermissions | "manage_org" | "manage_billing" | "manage_events"
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (!membership || membership.status !== "active") return false;
  if (membership.role === "owner" || membership.role === "admin") return true;
  if (permission === "manage_org" || permission === "manage_billing") return false;
  if (permission === "manage_events") {
    return membership.role === "manager" || membership.role === "event_coordinator";
  }
  return Boolean(membership.permissions[permission]);
}

export function recordActivityHistory(
  db: Database,
  input: {
    organizationId: string;
    actorUserId: string | null;
    actorName: string;
    entityType: string;
    entityId: string;
    action: string;
    summary: string;
    diffPayload?: Record<string, unknown>;
  }
): ActivityHistoryEntry {
  if (!Array.isArray(db.activityHistory)) db.activityHistory = [];
  const entry: ActivityHistoryEntry = {
    id: `hist_${randomUUID().slice(0, 12)}`,
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    actorName: input.actorName,
    entityType: input.entityType,
    entityId: input.entityId,
    action: input.action,
    summary: input.summary,
    diffPayload: input.diffPayload,
    createdAt: new Date().toISOString(),
  };
  db.activityHistory.unshift(entry);
  return entry;
}
