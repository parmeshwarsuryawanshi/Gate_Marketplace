import { currentUser } from "@/lib/server/session";
import { changeDb, readDb, type DbUser } from "@/lib/server/db";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import {
  listEventPlans,
  getFullEventPlan,
  createPlanFromTemplate,
  duplicatePlan,
  deleteEventPlan,
  saveEventPlan,
  importEventPlanJson,
  saveLayoutItems,
  updateStallBooking,
  updateStallVendorHub,
  holdStall,
  releaseStallHold,
  savePass,
  deletePass,
  saveOffer,
  deleteOffer,
  createTicketBooking,
  updateBookingPayment,
  deleteBooking,
  checkInTicket,
  saveExpense,
  deleteExpense,
  saveVendor,
  deleteVendor,
  saveStaff,
  deleteStaff,
  saveGuest,
  bulkAddGuests,
  deleteGuest,
  saveSponsor,
  deleteSponsor,
  saveTask,
  toggleTask,
  deleteTask,
  saveRisk,
  deleteRisk,
  saveScheduleSlot,
  deleteScheduleSlot,
  saveSingleLayoutItem,
  deleteSingleLayoutItem,
  listVenueBlueprints,
  saveVenueBlueprint,
  deleteVenueBlueprint,
  applyBlueprintToPlan,
  createPlanFromBlueprint,
  publishPlanToLiveEvent,
  getEventPlanForSlug,
  userCanManagePlan,
} from "@/lib/server/event-planner-act";
import type { FullEventPlanData, LayoutItem } from "@/lib/event-planner/types";

export const runtime = "nodejs";

const PUBLIC_GUEST_CONTEXT: DbUser = {
  id: "public_visitor",
  name: "Public Visitor",
  email: "",
  phone: "",
  role: "customer",
  area: "Pune",
  city: "Pune",
  address: "",
  bio: "",
  businessName: "",
  category: "Handmade",
  hostId: "",
  hostKind: "venue_team",
  knownHostIds: [],
  active: true,
  createdAt: "2026-11-21T09:00:00.000Z",
  settings: { orderAlerts: false, offers: false, sms: false },
  passwordHash: "",
};

function sanitizePublicEventPlanData(full: FullEventPlanData): FullEventPlanData {
  const sanitizedItems: LayoutItem[] = (full.items || []).map((item) => ({
    ...item,
    vendorPhone: undefined,
    vendorEmail: undefined,
    gstin: undefined,
    heldBy: undefined,
    crewPasses: undefined,
  }));
  return {
    plan: full.plan,
    items: sanitizedItems,
    passes: full.passes || [],
    offers: full.offers || [],
    bookings: [],
    payments: [],
    expenses: [],
    vendors: [],
    staff: [],
    guests: [],
    sponsors: [],
    risks: [],
    tasks: [],
    schedule: full.schedule || [],
  };
}

export async function GET(request: Request) {
  const user = await currentUser();
  const { searchParams } = new URL(request.url);
  const planId = searchParams.get("planId");
  const eventSlug = searchParams.get("slug") || searchParams.get("eventSlug");
  const crm360 = searchParams.get("crm360");

  if (crm360 === "1") {
    if (!user) {
      return Response.json({ ok: false, message: "Authentication required." }, { status: 401 });
    }
    if (!["host", "admin", "seller"].includes(user.role)) {
      return Response.json({ ok: false, message: "Merchant, Host, or Admin role required." }, { status: 403 });
    }

    const db = await readDb();
    const planNamesById: Record<string, string> = {};
    const managedPlanIds = new Set<string>();
    for (const p of db.eventPlans || []) {
      planNamesById[p.id] = p.name;
      if (user.role === "admin" || (user.role === "host" && userCanManagePlan(user, p))) {
        managedPlanIds.add(p.id);
      }
    }

    const ownedShops = (db.shops || []).filter((s) => s.ownerId === user.id);
    const ownedShopSlugs = new Set(ownedShops.map((s) => s.slug));

    const allBookedStalls = (db.layoutItems || []).filter(
      (i) => i.kind === "stall" && (i.status === "booked" || Boolean(i.vendorName))
    );

    const eventBookings =
      user.role === "admin"
        ? db.eventBookings || []
        : user.role === "host"
        ? (db.eventBookings || []).filter((b) => managedPlanIds.has(b.planId))
        : (db.eventBookings || []).filter(
            (b) =>
              (user.phone && b.phone === user.phone) ||
              (user.email && b.buyerEmail && b.buyerEmail.toLowerCase() === user.email.toLowerCase())
          );

    const bookedStalls =
      user.role === "admin"
        ? allBookedStalls
        : user.role === "host"
        ? allBookedStalls.filter((i) => managedPlanIds.has(i.planId))
        : allBookedStalls.filter(
            (i) =>
              (i.storefrontSlug && ownedShopSlugs.has(i.storefrontSlug)) ||
              (user.phone && i.vendorPhone === user.phone)
          );

    return Response.json({
      ok: true,
      eventBookings,
      bookedStalls,
      planNamesById,
    });
  }

  if (eventSlug) {
    const slugRes = await getEventPlanForSlug(user || PUBLIC_GUEST_CONTEXT, eventSlug, {
      skipOwnerCheck: true,
    });
    if (!slugRes.ok || !slugRes.data) {
      return Response.json(
        {
          ok: false,
          success: false,
          message: slugRes.message,
        },
        { status: 404 }
      );
    }

    const isManager = Boolean(user && userCanManagePlan(user, slugRes.data.plan));
    if (isManager && user) {
      const updatedPlans = (await listEventPlans(user)).data || [];
      const blueprints = (await listVenueBlueprints(user)).data || [];
      return Response.json({
        ok: true,
        success: true,
        message: slugRes.message,
        ...slugRes.data,
        data: slugRes.data,
        plans: updatedPlans,
        blueprints,
      });
    }

    const publicData = sanitizePublicEventPlanData(slugRes.data);
    return Response.json({
      ok: true,
      success: true,
      isPublicPreview: true,
      message: slugRes.message,
      ...publicData,
      data: publicData,
      plans: [],
      blueprints: [],
    });
  }

  if (!user) {
    return Response.json(
      { ok: false, success: false, message: "Log in as an event host to access Event Planner." },
      { status: 401 }
    );
  }
  if (user.role !== "host" && user.role !== "admin") {
    return Response.json(
      { ok: false, success: false, message: "Host or Admin role required for Event Planner." },
      { status: 403 }
    );
  }

  const listRes = await listEventPlans(user);
  const plans = listRes.data || [];
  const bpRes = await listVenueBlueprints(user);
  const blueprints = bpRes.data || [];

  const targetId = planId || plans[0]?.id;

  if (targetId) {
    const fullRes = await getFullEventPlan(user, targetId);
    const status = fullRes.ok ? 200 : fullRes.message.toLowerCase().includes("permission") ? 403 : 404;
    return Response.json(
      {
        ok: fullRes.ok,
        success: fullRes.ok,
        message: fullRes.message,
        ...(fullRes.data || {}),
        data: fullRes.data,
        plans,
        blueprints,
      },
      { status }
    );
  }

  return Response.json({
    ...listRes,
    success: listRes.ok,
    plans,
    blueprints,
  });
}

const PUBLIC_SELF_SERVE_ACTIONS = new Set([
  "createTicketBooking",
  "holdStall",
  "releaseStallHold",
  "updateStallBooking",
  "submitEventInquiry",
]);

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json(
      { ok: false, success: false, message: "Forbidden origin." },
      { status: 403 }
    );
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`ep:${ip}`, { limit: 120, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json(
      { ok: false, success: false, message: "Too many event actions. Please retry shortly." },
      { status: 429 }
    );
  }
  try {
    const user = await currentUser();
    const body = (await request.json()) as Record<string, any>;
    const action = body.action as string;

    if (!PUBLIC_SELF_SERVE_ACTIONS.has(action)) {
      if (!user) {
        return Response.json(
          { ok: false, success: false, message: "Authentication required. Please log in." },
          { status: 401 }
        );
      }
      if (user.role !== "host" && user.role !== "admin") {
        return Response.json(
          { ok: false, success: false, message: "Host or Admin role required." },
          { status: 403 }
        );
      }
    }

    const effectiveUser = user || PUBLIC_GUEST_CONTEXT;
    let planId = (body.planId || body.sourcePlanId) as string;
    if (!planId && typeof body.slug === "string" && body.slug.trim()) {
      const slugPlan = await getEventPlanForSlug(effectiveUser, body.slug.trim(), {
        skipOwnerCheck: PUBLIC_SELF_SERVE_ACTIONS.has(action),
      });
      if (slugPlan.ok && slugPlan.data) {
        planId = slugPlan.data.plan.id;
      }
    }

    const respond = (res: { ok: boolean; message: string; data?: any }) => {
      const extra =
        res.data && typeof res.data === "object" && !Array.isArray(res.data)
          ? res.data
          : {};
      const lowerMsg = (res.message || "").toLowerCase();
      const status = res.ok
        ? 200
        : lowerMsg.includes("do not own") || lowerMsg.includes("permission") || lowerMsg.includes("role required")
        ? 403
        : 200;
      return Response.json(
        {
          ...extra,
          ...res,
          success: res.ok,
          error: res.ok ? undefined : res.message,
        },
        { status }
      );
    };

    switch (action) {
      case "listPlans":
        return respond(await listEventPlans(effectiveUser));

      case "getPlan":
        return respond(await getFullEventPlan(effectiveUser, planId));

      case "createFromTemplate":
      case "createPlanFromTemplate":
        return respond(
          await createPlanFromTemplate(
            effectiveUser,
            body.templateId,
            body.name || body.customName
          )
        );

      case "duplicatePlan":
      case "clonePlan": {
        const mappedMode =
          body.mode === "exact" || body.mode === "exact_copy"
            ? "exact_copy"
            : "copy_setup";
        return respond(await duplicatePlan(effectiveUser, planId, mappedMode));
      }

      case "deletePlan":
        return respond(await deleteEventPlan(effectiveUser, planId));

      case "importPlanJson": {
        const parsed =
          typeof body.planJson === "string"
            ? JSON.parse(body.planJson)
            : body.planData;
        return respond(await importEventPlanJson(effectiveUser, parsed));
      }

      case "savePlan":
      case "updatePlan":
        return respond(await saveEventPlan(effectiveUser, planId, body.patch || body.updates));

      case "saveLayoutItems":
        return respond(await saveLayoutItems(effectiveUser, planId, body.items));

      case "saveLayoutItem":
        return respond(await saveSingleLayoutItem(effectiveUser, planId, body.item));

      case "deleteLayoutItem":
        return respond(await deleteSingleLayoutItem(effectiveUser, body.itemId));

      case "updateStallBooking":
        return respond(
          await updateStallBooking(effectiveUser, planId, body.itemId, body.input, {
            isManager: Boolean(user && (user.role === "host" || user.role === "admin")),
          })
        );

      case "updateStallVendorHub":
        return respond(await updateStallVendorHub(effectiveUser, planId, body.itemId, body.input));

      case "holdStall":
        return respond(await holdStall(effectiveUser, planId, body.itemId, body.sessionId));

      case "releaseStallHold":
        return respond(await releaseStallHold(effectiveUser, planId, body.itemId, body.sessionId));

      case "savePass":
      case "addPass":
        return respond(await savePass(effectiveUser, planId, body.pass));

      case "deletePass":
        return respond(await deletePass(effectiveUser, planId, body.passId));

      case "saveOffer":
      case "addOffer":
        return respond(await saveOffer(effectiveUser, planId, body.offer));

      case "deleteOffer":
        return respond(await deleteOffer(effectiveUser, planId, body.offerId));

      case "createTicketBooking": {
        const bookingInput = body.input || {
          passId: body.passId,
          quantity: Number(body.quantity || 1),
          buyerName: body.buyerName || "",
          phone: body.phone || "",
          buyerEmail: body.buyerEmail,
          isFreeRegistration: body.isFreeRegistration,
          offerCode: body.offerCode,
          paymentMode: body.paymentMode,
          paymentIntentId: body.paymentIntentId,
          amountPaid: body.amountPaid !== undefined ? body.amountPaid : body.paidPaise,
        };
        return respond(await createTicketBooking(effectiveUser, planId, bookingInput));
      }

      case "updateBookingPayment":
      case "recordTicketPayment":
        return respond(
          await updateBookingPayment(
            effectiveUser,
            planId,
            body.bookingId,
            body.input || { additionalPaid: body.additionalPaidPaise }
          )
        );

      case "deleteBooking":
      case "deleteTicketBooking":
        return respond(await deleteBooking(effectiveUser, planId, body.bookingId));

      case "checkInTicket":
        return respond(await checkInTicket(effectiveUser, planId, body.ticketNoOrId || body.ticketNo));

      case "saveExpense":
      case "addExpense":
      case "updateExpense":
        return respond(await saveExpense(effectiveUser, planId, body.expense));

      case "deleteExpense":
        return respond(await deleteExpense(effectiveUser, planId, body.expenseId));

      case "saveVendor":
      case "addVendor":
      case "updateVendor":
        return respond(await saveVendor(effectiveUser, planId, body.vendor));

      case "deleteVendor":
        return respond(await deleteVendor(effectiveUser, planId, body.vendorId));

      case "saveStaff":
      case "addStaff":
        return respond(await saveStaff(effectiveUser, planId, body.staff || body.member));

      case "deleteStaff":
        return respond(await deleteStaff(effectiveUser, planId, body.staffId));

      case "saveGuest":
      case "addGuest":
      case "updateGuest":
        return respond(await saveGuest(effectiveUser, planId, body.guest));

      case "bulkAddGuests":
        return respond(
          await bulkAddGuests(
            effectiveUser,
            planId,
            body.rawText || (Array.isArray(body.names) ? body.names.join("\n") : ""),
            body.group
          )
        );

      case "deleteGuest":
        return respond(await deleteGuest(effectiveUser, planId, body.guestId));

      case "saveSponsor":
      case "addSponsor":
      case "updateSponsor":
        return respond(await saveSponsor(effectiveUser, planId, body.sponsor));

      case "deleteSponsor":
        return respond(await deleteSponsor(effectiveUser, planId, body.sponsorId));

      case "submitEventInquiry": {
        const contactName = String(body.name || "").trim();
        const contactPhone = String(body.phone || "").trim();
        const title = String(body.title || "").trim();
        if (!contactName || !contactPhone || !title) {
          return respond({ ok: false, message: "Name, phone, and act/brand title are required." });
        }
        const resolvedPlanId = planId || String(body.slug || "event_inquiry");
        const nowIso = new Date().toISOString();
        const kind = body.kind === "sponsor" ? "sponsor" : "artist";
        await changeDb((db) => {
          if (kind === "sponsor") {
            db.eventSponsors = db.eventSponsors || [];
            db.eventSponsors.push({
              id: `sp_${Date.now().toString(36)}`,
              planId: resolvedPlanId,
              name: title,
              package: "Associate",
              promised: 0,
              received: 0,
              deliverables: `${contactName} (${contactPhone}) · ${String(body.category || "Sponsor")} · ${String(body.notes || "Website sponsorship inquiry")}`,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          } else {
            db.eventGuests = db.eventGuests || [];
            db.eventGuests.push({
              id: `gst_${Date.now().toString(36)}`,
              planId: resolvedPlanId,
              name: `${title} (${contactName}) · ${String(body.category || "Live Act")}`,
              phone: contactPhone,
              group: "VIP",
              people: 1,
              status: "Invited",
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
          return true;
        });
        return respond({
          ok: true,
          message:
            kind === "sponsor"
              ? "Sponsorship inquiry submitted to organizer."
              : "Artist application submitted to organizer.",
        });
      }

      case "saveTask":
        return respond(await saveTask(effectiveUser, planId, body.task));

      case "toggleTask":
        return respond(await toggleTask(effectiveUser, planId, body.taskId));

      case "deleteTask":
        return respond(await deleteTask(effectiveUser, planId, body.taskId));

      case "saveRisk":
      case "addRisk":
      case "updateRisk":
        return respond(await saveRisk(effectiveUser, planId, body.risk));

      case "deleteRisk":
        return respond(await deleteRisk(effectiveUser, planId, body.riskId));

      case "saveScheduleSlot":
      case "addScheduleSlot":
        return respond(await saveScheduleSlot(effectiveUser, planId, body.slot));

      case "deleteScheduleSlot":
        return respond(await deleteScheduleSlot(effectiveUser, planId, body.slotId));

      case "listVenueBlueprints":
        return respond(await listVenueBlueprints(effectiveUser));

      case "saveVenueBlueprint":
        return respond(await saveVenueBlueprint(effectiveUser, body.blueprint || body));

      case "deleteVenueBlueprint":
        return respond(await deleteVenueBlueprint(effectiveUser, body.blueprintId));

      case "applyBlueprintToPlan":
        return respond(
          await applyBlueprintToPlan(effectiveUser, planId, body.blueprintId, {
            includePasses: body.includePasses !== false,
            includeOffers: body.includeOffers !== false,
          })
        );

      case "createPlanFromBlueprint":
        return respond(
          await createPlanFromBlueprint(effectiveUser, body.blueprintId, {
            name: body.name,
            location: body.location,
            date: body.date,
          })
        );

      case "publishPlanToLiveEvent":
        return respond(
          await publishPlanToLiveEvent(effectiveUser, planId, {
            title: body.title,
            date: body.date,
            start: body.start,
            end: body.end,
            summary: body.summary,
          })
        );

      default:
        return Response.json({ ok: false, success: false, message: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process event planner request.";
    return Response.json({ ok: false, message: msg, error: msg }, { status: 500 });
  }
}
