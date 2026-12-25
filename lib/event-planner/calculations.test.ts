import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateComfortableCapacity,
  calculateEntryTimeMinutes,
  calculateOfferDiscount,
  doItemsOverlap,
  performLayoutChecks,
  calculatePnl,
  generateRankedAlerts,
  createCopySetup,
  createExactCopy,
} from "./calculations";
import {
  applyBlueprintToPlanState,
  buildSyncedEventWebsiteConfig,
  buildUnifiedPlanForMarketEvent,
  buildVenueBlueprintFromPlan,
  computeGstInvoiceBreakdown,
  convertFloorLayoutToLayoutItems,
  convertLayoutItemsToFloorLayout,
  findLayoutItemIdForPick,
  matchSlotPickFromLayoutItem,
  resolveHallPlanData,
} from "./website-sync";
import { SMART_LAYOUT_PRESETS, generateSmartEventLayout, tidyAndAlignCadStalls } from "./smart-layouts";
import { computeElevationProjection, computeEventOpsMetrics, computeSectionSlice } from "./cad-projection";
import { resolveCustomHostnameRoute } from "../routing/custom-domains";
import { verifyRazorpayCheckoutSignature, verifyRazorpayWebhookSignature } from "../payments/razorpay";
import { buildUnifiedCustomer360 } from "../crm/customer-360";
import crypto from "node:crypto";
import type { EventPlan, LayoutItem, Pass, Offer, BookingOrder, Expense, SponsorPlan, FullEventPlanData } from "./types";

test("calculateComfortableCapacity accounts for floor space and seating", () => {
  // 100 x 50 ft = 5,000 sq ft
  // Items:
  // - Stage 40x20 = 800 sq ft
  // - Seat 30x20 = 600 sq ft
  // - Road 10x50 = 500 sq ft (excluded from occupiedArea)
  // - Gate 12x4 = 48 sq ft (excluded from occupiedArea)
  // Occupied area = 800 + 600 = 1400 sq ft
  // Free space = 5000 - 1400 = 3600 sq ft
  // Standing cap = floor(3600 / 10) = 360
  // Seated cap = floor(600 / 6) = 100
  // Total capacity = 360 + 100 = 460
  const items: LayoutItem[] = [
    { id: "1", planId: "p1", kind: "stage", label: "Stage", x: 10, y: 10, w: 40, h: 20, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" },
    { id: "2", planId: "p1", kind: "seat", label: "Seats", x: 10, y: 40, w: 30, h: 20, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" },
    { id: "3", planId: "p1", kind: "road", label: "Road", x: 60, y: 0, w: 10, h: 50, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" },
    { id: "4", planId: "p1", kind: "gate", label: "Main Gate", x: 60, y: 0, w: 12, h: 4, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" },
  ];

  const cap = calculateComfortableCapacity(100, 50, items);
  assert.equal(cap, 460);
});

test("calculateEntryTimeMinutes formula ceil(attendees / (gates * rate) * 60)", () => {
  // 700 attendees, 2 gates, 350 throughput = ceil(700 / 700 * 60) = 60 mins
  assert.equal(calculateEntryTimeMinutes(700, 2, 350), 60);

  // 1000 attendees, 1 gate, 350 throughput = ceil(1000 / 350 * 60) = 172 mins
  assert.equal(calculateEntryTimeMinutes(1000, 1, 350), 172);

  // Zero gates returns Infinity
  assert.equal(calculateEntryTimeMinutes(500, 0, 350), Infinity);
});

test("calculateOfferDiscount supports percent and flat with pass restrictions", () => {
  const percentOffer: Offer = {
    id: "o1",
    planId: "p1",
    code: "FEST20",
    type: "percent",
    value: 20,
    passId: null,
    maxUses: 10,
    usedCount: 2,
    createdAt: "",
    updatedAt: "",
  };

  const res1 = calculateOfferDiscount(50000, percentOffer); // 500 INR (50000 paise) -> 20% = 10000 paise
  assert.equal(res1.valid, true);
  assert.equal(res1.discountPaise, 10000);

  const flatOffer: Offer = {
    id: "o2",
    planId: "p1",
    code: "FLAT150",
    type: "flat",
    value: 15000, // 150 INR
    passId: "pass-vip",
    maxUses: 5,
    usedCount: 1,
    createdAt: "",
    updatedAt: "",
  };

  const res2 = calculateOfferDiscount(100000, flatOffer, "pass-vip");
  assert.equal(res2.valid, true);
  assert.equal(res2.discountPaise, 15000);

  // Invalid when pass doesn't match
  const res3 = calculateOfferDiscount(100000, flatOffer, "pass-gen");
  assert.equal(res3.valid, false);
  assert.equal(res3.discountPaise, 0);

  // Invalid when max uses reached
  const exhaustedOffer: Offer = { ...flatOffer, maxUses: 2, usedCount: 2 };
  const res4 = calculateOfferDiscount(100000, exhaustedOffer, "pass-vip");
  assert.equal(res4.valid, false);
});

test("doItemsOverlap ignores roads and detects intersecting bounding boxes", () => {
  const a: LayoutItem = { id: "a", planId: "p", kind: "stall", label: "A", x: 10, y: 10, w: 10, h: 10, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" };
  const bOverlap: LayoutItem = { id: "b", planId: "p", kind: "stall", label: "B", x: 15, y: 15, w: 10, h: 10, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" };
  const cSeparated: LayoutItem = { id: "c", planId: "p", kind: "stall", label: "C", x: 30, y: 30, w: 10, h: 10, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" };
  const road: LayoutItem = { id: "r", planId: "p", kind: "road", label: "Road", x: 10, y: 10, w: 20, h: 20, locked: false, price: 0, paid: 0, createdAt: "", updatedAt: "" };

  assert.equal(doItemsOverlap(a, bOverlap), true);
  assert.equal(doItemsOverlap(a, cSeparated), false);
  assert.equal(doItemsOverlap(a, road), false); // roads ignored
});

test("P&L and GST calculations calculate revenue, costs, break-even and taxes correctly", () => {
  const plan: EventPlan = {
    id: "p1",
    ownerId: "u1",
    name: "Fest",
    type: "expo",
    date: "2026-12-01",
    location: "Pune",
    venueWidthFt: 200,
    venueDepthFt: 150,
    snapFt: 1,
    showGrid: true,
    expectedAttendees: 1000,
    entryThroughputPerGatePerHour: 350,
    simpleMode: false,
    gstRatePct: 18,
    pricesIncludeGst: false,
    status: "published",
    createdAt: "",
    updatedAt: "",
  };

  const items: LayoutItem[] = [
    { id: "s1", planId: "p1", kind: "stall", label: "A1", x: 10, y: 10, w: 10, h: 10, status: "booked", price: 250000, paid: 250000, locked: false, createdAt: "", updatedAt: "" },
    { id: "s2", planId: "p1", kind: "stall", label: "A2", x: 30, y: 10, w: 10, h: 10, status: "reserved", price: 250000, paid: 100000, locked: false, createdAt: "", updatedAt: "" },
  ];

  const passes: Pass[] = [
    { id: "pass1", planId: "p1", name: "General Pass", price: 50000, quantity: 500, description: "", createdAt: "", updatedAt: "" },
  ];

  const bookings: BookingOrder[] = [
    { id: "b1", planId: "p1", ticketNo: "T-0001", buyerName: "Alice", phone: "9820098200", passId: "pass1", quantity: 2, total: 100000, paid: 100000, discount: 0, paymentMode: "UPI", checkedInCount: 0, createdAt: "", updatedAt: "" },
  ];

  const sponsors: SponsorPlan[] = [
    { id: "sp1", planId: "p1", name: "Sponsor A", package: "Gold", promised: 500000, received: 300000, deliverables: "", createdAt: "", updatedAt: "" },
  ];

  const expenses: Expense[] = [
    { id: "e1", planId: "p1", name: "Stage Audio", category: "Sound & lights", amount: 400000, paidAmount: 200000, createdAt: "", updatedAt: "" },
  ];

  const pnl = calculatePnl(plan, items, passes, bookings, sponsors, expenses);

  // Income booked = stalls (2500 + 2500) + tickets (1000) + sponsors (5000) = 11,000 INR (1,100,000 paise)
  assert.equal(pnl.incomeBookedPaise, 1100000);
  // Collected = stalls (2500 + 1000) + tickets (1000) + sponsors (3000) = 7,500 INR (750,000 paise)
  assert.equal(pnl.collectedPaise, 750000);
  // Expenses committed = 400,000 paise; paid = 200,000 paise
  assert.equal(pnl.expensesCommittedPaise, 400000);
  assert.equal(pnl.expensesPaidPaise, 200000);
  // Profit so far = 750000 - 200000 = 550,000 paise
  assert.equal(pnl.profitSoFarPaise, 550000);
  // Projected profit = 1,100,000 - 400,000 = 700,000 paise
  assert.equal(pnl.projectedProfitPaise, 700000);
  // GST 18% on 1,100,000 (prices exclude GST) = 198,000 paise
  assert.equal(pnl.gstEstimatePaise, 198000);
});

test("createCopySetup resets bookings, payments, dates, and resets paid amounts", () => {
  const source: FullEventPlanData = {
    plan: {
      id: "plan-src",
      ownerId: "user-1",
      name: "Original Mega Expo",
      type: "expo",
      date: "2026-11-20",
      location: "Pune",
      venueWidthFt: 200,
      venueDepthFt: 150,
      snapFt: 2,
      showGrid: true,
      expectedAttendees: 800,
      entryThroughputPerGatePerHour: 350,
      simpleMode: false,
      gstRatePct: 18,
      pricesIncludeGst: false,
      status: "published",
      createdAt: "2026-11-01T00:00:00Z",
      updatedAt: "2026-11-01T00:00:00Z",
    },
    items: [
      { id: "i1", planId: "plan-src", kind: "stall", label: "A1", x: 20, y: 20, w: 10, h: 10, status: "booked", vendorName: "ABC Tech", price: 200000, paid: 200000, locked: false, createdAt: "", updatedAt: "" },
    ],
    passes: [{ id: "p1", planId: "plan-src", name: "Pass", price: 50000, quantity: 100, description: "", createdAt: "", updatedAt: "" }],
    offers: [{ id: "o1", planId: "plan-src", code: "SAVE", type: "percent", value: 10, passId: null, maxUses: 10, usedCount: 5, createdAt: "", updatedAt: "" }],
    bookings: [{ id: "b1", planId: "plan-src", ticketNo: "T-0001", buyerName: "Bob", phone: "9820098200", passId: "p1", quantity: 1, discount: 0, total: 50000, paid: 50000, paymentMode: "UPI", checkedInCount: 0, createdAt: "", updatedAt: "" }],
    payments: [{ id: "pay1", planId: "plan-src", bookingId: "b1", amount: 50000, mode: "UPI", reference: "ref", receivedAt: "", createdAt: "", updatedAt: "" }],
    expenses: [{ id: "e1", planId: "plan-src", name: "Audio", category: "Sound & lights", amount: 100000, paidAmount: 50000, createdAt: "", updatedAt: "" }],
    vendors: [{ id: "v1", planId: "plan-src", name: "Catering", service: "Food", phone: "9881198811", status: "Paid", cost: 50000, createdAt: "", updatedAt: "" }],
    staff: [{ id: "st1", planId: "plan-src", name: "John", role: "Security", phone: "9123456789", shift: "Morning", createdAt: "", updatedAt: "" }],
    guests: [{ id: "g1", planId: "plan-src", name: "VIP Guest", phone: "9999999999", group: "VIP", people: 2, status: "Confirmed", createdAt: "", updatedAt: "" }],
    sponsors: [{ id: "sp1", planId: "plan-src", name: "Sponsor", package: "Gold", promised: 500000, received: 500000, deliverables: "", createdAt: "", updatedAt: "" }],
    risks: [{ id: "r1", planId: "plan-src", text: "Rain", owner: "Ops", status: "Done", createdAt: "", updatedAt: "" }],
    tasks: [{ id: "t1", planId: "plan-src", text: "Print passes", done: true, dueDate: "2026-11-19", createdAt: "", updatedAt: "" }],
    schedule: [{ id: "sc1", planId: "plan-src", day: "Day 1", time: "10:00 AM", zone: "Hall A", activity: "Opening", createdAt: "", updatedAt: "" }],
  };

  const copy = createCopySetup(source, "plan-copied", "user-1");

  // Date is cleared
  assert.equal(copy.plan.date, "");
  assert.equal(copy.plan.sourcePlanId, "plan-src");
  // Stalls reset: available, vendor cleared, paid 0
  assert.equal(copy.items[0].status, "available");
  assert.equal(copy.items[0].vendorName, undefined);
  assert.equal(copy.items[0].paid, 0);
  // Bookings and guests cleared
  assert.equal(copy.bookings.length, 0);
  assert.equal(copy.guests.length, 0);
  assert.equal(copy.payments.length, 0);
  // Expenses kept, paidAmount reset to 0
  assert.equal(copy.expenses[0].paidAmount, 0);
  // Tasks reset to done: false
  assert.equal(copy.tasks[0].done, false);
  // Risks reset to Open
  assert.equal(copy.risks[0].status, "Open");
  // Sponsors kept, received reset to 0
  assert.equal(copy.sponsors[0].received, 0);
});

test("reusable 2D venue blueprints reset bookings on apply and sync into MarketEvent website", () => {
  const nowIso = "2026-12-03T10:00:00Z";
  const sourcePlan: EventPlan = {
    id: "plan-holi-1",
    ownerId: "user_host_amanora",
    name: "Holi Rangotsav 2026",
    type: "holi_fest",
    date: "2026-03-14",
    location: "Amanora Central Courtyard, Pune",
    venueWidthFt: 200,
    venueDepthFt: 150,
    snapFt: 2,
    showGrid: true,
    expectedAttendees: 1200,
    entryThroughputPerGatePerHour: 350,
    simpleMode: false,
    gstRatePct: 18,
    pricesIncludeGst: false,
    status: "published",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const items: LayoutItem[] = [
    { id: "st-1", planId: "plan-holi-1", kind: "stall", label: "A-01", x: 20, y: 40, w: 10, h: 10, status: "booked", vendorName: "Color Splash Stall", vendorPhone: "9820000001", price: 300000, paid: 300000, locked: false, createdAt: nowIso, updatedAt: nowIso },
    { id: "stg-1", planId: "plan-holi-1", kind: "stage", label: "DJ & Rain Stage", x: 70, y: 10, w: 50, h: 20, price: 0, paid: 0, locked: false, createdAt: nowIso, updatedAt: nowIso },
    { id: "gt-1", planId: "plan-holi-1", kind: "gate", label: "North Entry Gate", x: 10, y: 0, w: 14, h: 4, price: 0, paid: 0, locked: false, createdAt: nowIso, updatedAt: nowIso },
  ];

  const passes: Pass[] = [
    { id: "pass-1", planId: "plan-holi-1", name: "Holi VIP Splash Pass", price: 49900, quantity: 200, description: "Organic colors + DJ deck", createdAt: nowIso, updatedAt: nowIso },
  ];

  const offers: Offer[] = [
    { id: "off-1", planId: "plan-holi-1", code: "HOLI20", type: "percent", value: 20, passId: null, maxUses: 100, usedCount: 14, createdAt: nowIso, updatedAt: nowIso },
  ];

  const blueprint = buildVenueBlueprintFromPlan(
    { plan: sourcePlan, items, passes, offers },
    { id: "bp-amanora-holi", ownerId: "user_host_amanora", name: "Amanora Courtyard Holi Layout", nowIso }
  );

  // Blueprint sanitizes stall bookings for clean reuse
  const bpStall = blueprint.items.find((i) => i.kind === "stall");
  assert.ok(bpStall);
  assert.equal(bpStall.status, "available");
  assert.equal(bpStall.vendorName, undefined);
  assert.equal(bpStall.paid, 0);
  assert.equal(blueprint.passes.length, 1);

  // Apply to new event plan at same venue
  const applied = applyBlueprintToPlanState(blueprint, "plan-flea-next", { includePasses: true, includeOffers: true, nowIso });
  assert.equal(applied.planPatch.blueprintId, "bp-amanora-holi");
  assert.equal(applied.items.length, 3);
  assert.equal(applied.items[0].planId, "plan-flea-next");
  assert.equal(applied.passes[0].name, "Holi VIP Splash Pass");
  assert.equal(applied.offers[0].usedCount, 0);

  // Convert back & forth between FloorLayout and LayoutItems
  const { floorLayout, stallTypes } = convertLayoutItemsToFloorLayout(sourcePlan, applied.items, blueprint.name);
  assert.equal(floorLayout.cadStalls?.length, 1);
  assert.equal(floorLayout.stages?.length, 1);
  assert.equal(floorLayout.gates?.length, 1);
  assert.equal(stallTypes[0].price, 3000);

  const roundTrip = convertFloorLayoutToLayoutItems(floorLayout, stallTypes, "plan-rt", nowIso);
  assert.equal(roundTrip.filter((i) => i.kind === "stall").length, 1);
  assert.equal(roundTrip.filter((i) => i.kind === "stage").length, 1);

  // Sync into customizable WebsiteConfig
  const syncedSite = buildSyncedEventWebsiteConfig({
    event: {
      id: "mkt-1",
      slug: "holi-rangotsav-2026",
      title: "Holi Rangotsav 2026",
      summary: "Festive music + artisan flea",
      date: "2026-03-14",
      start: "10:00",
      end: "18:00",
      venue: { id: "v1", name: "Amanora Central Courtyard", kind: "lawn", area: "Hadapsar", city: "Pune", address: "Amanora, Pune" },
      footfall: "1,200+",
      floorLayout,
      stallTypes,
    },
    passes: [{ id: "p-1", name: "Holi VIP Splash Pass", price: 499, quantity: 200, description: "Organic colors + DJ deck" }],
  });

  const floorSection = syncedSite.pages[0].sections.find((s) => s.typeKey === "interactive_floor_plan");
  assert.ok(floorSection);
  assert.equal(floorSection.content.customFields?.stallCount, 1);
  assert.equal(floorSection.content.customFields?.stageCount, 1);
  assert.equal(floorSection.content.customFields?.gateCount, 1);
});

test("buildUnifiedPlanForMarketEvent resolves one canonical plan per event and maps map clicks to booking checkout", () => {
  const sampleEvent = {
    id: "mkt_test_flea",
    slug: "test-sunday-flea",
    title: "Sunday Sunset Flea",
    theme: "weekly" as const,
    summary: "Weekend curated bazaar",
    venue: {
      id: "v_amanora",
      name: "Amanora Mall",
      kind: "mall" as const,
      area: "Hadapsar",
      city: "Pune",
      address: "Amanora Mall, Hadapsar, Pune",
    },
    host: {
      id: "host_amanora",
      name: "Amanora Experiences",
      kind: "agency" as const,
      rating: 4.8,
      eventsHosted: 20,
      verified: true,
    },
    date: "2026-12-06",
    start: "11:00",
    end: "20:00",
    setup: "09:00",
    teardown: "21:00",
    footfall: "2,000+",
    entryNote: "Gate 1 Entry",
    rules: [],
    board: [],
    stallTypes: [
      {
        id: "craft",
        code: "A",
        name: "Craft stall",
        size: "10×10 ft",
        price: 2500,
        quantity: 3,
        includes: ["Table"],
        power: false,
        food: false,
        maxPerCategory: 2,
      },
      {
        id: "food",
        code: "FC",
        name: "Food stall",
        size: "15×12 ft",
        price: 5000,
        quantity: 2,
        includes: ["Counter"],
        power: true,
        food: true,
        maxPerCategory: 1,
      },
    ],
    shows: [],
    policy: { id: "standard" as const, fullRefundDays: 7, halfRefundDays: 3, balanceDueHours: 48, summary: "" },
    roster: [
      { id: "r1", businessName: "Aura Silver", category: "Jewellery" as const, stallTypeId: "craft", stallNumber: "A-1", status: "confirmed" as const, balancePaid: true },
    ],
  };

  const unified = buildUnifiedPlanForMarketEvent(sampleEvent);
  const stalls = unified.items.filter((i) => i.kind === "stall");
  assert.equal(stalls.length, 5);
  assert.equal(unified.plan.linkedEventSlug, "test-sunday-flea");

  // Booked roster vendor is reflected as booked on the unified map
  const bookedA1 = stalls.find((s) => s.label === "A-1");
  assert.equal(bookedA1?.status, "booked");
  assert.equal(bookedA1?.vendorName, "Aura Silver");

  // Clicking open stall A-2 maps cleanly to BookPanel { stallTypeId: "craft", number: "A-2" }
  const openA2 = stalls.find((s) => s.label === "A-2");
  assert.ok(openA2);
  assert.equal(openA2.status, "available");

  const slotPick = matchSlotPickFromLayoutItem(sampleEvent, openA2);
  assert.deepEqual(slotPick, { stallTypeId: "craft", number: "A-2" });

  // Reverse highlight matches the exact item on the map
  const highlightedId = findLayoutItemIdForPick(slotPick, unified.items);
  assert.equal(highlightedId, openA2.id);
});

test("generateSmartEventLayout creates non-overlapping 1-click plans across all 9 layout styles (incl. B2B Expo, Dandiya, Diwali)", () => {
  assert.equal(SMART_LAYOUT_PRESETS.length, 9);
  for (const preset of SMART_LAYOUT_PRESETS) {
    const generated = generateSmartEventLayout({ style: preset.id });
    const stalls = generated.floorLayout.cadStalls || [];
    assert.ok(stalls.length >= 6, `${preset.id} should create stalls`);
    assert.ok((generated.floorLayout.gates || []).length >= 2, `${preset.id} should create entry & exit gates`);
    assert.ok((generated.floorLayout.roads || []).length >= 1, `${preset.id} should create walkways`);
    assert.ok((generated.floorLayout.stages || []).length >= 1, `${preset.id} should create stage`);
    assert.ok(generated.stallTypes.length >= 1, `${preset.id} should derive stall types`);

    // Assert zero overlapping stalls in pixel space (1ft = 7px)
    for (let i = 0; i < stalls.length; i += 1) {
      for (let j = i + 1; j < stalls.length; j += 1) {
        const a = stalls[i];
        const b = stalls[j];
        const aw = a.width * 7;
        const ah = a.height * 7;
        const bw = b.width * 7;
        const bh = b.height * 7;
        const overlap = a.x < b.x + bw && a.x + aw > b.x && a.y < b.y + bh && a.y + ah > b.y;
        assert.equal(overlap, false, `${preset.id}: stall ${a.code} overlaps ${b.code}`);
      }
    }
  }

  // Test tidyAndAlignCadStalls cleans up messy stall coordinates
  const messy = [
    { id: "m1", code: "A-1", zone: "A", zoneColor: "#E23744", width: 10, height: 10, sizeLabel: "10×10", price: 2500, x: 95, y: 95, food: false, power: true, status: "open" as const },
    { id: "m2", code: "A-2", zone: "A", zoneColor: "#E23744", width: 10, height: 10, sizeLabel: "10×10", price: 2500, x: 96, y: 97, food: false, power: true, status: "open" as const },
  ];
  const aligned = tidyAndAlignCadStalls(messy, 200, 150);
  assert.notEqual(aligned[0].x, aligned[1].x);
});

test("computeSectionSlice, computeElevationProjection and computeEventOpsMetrics project real event CAD geometry", () => {
  const generated = generateSmartEventLayout({ style: "holi_concert_arena" });
  const stalls = generated.floorLayout.cadStalls || [];
  const stages = generated.floorLayout.stages || [];
  const gates = generated.floorLayout.gates || [];
  const roads = generated.floorLayout.roads || [];
  const decorations = [
    ...(generated.floorLayout.decorations || []),
    {
      id: "hangar-1",
      name: "VIP Hospitality Hangar",
      type: "german_hangar" as const,
      width: 50,
      height: 30,
      x: 60 + 20 * 7,
      y: 60 + 80 * 7,
      structureHeightFt: 22,
      capacityEstimate: 150,
      label: "VIP Hangar",
    },
    {
      id: "dg-1",
      name: "DG 60kW Bay",
      type: "dg_power" as const,
      width: 14,
      height: 10,
      x: 60 + 180 * 7,
      y: 60 + 120 * 7,
      powerKw: 60,
      label: "60kW DG",
    },
  ];
  const widthFt = generated.floorLayout.venueWidthFt || 220;
  const lengthFt = generated.floorLayout.venueLengthFt || 150;

  // Longitudinal Section B-B at 50% cuts across central stage / axes
  const sectionB = computeSectionSlice({
    mode: "B-B",
    cutPositionPercent: 50,
    venueWidthFt: widthFt,
    venueLengthFt: lengthFt,
    stalls,
    stages,
    roads,
    gates,
    decorations,
    bridges: [],
  });
  assert.equal(sectionB.axisSpanFt, lengthFt);
  assert.ok(sectionB.items.some((it) => it.isCut), "Section B-B should slice central event axis items");

  // North Elevation projects main gates & stage structures dynamically
  const elevNorth = computeElevationProjection({
    side: "north",
    venueWidthFt: widthFt,
    venueLengthFt: lengthFt,
    stalls,
    stages,
    roads,
    gates,
    decorations,
    bridges: [],
  });
  assert.equal(elevNorth.facadeSpanFt, widthFt);
  assert.ok(elevNorth.items.some((it) => it.kind === "gate"), "North elevation includes gate arch");
  assert.ok(elevNorth.items.some((it) => it.kind === "stage"), "North elevation includes event stage rig");

  // Live Ops summary tracks hangar capacity, gates, fire lane, and DG power
  const ops = computeEventOpsMetrics({
    venueWidthFt: widthFt,
    venueLengthFt: lengthFt,
    stalls,
    stages,
    roads,
    gates,
    decorations,
  });
  assert.ok(ops.seatedCapacity >= 150);
  assert.ok(ops.requiredPowerKw > 0);
  assert.equal(ops.availableGeneratorKw, 60);
  assert.equal(ops.fireLaneCompliant, true);
});

test("multi-hall switcher, GST 30/70 balance invoice, custom domain routing, and Razorpay signatures", () => {
  // 1. GST Tax Invoice & 30% Advance vs 70% Balance Due
  const inv30 = computeGstInvoiceBreakdown(11800000, 3540000, 18); // Rs 1,18,000 stall, Rs 35,400 paid
  assert.equal(inv30.taxableBasePaise, 10000000);
  assert.equal(inv30.totalGstPaise, 1800000);
  assert.equal(inv30.cgstPaise, 900000);
  assert.equal(inv30.sgstPaise, 900000);
  assert.equal(inv30.balanceDuePaise, 8260000);
  assert.equal(inv30.isFullyPaid, false);

  const invPaid = computeGstInvoiceBreakdown(11800000, 11800000, 18);
  assert.equal(invPaid.balanceDuePaise, 0);
  assert.equal(invPaid.isFullyPaid, true);

  // 2. Public Multi-Hall Switcher resolves Hall B cleanly
  const hallA = generateSmartEventLayout({ style: "b2b_trade_expo", venueWidthFt: 240, venueLengthFt: 160 });
  const hallB = generateSmartEventLayout({ style: "dandiya_garba_arena", venueWidthFt: 200, venueLengthFt: 140 });
  const mockEvent = {
    id: "evt-multi",
    slug: "moshi-mega-expo-2026",
    title: "Moshi Mega Expo",
    theme: "expo" as const,
    summary: "Multi-hall B2B Expo",
    venue: { id: "v-1", name: "PIECC", kind: "corporate" as const, area: "Moshi", city: "Pune", address: "Moshi" },
    host: { id: "host_1", name: "Gate Hosts", kind: "agency" as const, rating: 4.9, eventsHosted: 10, verified: true },
    date: "2026-12-20",
    start: "10:00",
    end: "20:00",
    setup: "8 AM",
    teardown: "9 PM",
    footfall: "10,000+",
    entryNote: "Free visitor pass",
    rules: [],
    board: [],
    stallTypes: hallA.stallTypes,
    shows: [],
    policy: { id: "standard" as const, fullRefundDays: 7, halfRefundDays: 3, balanceDueHours: 24, summary: "Std" },
    roster: [],
    floorLayout: {
      ...hallA.floorLayout,
      halls: [
        { id: "hall-a", name: "Hall A", floorLayout: hallA.floorLayout },
        { id: "hall-b", name: "Hall B", floorLayout: hallB.floorLayout },
      ],
    },
  };
  const basePlan = buildUnifiedPlanForMarketEvent(mockEvent);
  const resolvedB = resolveHallPlanData(basePlan, mockEvent, "hall-b");
  assert.ok(resolvedB);
  assert.equal(resolvedB.plan.venueWidthFt, 200);
  assert.ok(resolvedB.plan.name.includes("Hall B"));
  assert.ok(resolvedB.items.some((i) => i.kind === "stall"));

  // 3. Custom Domain & Wildcard Subdomain Resolver
  const customMappings = [
    { domain: "booking.globalmarathabusinessexpo.com", targetType: "event" as const, targetSlug: "gmbe-moshi-2026" },
    { domain: "craft.artisans.in", targetType: "shop" as const, targetSlug: "thread-and-loom" },
  ];
  assert.equal(resolveCustomHostnameRoute("localhost:3000", "/", customMappings), null);
  assert.equal(
    resolveCustomHostnameRoute("booking.globalmarathabusinessexpo.com", "/stalls", customMappings)?.rewritePath,
    "/events/gmbe-moshi-2026/stalls"
  );
  assert.equal(
    resolveCustomHostnameRoute("craft.artisans.in", "/", customMappings)?.rewritePath,
    "/shops/thread-and-loom"
  );
  assert.equal(
    resolveCustomHostnameRoute("shop-aura-jewellery.gate.in", "/", customMappings)?.rewritePath,
    "/shops/aura-jewellery"
  );
  assert.equal(
    resolveCustomHostnameRoute("host-amanora.gate.in", "/", customMappings)?.rewritePath,
    "/hosts/host-amanora"
  );

  // 4. Razorpay Checkout & Webhook HMAC-SHA256 Signatures
  const secret = "rzp_test_secret_key_123";
  const orderId = "order_9A33XWu170gUtm";
  const paymentId = "pay_29QQoUBi66xm2f";
  const validSig = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  assert.equal(verifyRazorpayCheckoutSignature({ orderId, paymentId, signature: validSig, secret }), true);
  assert.equal(verifyRazorpayCheckoutSignature({ orderId, paymentId, signature: "tampered_sig", secret }), false);

  const rawBody = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: paymentId } } } });
  const webhookSecret = "whsec_gate_test_999";
  const whSig = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: whSig, webhookSecret }), true);
  assert.equal(verifyRazorpayWebhookSignature({ rawBody: rawBody + " ", signature: whSig, webhookSecret }), false);
});

test("buildUnifiedCustomer360 merges e-commerce orders, event passes, and exhibitor bookings", () => {
  const customers = buildUnifiedCustomer360({
    orders: [
      {
        id: "ord-1",
        shopId: "shop_kaju",
        shopName: "Kaju Katli Co",
        shopSlug: "kaju-katli-co",
        shopPhone: "9822001101",
        lines: [{ productId: "p1", name: "Kaju Katli 500g", qty: 1, price: 650 }],
        address: "Amanora",
        area: "Hadapsar",
        note: "",
        total: 650,
        status: "delivered",
        createdAt: "2026-12-01T10:00:00Z",
        customerName: "Ananya Deshmukh",
        customerPhone: "+91 98230 11111",
      },
    ],
    eventBookings: [
      {
        id: "bk-1",
        planId: "plan-holi",
        ticketNo: "T-0001",
        buyerName: "Ananya Deshmukh",
        phone: "9823011111",
        buyerCompany: "Studio Ananya",
        passId: "pass-vip",
        quantity: 2,
        discount: 0,
        total: 99800,
        paid: 99800,
        paymentMode: "UPI",
        checkedInCount: 0,
        createdAt: "2026-12-02T11:00:00Z",
        updatedAt: "2026-12-02T11:00:00Z",
      },
    ],
    bookedStalls: [
      {
        id: "st-1",
        planId: "plan-expo",
        kind: "stall",
        label: "A-01",
        x: 10,
        y: 10,
        w: 10,
        h: 10,
        locked: false,
        status: "booked",
        vendorName: "Precision CNC Tools",
        vendorPhone: "9900011122",
        gstin: "27ABCDE1234F1Z5",
        price: 1180000,
        paid: 1180000,
        createdAt: "2026-12-01T09:00:00Z",
        updatedAt: "2026-12-01T09:00:00Z",
      },
    ],
    planNamesById: {
      "plan-holi": "Holi Rangotsav 2026",
      "plan-expo": "Moshi Industrial Expo",
    },
  });

  // Phone matching (+91 98230 11111 == 9823011111) consolidates E-Commerce + Event Pass into one record
  const ananya = customers.find((c) => c.name === "Ananya Deshmukh");
  assert.ok(ananya);
  assert.equal(ananya.totalOrders, 1);
  assert.equal(ananya.eventsCount, 1);
  assert.equal(ananya.totalSpent, 650 + 998);
  assert.deepEqual(ananya.channels, ["E-Commerce", "Event Pass"]);
  assert.equal(ananya.segment, "Multi-Channel (Product + Event)");

  // High-value Exhibitor appears with GSTIN & High Value VIP tag
  const exhibitor = customers.find((c) => c.name === "Precision CNC Tools");
  assert.ok(exhibitor);
  assert.equal(exhibitor.gstin, "27ABCDE1234F1Z5");
  assert.equal(exhibitor.segment, "High Value VIP");
});
