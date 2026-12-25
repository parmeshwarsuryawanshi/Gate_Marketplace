import type {
  EventPlan,
  LayoutItem,
  Pass,
  Offer,
  Expense,
  VendorContact,
  StaffMemberPlan,
  SponsorPlan,
  RiskItem,
  TaskItem,
  ScheduleSlot,
  FullEventPlanData,
} from "./types";

export type TemplateId = "expo" | "food_fest" | "concert" | "wedding" | "blank";

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  tagline: string;
  widthFt: number;
  depthFt: number;
  type: string;
  expectedAttendees: number;
  entryThroughputPerGatePerHour: number;
  createData: (planId: string, ownerId: string, nowIso?: string) => FullEventPlanData;
}

const STANDARD_SAFETY_RISKS = [
  { text: "Emergency fire exits clear and unlocked", owner: "Safety Officer" },
  { text: "Fire extinguishers inspected with valid dates", owner: "Venue Team" },
  { text: "First aid booth staffed with medical kit", owner: "Paramedic" },
  { text: "Crowd control perimeter barricades erected", owner: "Security Lead" },
  { text: "Electrical cabling taped and covered with ramps", owner: "Electrician" },
  { text: "Weather protection & rain canopy contingency", owner: "Operations" },
  { text: "Statutory township & police NOC clearance", owner: "Legal & Liaison" },
  { text: "Emergency contact numbers published on gate", owner: "Gate Supervisor" },
  { text: "Lost & found desk operational", owner: "Helpdesk" },
  { text: "Parking traffic flow plan & directional signboards", owner: "Traffic Lead" },
];

const STANDARD_TASKS = [
  { text: "Sign venue agreement & pay security deposit", daysOffset: -21 },
  { text: "Submit police and municipal sound license applications", daysOffset: -14 },
  { text: "Finalize stall layout and allocate numbering", daysOffset: -12 },
  { text: "Release General and VIP passes for online sale", daysOffset: -10 },
  { text: "Confirm sound, lights, generator, and audio technician", daysOffset: -7 },
  { text: "Send vendor welcome packets & unloading rules", daysOffset: -5 },
  { text: "Complete gate QR scanner briefing for volunteer staff", daysOffset: -2 },
  { text: "Conduct fire marshal and electrical walkthrough", daysOffset: -1 },
  { text: "Open gate for vendor unloading and setup", daysOffset: 0 },
  { text: "Post-event reconciliation & vendor deposit refund", daysOffset: 2 },
];

export function generateTemplatePlan(
  templateId: TemplateId,
  planId: string,
  ownerId: string,
  customName?: string,
  nowIso: string = new Date().toISOString()
): FullEventPlanData {
  const targetDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const standardPasses: Pass[] = [
    {
      id: `pass-${planId}-gen`,
      planId,
      name: "General Access Pass",
      price: 50000, // ₹500 (50,000 paise)
      quantity: 300,
      description: "Full day access to public avenues, exhibitions, and performances.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `pass-${planId}-vip`,
      planId,
      name: "VIP Lounge Pass",
      price: 150000, // ₹1,500 (150,000 paise)
      quantity: 50,
      description: "Front-row priority seating, dedicated lounge bar, and fast-track lane.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const standardOffers: Offer[] = [
    {
      id: `off-${planId}-early`,
      planId,
      code: "EARLYBIRD",
      type: "percent",
      value: 15,
      passId: null,
      maxUses: 50,
      usedCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `off-${planId}-vip`,
      planId,
      code: "VIPCLUB",
      type: "flat",
      value: 30000, // ₹300 off
      passId: `pass-${planId}-vip`,
      maxUses: 20,
      usedCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const standardExpenses: Expense[] = [
    { id: `exp-${planId}-1`, planId, name: "Venue Ground Hire", category: "Venue", amount: 2500000, paidAmount: 1000000, createdAt: nowIso, updatedAt: nowIso },
    { id: `exp-${planId}-2`, planId, name: "Sound, Stage Truss & Spotlights", category: "Sound & lights", amount: 1200000, paidAmount: 600000, createdAt: nowIso, updatedAt: nowIso },
    { id: `exp-${planId}-3`, planId, name: "Security & Bouncer Personnel", category: "Security", amount: 600000, paidAmount: 0, createdAt: nowIso, updatedAt: nowIso },
    { id: `exp-${planId}-4`, planId, name: "Social & Digital Marketing", category: "Advertising", amount: 450000, paidAmount: 450000, createdAt: nowIso, updatedAt: nowIso },
    { id: `exp-${planId}-5`, planId, name: "Police NOC & Municipal Permits", category: "Permits", amount: 350000, paidAmount: 350000, createdAt: nowIso, updatedAt: nowIso },
  ];

  const standardVendors: VendorContact[] = [
    { id: `ven-${planId}-1`, planId, name: "VibeSound Pro Audio", service: "Stage Acoustics & Truss", phone: "+91 98201 12345", status: "Confirmed", cost: 1200000, createdAt: nowIso, updatedAt: nowIso },
    { id: `ven-${planId}-2`, planId, name: "ShieldForce Security", service: "Crowd Marshals & Bouncers", phone: "+91 94220 54321", status: "Confirmed", cost: 600000, createdAt: nowIso, updatedAt: nowIso },
  ];

  const standardStaff: StaffMemberPlan[] = [
    { id: `stf-${planId}-1`, planId, name: "Rohan Deshpande", role: "Event Director", phone: "+91 98811 00001", shift: "All Day", createdAt: nowIso, updatedAt: nowIso },
    { id: `stf-${planId}-2`, planId, name: "Pooja Kulkarni", role: "Stall Vendor Coordinator", phone: "+91 98811 00002", shift: "Morning / Setup", createdAt: nowIso, updatedAt: nowIso },
    { id: `stf-${planId}-3`, planId, name: "Vikram Gaikwad", role: "Gate 1 Entry Supervisor", phone: "+91 98811 00003", shift: "Afternoon / Ingress", createdAt: nowIso, updatedAt: nowIso },
  ];

  const standardRisks: RiskItem[] = STANDARD_SAFETY_RISKS.map((r, idx) => ({
    id: `risk-${planId}-${idx + 1}`,
    planId,
    text: r.text,
    owner: r.owner,
    status: idx < 4 ? "Done" : "Open",
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const standardTasks: TaskItem[] = STANDARD_TASKS.map((t, idx) => {
    const due = new Date(Date.now() + (t.daysOffset + 21) * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    return {
      id: `task-${planId}-${idx + 1}`,
      planId,
      text: t.text,
      done: idx < 2,
      dueDate: due,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  // Base Plan Skeleton
  let widthFt = 200;
  let depthFt = 150;
  let planName = customName || "Expo & Trade Fair";
  let planType = "expo";
  let attendees = 1200;
  const items: LayoutItem[] = [];
  const schedule: ScheduleSlot[] = [];

  switch (templateId) {
    case "expo": {
      widthFt = 200;
      depthFt = 150;
      planName = customName || "National Trade & Artisan Expo";
      planType = "expo";
      attendees = 1000;

      // Gates (3 Entry Gates + 2 Exits for fast turnstile flow <= 60 min)
      items.push(
        { id: `item-${planId}-g1`, planId, kind: "gate", label: "Gate 1 (Main Ingress)", x: 94, y: 0, w: 12, h: 4, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-g2`, planId, kind: "gate", label: "Gate 2 (West Arcade)", x: 0, y: 28, w: 4, h: 12, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-g3`, planId, kind: "gate", label: "Gate 3 (East Plaza)", x: 196, y: 28, w: 4, h: 12, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex1`, planId, kind: "exit", label: "Emergency Exit West", x: 0, y: 70, w: 4, h: 12, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex2`, planId, kind: "exit", label: "Emergency Exit East", x: 196, y: 70, w: 4, h: 12, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-stg`, planId, kind: "stage", label: "Keynote & Presentation Stage", x: 80, y: 110, w: 40, h: 20, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-seat`, planId, kind: "seat", label: "Audience Seating Arena", x: 75, y: 80, w: 50, h: 25, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-rd1`, planId, kind: "road", label: "Central Promenade (Aisle 1)", x: 20, y: 40, w: 160, h: 15, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-wc`, planId, kind: "wc", label: "Restrooms & Amenities", x: 175, y: 125, w: 18, h: 12, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-park`, planId, kind: "park", label: "Service Unloading Bay", x: 5, y: 115, w: 30, h: 25, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso }
      );

      // Stalls rows
      for (let i = 1; i <= 6; i++) {
        items.push({
          id: `item-${planId}-a${i}`,
          planId,
          kind: "stall",
          label: `A-${String(i).padStart(2, "0")}`,
          x: 20 + (i - 1) * 16,
          y: 20,
          w: 10,
          h: 10,
          status: i <= 2 ? "booked" : i === 3 ? "reserved" : "available",
          vendorName: i === 1 ? "Nexus Electronics" : i === 2 ? "Heritage Weaves" : undefined,
          vendorCategory: i === 1 ? "Electronics & Audio" : i === 2 ? "Handloom & Apparel" : undefined,
          storefrontSlug: i === 1 ? "nexus-mobiles" : i === 2 ? "thread-and-loom" : undefined,
          vendorPhone: i === 1 ? "+91 98201 11222" : undefined,
          price: 250000, // ₹2,500
          paid: i === 1 ? 250000 : i === 2 ? 100000 : 0,
          locked: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      schedule.push(
        { id: `sch-${planId}-1`, planId, day: "Day 1", time: "09:00 AM", zone: "Gate 1", activity: "Vendor check-in & stall lighting check", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-2`, planId, day: "Day 1", time: "11:00 AM", zone: "Keynote Stage", activity: "Official Inauguration & Ribbon Cutting", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-3`, planId, day: "Day 1", time: "04:00 PM", zone: "Central Aisle", activity: "Artisan Live Craft Demonstration", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-4`, planId, day: "Day 1", time: "08:30 PM", zone: "Expo Ground", activity: "Day 1 Closing & Security Sweep", createdAt: nowIso, updatedAt: nowIso }
      );
      break;
    }

    case "food_fest": {
      widthFt = 180;
      depthFt = 120;
      planName = customName || "Street Food & Craft Beer Carnival";
      planType = "food_fest";
      attendees = 1000;

      items.push(
        { id: `item-${planId}-g1`, planId, kind: "gate", label: "Gate A (Main Ingress)", x: 84, y: 0, w: 12, h: 4, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex1`, planId, kind: "exit", label: "Exit Gate 1", x: 0, y: 55, w: 4, h: 12, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex2`, planId, kind: "exit", label: "Exit Gate 2", x: 176, y: 55, w: 4, h: 12, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-food`, planId, kind: "food", label: "Central Dining Lawn", x: 60, y: 45, w: 60, h: 30, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-stg`, planId, kind: "stage", label: "Acoustic Band Stage", x: 70, y: 90, w: 40, h: 18, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-wc`, planId, kind: "wc", label: "Hand Wash & Restrooms", x: 160, y: 95, w: 15, h: 10, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso }
      );

      // Food bays
      for (let i = 1; i <= 4; i++) {
        items.push({
          id: `item-${planId}-fb${i}`,
          planId,
          kind: "stall",
          label: `FB-${i}`,
          x: 20 + (i - 1) * 35,
          y: 15,
          w: 20,
          h: 15,
          status: i <= 2 ? "booked" : "available",
          vendorName: i === 1 ? "Dum Biryani House" : undefined,
          price: 500000, // ₹5,000
          paid: i === 1 ? 500000 : 0,
          locked: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      schedule.push(
        { id: `sch-${planId}-1`, planId, day: "Day 1", time: "12:00 PM", zone: "Food Avenue", activity: "Kitchen fires lit & FSSAI hygiene audit", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-2`, planId, day: "Day 1", time: "06:30 PM", zone: "Band Stage", activity: "Live Indie Acoustic Performance", createdAt: nowIso, updatedAt: nowIso }
      );
      break;
    }

    case "concert": {
      widthFt = 250;
      depthFt = 150;
      planName = customName || "Live Arena Concert & Music Fest";
      planType = "concert";
      attendees = 2200;

      items.push(
        { id: `item-${planId}-g1`, planId, kind: "gate", label: "Main Entry Gate 1", x: 105, y: 0, w: 16, h: 4, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-g2`, planId, kind: "gate", label: "VIP Fast-track Gate 2", x: 140, y: 0, w: 12, h: 4, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex1`, planId, kind: "exit", label: "Emergency Exit North-West", x: 0, y: 40, w: 4, h: 14, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex2`, planId, kind: "exit", label: "Emergency Exit South-East", x: 246, y: 100, w: 4, h: 14, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-stg`, planId, kind: "stage", label: "Main Arena Concert Stage", x: 95, y: 105, w: 60, h: 30, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-seat`, planId, kind: "seat", label: "Fan Pit & Standing Arena", x: 60, y: 55, w: 130, h: 45, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-wc`, planId, kind: "wc", label: "Sanitation & First Aid", x: 215, y: 20, w: 25, h: 14, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso }
      );

      schedule.push(
        { id: `sch-${planId}-1`, planId, day: "Day 1", time: "03:00 PM", zone: "Main Stage", activity: "Sound check & artist rehearsal", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-2`, planId, day: "Day 1", time: "06:00 PM", zone: "Gates", activity: "Doors open for attendees", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-3`, planId, day: "Day 1", time: "08:00 PM", zone: "Main Stage", activity: "Headliner Performance Live", createdAt: nowIso, updatedAt: nowIso }
      );
      break;
    }

    case "wedding": {
      widthFt = 120;
      depthFt = 80;
      planName = customName || "Royal Garden Wedding Reception";
      planType = "wedding";
      attendees = 400;

      items.push(
        { id: `item-${planId}-g1`, planId, kind: "gate", label: "Grand Floral Archway", x: 54, y: 0, w: 12, h: 4, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex1`, planId, kind: "exit", label: "Garden Exit", x: 0, y: 35, w: 4, h: 10, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-stg`, planId, kind: "stage", label: "Wedding Mandap & Dais", x: 45, y: 50, w: 30, h: 20, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-seat`, planId, kind: "seat", label: "Guest Banquet Seating", x: 30, y: 20, w: 60, h: 25, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-food`, planId, kind: "food", label: "Catering & Live Chaat Buffet", x: 5, y: 15, w: 20, h: 50, locked: false, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso }
      );

      schedule.push(
        { id: `sch-${planId}-1`, planId, day: "Day 1", time: "06:00 PM", zone: "Grand Arch", activity: "Baraat Ingress & Welcome", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-2`, planId, day: "Day 1", time: "07:30 PM", zone: "Mandap", activity: "Varmala & Photography", createdAt: nowIso, updatedAt: nowIso },
        { id: `sch-${planId}-3`, planId, day: "Day 1", time: "08:30 PM", zone: "Buffet", activity: "Royal Dinner Buffet", createdAt: nowIso, updatedAt: nowIso }
      );
      break;
    }

    case "blank":
    default: {
      widthFt = 150;
      depthFt = 100;
      planName = customName || "New Blank Event Plot";
      planType = "custom";
      attendees = 500;

      items.push(
        { id: `item-${planId}-g1`, planId, kind: "gate", label: "Main Entry Gate", x: 69, y: 0, w: 12, h: 4, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso },
        { id: `item-${planId}-ex1`, planId, kind: "exit", label: "Emergency Exit", x: 0, y: 45, w: 4, h: 10, locked: true, price: 0, paid: 0, createdAt: nowIso, updatedAt: nowIso }
      );
      break;
    }
  }

  const plan: EventPlan = {
    id: planId,
    ownerId,
    name: planName,
    type: planType,
    date: targetDate,
    location: "Amanora Central Courtyard, Pune",
    venueWidthFt: widthFt,
    venueDepthFt: depthFt,
    snapFt: 2,
    showGrid: true,
    expectedAttendees: attendees,
    entryThroughputPerGatePerHour: 350,
    simpleMode: false,
    gstRatePct: 18,
    pricesIncludeGst: false,
    status: "published",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    plan,
    items,
    passes: standardPasses,
    offers: standardOffers,
    bookings: [],
    payments: [],
    expenses: standardExpenses,
    vendors: standardVendors,
    staff: standardStaff,
    guests: [],
    sponsors: [
      {
        id: `spn-${planId}-1`,
        planId,
        name: "Pune Tech Community",
        package: "Silver",
        promised: 250000,
        received: 250000,
        deliverables: "Logo on all entry passes and main stage banner",
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    risks: standardRisks,
    tasks: standardTasks,
    schedule,
  };
}

export const TEMPLATE_PRESETS: Array<{ id: TemplateId; title: string; subtitle: string; dimensions: string }> = [
  { id: "expo", title: "Expo & Trade Fair", subtitle: "Zoned aisles, stage, seating & 6 starter stalls", dimensions: "200 × 150 ft" },
  { id: "food_fest", title: "Food Festival", subtitle: "4 Cooking bays, central dining lawn, band stage", dimensions: "180 × 120 ft" },
  { id: "concert", title: "Concert / Live Show", subtitle: "60ft main stage, standing pit, dual entry/exit gates", dimensions: "250 × 150 ft" },
  { id: "wedding", title: "Wedding / Party", subtitle: "Grand mandap, guest banquet seating, buffet line", dimensions: "120 × 80 ft" },
  { id: "blank", title: "Blank Canvas", subtitle: "Clean plot ready for custom architectural drafting", dimensions: "150 × 100 ft" },
];
