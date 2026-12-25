import {
  acceptRequest,
  assignShow,
  blockStall,
  cancelBooking,
  declineRequest,
  offerWaitlist,
  payBalance,
  payDeposit,
  placeBooking,
  postAnnouncement,
} from "../actions";
import { withCustomEvents } from "../catalog";
import { kolkataToday } from "../dates";
import { slugify, inr } from "../format";
import { cleanDomain, cleanSiteLabel, isAddressMode, isStallBlock, isStallSign, type AddressMode, type StallSign } from "../stall-page";
import { normalizePlan } from "../site-plan";
import { HOST_SITE_FEE, STALL_SITE_FEE } from "../money";
import { moveOrder, submitOrder } from "../orders";
import { getPresetForIndustry } from "../builder/presets";
import { validateOrganizationSlug } from "../routing/public-routes";
import type { ActionResult, Category, FloorLayout, MarketEvent, OrderStatus, OrgMemberRole, Place, PlanId, Role, SlotDetail, StallType, TicketStatus, StaffRole, StaffPermissions } from "../types";
import { CATEGORIES, SUBSCRIPTION_PLANS } from "../types";
import { changeDb, type Database, type DbUser, type Session } from "./db";
import { deleteOrgObject } from "./object-storage";
import { newToken, verifyPassword, hashPassword } from "./passwords";
import { absorb, engineState, project } from "./project";
import {
  computeOrgStorageBytes,
  ensureMultiTenantState,
  hasOrgPermission,
  recordActivityHistory,
  resolveActiveOrganization,
  roleDefaultPermissions,
  userOrgMembership,
  userOrganizations,
} from "./tenancy";

type Ok = { ok: true; message: string; token?: string; userId?: string };
type Fail = { ok: false; message: string };

function fail(message: string): Fail {
  return { ok: false, message };
}

function id(prefix: string) {
  return `${prefix}-${newToken().slice(0, 8)}`;
}

function emailOf(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function phoneOf(value: unknown) {
  return typeof value === "string" ? value.replace(/\D/g, "").slice(0, 10) : "";
}

function isRole(value: unknown): value is Role {
  return value === "customer" || value === "seller" || value === "host";
}

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

export function signup(db: Database, body: Record<string, unknown>): Ok | Fail {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = emailOf(body.email);
  const phone = phoneOf(body.phone);
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role;
  if (name.length < 2) return fail("Add your name.");
  if (!email.includes("@") || email.endsWith("@")) return fail("Add a valid email.");
  if (phone.length !== 10) return fail("Add a 10-digit phone number.");
  if (password.length < 6) return fail("Use a password of at least 6 characters.");
  if (!isRole(role)) return fail("Choose customer, staller, or host.");
  if (db.users.some((user) => user.email === email)) return fail("That email already has an account. Log in.");
  const userId = id("user");
  const registrationFee = role === "seller" ? STALL_SITE_FEE : role === "host" ? HOST_SITE_FEE : 0;
  const user: DbUser = {
    id: userId,
    name,
    email,
    phone,
    role,
    area: typeof body.area === "string" && body.area.trim() ? body.area.trim() : "Hadapsar",
    city: "Pune",
    address: "",
    bio: "",
    businessName: name,
    category: "Handmade",
    hostId: role === "host" ? `host_${userId}` : "",
    hostKind: "venue_team",
    knownHostIds: [],
    active: true,
    createdAt: new Date().toISOString(),
    settings: { orderAlerts: true, offers: false, sms: true },
    registrationFee,
    registrationStatus: registrationFee > 0 ? "due" : "waived",
    passwordHash: hashPassword(password),
  };
  db.users.push(user);
  db.userTokens ??= [];
  db.userTokens.push({
    id: id("tok"),
    userId: user.id,
    type: "email_verify",
    token: newToken(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });
  const token = newToken();
  db.sessions.push({ token, userId: user.id, expires: expires() });
  ensureMultiTenantState(db);
  const feeLine = registrationFee > 0 ? ` Website fee ${inr(registrationFee)} is recorded as due. Gate has not collected it.` : "";
  return { ok: true, message: `Account created.${feeLine}`, token, userId: user.id };
}

export function login(db: Database, body: Record<string, unknown>): Ok | Fail {
  const email = emailOf(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const user = db.users.find((item) => item.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) return fail("Email or password is wrong.");
  if (!user.active) return fail("This account is paused. Write to support from another login, or ask an admin.");
  const token = newToken();
  db.sessions.push({ token, userId: user.id, expires: expires() });
  return { ok: true, message: "Logged in.", token, userId: user.id };
}

export function logout(db: Database, token: string | null) {
  if (token) db.sessions = db.sessions.filter((session) => session.token !== token);
}

function expires() {
  return new Date(Date.now() + 30 * 864e5).toISOString();
}

export function userForToken(db: Database, token: string | null) {
  if (!token) return null;
  const now = new Date().toISOString();
  const session = db.sessions.find((item) => item.token === token && item.expires > now);
  if (!session) return null;
  return db.users.find((user) => user.id === session.userId && user.active) ?? null;
}

export function sessionForToken(db: Database, token: string | null): Session | null {
  if (!token) return null;
  const now = new Date().toISOString();
  return db.sessions.find((item) => item.token === token && item.expires > now) ?? null;
}

function eventsOf(db: Database) {
  return withCustomEvents(db.customEvents);
}

function ownsBooking(user: DbUser, sellerId?: string) {
  return user.role === "admin" || sellerId === user.id;
}

function hostOwns(user: DbUser, hostId: string, db?: Database, session?: Session | null) {
  if (user.role === "admin" || (user.role === "host" && user.hostId === hostId)) return true;
  if (!db) return false;
  const org = (db.organizations ?? []).find((o) => o.linkedHostId === hostId);
  if (!org) return false;
  const mem = userOrgMembership(db, user.id, org.id);
  return hasOrgPermission(user, mem, "manage_events");
}

function canHandleTicket(db: Database, user: DbUser, ticket: { userId: string; orderId: string; shopId?: string }) {
  if (user.role === "admin" || ticket.userId === user.id) return true;
  if (user.role !== "seller") return false;
  const shop = db.shops.find((item) => item.ownerId === user.id);
  if (!shop) return false;
  if (ticket.shopId && ticket.shopId === shop.id) return true;
  if (!ticket.orderId) return false;
  const order = db.orders.find((item) => item.id === ticket.orderId);
  return Boolean(order && order.shopId === shop.id);
}

function canResolveTicket(db: Database, user: DbUser, ticket: { userId: string; orderId: string; shopId?: string }) {
  if (user.role === "admin") return true;
  if (user.role !== "seller") return false;
  const shop = db.shops.find((item) => item.ownerId === user.id);
  if (!shop) return false;
  if (ticket.shopId && ticket.shopId === shop.id) return true;
  if (!ticket.orderId) return false;
  const order = db.orders.find((item) => item.id === ticket.orderId);
  return Boolean(order && order.shopId === shop.id);
}

function ownedShop(db: Database, user: DbUser, body: Record<string, unknown>, session?: Session | null) {
  if (user.role === "admin") {
    if (typeof body.shopId === "string" && body.shopId) {
      return db.shops.find((item) => item.id === body.shopId);
    }
    const activeOrg = resolveActiveOrganization(db, user, session);
    if (activeOrg?.linkedShopId) {
      return db.shops.find((item) => item.id === activeOrg.linkedShopId);
    }
    return db.shops.find((item) => item.ownerId === user.id) ?? db.shops[0];
  }
  const activeOrg = resolveActiveOrganization(db, user, session);
  if (activeOrg?.linkedShopId) {
    const linked = db.shops.find((item) => item.id === activeOrg.linkedShopId);
    if (linked) {
      const mem = userOrgMembership(db, user.id, activeOrg.id);
      if (linked.ownerId === user.id || (mem && mem.status === "active")) {
        return linked;
      }
    }
  }
  if (user.role !== "seller") return undefined;
  return db.shops.find((item) => item.ownerId === user.id);
}

function shopWithPermission(
  db: Database,
  user: DbUser,
  body: Record<string, unknown>,
  session: Session | null | undefined,
  perm: keyof StaffPermissions | "manage_org" | "manage_billing"
): { shop?: ReturnType<typeof ownedShop>; error?: string } {
  const shop = ownedShop(db, user, body, session);
  if (!shop) {
    return { error: "Create or select a business organization first." };
  }
  if (user.role === "admin" || shop.ownerId === user.id) {
    return { shop };
  }
  const orgId = shop.organizationId;
  if (!orgId) {
    return { error: "Organization record missing." };
  }
  const mem = userOrgMembership(db, user.id, orgId);
  if (!hasOrgPermission(user, mem, perm)) {
    return { error: "Permission denied for your organization role." };
  }
  return { shop };
}

function note(
  db: Database,
  user: DbUser,
  action: string,
  detail: string,
  opts?: { organizationId?: string; entityType?: string; entityId?: string; diffPayload?: Record<string, unknown> }
) {
  db.audit ??= [];
  db.audit.unshift({
    id: id("aud"),
    at: new Date().toISOString(),
    actorId: user.id,
    actorName: user.name,
    action,
    detail: detail.slice(0, 180),
  });
  db.audit = db.audit.slice(0, 200);

  const fallbackOrg =
    opts?.organizationId ??
    resolveActiveOrganization(db, user)?.id ??
    "org_platform";
  recordActivityHistory(db, {
    organizationId: fallbackOrg,
    actorUserId: user.id,
    actorName: user.name,
    entityType: opts?.entityType ?? "system",
    entityId: opts?.entityId ?? user.id,
    action,
    summary: detail,
    diffPayload: opts?.diffPayload,
  });
}

export function perform(
  db: Database,
  user: DbUser,
  body: Record<string, unknown>,
  session?: Session | null
): ActionResult {
  const type = body.type;
  const events = eventsOf(db);
  const state = () => engineState(db, user);

  /* ------------------- MULTI-TENANT ORGANIZATION ACTIONS ------------------- */
  if (type === "switchOrganization") {
    const orgId = String(body.organizationId ?? "").trim();
    const orgSlug = String(body.orgSlug ?? "").trim();
    const target = (db.organizations ?? []).find(
      (o) => (orgId && o.id === orgId) || (orgSlug && o.slug === orgSlug)
    );
    if (!target) return { ok: false, message: "Organization not found." };
    const isMember = userOrganizations(db, user.id).some((o) => o.id === target.id);
    if (user.role !== "admin" && !isMember) {
      return { ok: false, message: "You do not belong to that organization." };
    }
    if (session) session.activeOrganizationId = target.id;
    return { ok: true, message: `Switched workspace to ${target.name}.`, organizationId: target.id, orgSlug: target.slug };
  }

  if (type === "createOrganization") {
    const name = String(body.name ?? "").trim();
    const rawSlug = String(body.slug ?? name).trim();
    const orgType: "business" | "organizer" | "hybrid" =
      body.orgType === "organizer" || body.orgType === "hybrid" ? body.orgType : "business";
    if (name.length < 2) return { ok: false, message: "Organization name must be at least 2 characters." };
    const slugCheck = validateOrganizationSlug(rawSlug);
    if (!slugCheck.ok) return { ok: false, message: slugCheck.message };
    if (
      (db.organizations ?? []).some((o) => o.slug === slugCheck.slug) ||
      db.shops.some((s) => s.slug === slugCheck.slug)
    ) {
      return { ok: false, message: `The route /${slugCheck.slug} is already claimed by another business.` };
    }

    const planId: PlanId = "plan_free";
    const plan = SUBSCRIPTION_PLANS[planId];
    const orgId = id("org");
    let linkedShopId: string | undefined;
    let linkedHostId: string | undefined;

    if (orgType === "business" || orgType === "hybrid") {
      const cat = isCategory(body.category) ? body.category : (user.category || "Handmade");
      const shopId = id("shop");
      linkedShopId = shopId;
      db.shops.unshift({
        id: shopId,
        organizationId: orgId,
        slug: slugCheck.slug,
        name,
        category: cat,
        area: typeof body.area === "string" && body.area.trim() ? body.area.trim() : user.area || "Pune",
        city: typeof body.city === "string" && body.city.trim() ? body.city.trim() : user.city || "Pune",
        phone: user.phone || "9800000000",
        about: typeof body.about === "string" ? body.about.trim() : `${name} official storefront on Gate.`,
        ownerId: user.id,
      });
    }
    if (orgType === "organizer" || orgType === "hybrid") {
      linkedHostId = user.hostId || id("host");
      if (!user.hostId) user.hostId = linkedHostId;
    }

    db.organizations ??= [];
    db.organizationMemberships ??= [];
    db.organizations.push({
      id: orgId,
      slug: slugCheck.slug,
      name,
      orgType,
      status: "active",
      planId,
      ownerUserId: user.id,
      linkedShopId,
      linkedHostId,
      storageQuotaBytes: plan.storageQuotaBytes,
      storageUsedBytes: 0,
      city: typeof body.city === "string" && body.city.trim() ? body.city.trim() : user.city || "Pune",
      createdAt: new Date().toISOString(),
    });
    db.organizationMemberships.push({
      id: id("mem"),
      organizationId: orgId,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      role: "owner",
      permissions: roleDefaultPermissions("owner"),
      status: "active",
      createdAt: new Date().toISOString(),
    });
    if (user.role === "customer") {
      user.role = orgType === "organizer" ? "host" : "seller";
    }
    if (session) session.activeOrganizationId = orgId;
    note(db, user, "createOrganization", `Created ${orgType} organization ${name} (/${slugCheck.slug}/website).`, {
      organizationId: orgId,
      entityType: "organization",
      entityId: orgId,
    });
    return {
      ok: true,
      message: `${name} created! Shareable website route: /${slugCheck.slug}/website`,
      organizationId: orgId,
      orgSlug: slugCheck.slug,
    };
  }

  if (type === "inviteOrgMember") {
    const activeOrg =
      (typeof body.organizationId === "string" &&
        (db.organizations ?? []).find((o) => o.id === body.organizationId)) ||
      resolveActiveOrganization(db, user, session);
    if (!activeOrg) return { ok: false, message: "Select an organization first." };
    const mem = userOrgMembership(db, user.id, activeOrg.id);
    if (!hasOrgPermission(user, mem, "manage_org")) {
      return { ok: false, message: "Only organization owners or admins can invite members." };
    }

    const email = emailOf(body.email);
    const name = String(body.name ?? "").trim();
    if (!email.includes("@") || name.length < 2) {
      return { ok: false, message: "Enter member name and valid email." };
    }
    const role: OrgMemberRole =
      body.role === "admin" ||
      body.role === "manager" ||
      body.role === "cashier" ||
      body.role === "designer" ||
      body.role === "inventory_clerk" ||
      body.role === "event_coordinator"
        ? body.role
        : "staff";

    const rawPerms =
      typeof body.permissions === "object" && body.permissions !== null
        ? (body.permissions as Partial<StaffPermissions>)
        : {};
    const permissions: StaffPermissions = {
      ...roleDefaultPermissions(role),
      ...rawPerms,
    };

    const existingUser = db.users.find((u) => u.email.toLowerCase() === email);
    db.organizationInvitations ??= [];
    const token = newToken().slice(0, 16);
    const inv = {
      id: id("invt"),
      organizationId: activeOrg.id,
      organizationName: activeOrg.name,
      organizationSlug: activeOrg.slug,
      email,
      name,
      role,
      permissions,
      token,
      status: existingUser ? ("accepted" as const) : ("pending" as const),
      invitedByUserId: user.id,
      expiresAt: new Date(Date.now() + 30 * 864e5).toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.organizationInvitations.push(inv);

    if (existingUser) {
      db.organizationMemberships ??= [];
      const existingMem = db.organizationMemberships.find(
        (m) => m.organizationId === activeOrg.id && m.userId === existingUser.id
      );
      if (existingMem) {
        existingMem.role = role;
        existingMem.permissions = permissions;
        existingMem.status = "active";
      } else {
        db.organizationMemberships.push({
          id: id("mem"),
          organizationId: activeOrg.id,
          userId: existingUser.id,
          userName: existingUser.name,
          userEmail: existingUser.email,
          role,
          permissions,
          status: "active",
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (activeOrg.linkedShopId) {
      db.staff ??= [];
      db.staff.push({
        id: id("stf"),
        organizationId: activeOrg.id,
        shopId: activeOrg.linkedShopId,
        name,
        email,
        phone: String(body.phone ?? ""),
        role: role === "manager" || role === "inventory_clerk" || role === "designer" ? role : "cashier",
        permissions,
        status: existingUser ? "active" : "invited",
        createdAt: new Date().toISOString(),
      });
    }

    note(db, user, "inviteOrgMember", `Invited ${name} (${email}) as ${role}.`, {
      organizationId: activeOrg.id,
      entityType: "invitation",
      entityId: inv.id,
    });
    return {
      ok: true,
      message: existingUser
        ? `${existingUser.name} added directly to ${activeOrg.name} as ${role}.`
        : `Invitation created for ${email}. They join automatically on signup/login.`,
      invitationId: inv.id,
      inviteToken: token,
    };
  }

  if (type === "acceptOrgInvitation") {
    const token = String(body.token ?? "").trim();
    const invitationId = String(body.invitationId ?? "").trim();
    const inv = (db.organizationInvitations ?? []).find(
      (i) =>
        i.status === "pending" &&
        ((token && i.token === token) || (invitationId && i.id === invitationId)) &&
        i.email.toLowerCase() === user.email.toLowerCase()
    );
    if (!inv) return { ok: false, message: "Invitation not found or already accepted." };
    inv.status = "accepted";
    db.organizationMemberships ??= [];
    const existing = db.organizationMemberships.find(
      (m) => m.organizationId === inv.organizationId && m.userId === user.id
    );
    if (existing) {
      existing.role = inv.role;
      existing.permissions = inv.permissions;
      existing.status = "active";
    } else {
      db.organizationMemberships.push({
        id: id("mem"),
        organizationId: inv.organizationId,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        role: inv.role,
        permissions: inv.permissions,
        status: "active",
        createdAt: new Date().toISOString(),
      });
    }
    if (session) session.activeOrganizationId = inv.organizationId;
    note(db, user, "acceptOrgInvitation", `${user.name} joined ${inv.organizationName} as ${inv.role}.`, {
      organizationId: inv.organizationId,
      entityType: "membership",
      entityId: user.id,
    });
    return { ok: true, message: `Joined ${inv.organizationName} as ${inv.role}.` };
  }

  if (type === "revokeOrgInvitation") {
    const inv = (db.organizationInvitations ?? []).find((i) => i.id === String(body.invitationId ?? ""));
    if (!inv) return { ok: false, message: "Invitation not found." };
    const mem = userOrgMembership(db, user.id, inv.organizationId);
    if (!hasOrgPermission(user, mem, "manage_org")) {
      return { ok: false, message: "Permission denied." };
    }
    inv.status = "revoked";
    return { ok: true, message: "Invitation revoked." };
  }

  if (type === "updateOrgMemberRole") {
    const memberId = String(body.membershipId ?? "");
    const targetMem = (db.organizationMemberships ?? []).find((m) => m.id === memberId);
    if (!targetMem) return { ok: false, message: "Member not found." };
    const actorMem = userOrgMembership(db, user.id, targetMem.organizationId);
    if (!hasOrgPermission(user, actorMem, "manage_org")) {
      return { ok: false, message: "Permission denied." };
    }
    if (body.role && typeof body.role === "string") {
      targetMem.role = body.role as OrgMemberRole;
      targetMem.permissions = roleDefaultPermissions(targetMem.role);
    }
    if (typeof body.permissions === "object" && body.permissions !== null) {
      targetMem.permissions = { ...targetMem.permissions, ...(body.permissions as Partial<StaffPermissions>) };
    }
    note(db, user, "updateOrgMemberRole", `Updated ${targetMem.userName} role to ${targetMem.role}.`, {
      organizationId: targetMem.organizationId,
      entityType: "membership",
      entityId: targetMem.id,
    });
    return { ok: true, message: `Updated ${targetMem.userName} permissions.` };
  }

  if (type === "removeOrgMember") {
    const memberId = String(body.membershipId ?? "");
    const targetMem = (db.organizationMemberships ?? []).find((m) => m.id === memberId);
    if (!targetMem) return { ok: false, message: "Member not found." };
    const actorMem = userOrgMembership(db, user.id, targetMem.organizationId);
    if (!hasOrgPermission(user, actorMem, "manage_org")) {
      return { ok: false, message: "Permission denied." };
    }
    if (targetMem.role === "owner") {
      const owners = (db.organizationMemberships ?? []).filter(
        (m) => m.organizationId === targetMem.organizationId && m.role === "owner" && m.status === "active"
      );
      if (owners.length <= 1) return { ok: false, message: "Cannot remove the last organization owner." };
    }
    targetMem.status = "suspended";
    note(db, user, "removeOrgMember", `Removed ${targetMem.userName} from workspace.`, {
      organizationId: targetMem.organizationId,
      entityType: "membership",
      entityId: targetMem.id,
    });
    return { ok: true, message: `Removed ${targetMem.userName} from organization.` };
  }

  if (type === "updateOrgStatus") {
    if (user.role !== "admin") return { ok: false, message: "Only platform admin can change organization status." };
    const org = (db.organizations ?? []).find((o) => o.id === String(body.organizationId ?? ""));
    if (!org) return { ok: false, message: "Organization not found." };
    const status = body.status === "suspended" || body.status === "pending_review" ? body.status : "active";
    org.status = status;
    note(db, user, "updateOrgStatus", `Set organization ${org.name} status to ${status}.`, {
      organizationId: org.id,
      entityType: "organization",
      entityId: org.id,
    });
    return { ok: true, message: `${org.name} is now ${status}.` };
  }

  if (type === "updateOrgPlan") {
    if (user.role !== "admin") return { ok: false, message: "Only platform admin can update organization plans & storage quotas." };
    const org = (db.organizations ?? []).find((o) => o.id === String(body.organizationId ?? ""));
    if (!org) return { ok: false, message: "Organization not found." };
    const planId: PlanId =
      body.planId === "plan_pro" || body.planId === "plan_enterprise" ? body.planId : "plan_free";
    const plan = SUBSCRIPTION_PLANS[planId];
    org.planId = planId;
    const customQuotaMb = Number(body.customQuotaMb ?? 0);
    org.storageQuotaBytes =
      Number.isFinite(customQuotaMb) && customQuotaMb > 0
        ? Math.round(customQuotaMb * 1024 * 1024)
        : plan.storageQuotaBytes;
    db.platformPlans ??= {};
    db.platformPlans[org.ownerUserId] = plan.name.includes("Enterprise")
      ? "Enterprise"
      : plan.name.includes("Pro")
        ? "Pro Studio"
        : "Free";
    note(db, user, "updateOrgPlan", `Set ${org.name} plan to ${plan.name} (${Math.round(org.storageQuotaBytes / (1024 * 1024))} MB quota).`, {
      organizationId: org.id,
      entityType: "organization",
      entityId: org.id,
    });
    return { ok: true, message: `Updated ${org.name} to ${plan.name}.` };
  }

  if (type === "saveDesignProject") {
    const activeOrg = resolveActiveOrganization(db, user, session);
    if (!activeOrg) return { ok: false, message: "Select or create an organization first." };
    const mem = userOrgMembership(db, user.id, activeOrg.id);
    if (!hasOrgPermission(user, mem, "canEditDesign")) {
      return { ok: false, message: "Permission denied: design access required." };
    }
    const title = String(body.title ?? "Untitled Design").trim().slice(0, 120);
    const presetId = String(body.presetId ?? "ig_post");
    const width = Math.max(100, Number(body.width ?? 1080));
    const height = Math.max(100, Number(body.height ?? 1080));
    const canvasState =
      body.canvasState && typeof body.canvasState === "object"
        ? (body.canvasState as Record<string, unknown>)
        : {};
    const projectId = typeof body.id === "string" && body.id ? body.id : id("dsn");
    const nowIso = new Date().toISOString();

    db.designProjects ??= [];
    const existing = db.designProjects.find((d) => d.id === projectId && d.organizationId === activeOrg.id);
    if (existing) {
      existing.title = title;
      existing.presetId = presetId;
      existing.width = width;
      existing.height = height;
      existing.canvasState = canvasState;
      existing.updatedAt = nowIso;
    } else {
      db.designProjects.unshift({
        id: projectId,
        organizationId: activeOrg.id,
        createdByUserId: user.id,
        title,
        presetId,
        width,
        height,
        canvasState,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    activeOrg.storageUsedBytes = computeOrgStorageBytes(db, activeOrg.id);
    note(db, user, "saveDesignProject", `Saved design project "${title}".`, {
      organizationId: activeOrg.id,
      entityType: "design_project",
      entityId: projectId,
    });
    return { ok: true, message: `Saved design "${title}" to workspace.`, projectId };
  }

  if (type === "deleteDesignProject") {
    const activeOrg = resolveActiveOrganization(db, user, session);
    if (!activeOrg) return { ok: false, message: "No active organization." };
    const mem = userOrgMembership(db, user.id, activeOrg.id);
    if (!hasOrgPermission(user, mem, "canEditDesign")) {
      return { ok: false, message: "Permission denied." };
    }
    const projectId = String(body.projectId ?? "");
    db.designProjects = (db.designProjects ?? []).filter(
      (d) => !(d.id === projectId && (user.role === "admin" || d.organizationId === activeOrg.id))
    );
    activeOrg.storageUsedBytes = computeOrgStorageBytes(db, activeOrg.id);
    return { ok: true, message: "Design project deleted." };
  }

  if (type === "deleteMediaAsset") {
    const assetId = String(body.assetId ?? "");
    const asset = (db.mediaAssets ?? []).find((a) => a.id === assetId);
    if (!asset) return { ok: false, message: "Media asset not found." };
    const mem = userOrgMembership(db, user.id, asset.organizationId);
    if (!hasOrgPermission(user, mem, "canEditDesign") && !hasOrgPermission(user, mem, "canManageProducts")) {
      return { ok: false, message: "Permission denied." };
    }
    db.mediaAssets = (db.mediaAssets ?? []).filter((a) => a.id !== assetId);
    void deleteOrgObject(asset.storageKey).catch((err) => {
      console.error("Failed to delete org object from storage:", err);
    });
    const org = (db.organizations ?? []).find((o) => o.id === asset.organizationId);
    if (org) org.storageUsedBytes = computeOrgStorageBytes(db, org.id);
    note(db, user, "deleteMediaAsset", `Deleted media file ${asset.fileName}.`, {
      organizationId: asset.organizationId,
      entityType: "media_asset",
      entityId: asset.id,
    });
    return { ok: true, message: `Removed ${asset.fileName}. Storage quota freed.` };
  }

  if (type === "saveCustomWebsiteTemplate") {
    const activeOrg = resolveActiveOrganization(db, user, session);
    if (!activeOrg) return { ok: false, message: "Select or create an organization first." };
    const mem = userOrgMembership(db, user.id, activeOrg.id);
    if (!hasOrgPermission(user, mem, "canEditDesign")) {
      return { ok: false, message: "Permission denied: design access required." };
    }
    const name = String(body.name ?? "").trim();
    if (name.length < 2) return { ok: false, message: "Enter a template name." };
    const config = body.config as import("../builder/types").WebsiteConfig | undefined;
    if (!config || !Array.isArray(config.pages)) {
      return { ok: false, message: "Valid website configuration is required." };
    }
    db.customWebsiteTemplates ??= [];
    const tpl = {
      id: id("tpl"),
      organizationId: activeOrg.id,
      name,
      category: String(body.category || "Custom"),
      styleTag: String(body.styleTag || "Saved Design"),
      config: JSON.parse(JSON.stringify(config)),
      createdAt: new Date().toISOString(),
    };
    db.customWebsiteTemplates.unshift(tpl);
    return { ok: true, message: `Saved "${name}" as a reusable template.`, templateId: tpl.id };
  }

  if (type === "deleteCustomWebsiteTemplate") {
    const activeOrg = resolveActiveOrganization(db, user, session);
    if (!activeOrg) return { ok: false, message: "No active organization." };
    const templateId = String(body.templateId ?? "");
    db.customWebsiteTemplates = (db.customWebsiteTemplates ?? []).filter(
      (t) => !(t.id === templateId && (user.role === "admin" || t.organizationId === activeOrg.id))
    );
    return { ok: true, message: "Custom template removed." };
  }

  if (type === "requestVerificationToken") {
    db.userTokens ??= [];
    const verifyToken = newToken();
    db.userTokens.push({
      id: id("tok"),
      userId: user.id,
      type: "email_verify",
      token: verifyToken,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });
    return {
      ok: true,
      message: "Verification token generated.",
      ...(process.env.NODE_ENV !== "production" ? { verificationToken: verifyToken } : {}),
    };
  }

  if (type === "verifyAccountToken") {
    const rawToken = String(body.token ?? "").trim();
    if (!rawToken) return { ok: false, message: "Verification token is required." };
    const tok = (db.userTokens ?? []).find(
      (t) =>
        t.userId === user.id &&
        t.type === "email_verify" &&
        t.token === rawToken &&
        !t.usedAt &&
        new Date(t.expiresAt).getTime() > Date.now()
    );
    if (!tok) return { ok: false, message: "Invalid or expired verification token." };
    tok.usedAt = new Date().toISOString();
    user.emailVerifiedAt = tok.usedAt;
    return { ok: true, message: "Account email verified." };
  }

  if (type === "adminCreateUser") {
    if (user.role !== "admin") return { ok: false, message: "Only admins can create users." };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = emailOf(body.email);
    const phone = phoneOf(body.phone);
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role;
    if (name.length < 2) return { ok: false, message: "Add user's full name." };
    if (!email.includes("@") || email.endsWith("@")) return { ok: false, message: "Add a valid email." };
    if (phone.length !== 10) return { ok: false, message: "Add a 10-digit phone number." };
    if (password.length < 6) return { ok: false, message: "Password must be at least 6 characters." };
    if (!isRole(role)) return { ok: false, message: "Choose customer, seller, host, or admin." };
    if (db.users.some((u) => u.email === email)) return { ok: false, message: "That email already exists." };
    const newId = id("user");
    db.users.push({
      id: newId,
      name,
      email,
      phone,
      role,
      area: typeof body.area === "string" && body.area.trim() ? body.area.trim() : "Hadapsar",
      city: "Pune",
      address: "",
      bio: "",
      businessName: name,
      category: "Handmade",
      hostId: role === "host" ? `host_${newId}` : "",
      hostKind: "venue_team",
      knownHostIds: [],
      active: true,
      createdAt: new Date().toISOString(),
      emailVerifiedAt: new Date().toISOString(),
      settings: { orderAlerts: true, offers: false, sms: true },
      registrationFee: 0,
      registrationStatus: "waived",
      passwordHash: hashPassword(password),
    });
    ensureMultiTenantState(db);
    return { ok: true, message: `Created ${role} account for ${name}.` };
  }

  if (type === "adminUpdateUser") {
    if (user.role !== "admin") return { ok: false, message: "Only admins can update user roles or passwords." };
    const targetId = String(body.userId ?? "");
    const target = db.users.find((u) => u.id === targetId);
    if (!target) return { ok: false, message: "User not found." };
    if (body.role === "customer" || body.role === "seller" || body.role === "host" || body.role === "admin") {
      target.role = body.role;
    }
    if (typeof body.newPassword === "string" && body.newPassword.trim().length > 0) {
      if (body.newPassword.trim().length < 6) {
        return { ok: false, message: "Password must be at least 6 characters." };
      }
      target.passwordHash = hashPassword(body.newPassword.trim());
    }
    return { ok: true, message: `Updated account for ${target.name}.` };
  }

  if (type === "updateAccount") {
    const name = typeof body.name === "string" ? body.name.trim() : user.name;
    if (name.length < 2) return { ok: false, message: "Add your name." };
    const phone = phoneOf(body.phone);
    if (phone.length !== 10) return { ok: false, message: "Add a 10-digit phone number." };
    user.name = name;
    user.phone = phone;
    user.area = typeof body.area === "string" && body.area.trim() ? body.area.trim() : user.area;
    user.city = typeof body.city === "string" && body.city.trim() ? body.city.trim() : user.city;
    user.address = typeof body.address === "string" ? body.address.trim() : user.address;
    user.bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 400) : user.bio;
    if (isCategory(body.category)) user.category = body.category;
    if (typeof body.businessName === "string" && body.businessName.trim()) user.businessName = body.businessName.trim();
    if (body.hostKind === "agency" || body.hostKind === "venue_team") user.hostKind = body.hostKind;
    const settings = body.settings;
    if (settings && typeof settings === "object") {
      const row = settings as Partial<DbUser["settings"]>;
      user.settings = {
        orderAlerts: Boolean(row.orderAlerts),
        offers: Boolean(row.offers),
        sms: Boolean(row.sms),
      };
    }
    const shop = db.shops.find((item) => item.ownerId === user.id);
    if (shop && isCategory(body.category)) shop.category = body.category;
    return { ok: true, message: "Profile saved." };
  }

  if (type === "saveShop") {
    const activeOrg = resolveActiveOrganization(db, user, session);
    const activeShop = activeOrg?.linkedShopId ? db.shops.find((s) => s.id === activeOrg.linkedShopId) : undefined;
    if (activeShop && activeShop.ownerId !== user.id && user.role !== "admin") {
      const mem = userOrgMembership(db, user.id, activeOrg!.id);
      if (!hasOrgPermission(user, mem, "canEditDesign")) {
        return { ok: false, message: "Permission denied for your organization role." };
      }
    } else if (user.role !== "seller" && user.role !== "admin") {
      return { ok: false, message: "Open a staller account to run a stall." };
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = phoneOf(body.phone);
    if (name.length < 2) return { ok: false, message: "Add the shop name customers will see." };
    if (phone.length !== 10) return { ok: false, message: "Add a 10-digit phone so customers can call or WhatsApp you." };
    if (!isCategory(body.category)) return { ok: false, message: "Pick what you sell." };
    const area = typeof body.area === "string" && body.area.trim() ? body.area.trim() : "Pune";
    const about = typeof body.about === "string" ? body.about.trim() : "";
    const sign: StallSign | undefined = isStallSign(body.sign) ? body.sign : undefined;
    const addressMode: AddressMode = isAddressMode(body.addressMode) ? body.addressMode : "gate";
    const rawName = typeof body.customDomain === "string" ? body.customDomain : "";
    const customDomain = addressMode === "subdomain" ? cleanSiteLabel(rawName) : cleanDomain(rawName);
    if (addressMode === "subdomain" && !customDomain) {
      return { ok: false, message: "Add a short name like kaju. Gate saves it as kaju.gate and does not register it." };
    }
    if ((addressMode === "connect" || addressMode === "request") && !customDomain) {
      return { ok: false, message: "Add a domain like kajukatli.com. Gate stores the name. It does not register it." };
    }
    const blockOrder = Array.isArray(body.blockOrder) ? body.blockOrder.filter(isStallBlock) : [];
    const hiddenBlocks = Array.isArray(body.hiddenBlocks) ? body.hiddenBlocks.filter(isStallBlock) : [];
    const websiteConfig = body.websiteConfig && typeof body.websiteConfig === "object" ? (body.websiteConfig as import("../builder/types").WebsiteConfig) : undefined;
    const websiteMode: "builder" | "external" = body.websiteMode === "external" ? "external" : "builder";
    const externalWebsiteUrl = typeof body.externalWebsiteUrl === "string" ? body.externalWebsiteUrl.trim() : "";
    const externalEmbedMode: "frame" | "redirect" = body.externalEmbedMode === "redirect" ? "redirect" : "frame";
    const brandKit = body.brandKit && typeof body.brandKit === "object" ? (body.brandKit as import("../types").BrandKit) : undefined;
    const presence = {
      sign,
      addressMode,
      customDomain: addressMode === "gate" ? "" : customDomain,
      blockOrder: blockOrder.length ? blockOrder : undefined,
      hiddenBlocks,
      sitePlan: normalizePlan(body.sitePlan),
      websiteMode,
      externalWebsiteUrl: externalWebsiteUrl || undefined,
      externalEmbedMode,
      ...(websiteConfig ? { websiteConfig } : {}),
      ...(brandKit ? { brandKit } : {}),
    };
    const targetId = user.role === "admin" && typeof body.shopId === "string" ? body.shopId : "";
    const existing = targetId ? db.shops.find((item) => item.id === targetId) : ownedShop(db, user, body, session);
    if (targetId && !existing) return { ok: false, message: "That website is not on file." };
    if (existing) {
      existing.name = name;
      existing.category = body.category;
      existing.area = area;
      existing.city = "Pune";
      existing.phone = phone;
      existing.about = about;
      Object.assign(existing, presence);
    } else if (!targetId) {
      let slug = slugify(name);
      if (db.shops.some((shop) => shop.slug === slug)) slug = `${slug}-${user.id.slice(-4)}`;
      db.shops.unshift({
        id: id("shop"),
        slug,
        name,
        category: body.category,
        area,
        city: "Pune",
        phone,
        about,
        ownerId: user.id,
        ...presence,
      });
    }
    if (!targetId) {
      user.businessName = name;
      user.category = body.category;
      user.phone = phone;
      user.area = area;
    }
    note(db, user, "saveShop", `Arranged the website ${name}.`);
    return { ok: true, message: `${name} is saved. The public page uses this sign, block order, and address.` };
  }

  if (type === "saveWebsiteConfig") {
    const config = body.config && typeof body.config === "object" ? (body.config as import("../builder/types").WebsiteConfig) : null;
    if (!config) return { ok: false, message: "Invalid website configuration." };

    if (user.role === "seller" || user.role === "admin" || ownedShop(db, user, body, session)) {
      const targetId = user.role === "admin" && typeof body.shopId === "string" ? body.shopId : "";
      let shop = targetId ? db.shops.find((item) => item.id === targetId) : ownedShop(db, user, body, session);
      if (shop && shop.ownerId !== user.id && user.role !== "admin" && shop.organizationId) {
        const mem = userOrgMembership(db, user.id, shop.organizationId);
        if (!hasOrgPermission(user, mem, "canEditDesign")) {
          return { ok: false, message: "Permission denied: website editor access required." };
        }
      }

      if (!shop && !targetId && user.role === "seller") {
        const name = config.businessName || user.businessName || user.name || "Boutique Store";
        let slug = slugify(name);
        if (db.shops.some((s) => s.slug === slug)) slug = `${slug}-${user.id.slice(-4)}`;
        shop = {
          id: id("shop"),
          slug,
          name,
          category: user.category || "Jewellery",
          area: user.area || "Pune",
          city: "Pune",
          phone: user.phone || "9800000000",
          about: config.pages[0]?.sections.find((s) => s.typeKey === "hero_banner")?.content.subheading || "",
          ownerId: user.id,
        };
        db.shops.unshift(shop);
      }

      if (!shop) return { ok: false, message: "Could not find your stall to attach this website." };

      shop.websiteConfig = config;
      if (config.businessName) {
        shop.name = config.businessName;
        user.businessName = config.businessName;
      }
      note(db, user, "saveWebsiteConfig", `Published custom website for ${shop.name}.`, {
        organizationId: shop.organizationId,
        entityType: "website",
        entityId: shop.id,
      });
      ensureMultiTenantState(db);
      return { ok: true, message: `Website published successfully for ${shop.name}!` };
    }

    if (user.role === "host") {
      const eventTarget = typeof body.eventSlug === "string" ? body.eventSlug : typeof body.eventId === "string" ? body.eventId : "";
      if (eventTarget) {
        const ev = db.customEvents.find((item) => item.slug === eventTarget || item.id === eventTarget);
        const catalogEv = ev ?? events.find((item) => item.slug === eventTarget || item.id === eventTarget);
        if (catalogEv && !hostOwns(user, catalogEv.host.id)) {
          return { ok: false, message: "Only the host of this event can publish its website." };
        }
        if (ev) {
          ev.websiteConfig = config;
          note(db, user, "saveWebsiteConfig", `Published event website for ${ev.title}.`);
          return { ok: true, message: `Event website for ${ev.title} published successfully!` };
        }
      }
      user.websiteConfig = config;
      if (config.businessName) user.businessName = config.businessName;
      note(db, user, "saveWebsiteConfig", `Published host market website for ${config.businessName || user.name}.`);
      return { ok: true, message: "Host market website published successfully!" };
    }

    return { ok: false, message: "Only stall owners and market hosts can publish websites." };
  }

  if (type === "saveBrandKit") {
    const brandKit = body.brandKit && typeof body.brandKit === "object" ? (body.brandKit as import("../types").BrandKit) : null;
    if (!brandKit) return { ok: false, message: "Invalid brand kit data." };
    user.brandKit = brandKit;
    const shop = db.shops.find((s) => s.ownerId === user.id);
    if (shop) {
      shop.brandKit = brandKit;
    }
    note(db, user, "saveBrandKit", `Updated brand kit for ${user.businessName || user.name}.`);
    return { ok: true, message: "Brand kit saved successfully!" };
  }

  if (type === "addProduct") {
    const access = shopWithPermission(db, user, body, session, "canManageProducts");
    if (access.error && user.role !== "seller" && user.role !== "admin") return { ok: false, message: access.error };
    const shop = access.shop ?? ownedShop(db, user, body, session);
    if (!shop) return { ok: false, message: access.error || "Create your stall before adding items." };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const price = typeof body.price === "number" ? body.price : Number(body.price);
    if (!name || !Number.isFinite(price) || price <= 0) return { ok: false, message: "Each item needs a name and a price." };
    const shelves = shop.shelves ?? [];
    const picked = typeof body.shelfId === "string" ? body.shelfId : "";
    if (shelves.length > 1 && !shelves.some((shelf) => shelf.id === picked)) {
      return { ok: false, message: "Pick a category for this item." };
    }
    const shelfId = shelves.length === 1 ? shelves[0].id : picked || undefined;
    const category = typeof body.category === "string" ? body.category.trim() : (shop.category || "Handmade");
    const stock = typeof body.stock === "number" ? body.stock : (Number(body.stock) || 10);
    const discountPrice = body.discountPrice ? Number(body.discountPrice) : undefined;
    const sku = typeof body.sku === "string" ? body.sku.trim() : undefined;
    const image = typeof body.image === "string" ? body.image.trim() : undefined;
    const attributes = typeof body.attributes === "object" && body.attributes !== null
      ? (body.attributes as Record<string, string | number>)
      : undefined;

    db.products.push({
      id: id("prd"),
      shopId: shop.id,
      name,
      price: Math.round(price),
      detail: typeof body.detail === "string" ? body.detail.trim() : "",
      shelfId,
      category,
      stock,
      discountPrice,
      sku,
      image,
      attributes,
    });
    return { ok: true, message: `${name} is on your stall.` };
  }

  if (type === "addShelf") {
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "Create your stall before adding a category." };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2) return { ok: false, message: "Name the category." };
    shop.shelves ??= [];
    if (shop.shelves.some((shelf) => shelf.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, message: "That category is already on the page." };
    }
    if (shop.shelves.length >= 12) return { ok: false, message: "Twelve categories is the limit on one page." };
    shop.shelves.push({ id: id("shelf"), name: name.slice(0, 40) });
    return { ok: true, message: `${name} is a category on the page. Add products into it.` };
  }

  if (type === "removeShelf") {
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "That stall is not yours." };
    const shelfId = typeof body.shelfId === "string" ? body.shelfId : "";
    shop.shelves = (shop.shelves ?? []).filter((shelf) => shelf.id !== shelfId);
    for (const product of db.products) {
      if (product.shopId === shop.id && product.shelfId === shelfId) delete product.shelfId;
    }
    return { ok: true, message: "Category removed. Its products stay on the page." };
  }

  if (type === "removeProduct") {
    const access = shopWithPermission(db, user, body, session, "canManageProducts");
    const shop = access.shop ?? ownedShop(db, user, body, session);
    if (!shop && user.role !== "admin") return { ok: false, message: access.error || "That item is not on your stall." };
    const productId = typeof body.productId === "string" ? body.productId : "";
    const product = db.products.find((item) => item.id === productId);
    if (!product) return { ok: false, message: "Item not found." };
    if (user.role !== "admin" && product.shopId !== shop?.id) return { ok: false, message: "That item is not on your stall." };
    db.products = db.products.filter((item) => item.id !== productId);
    note(db, user, "removeProduct", `Removed product ${product.name}.`, { organizationId: shop?.organizationId, entityType: "product", entityId: product.id });
    return { ok: true, message: "Item removed." };
  }

  if (type === "editProduct") {
    const access = shopWithPermission(db, user, body, session, "canManageProducts");
    const shop = access.shop ?? ownedShop(db, user, body, session);
    if (!shop) return { ok: false, message: access.error || "That item is not on your stall." };
    const productId = typeof body.productId === "string" ? body.productId : "";
    const product = db.products.find((item) => item.id === productId);
    if (!product || (user.role !== "admin" && product.shopId !== shop.id)) {
      return { ok: false, message: "Product not found on your stall." };
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const price = typeof body.price === "number" ? body.price : Number(body.price);
    if (name) product.name = name;
    if (Number.isFinite(price) && price > 0) product.price = Math.round(price);
    if (typeof body.detail === "string") product.detail = body.detail.trim();
    if (body.shelfId !== undefined) {
      const shelfId = String(body.shelfId || "");
      if (shelfId && (shop.shelves ?? []).some((s) => s.id === shelfId)) {
        product.shelfId = shelfId;
      } else {
        delete product.shelfId;
      }
    }
    if (typeof body.category === "string" && body.category.trim()) {
      product.category = body.category.trim();
    }
    if (body.stock !== undefined) {
      product.stock = typeof body.stock === "number" ? body.stock : (Number(body.stock) || 0);
    }
    if (body.discountPrice !== undefined) {
      product.discountPrice = body.discountPrice ? Number(body.discountPrice) : undefined;
    }
    if (typeof body.sku === "string") {
      product.sku = body.sku.trim();
    }
    if (typeof body.image === "string") {
      product.image = body.image.trim();
    }
    if (typeof body.attributes === "object" && body.attributes !== null) {
      product.attributes = { ...(product.attributes || {}), ...(body.attributes as Record<string, string | number>) };
    }
    return { ok: true, message: `Updated ${product.name}.` };
  }

  if (type === "editShelf") {
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "That stall is not yours." };
    const shelfId = typeof body.shelfId === "string" ? body.shelfId : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2) return { ok: false, message: "Enter a valid category name." };
    const shelf = (shop.shelves ?? []).find((s) => s.id === shelfId);
    if (!shelf) return { ok: false, message: "Category not found." };
    shelf.name = name.slice(0, 40);
    return { ok: true, message: `Category renamed to ${name}.` };
  }

  if (type === "syncStallToWebsite") {
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "Create and publish your stall first." };
    const stallProducts = db.products.filter((p) => p.shopId === shop.id);
    const shelves = shop.shelves ?? [];

    const industryMap: Record<string, string> = {
      Jewellery: "jewellery",
      Fashion: "fashion",
      Craft: "general_commerce",
      Plants: "retail",
      Food: "retail",
      Art: "general_commerce",
      Books: "retail",
    };
    const ind = (industryMap[shop.category] || "retail") as import("../builder/types").CommerceIndustry;

    if (!shop.websiteConfig) {
      shop.websiteConfig = getPresetForIndustry(ind, shop.name);
    }

    const categoryItems =
      shelves.length > 0
        ? shelves.map((s) => ({
          title: s.name,
          count: `${stallProducts.filter((p) => p.shelfId === s.id).length} items`,
          image: "/media/jewellery.jpg",
        }))
        : [{ title: shop.category, count: `${stallProducts.length} items`, image: "/media/jewellery.jpg" }];

    const productItems =
      stallProducts.length > 0
        ? stallProducts.map((p) => ({
          name: p.name,
          title: p.name,
          price: `₹${p.price.toLocaleString("en-IN")}`,
          detail: p.detail || `${shop.category} collection`,
          image: "/media/jewellery.jpg",
        }))
        : [];

    for (const page of shop.websiteConfig.pages) {
      for (const sec of page.sections) {
        if (sec.typeKey === "shop_by_category" || sec.typeKey === "featured_collections") {
          sec.content.items = categoryItems;
        }
        if (
          sec.typeKey === "product_grid" ||
          sec.typeKey === "best_sellers" ||
          sec.typeKey === "featured_products" ||
          sec.typeKey === "new_arrivals"
        ) {
          if (productItems.length > 0) sec.content.items = productItems;
        }
      }
    }
    return {
      ok: true,
      message: `Synced ${shelves.length} categories and ${stallProducts.length} products to your boutique website!`,
    };
  }

  if (type === "addExpense") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can record expenses." };
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const amount = Number(body.amount) || 0;
    if (!title || amount <= 0) return { ok: false, message: "Add an expense title and valid amount." };
    const category = typeof body.category === "string" ? body.category : "other";
    shop.expenses ??= [];
    const newExp: import("../types").StallerExpense = {
      id: id("exp"),
      shopId: shop.id,
      title,
      category: category as import("../types").StallerExpense["category"],
      amount: Math.round(amount),
      date: typeof body.date === "string" && body.date ? body.date : new Date().toISOString(),
      marketEventId: typeof body.marketEventId === "string" ? body.marketEventId : undefined,
      notes: typeof body.notes === "string" ? body.notes.trim() : undefined,
    };
    shop.expenses.unshift(newExp);
    return { ok: true, message: `Recorded expense of ₹${Math.round(amount)} for ${title}.` };
  }

  if (type === "removeExpense") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can remove expenses." };
    const expenseId = String(body.expenseId ?? "");
    shop.expenses = (shop.expenses ?? []).filter((exp) => exp.id !== expenseId);
    return { ok: true, message: "Expense entry removed." };
  }

  if (type === "addCounterSale") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can record offline sales." };
    const title = typeof body.title === "string" ? body.title.trim() : "Counter Cash/UPI Sale";
    const amount = Number(body.amount) || 0;
    if (amount <= 0) return { ok: false, message: "Enter a valid sale amount." };
    shop.counterSales ??= [];
    const newSale: import("../types").StallSaleEntry = {
      id: id("sale"),
      shopId: shop.id,
      title,
      amount: Math.round(amount),
      date: typeof body.date === "string" && body.date ? body.date : new Date().toISOString(),
      marketEventId: typeof body.marketEventId === "string" ? body.marketEventId : undefined,
      paymentMode: (body.paymentMode as "cash" | "upi" | "card") || "upi",
    };
    shop.counterSales.unshift(newSale);
    return { ok: true, message: `Recorded counter sale of ₹${Math.round(amount)}.` };
  }

  if (type === "removeCounterSale") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can remove sales." };
    const saleId = String(body.saleId ?? "");
    shop.counterSales = (shop.counterSales ?? []).filter((s) => s.id !== saleId);
    return { ok: true, message: "Counter sale entry removed." };
  }

  if (type === "addCoupon") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can create coupons." };
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const title = typeof body.title === "string" ? body.title.trim() : code;
    const discountType = body.discountType === "flat" ? "flat" : "percentage";
    const discountValue = Number(body.discountValue) || 0;
    const minOrderValue = Number(body.minOrderValue) || 0;
    if (code.length < 3) return { ok: false, message: "Coupon code must be at least 3 characters." };
    if (discountValue <= 0) return { ok: false, message: "Enter a valid discount value." };
    shop.coupons ??= [];
    if (shop.coupons.some((c) => c.code === code)) return { ok: false, message: `Coupon ${code} already exists.` };
    const newCoupon: import("../types").StallCoupon = {
      id: id("cpn"),
      shopId: shop.id,
      code,
      title,
      discountType,
      discountValue,
      minOrderValue,
      active: true,
      validUntil: typeof body.validUntil === "string" ? body.validUntil : undefined,
    };
    shop.coupons.push(newCoupon);
    return { ok: true, message: `Created coupon ${code} (${discountType === "percentage" ? `${discountValue}% off` : `₹${discountValue} off`}).` };
  }

  if (type === "toggleCoupon") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can toggle coupons." };
    const couponId = String(body.couponId ?? "");
    const coupon = (shop.coupons ?? []).find((c) => c.id === couponId);
    if (!coupon) return { ok: false, message: "Coupon not found." };
    coupon.active = typeof body.active === "boolean" ? body.active : !coupon.active;
    return { ok: true, message: `Coupon ${coupon.code} is now ${coupon.active ? "active" : "paused"}.` };
  }

  if (type === "removeCoupon") {
    const shop = db.shops.find((item) => item.ownerId === user.id) || (user.role === "admin" && db.shops.find((s) => s.id === body.shopId));
    if (!shop) return { ok: false, message: "Only the stall owner can delete coupons." };
    const couponId = String(body.couponId ?? "");
    shop.coupons = (shop.coupons ?? []).filter((c) => c.id !== couponId);
    return { ok: true, message: "Coupon removed." };
  }

  if (type === "placeOrder") {
    const step = submitOrder(state(), {
      id: id("ord"),
      shopId: String(body.shopId ?? ""),
      lines: Array.isArray(body.lines)
        ? (body.lines as { productId: string; qty: number; name?: string; price?: number }[])
        : [],
      address: String(body.address ?? ""),
      area: String(body.area ?? ""),
      note: String(body.note ?? ""),
      name: String(body.name ?? user.name),
      phone: String(body.phone ?? user.phone),
      couponCode: typeof body.couponCode === "string" ? body.couponCode : undefined,
      now: new Date(),
    });
    if (step.result.ok) {
      absorb(db, step.state);
      note(db, user, "order", `Placed an order at ${String(body.shopId ?? "a stall")}`);
    }
    return step.result;
  }

  if (type === "moveOrder") {
    const step = moveOrder(state(), String(body.orderId ?? ""), body.to as OrderStatus);
    if (step.result.ok) {
      absorb(db, step.state);
      note(db, user, "order", `Moved ${String(body.orderId ?? "an order")} to ${String(body.to ?? "")}`);
    }
    return step.result;
  }

  if (type === "updateOrderTracking") {
    const order = db.orders.find((item) => item.id === String(body.orderId ?? ""));
    if (!order) return { ok: false, message: "Order not found." };
    const shop = db.shops.find((item) => item.ownerId === user.id);
    if (user.role !== "admin" && order.shopId !== shop?.id) {
      return { ok: false, message: "Only the seller or admin can update delivery tracking." };
    }
    order.courierName = typeof body.courierName === "string" ? body.courierName.trim() : order.courierName;
    order.trackingCode = typeof body.trackingCode === "string" ? body.trackingCode.trim() : order.trackingCode;
    order.trackingUrl = typeof body.trackingUrl === "string" ? body.trackingUrl.trim() : order.trackingUrl;
    note(db, user, "order", `Added tracking ${order.trackingCode || ""} on ${order.id}`);
    return { ok: true, message: "Delivery tracking details saved." };
  }

  if (type === "requestOrderReturn") {
    const order = db.orders.find((item) => item.id === String(body.orderId ?? ""));
    if (!order) return { ok: false, message: "Order not found." };
    if (user.role !== "admin" && order.customerId !== user.id) {
      return { ok: false, message: "You can only request a return on your own order." };
    }
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 4) return { ok: false, message: "Add a short reason for return/refund." };
    order.returnRequest = {
      reason,
      status: "requested",
      requestedAt: new Date().toISOString(),
    };
    note(db, user, "order", `Return requested on ${order.id}`);
    return { ok: true, message: "Return/refund request submitted to seller." };
  }

  if (type === "resolveOrderReturn") {
    const order = db.orders.find((item) => item.id === String(body.orderId ?? ""));
    if (!order || !order.returnRequest) return { ok: false, message: "Return request not found." };
    const shop = db.shops.find((item) => item.ownerId === user.id);
    if (user.role !== "admin" && order.shopId !== shop?.id) {
      return { ok: false, message: "Only the seller or admin can update return status." };
    }
    const nextStatus = body.status;
    if (nextStatus !== "approved" && nextStatus !== "refunded" && nextStatus !== "rejected") {
      return { ok: false, message: "Invalid return resolution status." };
    }
    const prevStatus = order.returnRequest.status;
    order.returnRequest.status = nextStatus;
    if (typeof body.note === "string" && body.note.trim()) {
      order.returnRequest.note = body.note.trim();
    }
    if (prevStatus === "requested" && (nextStatus === "approved" || nextStatus === "refunded")) {
      db.stockMovements ??= [];
      const nowIso = new Date().toISOString();
      for (const line of order.lines) {
        const prod = db.products.find((p) => p.id === line.productId);
        if (prod) {
          const baseStock = typeof prod.stock === "number" ? prod.stock : 10;
          prod.stock = baseStock + line.qty;
          db.stockMovements.push({
            id: id("stk"),
            shopId: prod.shopId,
            productId: prod.id,
            productName: prod.name,
            delta: line.qty,
            type: "return",
            reason: `Return ${nextStatus} for Order #${order.id.slice(-6).toUpperCase()}`,
            at: nowIso,
          });
        }
      }
    }
    note(db, user, "order", `Return ${nextStatus} for ${order.id}`);
    return { ok: true, message: `Return marked ${nextStatus}.` };
  }

  if (type === "placeBooking") {
    const activeOrg = resolveActiveOrganization(db, user, session);
    if (user.role !== "seller" && user.role !== "admin" && !activeOrg?.linkedShopId) {
      return { ok: false, message: "Log in as a staller to apply for a stall." };
    }
    if (!user.businessName.trim()) return { ok: false, message: "Add your stall name in Account before you apply." };
    const bkId = id("bk");
    const step = placeBooking(state(), events, {
      eventId: String(body.eventId ?? ""),
      stallTypeId: String(body.stallTypeId ?? ""),
      stallNumber: typeof body.stallNumber === "string" ? body.stallNumber : undefined,
      fssai: typeof body.fssai === "string" ? body.fssai : undefined,
      id: bkId,
      now: new Date(),
    });
    if (step.result.ok) {
      absorb(db, step.state);
      const created = db.bookings.find((b) => b.id === bkId);
      if (created) {
        created.vendorOrgId = activeOrg?.id;
        const evOrg = (db.organizations ?? []).find((o) => o.linkedHostId === created.hostId);
        created.organizerOrgId = evOrg?.id;
        if (activeOrg) {
          note(db, user, "placeBooking", `Applied for ${created.stallName} at ${created.eventTitle}.`, {
            organizationId: activeOrg.id,
            entityType: "event_participation",
            entityId: created.id,
          });
        }
        // Mirror booking into Event Planner layoutItems so /events/[slug]/admin & P&L see it
        const matchingPlan = (db.eventPlans ?? []).find(
          (p) => p.linkedEventSlug === created.eventSlug || p.id === created.eventId
        );
        if (matchingPlan) {
          db.layoutItems ??= [];
          const matchingStall =
            (created.stallNumber
              ? db.layoutItems.find(
                  (i) => i.planId === matchingPlan.id && i.kind === "stall" && i.label === created.stallNumber
                )
              : undefined) ||
            db.layoutItems.find(
              (i) => i.planId === matchingPlan.id && i.kind === "stall" && i.status === "available"
            );
          if (matchingStall) {
            matchingStall.status = created.status === "confirmed" ? "booked" : "reserved";
            matchingStall.vendorName = created.businessName;
            matchingStall.vendorPhone = user.phone;
            matchingStall.vendorCategory = created.category;
            matchingStall.vendorOrgId = activeOrg?.id;
            matchingStall.updatedAt = new Date().toISOString();
          }
        }
      }
    }
    return step.result;
  }

  if (type === "payDeposit" || type === "payBalance" || type === "cancelBooking") {
    const bookingId = String(body.bookingId ?? "");
    const booking = db.bookings.find((item) => item.id === bookingId);
    if (!booking || !ownsBooking(user, booking.sellerId)) return { ok: false, message: "That booking is not yours." };
    const step =
      type === "payDeposit"
        ? payDeposit(state(), events, { bookingId, now: new Date() })
        : type === "payBalance"
          ? payBalance(state(), bookingId)
          : cancelBooking(state(), { bookingId, now: new Date() });
    if (step.result.ok) absorb(db, step.state);
    return step.result;
  }

  if (type === "accept" || type === "decline" || type === "offerWaitlist") {
    const bookingId = String(body.bookingId ?? "");
    const booking = db.bookings.find((item) => item.id === bookingId);
    const hostId =
      booking?.hostId ??
      events.find((event) => event.roster.some((row) => row.id === bookingId))?.host.id ??
      "";
    if (!hostOwns(user, hostId)) return { ok: false, message: "Only the host of this market can decide." };
    const step =
      type === "accept"
        ? acceptRequest(state(), events, bookingId)
        : type === "decline"
          ? declineRequest(state(), events, bookingId)
          : offerWaitlist(state(), events, bookingId);
    if (step.result.ok) {
      absorb(db, step.state);
      note(db, user, "stall", `${type} ${booking?.businessName ?? "a stall"}`);
    }
    return step.result;
  }

  if (type === "blockStall") {
    const hostId = String(body.hostId ?? "");
    if (!hostOwns(user, hostId)) return { ok: false, message: "Only that host can block a stall." };
    absorb(db, blockStall(state(), events, hostId, String(body.businessName ?? "")));
    return { ok: true, message: "Stall blocked for your future markets." };
  }

  if (type === "setArrival") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only a host marks arrivals." };
    const key = String(body.id ?? "");
    const booking = db.bookings.find((item) => item.id === key);
    const hostId =
      booking?.hostId ??
      events.find((ev) => ev.roster.some((row) => row.id === key))?.host.id ??
      "";
    if (!hostId || !hostOwns(user, hostId)) {
      return { ok: false, message: "Only the host of this market can update arrivals." };
    }
    const arrival = body.arrival === "in" || body.arrival === "no_show" ? body.arrival : null;
    if (arrival) db.arrivals[key] = arrival;
    else delete db.arrivals[key];
    return { ok: true, message: "Arrival updated." };
  }

  if (type === "announce") {
    const event = events.find((item) => item.id === body.eventId);
    if (!event || !hostOwns(user, event.host.id)) return { ok: false, message: "Only the host can post on this board." };
    const step = postAnnouncement(state(), {
      eventId: event.id,
      text: String(body.text ?? ""),
      id: id("note"),
      now: new Date(),
    });
    if (step.result.ok) absorb(db, step.state);
    return step.result;
  }

  if (type === "assignShow") {
    const showId = String(body.showId ?? "");
    const event = events.find((item) => item.shows.some((show) => show.id === showId));
    if (!event || !hostOwns(user, event.host.id)) return { ok: false, message: "Only the host can book a show." };
    const step = assignShow(state(), events, {
      showId,
      partnerName: String(body.partnerName ?? ""),
      fee: Number(body.fee) || 0,
    });
    if (step.result.ok) absorb(db, step.state);
    return step.result;
  }

  if (type === "savePlace") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only a host can add a place." };
    const place = body.place as Place | undefined;
    if (!place || typeof place.id !== "string" || typeof place.name !== "string" || !place.name.trim()) {
      return { ok: false, message: "Name the place." };
    }
    const next: Place = { ...place, name: place.name.trim(), ownerId: user.role === "admin" ? place.ownerId || user.id : user.id };
    const index = db.places.findIndex((item) => item.id === next.id);
    if (index >= 0) {
      if (db.places[index].ownerId !== user.id && user.role !== "admin") return { ok: false, message: "That place belongs to another host." };
      db.places[index] = next;
    } else db.places.push(next);
    return { ok: true, message: "Place saved." };
  }

  if (type === "removePlace") {
    const placeId = String(body.placeId ?? "");
    const place = db.places.find((item) => item.id === placeId);
    if (!place) return { ok: false, message: "Place not found." };
    if (place.ownerId !== user.id && user.role !== "admin") return { ok: false, message: "That place belongs to another host." };
    db.places = db.places.filter((item) => item.id !== placeId);
    return { ok: true, message: "Place removed." };
  }

  if (type === "publish") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only a host can publish a market." };
    const event = body.event as MarketEvent | undefined;
    if (!event || typeof event.id !== "string" || typeof event.slug !== "string" || !event.title?.trim()) {
      return { ok: false, message: "That market is incomplete." };
    }
    if (db.customEvents.some((item) => item.id === event.id || item.slug === event.slug)) {
      return { ok: false, message: "That market is already published." };
    }
    const place = body.place as Place | undefined;
    if (place && typeof place.id === "string" && !db.places.some((item) => item.id === place.id)) {
      db.places.push({ ...place, ownerId: user.id });
    }
    db.customEvents.push({
      ...event,
      expectedBuyers: Number.isFinite(Number(event.expectedBuyers)) && Number(event.expectedBuyers) > 0 ? Math.round(Number(event.expectedBuyers)) : undefined,
      host: {
        ...event.host,
        id: user.hostId || event.host.id,
        name: user.name,
        kind: user.hostKind,
      },
    });
    return { ok: true, message: "Market published." };
  }

  if (type === "updateFloorPlan") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only event hosts can customize the floor plan." };
    const eventId = String(body.eventId ?? "");
    let event = db.customEvents.find((e) => e.id === eventId);
    if (!event) {
      const catalogEvent = events.find((e) => e.id === eventId);
      if (catalogEvent) {
        event = { ...catalogEvent, stallTypes: JSON.parse(JSON.stringify(catalogEvent.stallTypes)), roster: [...catalogEvent.roster] };
        db.customEvents.push(event);
      }
    }
    if (!event) return { ok: false, message: "Event not found." };
    if (!hostOwns(user, event.host.id)) return { ok: false, message: "You can only manage your own event floor plan." };

    if (Array.isArray(body.stallTypes)) {
      event.stallTypes = body.stallTypes as StallType[];
    }
    if (Array.isArray(body.passes)) {
      event.passes = body.passes as import("../types").EventPassTier[];
    }
    if (typeof body.fcfsEnabled === "boolean") {
      event.fcfsEnabled = body.fcfsEnabled;
    }
    if (body.floorLayout && typeof body.floorLayout === "object") {
      event.floorLayout = body.floorLayout as FloorLayout;
    }
    if (body.websiteConfig && typeof body.websiteConfig === "object") {
      event.websiteConfig = body.websiteConfig as import("../builder/types").WebsiteConfig;
    }
    note(db, user, "updateFloorPlan", `Updated floor plan for ${event.title}`);
    return { ok: true, message: `Floor plan and stall slots updated for ${event.title}.` };
  }

  if (type === "reserveSlot") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only event hosts can reserve slots." };
    const eventId = String(body.eventId ?? "");
    let event = db.customEvents.find((e) => e.id === eventId);
    if (!event) {
      const catalogEvent = events.find((e) => e.id === eventId);
      if (catalogEvent) {
        event = { ...catalogEvent, stallTypes: JSON.parse(JSON.stringify(catalogEvent.stallTypes)), roster: [...catalogEvent.roster] };
        db.customEvents.push(event);
      }
    }
    if (!event) return { ok: false, message: "Event not found." };
    if (!hostOwns(user, event.host.id)) return { ok: false, message: "You can only manage your own event floor plan." };

    const stallTypeId = String(body.stallTypeId ?? "");
    const slotNumber = String(body.slotNumber ?? "");
    const stall = event.stallTypes.find((s) => s.id === stallTypeId);
    if (!stall) return { ok: false, message: "Stall type not found." };

    stall.slotDetails ??= {};
    const detail: SlotDetail = {
      reservedForCategory: isCategory(body.reservedForCategory) ? body.reservedForCategory : undefined,
      reservedForStaller: typeof body.reservedForStaller === "string" ? body.reservedForStaller.trim() : undefined,
      isBlocked: Boolean(body.isBlocked),
      isVip: Boolean(body.isVip),
      notes: typeof body.notes === "string" ? body.notes.trim() : undefined,
    };
    if (!detail.reservedForCategory && !detail.reservedForStaller && !detail.isBlocked && !detail.isVip && !detail.notes) {
      delete stall.slotDetails[slotNumber];
    } else {
      stall.slotDetails[slotNumber] = detail;
    }

    note(db, user, "reserveSlot", `Updated reservation for slot ${slotNumber} in ${event.title}`);
    return { ok: true, message: `Slot ${slotNumber} reservation updated.` };
  }

  if (type === "addReview") {
    const rating = Number(body.rating);
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 400) : "";
    const kind = body.kind === "stall" || body.kind === "host" || body.kind === "app" ? body.kind : "product";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, message: "Pick a rating from 1 to 5." };

    if (kind === "product") {
      if (user.role !== "customer" && user.role !== "admin") return { ok: false, message: "Customers review items after delivery." };
      const orderId = String(body.orderId ?? "");
      const productId = String(body.productId ?? "");
      const order = db.orders.find((item) => item.id === orderId && item.customerId === user.id);
      if (!order) return { ok: false, message: "That order is not yours." };
      if (order.status !== "delivered") return { ok: false, message: "You can review an item after it is delivered." };
      const line = order.lines.find((item) => item.productId === productId);
      if (!line) return { ok: false, message: "That item was not in this order." };
      if (db.reviews.some((review) => review.orderId === orderId && review.productId === productId && review.userId === user.id && review.kind !== "stall")) {
        return { ok: false, message: "You already reviewed this item." };
      }
      db.reviews.unshift({
        id: id("rev"),
        kind: "product",
        userId: user.id,
        userName: user.name,
        shopId: order.shopId,
        productId,
        productName: line.name,
        orderId,
        rating,
        text,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, message: "Review posted." };
    }

    if (kind === "stall") {
      if (user.role !== "customer") return { ok: false, message: "Customers rate a stall after a delivery." };
      const shopId = String(body.shopId ?? "");
      const order = db.orders.find((item) => item.customerId === user.id && item.shopId === shopId && item.status === "delivered");
      if (!order) return { ok: false, message: "Rate the stall after an order has been delivered." };
      if (db.reviews.some((review) => review.kind === "stall" && review.userId === user.id && review.shopId === shopId)) {
        return { ok: false, message: "You already rated this stall." };
      }
      db.reviews.unshift({
        id: id("rev"),
        kind: "stall",
        userId: user.id,
        userName: user.name,
        shopId,
        productId: "",
        productName: order.shopName,
        orderId: order.id,
        rating,
        text,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, message: "Stall review posted." };
    }

    if (kind === "host") {
      if (user.role !== "seller") return { ok: false, message: "Stallers rate a host after a stall is confirmed." };
      const hostId = String(body.hostId ?? "");
      const booking = db.bookings.find((item) => item.sellerId === user.id && item.hostId === hostId && item.status === "confirmed");
      if (!booking) return { ok: false, message: "Get a stall confirmed with this host before you rate them." };
      if (db.reviews.some((review) => review.kind === "host" && review.userId === user.id && review.hostId === hostId)) {
        return { ok: false, message: "You already rated this host." };
      }
      db.reviews.unshift({
        id: id("rev"),
        kind: "host",
        userId: user.id,
        userName: user.name,
        shopId: "",
        hostId,
        productId: "",
        productName: booking.hostName,
        orderId: booking.id,
        rating,
        text,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, message: "Host review posted." };
    }

    if (user.role !== "seller") return { ok: false, message: "Stallers rate Gate once their stall is open." };
    if (!db.shops.some((shop) => shop.ownerId === user.id)) return { ok: false, message: "Open your stall, then tell us how Gate is working." };
    if (db.reviews.some((review) => review.kind === "app" && review.userId === user.id)) {
      return { ok: false, message: "You already rated Gate." };
    }
    db.reviews.unshift({
      id: id("rev"),
      kind: "app",
      userId: user.id,
      userName: user.name,
      shopId: "",
      productId: "",
      productName: "Gate",
      orderId: "",
      rating,
      text,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, message: "Thanks. That review is on the admin desk." };
  }

  if (type === "openTicket") {
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const message = typeof body.body === "string" ? body.body.trim() : "";
    if (subject.length < 4) return { ok: false, message: "Add a short subject." };
    if (message.length < 8) return { ok: false, message: "Tell support what happened." };
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    let linkedShopId = typeof body.shopId === "string" ? body.shopId : undefined;
    let linkedShopName: string | undefined;
    if (orderId) {
      const order = db.orders.find((item) => item.id === orderId);
      const shop = db.shops.find((item) => item.ownerId === user.id);
      const related =
        order &&
        (order.customerId === user.id || order.shopId === shop?.id || user.role === "admin" || user.role === "host");
      if (!related) return { ok: false, message: "That order is not on your account." };
      linkedShopId = order.shopId;
      linkedShopName = order.shopName;
    } else if (linkedShopId) {
      const targetShop = db.shops.find((item) => item.id === linkedShopId);
      linkedShopName = targetShop?.name;
    }
    const category =
      body.category === "delivery" ||
      body.category === "refund" ||
      body.category === "stall_domain" ||
      body.category === "event_host"
        ? body.category
        : "other";
    const priority = body.priority === "urgent" ? "urgent" : "normal";
    db.tickets.unshift({
      id: id("tkt"),
      userId: user.id,
      userName: user.name,
      role: user.role,
      orderId,
      shopId: linkedShopId,
      shopName: linkedShopName,
      category,
      priority,
      subject,
      body: message,
      status: "open",
      createdAt: new Date().toISOString(),
      replies: [],
    });
    return { ok: true, message: "Complaint sent. Support can see it on this page." };
  }

  if (type === "replyTicket") {
    const ticket = db.tickets.find((item) => item.id === body.ticketId);
    if (!ticket) return { ok: false, message: "Complaint not found." };
    if (!canHandleTicket(db, user, ticket)) return { ok: false, message: "That complaint is not on your desk." };
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (text.length < 2) return { ok: false, message: "Write a reply." };
    ticket.replies.push({ id: id("reply"), author: user.name, role: user.role, text: text.slice(0, 800), createdAt: new Date().toISOString() });
    if (ticket.status === "open") ticket.status = "in_progress";
    return { ok: true, message: "Reply sent." };
  }

  if (type === "setTicketStatus") {
    const ticket = db.tickets.find((item) => item.id === body.ticketId);
    if (!ticket) return { ok: false, message: "Complaint not found." };
    if (!canResolveTicket(db, user, ticket)) return { ok: false, message: "Only admin or the target merchant can change complaint status." };
    const status = body.status;
    if (status !== "open" && status !== "in_progress" && status !== "resolved") return { ok: false, message: "Unknown status." };
    ticket.status = status as TicketStatus;
    return { ok: true, message: `Complaint marked ${status.replace("_", " ")}.` };
  }

  if (type === "setActive") {
    if (user.role !== "admin") return { ok: false, message: "Only admin can pause an account." };
    const target = db.users.find((item) => item.id === body.userId);
    if (!target) return { ok: false, message: "Account not found." };
    if (target.id === user.id) return { ok: false, message: "You cannot pause your own admin login." };
    target.active = Boolean(body.active);
    if (!target.active) db.sessions = db.sessions.filter((session) => session.userId !== target.id);
    note(db, user, "account", target.active ? `Restored ${target.name}` : `Paused ${target.name}`);
    return { ok: true, message: target.active ? `${target.name} can log in again.` : `${target.name} is paused.` };
  }

  if (type === "repeatEvent") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only a host can run a date again." };
    const source = events.find((item) => item.id === String(body.eventId ?? ""));
    if (!source) return { ok: false, message: "That market is not listed." };
    if (!hostOwns(user, source.host.id)) return { ok: false, message: "You can only repeat a market you host." };
    const date = String(body.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < kolkataToday()) return { ok: false, message: "Pick today or a later date." };
    const hostId = user.hostId || source.host.id;
    const clash = events.some((item) => item.date === date && item.venue.id === source.venue.id && item.host.id === hostId);
    if (clash) return { ok: false, message: "You already have a market at this place on that date." };
    const nextId = id("mkt");
    db.customEvents.push({
      ...source,
      expectedBuyers: source.expectedBuyers,
      id: nextId,
      slug: `${slugify(source.title)}-${date}-${nextId.slice(-4)}`,
      date,
      roster: [],
      board: [`Back by request. Same floor as ${source.title}.`],
      shows: source.shows.map((show) => ({ ...show, id: `${nextId}-${slugify(show.role)}`, status: "open" as const, partner: undefined })),
      host: { ...source.host, id: hostId, name: user.name, kind: user.hostKind },
      summary: `${source.venue.name} is opening stalls again on this date.`,
    });
    return { ok: true, message: "The next date is live. Stallers can apply." };
  }

  /* ------------------- GATE V4.0 NEW ACTIONS ------------------- */
  if (type === "addStaff") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Only business owners can invite staff." };
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "Create your shop profile before adding staff." };
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const role: StaffRole =
      body.role === "manager" || body.role === "inventory_clerk" || body.role === "designer"
        ? body.role
        : "cashier";
    const rawPerms = typeof body.permissions === "object" && body.permissions !== null ? (body.permissions as Record<string, boolean>) : {};
    const perms: StaffPermissions = {
      canManageProducts: Boolean(rawPerms.canManageProducts ?? true),
      canViewFinances: Boolean(rawPerms.canViewFinances ?? false),
      canOperatePOS: Boolean(rawPerms.canOperatePOS ?? true),
      canEditDesign: Boolean(rawPerms.canEditDesign ?? false),
      canManageOrders: Boolean(rawPerms.canManageOrders ?? true),
    };
    if (name.length < 2) return { ok: false, message: "Staff member name is required." };
    if (!email.includes("@")) return { ok: false, message: "Valid staff email is required." };

    db.staff ??= [];
    const newStaff = {
      id: id("stf"),
      shopId: shop.id,
      name,
      email,
      phone,
      role,
      permissions: perms,
      status: "active" as const,
      createdAt: new Date().toISOString(),
    };
    db.staff.push(newStaff);
    return { ok: true, message: `Staff member ${name} added with ${role} access.` };
  }

  if (type === "removeStaff") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Unauthorized." };
    const staffId = String(body.staffId ?? "");
    const staffMember = (db.staff ?? []).find((s) => s.id === staffId);
    if (!staffMember) return { ok: false, message: "Staff member not found." };
    const shop = db.shops.find((s) => s.id === staffMember.shopId);
    if (user.role !== "admin" && shop?.ownerId !== user.id) {
      return { ok: false, message: "That staff member belongs to another shop." };
    }
    db.staff = (db.staff ?? []).filter((s) => s.id !== staffId);
    return { ok: true, message: "Staff member removed." };
  }

  if (type === "updateStaff") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Unauthorized." };
    const staffId = String(body.staffId ?? "");
    const staffMember = (db.staff ?? []).find((s) => s.id === staffId);
    if (!staffMember) return { ok: false, message: "Staff member not found." };
    const shop = db.shops.find((s) => s.id === staffMember.shopId);
    if (user.role !== "admin" && shop?.ownerId !== user.id) {
      return { ok: false, message: "That staff member belongs to another shop." };
    }
    if (body.role && typeof body.role === "string") staffMember.role = body.role as StaffRole;
    if (typeof body.permissions === "object" && body.permissions !== null) {
      staffMember.permissions = { ...staffMember.permissions, ...(body.permissions as Partial<StaffPermissions>) };
    }
    if (body.status === "active" || body.status === "invited" || body.status === "suspended") {
      staffMember.status = body.status;
    }
    return { ok: true, message: "Staff permissions updated." };
  }

  if (type === "adjustStock") {
    const access = shopWithPermission(db, user, body, session, "canManageProducts");
    if (access.error && user.role !== "admin") return { ok: false, message: access.error };
    const productId = String(body.productId ?? "");
    const delta = Number(body.delta ?? 0);
    const reason = String(body.reason ?? "Manual adjustment");
    const mType: "received" | "sale" | "adjustment" | "return" | "waste" =
      body.movementType === "received" || body.movementType === "sale" || body.movementType === "return" || body.movementType === "waste"
        ? body.movementType
        : "adjustment";
    const product = db.products.find((p) => p.id === productId);
    if (!product) return { ok: false, message: "Product not found." };
    const shop = db.shops.find((s) => s.id === product.shopId);
    if (user.role !== "admin" && shop?.id !== access.shop?.id && shop?.ownerId !== user.id) {
      return { ok: false, message: "That product belongs to another shop." };
    }

    product.stock = Math.max(0, (product.stock ?? 0) + delta);
    db.stockMovements ??= [];
    db.stockMovements.push({
      id: id("stk"),
      shopId: product.shopId,
      productId: product.id,
      productName: product.name,
      delta,
      type: mType,
      reason,
      at: new Date().toISOString(),
    });
    return { ok: true, message: `Stock for ${product.name} updated to ${product.stock} units.` };
  }

  if (type === "bulkImportProducts") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Unauthorized." };
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "Create your shop profile before importing products." };
    const items = Array.isArray(body.products) ? body.products : [];
    if (items.length === 0) return { ok: false, message: "No items to import." };

    let importedCount = 0;
    for (const item of items) {
      if (!item.name || !item.price) continue;
      db.products.push({
        id: id("prd"),
        shopId: shop.id,
        name: String(item.name).trim(),
        price: Number(item.price) || 0,
        detail: String(item.detail ?? ""),
        category: String(item.category ?? shop.category),
        brand: String(item.brand ?? shop.name),
        stock: Number(item.stock) || 0,
        sku: item.sku ? String(item.sku) : undefined,
        barcode: item.barcode ? String(item.barcode) : undefined,
        costPrice: item.costPrice ? Number(item.costPrice) : undefined,
        lowStockAlert: item.lowStockAlert ? Number(item.lowStockAlert) : 5,
        unit: item.unit ? String(item.unit) : "piece",
      });
      importedCount++;
    }
    return { ok: true, message: `Successfully imported ${importedCount} products into your catalogue.` };
  }

  if (type === "createInvoice") {
    const access = shopWithPermission(db, user, body, session, "canOperatePOS");
    const shop = access.shop ?? ownedShop(db, user, body, session);
    if (!shop) return { ok: false, message: access.error || "Create your shop profile before generating invoices." };

    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) return { ok: false, message: "Add at least one line item." };

    const customerName = String(body.customerName ?? "Walk-in Customer").trim();
    const customerPhone = body.customerPhone ? String(body.customerPhone).trim() : undefined;
    const paymentMode: "cash" | "upi" | "card" =
      body.paymentMode === "cash" || body.paymentMode === "card" ? body.paymentMode : "upi";
    const subtotal = Number(body.subtotal ?? 0);
    const taxTotal = Number(body.taxTotal ?? 0);
    const grandTotal = Number(body.grandTotal ?? subtotal + taxTotal);

    // Validate stock before recording invoice/sale
    for (const it of items) {
      const qty = Math.max(1, Number(it.qty) || 1);
      const prod =
        (it.productId ? db.products.find((p) => p.id === it.productId) : undefined) ??
        db.products.find(
          (p) => p.shopId === shop.id && p.name.toLowerCase() === String(it.name || "").trim().toLowerCase()
        );
      if (prod && typeof prod.stock === "number" && prod.stock < qty) {
        return {
          ok: false,
          message:
            prod.stock <= 0
              ? `"${prod.name}" is out of stock.`
              : `Only ${prod.stock} unit(s) of "${prod.name}" left in stock.`,
        };
      }
    }

    db.invoices ??= [];
    const invoiceNum = `INV-${new Date().getFullYear()}-${(db.invoices.length + 1).toString().padStart(4, "0")}`;
    const newInvoice = {
      id: id("inv"),
      invoiceNumber: invoiceNum,
      shopId: shop.id,
      customerName,
      customerPhone,
      customerGstin: body.customerGstin ? String(body.customerGstin) : undefined,
      items,
      subtotal,
      taxTotal,
      grandTotal,
      paymentMode,
      status: "paid" as const,
      createdAt: new Date().toISOString(),
      notes: body.notes ? String(body.notes) : undefined,
    };
    db.invoices.push(newInvoice);

    // Also auto-record a counter sale for stall P&L ledger integration
    shop.counterSales ??= [];
    shop.counterSales.push({
      id: id("sale"),
      shopId: shop.id,
      title: `POS Receipt #${invoiceNum} (${customerName})`,
      amount: grandTotal,
      date: kolkataToday(),
      paymentMode,
    });

    // Deduct stock for matching products and log inventory movement
    db.stockMovements ??= [];
    for (const it of items) {
      const qty = Math.max(1, Number(it.qty) || 1);
      const prod =
        (it.productId ? db.products.find((p) => p.id === it.productId) : undefined) ??
        db.products.find(
          (p) => p.shopId === shop.id && p.name.toLowerCase() === String(it.name || "").trim().toLowerCase()
        );
      if (prod) {
        const currentStock = typeof prod.stock === "number" ? prod.stock : 10;
        prod.stock = Math.max(0, currentStock - qty);
        db.stockMovements.push({
          id: id("stk"),
          shopId: shop.id,
          productId: prod.id,
          productName: prod.name,
          delta: -qty,
          type: "sale",
          reason: `POS Receipt #${invoiceNum}`,
          at: new Date().toISOString(),
        });
      }
    }

    return {
      ok: true,
      message: `Receipt #${invoiceNum} generated and recorded.`,
      invoiceId: newInvoice.id,
      invoiceNumber: invoiceNum,
      invoice: newInvoice,
    };
  }

  if (type === "createLead") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Unauthorized." };
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "Create your shop profile before adding leads." };

    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    if (!name || !phone) return { ok: false, message: "Lead name and phone are required." };

    db.leads ??= [];
    const source: "website_enquiry" | "stall_visit" | "whatsapp" | "social_campaign" | "marketplace" =
      body.source === "website_enquiry" || body.source === "whatsapp" || body.source === "social_campaign" || body.source === "marketplace"
        ? body.source
        : "stall_visit";
    const stage: "new" | "contacted" | "interested" | "negotiating" | "converted" | "lost" =
      body.stage === "contacted" || body.stage === "interested" || body.stage === "negotiating" || body.stage === "converted" || body.stage === "lost"
        ? body.stage
        : "new";
    const newLead = {
      id: id("lead"),
      shopId: shop.id,
      name,
      phone,
      email: body.email ? String(body.email).trim() : undefined,
      source,
      stage,
      estimatedValue: body.estimatedValue ? Number(body.estimatedValue) : undefined,
      notes: body.notes ? String(body.notes) : undefined,
      createdAt: new Date().toISOString(),
    };
    db.leads.push(newLead);
    return { ok: true, message: `New lead for ${name} added to pipeline.` };
  }

  if (type === "updateLeadStage") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Unauthorized." };
    const leadId = String(body.leadId ?? "");
    const lead = (db.leads ?? []).find((l) => l.id === leadId);
    if (!lead) return { ok: false, message: "Lead not found." };
    const shop = db.shops.find((s) => s.id === lead.shopId);
    if (user.role !== "admin" && shop?.ownerId !== user.id) {
      return { ok: false, message: "That lead belongs to another shop." };
    }
    if (body.stage && typeof body.stage === "string") {
      lead.stage = body.stage as typeof lead.stage;
    }
    if (typeof body.name === "string" && body.name.trim()) lead.name = body.name.trim();
    if (typeof body.phone === "string" && body.phone.trim()) lead.phone = body.phone.trim();
    if (typeof body.email === "string") lead.email = body.email.trim() || undefined;
    if (body.estimatedValue !== undefined) lead.estimatedValue = Number(body.estimatedValue) || undefined;
    if (typeof body.notes === "string") lead.notes = body.notes;
    return { ok: true, message: `Lead updated (${lead.stage}).` };
  }

  if (type === "deleteLead") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Unauthorized." };
    const leadId = String(body.leadId ?? "");
    const lead = (db.leads ?? []).find((l) => l.id === leadId);
    if (!lead) return { ok: false, message: "Lead not found." };
    const shop = db.shops.find((s) => s.id === lead.shopId);
    if (user.role !== "admin" && shop?.ownerId !== user.id) {
      return { ok: false, message: "That lead belongs to another shop." };
    }
    db.leads = (db.leads ?? []).filter((l) => l.id !== leadId);
    return { ok: true, message: `Removed lead ${lead.name}.` };
  }

  if (type === "checkinStaller") {
    if (user.role !== "host" && user.role !== "admin") return { ok: false, message: "Only event hosts can check in stalls." };
    const bookingId = String(body.bookingId ?? "");
    const booking = db.bookings.find((item) => item.id === bookingId);
    const hostId =
      booking?.hostId ??
      events.find((ev) => ev.roster.some((row) => row.id === bookingId))?.host.id ??
      "";
    if (!hostId || !hostOwns(user, hostId)) {
      return { ok: false, message: "You can only check in stalls for your own market." };
    }
    const status: "in" | "no_show" = body.status === "no_show" ? "no_show" : "in";
    db.arrivals ??= {};
    db.arrivals[bookingId] = status;
    return { ok: true, message: `Stall checked in as ${status}.` };
  }

  if (type === "saveCustomCategories") {
    if (user.role !== "seller" && user.role !== "admin") return { ok: false, message: "Only sellers can manage custom catalog categories." };
    const shop = ownedShop(db, user, body);
    if (!shop) return { ok: false, message: "Create your shop profile first." };
    const rawCats = Array.isArray(body.categories) ? body.categories : [];
    const cleaned = Array.from(
      new Set(rawCats.map((c) => String(c || "").trim()).filter((c) => c.length > 0 && c.length <= 48))
    );
    shop.customCategories = cleaned;
    return { ok: true, message: "Custom categories saved." };
  }

  if (type === "savePayoutConfig") {
    if (user.role !== "seller" && user.role !== "host" && user.role !== "admin") {
      const activeOrg = resolveActiveOrganization(db, user, session);
      const mem = activeOrg ? userOrgMembership(db, user.id, activeOrg.id) : null;
      if (!hasOrgPermission(user, mem, "canViewFinances")) {
        return { ok: false, message: "Merchant, Host, or Finance permission required to update settlement credentials." };
      }
    }
    const cfg: import("../types").PayoutConfig = {
      legalName: String(body.legalName ?? "").trim(),
      upiId: String(body.upiId ?? "").trim(),
      bankAccount: String(body.bankAccount ?? "").trim(),
      ifsc: String(body.ifsc ?? "").trim().toUpperCase(),
      gstin: String(body.gstin ?? "").trim().toUpperCase(),
    };
    if (!cfg.legalName || !cfg.upiId) {
      return { ok: false, message: "Registered legal name and UPI VPA are required." };
    }
    user.payoutConfig = cfg;
    const shop = ownedShop(db, user, body, session) ?? db.shops.find((s) => s.ownerId === user.id);
    if (shop) shop.payoutConfig = cfg;
    note(db, user, "payout", `Updated settlement UPI ${cfg.upiId}`, {
      organizationId: shop?.organizationId,
      entityType: "payout_config",
      entityId: shop?.id ?? user.id,
    });
    return { ok: true, message: "Business payment & GST credentials saved." };
  }

  if (type === "savePlatformTaxonomy") {
    if (user.role !== "admin") return { ok: false, message: "Only admin can update platform categories." };
    const rawCats = Array.isArray(body.categories) ? body.categories : [];
    const cleaned = Array.from(
      new Set(rawCats.map((c) => String(c || "").trim()).filter((c) => c.length > 0 && c.length <= 48))
    );
    if (cleaned.length === 0) return { ok: false, message: "Keep at least one marketplace category." };
    db.platformCategories = cleaned;
    note(db, user, "taxonomy", `Updated ${cleaned.length} marketplace categories.`);
    return { ok: true, message: "Marketplace taxonomy updated." };
  }

  if (type === "saveAccountPlan") {
    if (user.role !== "admin") return { ok: false, message: "Only admin can change subscription plans." };
    const userId = String(body.userId ?? "").trim();
    const plan = String(body.plan ?? "").trim();
    if (!userId || !["Free", "Pro Studio", "Enterprise"].includes(plan)) {
      return { ok: false, message: "Valid account and subscription tier required." };
    }
    db.platformPlans ??= {
      user_kaju: "Pro Studio",
      user_aai: "Pro Studio",
      user_thread: "Enterprise",
      user_leaf: "Free",
    };
    db.platformPlans[userId] = plan;
    note(db, user, "plan", `Set ${userId} plan to ${plan}.`);
    return { ok: true, message: `Updated subscription tier for ${userId} to ${plan}.` };
  }

  return { ok: false, message: "Unknown action." };
}

export async function runAuth(kind: "signup" | "login", body: Record<string, unknown>) {
  return changeDb((db) => {
    const result = kind === "signup" ? signup(db, body) : login(db, body);
    return result;
  });
}

export async function runLogout(token: string | null) {
  await changeDb((db) => {
    logout(db, token);
    return true;
  });
}

export async function runAct(user: DbUser, body: Record<string, unknown>, token?: string | null) {
  return changeDb((db) => {
    const live = db.users.find((item) => item.id === user.id) ?? user;
    const session = sessionForToken(db, token ?? null);
    const result = perform(db, live, body, session);
    return { result, state: project(db, live, session) };
  });
}
