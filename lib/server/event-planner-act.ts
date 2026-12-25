import { changeDb, readDb, type Database, type DbUser } from "./db";
import type {
  EventPlan,
  LayoutItem,
  Pass,
  Offer,
  BookingOrder,
  PaymentRecord,
  Expense,
  VendorContact,
  StaffMemberPlan,
  GuestContact,
  SponsorPlan,
  RiskItem,
  TaskItem,
  ScheduleSlot,
  FullEventPlanData,
  VenueLayoutBlueprint,
  BlueprintPassTemplate,
  BlueprintOfferTemplate,
} from "../event-planner/types";
import type { EventPassTier, FloorLayout, MarketEvent, StallType } from "../types";
import { generateTemplatePlan, type TemplateId } from "../event-planner/templates";
import { createCopySetup, createExactCopy, calculateOfferDiscount } from "../event-planner/calculations";
import {
  applyBlueprintToPlanState,
  buildSyncedEventWebsiteConfig,
  buildUnifiedPlanForMarketEvent,
  buildVenueBlueprintFromPlan,
  convertFloorLayoutToLayoutItems,
  convertLayoutItemsToFloorLayout,
  sanitizeLayoutItemsForBlueprint,
} from "../event-planner/website-sync";
import { withCustomEvents } from "../catalog";
import { randomBytes } from "node:crypto";

function newUid(prefix: string): string {
  return `${prefix}-${randomBytes(4).toString("hex")}`;
}

type ActResult<T = unknown> = {
  ok: boolean;
  message: string;
  data?: T;
};

export function userCanManagePlan(user: DbUser, plan: { ownerId: string }): boolean {
  if (user.role === "admin") return true;
  if (user.role !== "host") return false;
  if (plan.ownerId === user.id) return true;
  if (user.hostId && plan.ownerId === user.hostId) return true;
  if (user.hostId === "host_amanora" && plan.ownerId === "user_host_amanora") return true;
  return false;
}

function authorizePlanAccess(
  db: Database,
  user: DbUser,
  planId: string
): { ok: true; plan: EventPlan } | { ok: false; message: string } {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin role required to manage event plans." };
  }
  const plan = (db.eventPlans || []).find((p) => p.id === planId && !p.deletedAt);
  if (!plan) {
    return { ok: false, message: "Event plan not found." };
  }
  if (!userCanManagePlan(user, plan)) {
    return { ok: false, message: "You do not own this event plan." };
  }
  return { ok: true, plan };
}

/**
 * List all non-deleted plans owned by or accessible to user
 */
export async function listEventPlans(user: DbUser): Promise<ActResult<EventPlan[]>> {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin login required." };
  }
  const db = await readDb();
  const plans = (db.eventPlans || []).filter((p) => !p.deletedAt && userCanManagePlan(user, p));
  return { ok: true, message: "Plans loaded", data: plans };
}

/**
 * Get full plan data by id
 */
export async function getFullEventPlan(
  user: DbUser,
  planId: string,
  opts?: { skipOwnerCheck?: boolean }
): Promise<ActResult<FullEventPlanData>> {
  const db = await readDb();
  const plan = (db.eventPlans || []).find((p) => p.id === planId && !p.deletedAt);
  if (!plan) {
    return { ok: false, message: "Event plan not found." };
  }
  if (!opts?.skipOwnerCheck && !userCanManagePlan(user, plan)) {
    return { ok: false, message: "You do not have permission to view this event plan." };
  }

  const items = (db.layoutItems || []).filter((i) => i.planId === planId);
  const passes = (db.eventPasses || []).filter((p) => p.planId === planId);
  const offers = (db.eventOffers || []).filter((o) => o.planId === planId);
  const bookings = (db.eventBookings || []).filter((b) => b.planId === planId);
  const payments = (db.eventPayments || []).filter((p) => p.planId === planId);
  const expenses = (db.eventExpenses || []).filter((e) => e.planId === planId);
  const vendors = (db.eventVendors || []).filter((v) => v.planId === planId);
  const staff = (db.eventStaff || []).filter((s) => s.planId === planId);
  const guests = (db.eventGuests || []).filter((g) => g.planId === planId);
  const sponsors = (db.eventSponsors || []).filter((sp) => sp.planId === planId);
  const risks = (db.eventRisks || []).filter((r) => r.planId === planId);
  const tasks = (db.eventTasks || []).filter((t) => t.planId === planId);
  const schedule = (db.eventSchedule || []).filter((sc) => sc.planId === planId);

  return {
    ok: true,
    message: "Plan loaded",
    data: {
      plan,
      items,
      passes,
      offers,
      bookings,
      payments,
      expenses,
      vendors,
      staff,
      guests,
      sponsors,
      risks,
      tasks,
      schedule,
    },
  };
}

/**
 * Create a new plan from a template
 */
export async function createPlanFromTemplate(
  user: DbUser,
  templateId: TemplateId,
  name?: string
): Promise<ActResult<FullEventPlanData>> {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin role required to create event plans." };
  }
  const planId = newUid("plan");
  const fullData = generateTemplatePlan(templateId, planId, user.id, name);

  return changeDb((db) => {
    db.eventPlans = db.eventPlans || [];
    db.layoutItems = db.layoutItems || [];
    db.eventPasses = db.eventPasses || [];
    db.eventOffers = db.eventOffers || [];
    db.eventExpenses = db.eventExpenses || [];
    db.eventVendors = db.eventVendors || [];
    db.eventStaff = db.eventStaff || [];
    db.eventSponsors = db.eventSponsors || [];
    db.eventRisks = db.eventRisks || [];
    db.eventTasks = db.eventTasks || [];
    db.eventSchedule = db.eventSchedule || [];

    db.eventPlans.push(fullData.plan);
    db.layoutItems.push(...fullData.items);
    db.eventPasses.push(...fullData.passes);
    db.eventOffers.push(...fullData.offers);
    db.eventExpenses.push(...fullData.expenses);
    db.eventVendors.push(...fullData.vendors);
    db.eventStaff.push(...fullData.staff);
    db.eventSponsors.push(...fullData.sponsors);
    db.eventRisks.push(...fullData.risks);
    db.eventTasks.push(...fullData.tasks);
    db.eventSchedule.push(...fullData.schedule);

    return { ok: true, message: `Created new plan from ${fullData.plan.name}`, data: fullData };
  });
}

/**
 * Copy an existing plan:
 * mode: "copy_setup" (clears bookings, guests, payments, dates, resets paid to 0)
 * mode: "exact_copy" (exact clone of everything)
 */
export async function duplicatePlan(
  user: DbUser,
  sourcePlanId: string,
  mode: "copy_setup" | "exact_copy"
): Promise<ActResult<FullEventPlanData>> {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin role required." };
  }
  const sourceRes = await getFullEventPlan(user, sourcePlanId);
  if (!sourceRes.ok || !sourceRes.data) {
    return { ok: false, message: "Source event plan not found." };
  }

  const newPlanId = newUid("plan");
  const cloned = mode === "copy_setup"
    ? createCopySetup(sourceRes.data, newPlanId, user.id)
    : createExactCopy(sourceRes.data, newPlanId, user.id);

  return changeDb((db) => {
    db.eventPlans = db.eventPlans || [];
    db.layoutItems = db.layoutItems || [];
    db.eventPasses = db.eventPasses || [];
    db.eventOffers = db.eventOffers || [];
    db.eventBookings = db.eventBookings || [];
    db.eventPayments = db.eventPayments || [];
    db.eventExpenses = db.eventExpenses || [];
    db.eventVendors = db.eventVendors || [];
    db.eventStaff = db.eventStaff || [];
    db.eventGuests = db.eventGuests || [];
    db.eventSponsors = db.eventSponsors || [];
    db.eventRisks = db.eventRisks || [];
    db.eventTasks = db.eventTasks || [];
    db.eventSchedule = db.eventSchedule || [];

    db.eventPlans.push(cloned.plan);
    db.layoutItems.push(...cloned.items);
    db.eventPasses.push(...cloned.passes);
    db.eventOffers.push(...cloned.offers);
    db.eventBookings.push(...cloned.bookings);
    db.eventPayments.push(...cloned.payments);
    db.eventExpenses.push(...cloned.expenses);
    db.eventVendors.push(...cloned.vendors);
    db.eventStaff.push(...cloned.staff);
    db.eventGuests.push(...cloned.guests);
    db.eventSponsors.push(...cloned.sponsors);
    db.eventRisks.push(...cloned.risks);
    db.eventTasks.push(...cloned.tasks);
    db.eventSchedule.push(...cloned.schedule);

    return {
      ok: true,
      message: mode === "copy_setup" ? "Copied setup successfully" : "Exact copy created successfully",
      data: cloned,
    };
  });
}

/**
 * Import an entire Event Plan from JSON export
 */
export async function importEventPlanJson(
  user: DbUser,
  incoming: FullEventPlanData
): Promise<ActResult<FullEventPlanData>> {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin role required to import plans." };
  }
  if (!incoming || !incoming.plan) {
    return { ok: false, message: "Invalid event plan data structure." };
  }
  const newPlanId = newUid("plan");
  const now = new Date().toISOString();
  const plan: EventPlan = {
    ...incoming.plan,
    id: newPlanId,
    name: incoming.plan.name ? `${incoming.plan.name} (Imported)` : "Imported Event Plan",
    ownerId: user.id,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const idMap = new Map<string, string>();
  const items = (incoming.items || []).map((it) => {
    const nid = newUid("item");
    idMap.set(it.id, nid);
    return { ...it, id: nid, planId: newPlanId, createdAt: now, updatedAt: now };
  });

  const passes = (incoming.passes || []).map((p) => {
    const nid = newUid("pass");
    idMap.set(p.id, nid);
    return { ...p, id: nid, planId: newPlanId, createdAt: now, updatedAt: now };
  });

  const offers = (incoming.offers || []).map((o) => ({
    ...o,
    id: newUid("offer"),
    planId: newPlanId,
    passId: o.passId ? idMap.get(o.passId) || null : null,
    createdAt: now,
    updatedAt: now,
  }));

  const expenses = (incoming.expenses || []).map((e) => ({
    ...e,
    id: newUid("exp"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const vendors = (incoming.vendors || []).map((v) => ({
    ...v,
    id: newUid("vendor"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const staff = (incoming.staff || []).map((s) => ({
    ...s,
    id: newUid("staff"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const guests = (incoming.guests || []).map((g) => ({
    ...g,
    id: newUid("guest"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const sponsors = (incoming.sponsors || []).map((sp) => ({
    ...sp,
    id: newUid("sponsor"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const risks = (incoming.risks || []).map((r) => ({
    ...r,
    id: newUid("risk"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const tasks = (incoming.tasks || []).map((t) => ({
    ...t,
    id: newUid("task"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const schedule = (incoming.schedule || []).map((s) => ({
    ...s,
    id: newUid("sched"),
    planId: newPlanId,
    createdAt: now,
    updatedAt: now,
  }));

  const fullData: FullEventPlanData = {
    plan,
    items,
    passes,
    offers,
    bookings: [],
    payments: [],
    expenses,
    vendors,
    staff,
    guests,
    sponsors,
    risks,
    tasks,
    schedule,
  };

  return changeDb((db) => {
    db.eventPlans = db.eventPlans || [];
    db.layoutItems = db.layoutItems || [];
    db.eventPasses = db.eventPasses || [];
    db.eventOffers = db.eventOffers || [];
    db.eventExpenses = db.eventExpenses || [];
    db.eventVendors = db.eventVendors || [];
    db.eventStaff = db.eventStaff || [];
    db.eventGuests = db.eventGuests || [];
    db.eventSponsors = db.eventSponsors || [];
    db.eventRisks = db.eventRisks || [];
    db.eventTasks = db.eventTasks || [];
    db.eventSchedule = db.eventSchedule || [];

    db.eventPlans.push(plan);
    db.layoutItems.push(...items);
    db.eventPasses.push(...passes);
    db.eventOffers.push(...offers);
    db.eventExpenses.push(...expenses);
    db.eventVendors.push(...vendors);
    db.eventStaff.push(...staff);
    db.eventGuests.push(...guests);
    db.eventSponsors.push(...sponsors);
    db.eventRisks.push(...risks);
    db.eventTasks.push(...tasks);
    db.eventSchedule.push(...schedule);

    return { ok: true, message: "Event plan imported successfully", data: fullData };
  });
}

/**
 * Soft delete an event plan
 */
export async function deleteEventPlan(user: DbUser, planId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    auth.plan.deletedAt = new Date().toISOString();
    return { ok: true, message: `Plan "${auth.plan.name}" deleted.` };
  });
}

/**
 * Update plan settings & metadata
 */
export async function saveEventPlan(
  user: DbUser,
  planId: string,
  patch: Partial<EventPlan>
): Promise<ActResult<EventPlan>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;

    Object.assign(auth.plan, patch, { ownerId: auth.plan.ownerId, updatedAt: new Date().toISOString() });
    return { ok: true, message: "Plan updated.", data: auth.plan };
  });
}

/**
 * Save Layout Items for a plan
 */
export async function saveLayoutItems(
  user: DbUser,
  planId: string,
  items: LayoutItem[]
): Promise<ActResult<LayoutItem[]>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.layoutItems = (db.layoutItems || []).filter((i) => i.planId !== planId);
    const nowIso = new Date().toISOString();
    const updated = items.map((it) => ({
      ...it,
      planId,
      updatedAt: nowIso,
      createdAt: it.createdAt || nowIso,
    }));
    db.layoutItems.push(...updated);
    return { ok: true, message: "Layout saved successfully.", data: updated };
  });
}

/**
 * Update Stall details & booking (records payment if paid amount increased)
 */
export async function updateStallBooking(
  user: DbUser,
  planId: string,
  itemId: string,
  input: {
    vendorName?: string;
    vendorPhone?: string;
    vendorCategory?: string;
    vendorEmail?: string;
    powerLoad?: string;
    storefrontSlug?: string;
    scheme?: "shell" | "bare" | "canopy";
    fasciaName?: string;
    gstin?: string;
    depositPercent?: number;
    status?: "available" | "reserved" | "booked";
    price?: number;
    paid?: number;
    paymentMode?: "UPI" | "Cash" | "Card" | "Bank transfer";
    paymentIntentId?: string;
    vendorOrgId?: string;
  },
  opts?: { isManager?: boolean }
): Promise<ActResult<LayoutItem>> {
  return changeDb((db) => {
    const plan = (db.eventPlans || []).find((p) => p.id === planId && !p.deletedAt);
    if (!plan) return { ok: false, message: "Event plan not found." };
    const isManager = Boolean(opts?.isManager && userCanManagePlan(user, plan));

    const item = (db.layoutItems || []).find((i) => i.id === itemId && i.planId === planId);
    if (!item) return { ok: false, message: "Stall not found." };

    if (!isManager) {
      // Non-managers cannot alter stall pricing or hijack already-booked stalls
      if (item.status === "booked") {
        const isPureBalanceSettlement =
          input.paid !== undefined &&
          input.paid > (item.paid || 0) &&
          input.paid <= (item.price || 0) &&
          input.status === undefined &&
          input.vendorName === undefined &&
          input.vendorPhone === undefined &&
          input.price === undefined;
        if (!isPureBalanceSettlement) {
          return { ok: false, message: "Stall is already booked. Only the event host can edit stall allocations." };
        }
        const ownsStall =
          user.id !== "public_visitor" &&
          ((item.vendorPhone && user.phone && item.vendorPhone === user.phone) ||
            (item.storefrontSlug &&
              db.shops.some((s) => s.ownerId === user.id && s.slug === item.storefrontSlug)));
        if (!ownsStall) {
          return { ok: false, message: "Sign in with the vendor account that booked this stall to settle the balance." };
        }
      } else if (input.status !== "booked" || !input.vendorName?.trim() || !input.vendorPhone?.trim()) {
        return { ok: false, message: "Complete vendor name and phone details to confirm stall booking." };
      }
    }

    const oldPaid = item.paid || 0;
    const targetPrice = isManager && input.price !== undefined ? input.price : item.price || 0;
    const rawNewPaid = input.paid !== undefined ? input.paid : oldPaid;
    const newPaid = isManager ? rawNewPaid : Math.max(oldPaid, Math.min(targetPrice, rawNewPaid));
    const diff = newPaid - oldPaid;

    // Require verified server-side PaymentIntent when a non-manager records a payment increase
    let verifiedIntent: NonNullable<typeof db.paymentIntents>[number] | undefined;
    if (!isManager && diff > 0) {
      const piId = (input.paymentIntentId || "").trim();
      verifiedIntent = piId
        ? (db.paymentIntents || []).find(
            (pi) =>
              pi.id === piId &&
              pi.status === "paid" &&
              (pi.targetId === item.id || pi.targetId === planId) &&
              pi.expectedAmountPaise >= diff
          )
        : undefined;
      if (!verifiedIntent) {
        return {
          ok: false,
          message: "Payment verification required before confirming stall payment.",
        };
      }
      verifiedIntent.status = "consumed";
      verifiedIntent.consumedAt = new Date().toISOString();
      verifiedIntent.consumedById = item.id;
    }

    if (input.vendorName !== undefined) item.vendorName = input.vendorName;
    if (input.vendorPhone !== undefined) item.vendorPhone = input.vendorPhone;
    if (input.vendorCategory !== undefined) item.vendorCategory = input.vendorCategory;
    if (input.vendorEmail !== undefined) item.vendorEmail = input.vendorEmail;
    if (input.powerLoad !== undefined) item.powerLoad = input.powerLoad;
    if (input.storefrontSlug !== undefined) item.storefrontSlug = input.storefrontSlug;
    if (input.vendorOrgId !== undefined) item.vendorOrgId = input.vendorOrgId;
    if (input.scheme !== undefined) item.scheme = input.scheme;
    if (input.fasciaName !== undefined) item.fasciaName = input.fasciaName;
    if (input.gstin !== undefined) item.gstin = input.gstin;
    if (input.depositPercent !== undefined) item.depositPercent = input.depositPercent;
    if (input.status !== undefined) {
      item.status = isManager ? input.status : "booked";
      if (item.status === "booked") {
        item.holdExpiresAt = undefined;
        item.heldBy = undefined;
      }
    }
    if (isManager && input.price !== undefined) item.price = input.price;
    item.paid = newPaid;
    item.updatedAt = new Date().toISOString();

    // If payment increased, add PaymentRecord
    if (diff > 0) {
      db.eventPayments = db.eventPayments || [];
      db.eventPayments.push({
        id: newUid("pay"),
        planId,
        layoutItemId: item.id,
        amount: diff,
        mode: input.paymentMode || "UPI",
        reference: `STALL-${item.label}-${Date.now().toString().slice(-4)}`,
        receivedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    return { ok: true, message: `Stall ${item.label} updated.`, data: item };
  });
}

/**
 * BookMyShow-style 8-Minute Hold on an Available Stall
 */
export async function holdStall(
  user: DbUser,
  planId: string,
  itemId: string,
  sessionId: string
): Promise<ActResult<{ item: LayoutItem; holdExpiresAt: string }>> {
  return changeDb((db) => {
    const item = (db.layoutItems || []).find((i) => i.id === itemId && i.planId === planId);
    if (!item) return { ok: false, message: "Stall not found." };
    if (item.status === "booked") return { ok: false, message: `Stall ${item.label} is already booked.` };

    const now = Date.now();
    // If currently reserved by someone else and not expired
    if (item.status === "reserved" && item.holdExpiresAt && new Date(item.holdExpiresAt).getTime() > now) {
      if (item.heldBy && item.heldBy !== sessionId) {
        return { ok: false, message: `Stall ${item.label} is currently in checkout by another customer.` };
      }
    }

    const holdExpiresAt = new Date(now + 8 * 60 * 1000).toISOString();
    item.status = "reserved";
    item.holdExpiresAt = holdExpiresAt;
    item.heldBy = sessionId;
    item.updatedAt = new Date().toISOString();

    return {
      ok: true,
      message: `Stall ${item.label} held for 8 minutes.`,
      data: { item, holdExpiresAt },
    };
  });
}

/**
 * Release an active stall hold
 */
export async function releaseStallHold(
  user: DbUser,
  planId: string,
  itemId: string,
  sessionId?: string
): Promise<ActResult<LayoutItem>> {
  return changeDb((db) => {
    const item = (db.layoutItems || []).find((i) => i.id === itemId && i.planId === planId);
    if (!item) return { ok: false, message: "Stall not found." };
    if (item.status === "booked") return { ok: false, message: "Cannot release booked stall." };

    if (!sessionId || item.heldBy === sessionId || (item.holdExpiresAt && new Date(item.holdExpiresAt).getTime() <= Date.now())) {
      item.status = "available";
      item.holdExpiresAt = undefined;
      item.heldBy = undefined;
      item.updatedAt = new Date().toISOString();
    }

    return { ok: true, message: `Stall ${item.label} is now available.`, data: item };
  });
}

/**
 * Update Stall Owner Vendor Hub (Crew passes, Power specs, Instagram, Linked Storefront)
 */
export async function updateStallVendorHub(
  user: DbUser,
  planId: string,
  itemId: string,
  input: {
    vendorName?: string;
    vendorPhone?: string;
    vendorCategory?: string;
    vendorEmail?: string;
    powerLoad?: string;
    instagramHandle?: string;
    storefrontSlug?: string;
    crewPasses?: { id: string; name: string; phone: string; code: string; checkedIn?: boolean }[];
  }
): Promise<ActResult<LayoutItem>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const item = (db.layoutItems || []).find((i) => i.id === itemId && i.planId === planId);
    if (!item) return { ok: false, message: "Stall not found." };

    if (input.vendorName !== undefined) item.vendorName = input.vendorName;
    if (input.vendorPhone !== undefined) item.vendorPhone = input.vendorPhone;
    if (input.vendorCategory !== undefined) item.vendorCategory = input.vendorCategory;
    if (input.vendorEmail !== undefined) item.vendorEmail = input.vendorEmail;
    if (input.powerLoad !== undefined) item.powerLoad = input.powerLoad;
    if (input.instagramHandle !== undefined) item.instagramHandle = input.instagramHandle;
    if (input.storefrontSlug !== undefined) item.storefrontSlug = input.storefrontSlug;
    if (input.crewPasses !== undefined) item.crewPasses = input.crewPasses;

    item.updatedAt = new Date().toISOString();
    return { ok: true, message: `Stall ${item.label} vendor hub details updated.`, data: item };
  });
}

/**
 * Save or Edit a Pass
 */
export async function savePass(
  user: DbUser,
  planId: string,
  pass: Partial<Pass> & { name: string; price: number; quantity: number }
): Promise<ActResult<Pass>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventPasses = db.eventPasses || [];
    const nowIso = new Date().toISOString();

    if (pass.id) {
      const existing = db.eventPasses.find((p) => p.id === pass.id && p.planId === planId);
      if (!existing) return { ok: false, message: "Pass not found." };
      existing.name = pass.name;
      existing.price = pass.price;
      existing.quantity = pass.quantity;
      existing.description = pass.description || "";
      existing.updatedAt = nowIso;
      return { ok: true, message: "Pass updated.", data: existing };
    }

    const created: Pass = {
      id: newUid("pass"),
      planId,
      name: pass.name,
      price: pass.price,
      quantity: pass.quantity,
      description: pass.description || "",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventPasses.push(created);
    return { ok: true, message: "Pass created.", data: created };
  });
}

/**
 * Delete a Pass (Blocked if bookings exist for this pass)
 */
export async function deletePass(user: DbUser, planId: string, passId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const hasBookings = (db.eventBookings || []).some((b) => b.planId === planId && b.passId === passId);
    if (hasBookings) {
      return { ok: false, message: "Cannot delete pass: active ticket bookings exist for this pass tier." };
    }
    db.eventPasses = (db.eventPasses || []).filter((p) => !(p.id === passId && p.planId === planId));
    return { ok: true, message: "Pass deleted." };
  });
}

/**
 * Save or Edit an Offer
 */
export async function saveOffer(
  user: DbUser,
  planId: string,
  offer: Partial<Offer> & { code: string; type: "percent" | "flat"; value: number }
): Promise<ActResult<Offer>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventOffers = db.eventOffers || [];
    const nowIso = new Date().toISOString();
    const cleanCode = offer.code.trim().toUpperCase();

    // Check duplicate code per plan
    const duplicate = db.eventOffers.find((o) => o.planId === planId && o.code === cleanCode && o.id !== offer.id);
    if (duplicate) {
      return { ok: false, message: `Promo code "${cleanCode}" already exists for this event.` };
    }

    if (offer.id) {
      const existing = db.eventOffers.find((o) => o.id === offer.id && o.planId === planId);
      if (!existing) return { ok: false, message: "Offer not found." };
      existing.code = cleanCode;
      existing.type = offer.type;
      existing.value = offer.value;
      existing.passId = offer.passId || null;
      existing.maxUses = offer.maxUses || 0;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Offer updated.", data: existing };
    }

    const created: Offer = {
      id: newUid("off"),
      planId,
      code: cleanCode,
      type: offer.type,
      value: offer.value,
      passId: offer.passId || null,
      maxUses: offer.maxUses || 0,
      usedCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventOffers.push(created);
    return { ok: true, message: `Promo code ${cleanCode} created.`, data: created };
  });
}

/**
 * Delete an Offer
 */
export async function deleteOffer(user: DbUser, planId: string, offerId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventOffers = (db.eventOffers || []).filter((o) => !(o.id === offerId && o.planId === planId));
    return { ok: true, message: "Offer deleted." };
  });
}

/**
 * ATOMIC TICKET SALE / BOOKING CREATION
 * - Checks remaining pass inventory
 * - Applies offer code discount
 * - Sequential ticket numbering: T-0001, T-0002...
 * - Creates PaymentRecord if paid > 0
 */
export async function createTicketBooking(
  user: DbUser,
  planId: string,
  input: {
    passId: string;
    quantity: number;
    buyerName: string;
    phone: string;
    buyerCompany?: string;
    buyerEmail?: string;
    isFreeRegistration?: boolean;
    offerCode?: string;
    paymentMode?: "UPI" | "Cash" | "Card" | "Bank transfer";
    paymentIntentId?: string;
    amountPaid?: number; // paise, optional (ignored for paid online passes; verified via PaymentIntent)
  }
): Promise<ActResult<BookingOrder>> {
  return changeDb((db) => {
    db.eventPasses = db.eventPasses || [];
    db.eventOffers = db.eventOffers || [];
    db.eventBookings = db.eventBookings || [];
    db.eventPayments = db.eventPayments || [];

    const pass = db.eventPasses.find((p) => p.id === input.passId && p.planId === planId);
    if (!pass) return { ok: false, message: "Pass tier not found." };

    if (input.quantity <= 0) return { ok: false, message: "Quantity must be at least 1." };

    // Stock check
    const existingSold = db.eventBookings
      .filter((b) => b.planId === planId && b.passId === input.passId)
      .reduce((sum, b) => sum + b.quantity, 0);

    const remaining = pass.quantity - existingSold;
    if (input.quantity > remaining) {
      return { ok: false, message: `Only ${remaining} passes remaining. Requested ${input.quantity}.` };
    }

    const subtotal = pass.price * input.quantity;
    let discount = 0;
    let matchingOffer: Offer | undefined;

    if (input.offerCode && input.offerCode.trim()) {
      const normalizedCode = input.offerCode.trim().toUpperCase();
      matchingOffer = db.eventOffers.find((o) => o.planId === planId && o.code === normalizedCode);
      if (!matchingOffer) {
        return { ok: false, message: `Promo code "${normalizedCode}" is invalid.` };
      }
      const discResult = calculateOfferDiscount(subtotal, matchingOffer, input.passId);
      if (!discResult.valid) {
        return { ok: false, message: discResult.error || "Invalid promo code." };
      }
      discount = discResult.discountPaise;
    }

    const total = Math.max(0, subtotal - discount);
    const plan = (db.eventPlans || []).find((p) => p.id === planId);
    const isManager =
      user.role === "admin" ||
      (user.role === "host" && Boolean(plan && plan.ownerId === user.id));

    let paid = 0;
    let verifiedIntent: NonNullable<typeof db.paymentIntents>[number] | undefined;
    if (total === 0) {
      paid = 0;
    } else if (input.paymentMode === "Cash" && !input.paymentIntentId) {
      // Pay-at-gate reservation: unpaid until settled at gate/desk
      paid = 0;
    } else if (isManager && input.amountPaid !== undefined) {
      paid = Math.max(0, Math.min(total, input.amountPaid));
    } else {
      const piId = (input.paymentIntentId || "").trim();
      verifiedIntent = piId
        ? (db.paymentIntents || []).find(
            (pi) =>
              pi.id === piId &&
              pi.status === "paid" &&
              (pi.targetId === pass.id || pi.targetId === planId) &&
              pi.expectedAmountPaise >= total
          )
        : undefined;
      if (!verifiedIntent) {
        return {
          ok: false,
          message: "Payment verification required before issuing paid tickets.",
        };
      }
      paid = total;
    }

    // Sequential ticket number (T-0001 per plan)
    const planBookings = db.eventBookings.filter((b) => b.planId === planId);
    const nextSeq = planBookings.length + 1;
    const ticketNo = `T-${String(nextSeq).padStart(4, "0")}`;

    const nowIso = new Date().toISOString();
    const booking: BookingOrder = {
      id: newUid("bk"),
      planId,
      organizerOrgId: plan?.orgId,
      buyerUserId: user.id !== "public_visitor" ? user.id : undefined,
      ticketNo,
      buyerName: input.buyerName.trim(),
      phone: input.phone.trim(),
      buyerCompany: input.buyerCompany?.trim() || undefined,
      buyerEmail: input.buyerEmail?.trim() || undefined,
      isFreeRegistration: input.isFreeRegistration || total === 0,
      passId: input.passId,
      quantity: input.quantity,
      offerCode: matchingOffer?.code,
      discount,
      total,
      paid,
      paymentMode: input.paymentMode || "UPI",
      checkedInCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.eventBookings.push(booking);

    if (verifiedIntent) {
      verifiedIntent.status = "consumed";
      verifiedIntent.consumedAt = nowIso;
      verifiedIntent.consumedById = booking.id;
    }

    if (matchingOffer) {
      matchingOffer.usedCount = (matchingOffer.usedCount || 0) + 1;
    }

    if (paid > 0) {
      db.eventPayments.push({
        id: newUid("pay"),
        planId,
        bookingId: booking.id,
        amount: paid,
        mode: booking.paymentMode,
        reference: `${ticketNo}-${Date.now().toString().slice(-4)}`,
        receivedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    return { ok: true, message: `Booking ${ticketNo} confirmed for ${booking.buyerName}.`, data: booking };
  });
}

/**
 * Update Booking Payment
 */
export async function updateBookingPayment(
  user: DbUser,
  planId: string,
  bookingId: string,
  input: {
    paid?: number;
    additionalPaid?: number;
    paymentMode?: "UPI" | "Cash" | "Card" | "Bank transfer";
  }
): Promise<ActResult<BookingOrder>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const booking = (db.eventBookings || []).find((b) => b.id === bookingId && b.planId === planId);
    if (!booking) return { ok: false, message: "Booking not found." };

    const targetPaid =
      typeof input.paid === "number" && !Number.isNaN(input.paid)
        ? input.paid
        : typeof input.additionalPaid === "number" && !Number.isNaN(input.additionalPaid)
        ? booking.paid + input.additionalPaid
        : booking.paid;

    const diff = targetPaid - booking.paid;
    booking.paid = targetPaid;
    if (input.paymentMode) booking.paymentMode = input.paymentMode;
    booking.updatedAt = new Date().toISOString();

    if (diff > 0) {
      db.eventPayments = db.eventPayments || [];
      db.eventPayments.push({
        id: newUid("pay"),
        planId,
        bookingId: booking.id,
        amount: diff,
        mode: booking.paymentMode,
        reference: `${booking.ticketNo}-BAL-${Date.now().toString().slice(-4)}`,
        receivedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    return { ok: true, message: `Booking ${booking.ticketNo} payment updated.`, data: booking };
  });
}

/**
 * Delete Booking Order (Restores pass stock)
 */
export async function deleteBooking(user: DbUser, planId: string, bookingId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const booking = (db.eventBookings || []).find((b) => b.id === bookingId && b.planId === planId);
    if (!booking) return { ok: false, message: "Booking not found." };

    // Remove payments linked to this booking
    db.eventPayments = (db.eventPayments || []).filter((p) => p.bookingId !== bookingId);
    db.eventBookings = (db.eventBookings || []).filter((b) => b.id !== bookingId);

    return { ok: true, message: `Booking ${booking.ticketNo} cancelled. Stock restored.` };
  });
}

/**
 * Check-in Ticket at Gate
 */
export async function checkInTicket(
  user: DbUser,
  planId: string,
  ticketNoOrId: string
): Promise<ActResult<{ booking: BookingOrder; checkedInCount: number; remainingQty: number }>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const booking = (db.eventBookings || []).find(
      (b) => b.planId === planId && (b.ticketNo.toLowerCase() === ticketNoOrId.toLowerCase() || b.id === ticketNoOrId)
    );
    if (!booking) return { ok: false, message: `Ticket "${ticketNoOrId}" not found.` };

    if (booking.checkedInCount >= booking.quantity) {
      return { ok: false, message: `Ticket ${booking.ticketNo} already fully checked-in (${booking.checkedInCount}/${booking.quantity}).` };
    }

    booking.checkedInCount += 1;
    booking.updatedAt = new Date().toISOString();

    return {
      ok: true,
      message: `Checked in 1 pass for ${booking.buyerName} (${booking.ticketNo}).`,
      data: {
        booking,
        checkedInCount: booking.checkedInCount,
        remainingQty: booking.quantity - booking.checkedInCount,
      },
    };
  });
}

/**
 * Generic CRUD for Expenses
 */
export async function saveExpense(user: DbUser, planId: string, exp: Partial<Expense> & { name: string; category: Expense["category"]; amount: number }): Promise<ActResult<Expense>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventExpenses = db.eventExpenses || [];
    const nowIso = new Date().toISOString();
    if (exp.id) {
      const existing = db.eventExpenses.find((e) => e.id === exp.id && e.planId === planId);
      if (!existing) return { ok: false, message: "Expense not found." };
      existing.name = exp.name;
      existing.category = exp.category;
      existing.amount = exp.amount;
      existing.paidAmount = exp.paidAmount !== undefined ? exp.paidAmount : existing.paidAmount;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Expense updated.", data: existing };
    }
    const created: Expense = {
      id: newUid("exp"),
      planId,
      name: exp.name,
      category: exp.category,
      amount: exp.amount,
      paidAmount: exp.paidAmount || 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventExpenses.push(created);
    return { ok: true, message: "Expense added.", data: created };
  });
}

export async function deleteExpense(user: DbUser, planId: string, expId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventExpenses = (db.eventExpenses || []).filter((e) => !(e.id === expId && e.planId === planId));
    return { ok: true, message: "Expense deleted." };
  });
}

/**
 * Generic CRUD for Vendors
 */
export async function saveVendor(user: DbUser, planId: string, vendor: Partial<VendorContact> & { name: string; service: string; phone: string; cost: number; status: VendorContact["status"] }): Promise<ActResult<VendorContact>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventVendors = db.eventVendors || [];
    const nowIso = new Date().toISOString();
    if (vendor.id) {
      const existing = db.eventVendors.find((v) => v.id === vendor.id && v.planId === planId);
      if (!existing) return { ok: false, message: "Vendor not found." };
      existing.name = vendor.name;
      existing.service = vendor.service;
      existing.phone = vendor.phone;
      existing.cost = vendor.cost;
      existing.status = vendor.status;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Vendor updated.", data: existing };
    }
    const created: VendorContact = {
      id: newUid("ven"),
      planId,
      name: vendor.name,
      service: vendor.service,
      phone: vendor.phone,
      cost: vendor.cost,
      status: vendor.status || "Pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventVendors.push(created);
    return { ok: true, message: "Vendor added.", data: created };
  });
}

export async function deleteVendor(user: DbUser, planId: string, vendorId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventVendors = (db.eventVendors || []).filter((v) => !(v.id === vendorId && v.planId === planId));
    return { ok: true, message: "Vendor removed." };
  });
}

/**
 * Generic CRUD for Staff
 */
export async function saveStaff(user: DbUser, planId: string, stf: Partial<StaffMemberPlan> & { name: string; role: string; phone: string; shift: string }): Promise<ActResult<StaffMemberPlan>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventStaff = db.eventStaff || [];
    const nowIso = new Date().toISOString();
    if (stf.id) {
      const existing = db.eventStaff.find((s) => s.id === stf.id && s.planId === planId);
      if (!existing) return { ok: false, message: "Staff member not found." };
      existing.name = stf.name;
      existing.role = stf.role;
      existing.phone = stf.phone;
      existing.shift = stf.shift;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Staff member updated.", data: existing };
    }
    const created: StaffMemberPlan = {
      id: newUid("stf"),
      planId,
      name: stf.name,
      role: stf.role,
      phone: stf.phone,
      shift: stf.shift,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventStaff.push(created);
    return { ok: true, message: "Staff member added.", data: created };
  });
}

export async function deleteStaff(user: DbUser, planId: string, staffId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventStaff = (db.eventStaff || []).filter((s) => !(s.id === staffId && s.planId === planId));
    return { ok: true, message: "Staff member removed." };
  });
}

/**
 * Guests Management & Bulk Import
 */
export async function saveGuest(user: DbUser, planId: string, guest: Partial<GuestContact> & { name: string; phone: string; group: GuestContact["group"]; people: number; status: GuestContact["status"] }): Promise<ActResult<GuestContact>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventGuests = db.eventGuests || [];
    const nowIso = new Date().toISOString();
    if (guest.id) {
      const existing = db.eventGuests.find((g) => g.id === guest.id && g.planId === planId);
      if (!existing) return { ok: false, message: "Guest not found." };
      existing.name = guest.name;
      existing.phone = guest.phone;
      existing.group = guest.group;
      existing.people = guest.people;
      existing.status = guest.status;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Guest updated.", data: existing };
    }
    const created: GuestContact = {
      id: newUid("gst"),
      planId,
      name: guest.name,
      phone: guest.phone,
      group: guest.group || "General",
      people: guest.people || 1,
      status: guest.status || "Invited",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventGuests.push(created);
    return { ok: true, message: "Guest added.", data: created };
  });
}

export async function bulkAddGuests(user: DbUser, planId: string, rawText: string, group: GuestContact["group"]): Promise<ActResult<GuestContact[]>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventGuests = db.eventGuests || [];
    const nowIso = new Date().toISOString();
    const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
    const added: GuestContact[] = [];

    for (const line of lines) {
      // Formats supported: "Rahul Sharma, 9820011111, 2" or "Priya Patel"
      const parts = line.split(",").map((p) => p.trim());
      const name = parts[0] || "Guest";
      const phone = parts[1] || "";
      const people = parseInt(parts[2] || "1", 10) || 1;

      const created: GuestContact = {
        id: newUid("gst"),
        planId,
        name,
        phone,
        group,
        people,
        status: "Invited",
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.eventGuests.push(created);
      added.push(created);
    }

    return { ok: true, message: `Added ${added.length} guests.`, data: added };
  });
}

export async function deleteGuest(user: DbUser, planId: string, guestId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventGuests = (db.eventGuests || []).filter((g) => !(g.id === guestId && g.planId === planId));
    return { ok: true, message: "Guest removed." };
  });
}

/**
 * Sponsors Management
 */
export async function saveSponsor(user: DbUser, planId: string, sponsor: Partial<SponsorPlan> & { name: string; package: SponsorPlan["package"]; promised: number; received?: number; deliverables: string }): Promise<ActResult<SponsorPlan>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventSponsors = db.eventSponsors || [];
    const nowIso = new Date().toISOString();
    if (sponsor.id) {
      const existing = db.eventSponsors.find((s) => s.id === sponsor.id && s.planId === planId);
      if (!existing) return { ok: false, message: "Sponsor not found." };
      existing.name = sponsor.name;
      existing.package = sponsor.package;
      existing.promised = sponsor.promised;
      existing.received = sponsor.received !== undefined ? sponsor.received : existing.received;
      existing.deliverables = sponsor.deliverables;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Sponsor updated.", data: existing };
    }
    const created: SponsorPlan = {
      id: newUid("spn"),
      planId,
      name: sponsor.name,
      package: sponsor.package,
      promised: sponsor.promised,
      received: sponsor.received || 0,
      deliverables: sponsor.deliverables || "",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventSponsors.push(created);
    return { ok: true, message: "Sponsor added.", data: created };
  });
}

export async function deleteSponsor(user: DbUser, planId: string, sponsorId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventSponsors = (db.eventSponsors || []).filter((s) => !(s.id === sponsorId && s.planId === planId));
    return { ok: true, message: "Sponsor removed." };
  });
}

/**
 * Tasks Management
 */
export async function saveTask(user: DbUser, planId: string, task: Partial<TaskItem> & { text: string; dueDate: string }): Promise<ActResult<TaskItem>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventTasks = db.eventTasks || [];
    const nowIso = new Date().toISOString();
    if (task.id) {
      const existing = db.eventTasks.find((t) => t.id === task.id && t.planId === planId);
      if (!existing) return { ok: false, message: "Task not found." };
      existing.text = task.text;
      existing.dueDate = task.dueDate;
      if (task.done !== undefined) existing.done = task.done;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Task updated.", data: existing };
    }
    const created: TaskItem = {
      id: newUid("tsk"),
      planId,
      text: task.text,
      done: false,
      dueDate: task.dueDate,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventTasks.push(created);
    return { ok: true, message: "Task added.", data: created };
  });
}

export async function toggleTask(user: DbUser, planId: string, taskId: string): Promise<ActResult<TaskItem>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const task = (db.eventTasks || []).find((t) => t.id === taskId && t.planId === planId);
    if (!task) return { ok: false, message: "Task not found." };
    task.done = !task.done;
    task.updatedAt = new Date().toISOString();
    return { ok: true, message: task.done ? "Task marked done." : "Task reopened.", data: task };
  });
}

export async function deleteTask(user: DbUser, planId: string, taskId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventTasks = (db.eventTasks || []).filter((t) => !(t.id === taskId && t.planId === planId));
    return { ok: true, message: "Task deleted." };
  });
}

/**
 * Risks Management
 */
export async function saveRisk(user: DbUser, planId: string, risk: Partial<RiskItem> & { text: string; owner: string; status: RiskItem["status"] }): Promise<ActResult<RiskItem>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventRisks = db.eventRisks || [];
    const nowIso = new Date().toISOString();
    if (risk.id) {
      const existing = db.eventRisks.find((r) => r.id === risk.id && r.planId === planId);
      if (!existing) return { ok: false, message: "Risk item not found." };
      existing.text = risk.text;
      existing.owner = risk.owner;
      existing.status = risk.status;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Risk item updated.", data: existing };
    }
    const created: RiskItem = {
      id: newUid("risk"),
      planId,
      text: risk.text,
      owner: risk.owner,
      status: risk.status || "Open",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventRisks.push(created);
    return { ok: true, message: "Risk item added.", data: created };
  });
}

export async function deleteRisk(user: DbUser, planId: string, riskId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventRisks = (db.eventRisks || []).filter((r) => !(r.id === riskId && r.planId === planId));
    return { ok: true, message: "Risk item deleted." };
  });
}

/**
 * Schedule Slot Management
 */
export async function saveScheduleSlot(user: DbUser, planId: string, slot: Partial<ScheduleSlot> & { day: string; time: string; zone: string; activity: string }): Promise<ActResult<ScheduleSlot>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventSchedule = db.eventSchedule || [];
    const nowIso = new Date().toISOString();
    if (slot.id) {
      const existing = db.eventSchedule.find((s) => s.id === slot.id && s.planId === planId);
      if (!existing) return { ok: false, message: "Schedule item not found." };
      existing.day = slot.day;
      existing.time = slot.time;
      existing.zone = slot.zone;
      existing.activity = slot.activity;
      existing.updatedAt = nowIso;
      return { ok: true, message: "Schedule updated.", data: existing };
    }
    const created: ScheduleSlot = {
      id: newUid("sch"),
      planId,
      day: slot.day,
      time: slot.time,
      zone: slot.zone,
      activity: slot.activity,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.eventSchedule.push(created);
    return { ok: true, message: "Schedule activity added.", data: created };
  });
}

export async function deleteScheduleSlot(user: DbUser, planId: string, slotId: string): Promise<ActResult> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    db.eventSchedule = (db.eventSchedule || []).filter((s) => !(s.id === slotId && s.planId === planId));
    return { ok: true, message: "Schedule activity removed." };
  });
}

/**
 * Single LayoutItem upsert/delete helpers (used by StallsRosterView)
 */
export async function saveSingleLayoutItem(user: DbUser, planId: string, item: LayoutItem): Promise<ActResult<LayoutItem>> {
  return changeDb((db) => {
    const targetPlanId = planId || item.planId;
    const auth = authorizePlanAccess(db, user, targetPlanId);
    if (!auth.ok) return auth;
    db.layoutItems = db.layoutItems || [];
    const nowIso = new Date().toISOString();
    const idx = db.layoutItems.findIndex((i) => i.id === item.id && (planId ? i.planId === planId : true));
    if (idx >= 0) {
      const updated = { ...db.layoutItems[idx], ...item, updatedAt: nowIso };
      db.layoutItems[idx] = updated;
      return { ok: true, message: "Item updated.", data: updated };
    }
    const created = { ...item, planId: item.planId || planId, createdAt: item.createdAt || nowIso, updatedAt: nowIso };
    db.layoutItems.push(created);
    return { ok: true, message: "Item created.", data: created };
  });
}

export async function deleteSingleLayoutItem(user: DbUser, itemId: string): Promise<ActResult> {
  return changeDb((db) => {
    const existing = (db.layoutItems || []).find((i) => i.id === itemId);
    if (!existing) return { ok: false, message: "Layout item not found." };
    const auth = authorizePlanAccess(db, user, existing.planId);
    if (!auth.ok) return auth;
    db.layoutItems = (db.layoutItems || []).filter((i) => i.id !== itemId);
    return { ok: true, message: "Layout item deleted." };
  });
}

/**
 * =========================================================
 * REUSABLE 2D VENUE LAYOUT BLUEPRINTS (Save / Reuse / Modify)
 * =========================================================
 */
export async function listVenueBlueprints(user: DbUser): Promise<ActResult<VenueLayoutBlueprint[]>> {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin role required." };
  }
  const db = await readDb();
  const list = (db.venueBlueprints || []).filter((bp) => userCanManagePlan(user, bp));
  return { ok: true, message: "Blueprints loaded.", data: list };
}

export async function saveVenueBlueprint(
  user: DbUser,
  input: {
    blueprintId?: string;
    planId?: string;
    name: string;
    venueName?: string;
    venueLocation?: string;
    eventType?: string;
    venueWidthFt?: number;
    venueDepthFt?: number;
    snapFt?: number;
    items?: LayoutItem[];
    floorLayout?: FloorLayout;
    stallTypes?: StallType[];
    passes?: BlueprintPassTemplate[];
    offers?: BlueprintOfferTemplate[];
    notes?: string;
  }
): Promise<ActResult<VenueLayoutBlueprint>> {
  return changeDb((db) => {
    if (user.role !== "host" && user.role !== "admin") {
      return { ok: false, message: "Host or Admin role required." };
    }
    db.venueBlueprints = db.venueBlueprints || [];
    const nowIso = new Date().toISOString();

    let sourcePlan: EventPlan | undefined;
    let sourceItems: LayoutItem[] = [];
    let sourcePasses: BlueprintPassTemplate[] = input.passes || [];
    let sourceOffers: BlueprintOfferTemplate[] = input.offers || [];

    if (input.planId) {
      const auth = authorizePlanAccess(db, user, input.planId);
      if (!auth.ok) return auth;
      sourcePlan = auth.plan;
      sourceItems = (db.layoutItems || []).filter((i) => i.planId === input.planId);
        if (!input.passes) {
          sourcePasses = (db.eventPasses || [])
            .filter((p) => p.planId === input.planId)
            .map((p) => ({ name: p.name, price: p.price, quantity: p.quantity, description: p.description }));
        }
        if (!input.offers) {
          sourceOffers = (db.eventOffers || [])
            .filter((o) => o.planId === input.planId)
            .map((o) => ({ code: o.code, type: o.type, value: o.value, maxUses: o.maxUses }));
        }
    }

    if (Array.isArray(input.items) && input.items.length > 0) {
      sourceItems = input.items;
    } else if (sourceItems.length === 0 && input.floorLayout) {
      sourceItems = convertFloorLayoutToLayoutItems(input.floorLayout, input.stallTypes || [], "blueprint", nowIso);
    }

    const blueprintId = input.blueprintId || newUid("bp");
    const widthFt = input.venueWidthFt || input.floorLayout?.venueWidthFt || sourcePlan?.venueWidthFt || 200;
    const depthFt = input.venueDepthFt || input.floorLayout?.venueLengthFt || sourcePlan?.venueDepthFt || 150;

    const syntheticPlan: EventPlan = sourcePlan || {
      id: "plan-from-cad",
      ownerId: user.id,
      name: input.name,
      type: input.eventType || "flea",
      date: "",
      location: input.venueLocation || input.venueName || "Pune",
      venueWidthFt: widthFt,
      venueDepthFt: depthFt,
      snapFt: input.snapFt ?? 2,
      showGrid: true,
      expectedAttendees: 800,
      entryThroughputPerGatePerHour: 350,
      simpleMode: false,
      gstRatePct: 18,
      pricesIncludeGst: false,
      status: "draft",
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const built = buildVenueBlueprintFromPlan(
      {
        plan: { ...syntheticPlan, venueWidthFt: widthFt, venueDepthFt: depthFt, type: input.eventType || syntheticPlan.type },
        items: sourceItems,
        passes: sourcePasses.map((p, idx) => ({
          id: `p-${idx}`,
          planId: syntheticPlan.id,
          name: p.name,
          price: p.price,
          quantity: p.quantity,
          description: p.description,
          createdAt: nowIso,
          updatedAt: nowIso,
        })),
        offers: sourceOffers.map((o, idx) => ({
          id: `o-${idx}`,
          planId: syntheticPlan.id,
          code: o.code,
          type: o.type,
          value: o.value,
          passId: null,
          maxUses: o.maxUses,
          usedCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        })),
      },
      {
        id: blueprintId,
        ownerId: user.id,
        name: input.name,
        venueName: input.venueName || input.floorLayout?.layoutName || syntheticPlan.location,
        venueLocation: input.venueLocation || syntheticPlan.location,
        notes: input.notes,
        nowIso,
      }
    );

    if (input.floorLayout) {
      built.floorLayout = {
        ...built.floorLayout,
        ...input.floorLayout,
        blueprintId,
        blueprintName: built.name,
      };
    }

    const existingIdx = db.venueBlueprints.findIndex((b) => b.id === blueprintId);
    if (existingIdx >= 0) {
      if (!userCanManagePlan(user, db.venueBlueprints[existingIdx])) {
        return { ok: false, message: "You do not own this blueprint." };
      }
      built.createdAt = db.venueBlueprints[existingIdx].createdAt || nowIso;
      built.ownerId = db.venueBlueprints[existingIdx].ownerId;
      db.venueBlueprints[existingIdx] = built;
      return { ok: true, message: `Updated reusable 2D blueprint "${built.name}".`, data: built };
    }

    db.venueBlueprints.push(built);
    return { ok: true, message: `Saved reusable 2D blueprint "${built.name}".`, data: built };
  });
}

export async function deleteVenueBlueprint(user: DbUser, blueprintId: string): Promise<ActResult> {
  return changeDb((db) => {
    if (user.role !== "host" && user.role !== "admin") {
      return { ok: false, message: "Host or Admin role required." };
    }
    const existing = (db.venueBlueprints || []).find((b) => b.id === blueprintId);
    if (!existing) return { ok: false, message: "Blueprint not found." };
    if (!userCanManagePlan(user, existing)) {
      return { ok: false, message: "You do not own this blueprint." };
    }
    db.venueBlueprints = (db.venueBlueprints || []).filter((b) => b.id !== blueprintId);
    return { ok: true, message: "Reusable 2D blueprint deleted." };
  });
}

export async function applyBlueprintToPlan(
  user: DbUser,
  planId: string,
  blueprintId: string,
  opts: { includePasses?: boolean; includeOffers?: boolean } = {}
): Promise<ActResult<FullEventPlanData>> {
  const res = await changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const plan = auth.plan;

    const bp = (db.venueBlueprints || []).find((b) => b.id === blueprintId);
    if (!bp) return { ok: false, message: "Saved 2D venue blueprint not found." };
    if (!userCanManagePlan(user, bp)) return { ok: false, message: "You do not own this blueprint." };

    const nowIso = new Date().toISOString();
    const applied = applyBlueprintToPlanState(bp, planId, {
      includePasses: opts.includePasses !== false,
      includeOffers: opts.includeOffers !== false,
      nowIso,
    });

    Object.assign(plan, applied.planPatch);

    db.layoutItems = (db.layoutItems || []).filter((i) => i.planId !== planId);
    db.layoutItems.push(...applied.items);

    if (opts.includePasses !== false && applied.passes.length > 0) {
      db.eventPasses = (db.eventPasses || []).filter((p) => p.planId !== planId);
      db.eventPasses.push(...applied.passes);
    }

    if (opts.includeOffers !== false && applied.offers.length > 0) {
      db.eventOffers = (db.eventOffers || []).filter((o) => o.planId !== planId);
      db.eventOffers.push(...applied.offers);
    }

    return { ok: true, message: `Applied blueprint "${bp.name}" to ${plan.name}.` };
  });

  if (!res.ok) return { ok: false, message: res.message };
  return getFullEventPlan(user, planId);
}

export async function createPlanFromBlueprint(
  user: DbUser,
  blueprintId: string,
  opts: { name?: string; location?: string; date?: string } = {}
): Promise<ActResult<FullEventPlanData>> {
  if (user.role !== "host" && user.role !== "admin") {
    return { ok: false, message: "Host or Admin role required." };
  }
  const createdId = await changeDb((db) => {
    const bp = (db.venueBlueprints || []).find((b) => b.id === blueprintId);
    if (!bp) return null;
    if (!userCanManagePlan(user, bp)) return null;

    const newPlanId = newUid("plan");
    const nowIso = new Date().toISOString();
    const targetDate = opts.date || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const baseData = generateTemplatePlan("blank", newPlanId, user.id, opts.name?.trim() || `${bp.name} Event`, nowIso);
    const applied = applyBlueprintToPlanState(bp, newPlanId, { includePasses: true, includeOffers: true, nowIso });

    baseData.plan = {
      ...baseData.plan,
      type: bp.eventType || "flea",
      date: targetDate,
      location: opts.location?.trim() || bp.venueLocation || bp.venueName,
      venueWidthFt: bp.venueWidthFt,
      venueDepthFt: bp.venueDepthFt,
      snapFt: bp.snapFt,
      blueprintId: bp.id,
      status: "draft",
      updatedAt: nowIso,
    };

    db.eventPlans = db.eventPlans || [];
    db.layoutItems = db.layoutItems || [];
    db.eventPasses = db.eventPasses || [];
    db.eventOffers = db.eventOffers || [];
    db.eventRisks = db.eventRisks || [];
    db.eventTasks = db.eventTasks || [];
    db.eventSchedule = db.eventSchedule || [];

    db.eventPlans.push(baseData.plan);
    db.layoutItems.push(...applied.items);
    db.eventPasses.push(...(applied.passes.length > 0 ? applied.passes : baseData.passes));
    db.eventOffers.push(...(applied.offers.length > 0 ? applied.offers : baseData.offers));
    db.eventRisks.push(...baseData.risks);
    db.eventTasks.push(...baseData.tasks);
    db.eventSchedule.push(...baseData.schedule);
    return newPlanId;
  });

  if (!createdId) {
    return { ok: false, message: "Saved 2D venue blueprint not found." };
  }
  return getFullEventPlan(user, createdId);
}

/**
 * Sync & Publish an EventPlan (2D CAD stalls + stage + gates + passes) into a live MarketEvent
 * and WebsiteConfig so the public Event Website + Website Studio immediately reflect everything.
 */
export async function publishPlanToLiveEvent(
  user: DbUser,
  planId: string,
  opts: { title?: string; date?: string; start?: string; end?: string; summary?: string } = {}
): Promise<ActResult<{ event: MarketEvent; eventSlug: string; studioUrl: string; publicUrl: string }>> {
  return changeDb((db) => {
    const auth = authorizePlanAccess(db, user, planId);
    if (!auth.ok) return auth;
    const plan = auth.plan;

    const items = (db.layoutItems || []).filter((i) => i.planId === planId);
    const passes = (db.eventPasses || []).filter((p) => p.planId === planId);
    const bp = plan.blueprintId ? (db.venueBlueprints || []).find((b) => b.id === plan.blueprintId) : undefined;

    const { floorLayout, stallTypes } = convertLayoutItemsToFloorLayout(plan, items, bp?.name);
    floorLayout.linkedPlanId = plan.id;

    const passTiers: EventPassTier[] = passes.map((p) => ({
      id: p.id,
      name: p.name,
      price: Math.round((p.price || 0) / 100),
      quantity: p.quantity,
      description: p.description,
    }));

    const finalTitle = opts.title?.trim() || plan.name;
    const finalDate = opts.date?.trim() || plan.date || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const baseSlug = `${finalTitle}-${finalDate}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    db.customEvents = db.customEvents || [];
    let existing = plan.linkedEventSlug
      ? db.customEvents.find((e) => e.slug === plan.linkedEventSlug)
      : undefined;

    if (!existing) {
      let candidateSlug = baseSlug || `event-${plan.id}`;
      if (db.customEvents.some((e) => e.slug === candidateSlug)) {
        candidateSlug = `${candidateSlug}-${plan.id.slice(-4)}`;
      }
      const venueObj = {
        id: `venue-${plan.id}`,
        name: plan.location || `${finalTitle} Grounds`,
        kind: "lawn" as const,
        area: plan.location || user.area || "Pune",
        city: user.city || "Pune",
        address: plan.location || "Pune",
      };
      existing = {
        id: `mkt-${plan.id}`,
        slug: candidateSlug,
        title: finalTitle,
        theme: "weekly",
        summary:
          opts.summary ||
          `${venueObj.name} hosts ${finalTitle} on ${finalDate}. Explore our live 2D venue plan, stalls, stage & instant visitor passes.`,
        venue: venueObj,
        host: {
          id: user.hostId || "host_amanora",
          name: user.name || "Event Host",
          kind: user.hostKind || "venue_team",
          rating: 4.9,
          eventsHosted: db.customEvents.length + 1,
          verified: true,
        },
        date: finalDate,
        start: opts.start || "11:00",
        end: opts.end || "22:00",
        setup: "08:00 AM - 11:00 AM",
        teardown: "10:00 PM - 11:30 PM",
        footfall: `${plan.expectedAttendees || 800}+ expected attendees`,
        entryNote: "Entry via Main Gate with instant digital QR pass.",
        rules: [
          "One primary category per stall allocation.",
          "All safety exits must remain clear throughout event hours.",
        ],
        board: [],
        stallTypes: stallTypes.length > 0 ? stallTypes : [
          {
            id: "tier-a",
            code: "A",
            name: "Standard Stall",
            size: "10×10 ft",
            price: 2500,
            quantity: Math.max(4, items.filter((i) => i.kind === "stall").length),
            includes: ["Display table", "2 Chairs", "Power socket"],
            power: true,
            food: false,
            maxPerCategory: 3,
          },
        ],
        passes: passTiers,
        shows: [],
        policy: {
          id: "standard",
          fullRefundDays: 7,
          halfRefundDays: 3,
          balanceDueHours: 48,
          summary: "Full refund up to 7 days before event.",
        },
        roster: [],
        fcfsEnabled: true,
        floorLayout,
      };
      db.customEvents.push(existing);
    } else {
      existing.title = finalTitle;
      existing.date = finalDate;
      if (opts.summary) existing.summary = opts.summary;
      if (stallTypes.length > 0) existing.stallTypes = stallTypes;
      existing.passes = passTiers;
      existing.floorLayout = floorLayout;
    }

    existing.websiteConfig = buildSyncedEventWebsiteConfig({
      event: existing,
      passes: passTiers,
      existingConfig: existing.websiteConfig,
    });

    plan.linkedEventSlug = existing.slug;
    plan.status = "published";
    plan.updatedAt = new Date().toISOString();

    return {
      ok: true,
      message: `Synced 2D layout & passes to "${existing.title}" website.`,
      data: {
        event: existing,
        eventSlug: existing.slug,
        studioUrl: `/studio?type=host&slug=${existing.slug}`,
        publicUrl: `/events/${existing.slug}`,
      },
    };
  });
}

/**
 * Resolve & lazily materialize ONE canonical EventPlan for a public MarketEvent slug
 * so /events/[slug], /events/[slug]#book, /events/[slug]/map, /events/[slug]/stalls,
 * and /events/[slug]/tickets all read & mutate the exact same single event plan.
 */
export async function getEventPlanForSlug(
  user: DbUser,
  slug: string,
  opts?: { skipOwnerCheck?: boolean }
): Promise<ActResult<FullEventPlanData>> {
  const db = await readDb();
  const allEvents = withCustomEvents(db.customEvents || []);
  const matchedEvent = allEvents.find((e) => e.slug === slug);

  const existingPlan = (db.eventPlans || []).find(
    (p) =>
      !p.deletedAt &&
      (p.linkedEventSlug === slug ||
        (matchedEvent?.floorLayout?.linkedPlanId && p.id === matchedEvent.floorLayout.linkedPlanId))
  );

  if (existingPlan) {
    return getFullEventPlan(user, existingPlan.id, opts);
  }

  if (!matchedEvent) {
    return { ok: false, message: `Event "${slug}" not found.` };
  }

  const unified = buildUnifiedPlanForMarketEvent(matchedEvent);
  return changeDb((mutDb) => {
    mutDb.eventPlans = mutDb.eventPlans || [];
    mutDb.layoutItems = mutDb.layoutItems || [];
    mutDb.eventPasses = mutDb.eventPasses || [];
    mutDb.eventOffers = mutDb.eventOffers || [];

    const already = mutDb.eventPlans.find(
      (p) => !p.deletedAt && (p.id === unified.plan.id || p.linkedEventSlug === slug)
    );
    if (!already) {
      mutDb.eventPlans.push(unified.plan);
      mutDb.layoutItems.push(...unified.items);
      mutDb.eventPasses.push(...unified.passes);
      mutDb.eventOffers.push(...unified.offers);
    }

    return {
      ok: true,
      message: "Unified event plan loaded.",
      data: unified,
    };
  });
}
