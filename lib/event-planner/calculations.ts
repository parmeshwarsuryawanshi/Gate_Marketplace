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
  AlertItem,
  LayoutCheckResult,
  FullEventPlanData,
} from "./types";

/**
 * Comfortable Capacity:
 * floor(max(0, venueArea - occupiedArea) / 10) + floor(seatingArea / 6)
 * occupiedArea excludes roads and gates.
 */
export function calculateComfortableCapacity(
  venueWidthFt: number,
  venueDepthFt: number,
  items: LayoutItem[]
): number {
  const venueArea = venueWidthFt * venueDepthFt;
  let occupiedArea = 0;
  let seatingArea = 0;

  for (const item of items) {
    if (item.kind === "road" || item.kind === "gate" || item.kind === "exit") {
      continue;
    }
    const area = item.w * item.h;
    occupiedArea += area;
    if (item.kind === "seat") {
      seatingArea += area;
    }
  }

  const freeStandingSpace = Math.max(0, venueArea - occupiedArea);
  const standingCapacity = Math.floor(freeStandingSpace / 10);
  const seatedCapacity = Math.floor(seatingArea / 6);

  return standingCapacity + seatedCapacity;
}

/**
 * Entry Time (minutes):
 * ceil(attendees / (entryGates x throughputPerGatePerHour) x 60)
 */
export function calculateEntryTimeMinutes(
  attendees: number,
  entryGatesCount: number,
  throughputPerGatePerHour: number = 350
): number {
  if (attendees <= 0) return 0;
  if (entryGatesCount <= 0 || throughputPerGatePerHour <= 0) return Infinity;
  return Math.ceil((attendees / (entryGatesCount * throughputPerGatePerHour)) * 60);
}

/**
 * Offer Discount:
 * Discount = min(subtotal, percent ? round(subtotal x value / 100) : value)
 */
export function calculateOfferDiscount(
  subtotalPaise: number,
  offer: Offer | null | undefined,
  passId?: string
): { discountPaise: number; valid: boolean; error?: string } {
  if (!offer) {
    return { discountPaise: 0, valid: true };
  }
  if (offer.passId && passId && offer.passId !== passId) {
    return { discountPaise: 0, valid: false, error: "Promo code does not apply to this pass type." };
  }
  if (offer.maxUses > 0 && offer.usedCount >= offer.maxUses) {
    return { discountPaise: 0, valid: false, error: "Promo code usage limit has been reached." };
  }

  let discount = 0;
  if (offer.type === "percent") {
    discount = Math.round((subtotalPaise * offer.value) / 100);
  } else {
    discount = offer.value;
  }

  const clamped = Math.max(0, Math.min(subtotalPaise, discount));
  return { discountPaise: clamped, valid: true };
}

/**
 * Axis-aligned collision test between two rectangles:
 * [x, y, w, h]
 */
export function doItemsOverlap(a: LayoutItem, b: LayoutItem): boolean {
  if (a.id === b.id) return false;
  // Ignore roads per requirements
  if (a.kind === "road" || b.kind === "road") return false;

  const aRight = a.x + a.w;
  const aBottom = a.y + a.h;
  const bRight = b.x + b.w;
  const bBottom = b.y + b.h;

  // Axis-aligned overlap
  return a.x < bRight && aRight > b.x && a.y < bBottom && aBottom > b.y;
}

/**
 * Perform all layout validation checks
 */
export function performLayoutChecks(
  plan: EventPlan,
  items: LayoutItem[]
): LayoutCheckResult {
  const entryGates = items.filter((i) => i.kind === "gate");
  const exitGates = items.filter((i) => i.kind === "exit");

  const hasEntryGate = entryGates.length > 0;
  const hasExitGate = exitGates.length > 0;
  const exitGateDeficit = plan.expectedAttendees > 500 && exitGates.length < 2;

  const comfortableCapacity = calculateComfortableCapacity(plan.venueWidthFt, plan.venueDepthFt, items);
  const attendeesAboveCapacity = plan.expectedAttendees > comfortableCapacity;

  const entryTimeMinutes = calculateEntryTimeMinutes(
    plan.expectedAttendees,
    entryGates.length,
    plan.entryThroughputPerGatePerHour || 350
  );
  const entryTimeWarning = entryTimeMinutes > 60;

  const outOfBoundsItems: string[] = [];
  for (const it of items) {
    if (it.x < 0 || it.y < 0 || it.x + it.w > plan.venueWidthFt || it.y + it.h > plan.venueDepthFt) {
      outOfBoundsItems.push(it.label || it.id);
    }
  }

  const overlappingPairs: Array<[string, string]> = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (doItemsOverlap(items[i], items[j])) {
        overlappingPairs.push([items[i].label || items[i].id, items[j].label || items[j].id]);
      }
    }
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  if (!hasEntryGate) {
    errors.push("Missing Entry Gate: Layout must have at least one entry gate.");
  }
  if (!hasExitGate) {
    errors.push("Missing Exit Gate: Layout must have at least one emergency exit gate.");
  }
  if (exitGateDeficit) {
    errors.push("Insufficient Exits: Events exceeding 500 attendees require at least 2 exit gates.");
  }
  if (outOfBoundsItems.length > 0) {
    errors.push(`${outOfBoundsItems.length} items placed outside venue boundary walls.`);
  }

  if (attendeesAboveCapacity) {
    warnings.push(`Expected crowd (${plan.expectedAttendees.toLocaleString()}) exceeds venue comfortable capacity (${comfortableCapacity.toLocaleString()}).`);
  }
  if (entryTimeWarning) {
    warnings.push(`Entry queue clearance time (${entryTimeMinutes} min) exceeds 60 minutes limit.`);
  }
  if (overlappingPairs.length > 0) {
    warnings.push(`${overlappingPairs.length} overlapping items detected on layout.`);
  }

  return {
    hasEntryGate,
    hasExitGate,
    exitGateCount: exitGates.length,
    entryGateCount: entryGates.length,
    attendeesAboveCapacity,
    entryTimeMinutes,
    entryTimeWarning,
    exitGateDeficit,
    outOfBoundsItems,
    overlappingPairs,
    comfortableCapacity,
    errors,
    warnings,
  };
}

export interface PnlSummary {
  stallIncomeBookedPaise: number;
  ticketIncomeBookedPaise: number;
  sponsorsPromisedPaise: number;
  incomeBookedPaise: number;

  stallCollectedPaise: number;
  ticketCollectedPaise: number;
  sponsorsReceivedPaise: number;
  collectedPaise: number;

  expensesCommittedPaise: number;
  expensesPaidPaise: number;

  profitSoFarPaise: number;
  projectedProfitPaise: number;

  breakEvenTickets: number;
  averagePassPricePaise: number;
  gstEstimatePaise: number;
  expensesByCategoryPaise: Record<string, number>;
}

/**
 * Profit and Loss & GST calculation (all integer paise)
 */
export function calculatePnl(
  plan: EventPlan,
  items: LayoutItem[],
  passes: Pass[],
  bookings: BookingOrder[],
  sponsors: SponsorPlan[],
  expenses: Expense[]
): PnlSummary {
  // Stalls: booked when status !== "available"
  const stalls = items.filter((i) => i.kind === "stall");
  const bookedStalls = stalls.filter((s) => s.status === "booked" || s.status === "reserved");

  const stallIncomeBookedPaise = bookedStalls.reduce((sum, s) => sum + (s.price || 0), 0);
  const stallCollectedPaise = stalls.reduce((sum, s) => sum + (s.paid || 0), 0);

  const ticketIncomeBookedPaise = bookings.reduce((sum, b) => sum + (b.total || 0), 0);
  const ticketCollectedPaise = bookings.reduce((sum, b) => sum + (b.paid || 0), 0);

  const sponsorsPromisedPaise = sponsors.reduce((sum, sp) => sum + (sp.promised || 0), 0);
  const sponsorsReceivedPaise = sponsors.reduce((sum, sp) => sum + (sp.received || 0), 0);

  const incomeBookedPaise = stallIncomeBookedPaise + ticketIncomeBookedPaise + sponsorsPromisedPaise;
  const collectedPaise = stallCollectedPaise + ticketCollectedPaise + sponsorsReceivedPaise;

  const expensesCommittedPaise = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const expensesPaidPaise = expenses.reduce((sum, e) => sum + (e.paidAmount || 0), 0);

  const profitSoFarPaise = collectedPaise - expensesPaidPaise;
  const projectedProfitPaise = incomeBookedPaise - expensesCommittedPaise;

  const totalPassPrice = passes.reduce((sum, p) => sum + p.price, 0);
  const averagePassPricePaise = passes.length > 0 ? Math.round(totalPassPrice / passes.length) : 50000; // default 500 INR

  const deficitForTickets = Math.max(0, expensesCommittedPaise - stallIncomeBookedPaise);
  const breakEvenTickets = Math.ceil(deficitForTickets / (averagePassPricePaise || 1));

  // GST estimate on booked income:
  // rate x income when prices exclude GST, or income x rate / (100 + rate) when prices include GST.
  const rate = plan.gstRatePct || 18;
  const gstEstimatePaise = plan.pricesIncludeGst
    ? Math.round((incomeBookedPaise * rate) / (100 + rate))
    : Math.round((incomeBookedPaise * rate) / 100);

  const expensesByCategoryPaise: Record<string, number> = {};
  for (const e of expenses) {
    expensesByCategoryPaise[e.category] = (expensesByCategoryPaise[e.category] || 0) + e.amount;
  }

  return {
    stallIncomeBookedPaise,
    ticketIncomeBookedPaise,
    sponsorsPromisedPaise,
    incomeBookedPaise,
    stallCollectedPaise,
    ticketCollectedPaise,
    sponsorsReceivedPaise,
    collectedPaise,
    expensesCommittedPaise,
    expensesPaidPaise,
    profitSoFarPaise,
    projectedProfitPaise,
    breakEvenTickets,
    averagePassPricePaise,
    gstEstimatePaise,
    expensesByCategoryPaise,
  };
}

/**
 * Generate ranked alerts according to criteria:
 * - Red = urgent, Amber = warning, Green = info
 * - Max 10 returned
 */
export function generateRankedAlerts(
  plan: EventPlan,
  items: LayoutItem[],
  passes: Pass[],
  bookings: BookingOrder[],
  expenses: Expense[],
  sponsors: SponsorPlan[],
  vendors: VendorContact[],
  guests: GuestContact[],
  tasks: TaskItem[],
  risks: RiskItem[],
  layoutChecks: LayoutCheckResult,
  nowIso: string = new Date().toISOString()
): AlertItem[] {
  const redAlerts: AlertItem[] = [];
  const amberAlerts: AlertItem[] = [];
  const greenAlerts: AlertItem[] = [];

  const nowDate = new Date(nowIso);
  const eventDate = plan.date ? new Date(plan.date) : null;
  const daysUntilEvent = eventDate
    ? Math.ceil((eventDate.getTime() - nowDate.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  // 1. Date not set
  if (!plan.date) {
    redAlerts.push({ severity: "red", text: "Event date is not set.", category: "Planning" });
  }

  // 2. Gate & Exit problem errors are RED
  if (!layoutChecks.hasEntryGate) {
    redAlerts.push({ severity: "red", text: "No entry gate defined on venue layout.", category: "Safety" });
  }
  if (!layoutChecks.hasExitGate) {
    redAlerts.push({ severity: "red", text: "No emergency exit gate defined on layout.", category: "Safety" });
  }
  if (layoutChecks.exitGateDeficit) {
    redAlerts.push({ severity: "red", text: "Crowd exceeds 500: at least 2 exit gates required by safety regulations.", category: "Safety" });
  }
  if (layoutChecks.outOfBoundsItems.length > 0) {
    redAlerts.push({ severity: "red", text: `${layoutChecks.outOfBoundsItems.length} items placed outside venue perimeter.`, category: "Layout" });
  }

  // 3. Tasks overdue (red) or due within 3 days (amber)
  for (const t of tasks) {
    if (t.done) continue;
    const due = new Date(t.dueDate);
    const diffDays = Math.ceil((due.getTime() - nowDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      redAlerts.push({ severity: "red", text: `Task overdue: "${t.text}"`, category: "Tasks" });
    } else if (diffDays <= 3) {
      amberAlerts.push({ severity: "amber", text: `Task due soon (${diffDays}d): "${t.text}"`, category: "Tasks" });
    } else if (daysUntilEvent !== null && daysUntilEvent <= 7) {
      redAlerts.push({ severity: "red", text: `Unfinished task with <= 7 days to event: "${t.text}"`, category: "Tasks" });
    }
  }

  // 4. Stalls unsold with <= 14 days left
  const stalls = items.filter((i) => i.kind === "stall");
  const availableStalls = stalls.filter((s) => s.status === "available" || !s.status);
  if (daysUntilEvent !== null && daysUntilEvent <= 14 && availableStalls.length > 0) {
    amberAlerts.push({
      severity: "amber",
      text: `${availableStalls.length} unsold stalls remaining with ${daysUntilEvent} days to event.`,
      category: "Sales",
    });
  }

  // 5. Stall dues, ticket dues, unpaid expenses, sponsorship still to receive
  const stallDues = stalls.reduce((sum, s) => (s.status !== "available" ? sum + Math.max(0, s.price - s.paid) : sum), 0);
  if (stallDues > 0) {
    amberAlerts.push({ severity: "amber", text: `Pending stall balance due: ₹${(stallDues / 100).toLocaleString()}`, category: "Finance" });
  }

  const ticketDues = bookings.reduce((sum, b) => sum + Math.max(0, b.total - b.paid), 0);
  if (ticketDues > 0) {
    amberAlerts.push({ severity: "amber", text: `Pending ticket payments: ₹${(ticketDues / 100).toLocaleString()}`, category: "Finance" });
  }

  const unpaidExpenses = expenses.reduce((sum, e) => sum + Math.max(0, e.amount - e.paidAmount), 0);
  if (unpaidExpenses > 0) {
    amberAlerts.push({ severity: "amber", text: `Unpaid committed expenses: ₹${(unpaidExpenses / 100).toLocaleString()}`, category: "Finance" });
  }

  const pendingSponsors = sponsors.reduce((sum, sp) => sum + Math.max(0, sp.promised - sp.received), 0);
  if (pendingSponsors > 0) {
    amberAlerts.push({ severity: "amber", text: `Pending sponsor funds to collect: ₹${(pendingSponsors / 100).toLocaleString()}`, category: "Finance" });
  }

  // 6. Expenses higher than booked income (red)
  const pnl = calculatePnl(plan, items, passes, bookings, sponsors, expenses);
  if (pnl.expensesCommittedPaise > pnl.incomeBookedPaise) {
    redAlerts.push({
      severity: "red",
      text: `Deficit: Committed expenses exceed booked income by ₹${((pnl.expensesCommittedPaise - pnl.incomeBookedPaise) / 100).toLocaleString()}`,
      category: "Finance",
    });
  }

  // 7. Vendors not confirmed
  const pendingVendors = vendors.filter((v) => v.status === "Pending");
  if (pendingVendors.length > 0) {
    amberAlerts.push({ severity: "amber", text: `${pendingVendors.length} event vendors awaiting confirmation.`, category: "Vendors" });
  }

  // 8. Open risks items with <= 7 days left (red)
  const openRisks = risks.filter((r) => r.status !== "Done");
  if (daysUntilEvent !== null && daysUntilEvent <= 7 && openRisks.length > 0) {
    redAlerts.push({ severity: "red", text: `${openRisks.length} safety & contingency risks open with <= 7 days to event.`, category: "Risks" });
  }

  // 9. Confirmed guests above capacity (red)
  const confirmedGuests = guests
    .filter((g) => g.status === "Confirmed" || g.status === "Attended")
    .reduce((sum, g) => sum + (g.people || 1), 0);
  if (confirmedGuests > layoutChecks.comfortableCapacity) {
    redAlerts.push({
      severity: "red",
      text: `Confirmed guests (${confirmedGuests.toLocaleString()}) exceed venue comfortable capacity (${layoutChecks.comfortableCapacity.toLocaleString()}).`,
      category: "Safety",
    });
  }

  // 10. Passes sold out or no passes created
  if (passes.length === 0) {
    amberAlerts.push({ severity: "amber", text: "No ticket passes created for this event.", category: "Ticketing" });
  } else {
    for (const p of passes) {
      const sold = bookings.filter((b) => b.passId === p.id).reduce((sum, b) => sum + b.quantity, 0);
      const remaining = Math.max(0, p.quantity - sold);
      if (remaining === 0) {
        amberAlerts.push({ severity: "amber", text: `Pass sold out: "${p.name}"`, category: "Ticketing" });
      } else if (p.quantity > 0 && remaining / p.quantity <= 0.1) {
        amberAlerts.push({ severity: "amber", text: `Pass low stock (<10%): "${p.name}" (${remaining} remaining)`, category: "Ticketing" });
      }
    }
  }

  if (redAlerts.length === 0 && amberAlerts.length === 0) {
    greenAlerts.push({ severity: "green", text: "Event plan is healthy and on schedule.", category: "Status" });
  }

  const allAlerts = [...redAlerts, ...amberAlerts, ...greenAlerts];
  return allAlerts.slice(0, 10);
}

/**
 * Copy Setup:
 * Keeps layout, passes, offers, vendors, staff, expense lines (paid reset to 0),
 * checklist (all unticked), risk list (all Open), sponsors (received reset to 0).
 * Clears date, ticket bookings, guests, stall bookings and payments
 * (stalls back to available, vendor name and paid cleared).
 */
export function createCopySetup(
  source: FullEventPlanData,
  newPlanId: string,
  newOwnerId: string,
  nowIso: string = new Date().toISOString()
): FullEventPlanData {
  const newPlan: EventPlan = {
    ...source.plan,
    id: newPlanId,
    ownerId: newOwnerId,
    name: `${source.plan.name} (Setup Copy)`,
    date: "", // cleared
    sourcePlanId: source.plan.id,
    status: "draft",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const newItems: LayoutItem[] = source.items.map((it, idx) => ({
    ...it,
    id: `item-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    vendorName: it.kind === "stall" ? undefined : it.vendorName,
    vendorPhone: it.kind === "stall" ? undefined : it.vendorPhone,
    status: it.kind === "stall" ? "available" : it.status,
    paid: 0, // reset paid to 0
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const passIdMap = new Map<string, string>();
  const newPasses: Pass[] = source.passes.map((p, idx) => {
    const newId = `pass-${newPlanId}-${idx + 1}`;
    passIdMap.set(p.id, newId);
    return {
      ...p,
      id: newId,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  const newOffers: Offer[] = source.offers.map((o, idx) => ({
    ...o,
    id: `offer-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    passId: o.passId ? passIdMap.get(o.passId) || null : null,
    usedCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newExpenses: Expense[] = source.expenses.map((e, idx) => ({
    ...e,
    id: `exp-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    paidAmount: 0, // reset to 0
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newVendors: VendorContact[] = source.vendors.map((v, idx) => ({
    ...v,
    id: `ven-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newStaff: StaffMemberPlan[] = source.staff.map((s, idx) => ({
    ...s,
    id: `stf-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newSponsors: SponsorPlan[] = source.sponsors.map((sp, idx) => ({
    ...sp,
    id: `spn-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    received: 0, // reset to 0
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newRisks: RiskItem[] = source.risks.map((r, idx) => ({
    ...r,
    id: `risk-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    status: "Open", // reset to Open
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newTasks: TaskItem[] = source.tasks.map((t, idx) => ({
    ...t,
    id: `tsk-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    done: false, // all unticked
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const newSchedule: ScheduleSlot[] = source.schedule.map((sc, idx) => ({
    ...sc,
    id: `sch-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  return {
    plan: newPlan,
    items: newItems,
    passes: newPasses,
    offers: newOffers,
    bookings: [], // cleared
    payments: [], // cleared
    expenses: newExpenses,
    vendors: newVendors,
    staff: newStaff,
    guests: [], // cleared
    sponsors: newSponsors,
    risks: newRisks,
    tasks: newTasks,
    schedule: newSchedule,
  };
}

/**
 * Exact Copy:
 * Duplicates everything including ticket bookings, guests, payments, and stall bookings.
 */
export function createExactCopy(
  source: FullEventPlanData,
  newPlanId: string,
  newOwnerId: string,
  nowIso: string = new Date().toISOString()
): FullEventPlanData {
  const newPlan: EventPlan = {
    ...source.plan,
    id: newPlanId,
    ownerId: newOwnerId,
    name: `${source.plan.name} (Exact Copy)`,
    sourcePlanId: source.plan.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const itemIdMap = new Map<string, string>();
  const newItems: LayoutItem[] = source.items.map((it, idx) => {
    const newId = `item-${newPlanId}-${idx + 1}`;
    itemIdMap.set(it.id, newId);
    return {
      ...it,
      id: newId,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  const passIdMap = new Map<string, string>();
  const newPasses: Pass[] = source.passes.map((p, idx) => {
    const newId = `pass-${newPlanId}-${idx + 1}`;
    passIdMap.set(p.id, newId);
    return {
      ...p,
      id: newId,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  const newOffers: Offer[] = source.offers.map((o, idx) => ({
    ...o,
    id: `offer-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    passId: o.passId ? passIdMap.get(o.passId) || null : null,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const bookingIdMap = new Map<string, string>();
  const newBookings: BookingOrder[] = source.bookings.map((b, idx) => {
    const newId = `bk-${newPlanId}-${idx + 1}`;
    bookingIdMap.set(b.id, newId);
    return {
      ...b,
      id: newId,
      planId: newPlanId,
      passId: passIdMap.get(b.passId) || b.passId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  const newPayments: PaymentRecord[] = source.payments.map((p, idx) => ({
    ...p,
    id: `pay-${newPlanId}-${idx + 1}`,
    planId: newPlanId,
    bookingId: p.bookingId ? bookingIdMap.get(p.bookingId) || p.bookingId : undefined,
    layoutItemId: p.layoutItemId ? itemIdMap.get(p.layoutItemId) || p.layoutItemId : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  return {
    plan: newPlan,
    items: newItems,
    passes: newPasses,
    offers: newOffers,
    bookings: newBookings,
    payments: newPayments,
    expenses: source.expenses.map((e, idx) => ({
      ...e,
      id: `exp-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    vendors: source.vendors.map((v, idx) => ({
      ...v,
      id: `ven-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    staff: source.staff.map((s, idx) => ({
      ...s,
      id: `stf-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    guests: source.guests.map((g, idx) => ({
      ...g,
      id: `gst-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    sponsors: source.sponsors.map((sp, idx) => ({
      ...sp,
      id: `spn-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    risks: source.risks.map((r, idx) => ({
      ...r,
      id: `risk-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    tasks: source.tasks.map((t, idx) => ({
      ...t,
      id: `tsk-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    schedule: source.schedule.map((sc, idx) => ({
      ...sc,
      id: `sch-${newPlanId}-${idx + 1}`,
      planId: newPlanId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
  };
}

export function formatPaise(paise: number): string {
  const rs = Math.round((paise || 0) / 100);
  return `₹${rs.toLocaleString("en-IN")}`;
}

export const inr = formatPaise;

