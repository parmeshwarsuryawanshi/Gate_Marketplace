import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { SAMPLE_PRODUCTS, SAMPLE_SHOPS } from "../shops";
import type {
  AccountSettings,
  Announcement,
  Arrival,
  AuditEntry,
  Booking,
  BookingStatus,
  HostKind,
  MarketEvent,
  Place,
  Product,
  PublicUser,
  Review,
  Role,
  Shop,
  ShopOrder,
  Ticket,
  StaffMember,
  StockMovement,
  Invoice,
  CRMLead,
  Organization,
  OrganizationMembership,
  OrganizationInvitation,
  MediaAsset,
  DesignProject,
  CustomWebsiteTemplate,
  PaymentIntent,
  ActivityHistoryEntry,
} from "../types";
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
  VenueLayoutBlueprint,
} from "../event-planner/types";
import { generateTemplatePlan } from "../event-planner/templates";
import { buildVenueBlueprintFromPlan } from "../event-planner/website-sync";
import { hashPassword } from "./passwords";
import { isPostgresConfigured, postgresChangeDb, postgresReadDb } from "./postgres-adapter";
import { isRelationalPostgresEnabled, loadRelationalSnapshotFromPostgres, syncMultiTenantSnapshotToPostgres } from "./postgres-relational";
import { ensureMultiTenantState } from "./tenancy";

export type DbUser = PublicUser & { passwordHash: string; emailVerifiedAt?: string };

export type UserVerificationToken = {
  id: string;
  userId: string;
  type: "email_verify" | "password_reset";
  token: string;
  expiresAt: string;
  usedAt?: string;
};

export type Session = { token: string; userId: string; expires: string; activeOrganizationId?: string };

export type Database = {
  users: DbUser[];
  sessions: Session[];
  shops: Shop[];
  products: Product[];
  orders: ShopOrder[];
  reviews: Review[];
  tickets: Ticket[];
  places: Place[];
  bookings: Booking[];
  customEvents: MarketEvent[];
  announcements: Announcement[];
  audit: AuditEntry[];
  seedStatus: Record<string, BookingStatus>;
  arrivals: Record<string, Arrival>;
  blocked: Record<string, string[]>;
  showBooked: Record<string, { partner: string; fee: number }>;
  staff?: StaffMember[];
  stockMovements?: StockMovement[];
  invoices?: Invoice[];
  leads?: CRMLead[];
  eventPlans?: EventPlan[];
  layoutItems?: LayoutItem[];
  eventPasses?: Pass[];
  eventOffers?: Offer[];
  eventBookings?: BookingOrder[];
  eventPayments?: PaymentRecord[];
  eventExpenses?: Expense[];
  eventVendors?: VendorContact[];
  eventStaff?: StaffMemberPlan[];
  eventGuests?: GuestContact[];
  eventSponsors?: SponsorPlan[];
  eventRisks?: RiskItem[];
  eventTasks?: TaskItem[];
  eventSchedule?: ScheduleSlot[];
  venueBlueprints?: VenueLayoutBlueprint[];
  customDomains?: Array<{
    domain: string;
    targetType: "host" | "event" | "shop";
    targetSlug: string;
    verified: boolean;
    createdAt: string;
  }>;
  razorpayWebhookEvents?: string[];
  userTokens?: UserVerificationToken[];
  platformCategories?: string[];
  platformPlans?: Record<string, string>;
  organizations?: Organization[];
  organizationMemberships?: OrganizationMembership[];
  organizationInvitations?: OrganizationInvitation[];
  mediaAssets?: MediaAsset[];
  designProjects?: DesignProject[];
  customWebsiteTemplates?: CustomWebsiteTemplate[];
  paymentIntents?: PaymentIntent[];
  activityHistory?: ActivityHistoryEntry[];
};

const FILE = path.join(process.cwd(), "data", "gate.json");

const SETTINGS: AccountSettings = { orderAlerts: true, offers: false, sms: true };

function user(input: {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  area: string;
  city?: string;
  address?: string;
  bio?: string;
  businessName?: string;
  category?: PublicUser["category"];
  hostId?: string;
  hostKind?: HostKind;
  knownHostIds?: string[];
}): DbUser {
  return {
    id: input.id,
    name: input.name,
    email: input.email,
    phone: input.phone,
    role: input.role,
    area: input.area,
    city: input.city ?? "Pune",
    address: input.address ?? "",
    bio: input.bio ?? "",
    businessName: input.businessName ?? input.name,
    category: input.category ?? "Handmade",
    hostId: input.hostId ?? "",
    hostKind: input.hostKind ?? "venue_team",
    knownHostIds: input.knownHostIds ?? [],
    active: true,
    createdAt: "2026-11-21T09:00:00.000Z",
    settings: { ...SETTINGS },
    passwordHash: hashPassword("gate123"),
  };
}

function seed(): Database {
  const shops = SAMPLE_SHOPS.map((shop) => {
    const owner =
      shop.id === "shop_kaju"
        ? "user_kaju"
        : shop.id === "shop_aai"
          ? "user_aai"
          : shop.id === "shop_thread"
            ? "user_thread"
            : "user_leaf";
    return { ...shop, ownerId: owner };
  });
  const initial: Database = {
    users: [
      user({
        id: "user_admin",
        name: "Gate Admin",
        email: "admin@gate.test",
        phone: "9800000001",
        role: "admin",
        area: "Pune",
        businessName: "Gate",
      }),
      user({
        id: "user_riya",
        name: "Riya Shah",
        email: "riya@gate.test",
        phone: "9845011122",
        role: "customer",
        area: "Hadapsar",
        address: "B-12, Magarpatta, Hadapsar",
      }),
      user({
        id: "user_kaju",
        name: "Kaju Katli Co",
        email: "kaju@gate.test",
        phone: "9822001101",
        role: "seller",
        area: "Hadapsar",
        businessName: "Kaju Katli Co",
        category: "Chocolates",
        knownHostIds: ["host_amanora"],
      }),
      user({
        id: "user_aai",
        name: "Aai's Kitchen",
        email: "aai@gate.test",
        phone: "9822001102",
        role: "seller",
        area: "Kothrud",
        businessName: "Aai's Kitchen",
        category: "Home food",
      }),
      user({
        id: "user_thread",
        name: "Thread & Loom",
        email: "thread@gate.test",
        phone: "9822001103",
        role: "seller",
        area: "Viman Nagar",
        businessName: "Thread & Loom",
        category: "Clothing",
      }),
      user({
        id: "user_leaf",
        name: "Little Leaf",
        email: "leaf@gate.test",
        phone: "9822001104",
        role: "seller",
        area: "Baner",
        businessName: "Little Leaf",
        category: "Plants",
      }),
      user({
        id: "user_host",
        name: "Amanora Mall",
        email: "amanora@gate.test",
        phone: "9822002200",
        role: "host",
        area: "Hadapsar",
        bio: "Weekend courtyard markets at Amanora Mall.",
        hostId: "host_amanora",
        hostKind: "venue_team",
        businessName: "Amanora Mall",
      }),
    ],
    sessions: [],
    shops,
    products: SAMPLE_PRODUCTS.map((product) => ({ ...product })),
    orders: [
      {
        id: "ord_seed_riya",
        shopId: "shop_kaju",
        shopName: "Kaju Katli Co",
        shopSlug: "kaju-katli-co",
        shopPhone: "9822001101",
        lines: [{ productId: "p_kaju_1", name: "Kaju katli box", price: 450, qty: 1 }],
        address: "B-12, Magarpatta, Hadapsar",
        area: "Hadapsar",
        note: "Leave it with the watchman",
        total: 450,
        status: "delivered",
        createdAt: "2026-11-20T08:30:00.000Z",
        customerId: "user_riya",
        customerName: "Riya Shah",
        customerPhone: "9845011122",
      },
    ],
    reviews: [
      {
        id: "rev_seed_riya",
        userId: "user_riya",
        userName: "Riya Shah",
        shopId: "shop_kaju",
        productId: "p_kaju_1",
        productName: "Kaju katli box",
        orderId: "ord_seed_riya",
        rating: 5,
        text: "Fresh box, delivered the same evening.",
        createdAt: "2026-11-20T14:00:00.000Z",
        kind: "product",
      },
    ],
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
    staff: [],
    stockMovements: [],
    invoices: [],
    leads: [],
    eventPlans: [],
    layoutItems: [],
    eventPasses: [],
    eventOffers: [],
    eventBookings: [],
    eventPayments: [],
    eventExpenses: [],
    eventVendors: [],
    eventStaff: [],
    eventGuests: [],
    eventSponsors: [],
    eventRisks: [],
    eventTasks: [],
    eventSchedule: [],
    venueBlueprints: [],
  };
  return ensureMultiTenantState(initial);
}

let memoryDb: Database | null = null;
let lastMtimeMs = 0;

function load(): Database {
  if (!fs.existsSync(FILE)) {
    const fresh = seed();
    save(fresh);
    return fresh;
  }
  try {
    const stat = fs.statSync(FILE);
    if (memoryDb && stat.mtimeMs === lastMtimeMs && memoryDb.venueBlueprints && memoryDb.venueBlueprints.length > 0) {
      return memoryDb;
    }
  } catch {
    // proceed to read
  }

  const raw = JSON.parse(fs.readFileSync(FILE, "utf8")) as Database;
  raw.audit ??= [];
  raw.staff ??= [];
  raw.stockMovements ??= [];
  raw.invoices ??= [];
  raw.leads ??= [];
  raw.eventPlans ??= [];
  raw.layoutItems ??= [];
  raw.eventPasses ??= [];
  raw.eventOffers ??= [];
  raw.eventBookings ??= [];
  raw.eventPayments ??= [];
  raw.eventExpenses ??= [];
  raw.eventVendors ??= [];
  raw.eventStaff ??= [];
  raw.eventGuests ??= [];
  raw.eventSponsors ??= [];
  raw.eventRisks ??= [];
  raw.eventTasks ??= [];
  raw.eventSchedule ??= [];
  raw.venueBlueprints ??= [];

  if (raw.eventPlans.length === 0) {
    const defaultData = generateTemplatePlan("expo", "plan-seed-expo", "user_host_amanora", "National Trade & Artisan Expo 2026");
    raw.eventPlans.push(defaultData.plan);
    raw.layoutItems.push(...defaultData.items);
    raw.eventPasses.push(...defaultData.passes);
    raw.eventOffers.push(...defaultData.offers);
    raw.eventExpenses.push(...defaultData.expenses);
    raw.eventVendors.push(...defaultData.vendors);
    raw.eventStaff.push(...defaultData.staff);
    raw.eventSponsors.push(...defaultData.sponsors);
    raw.eventRisks.push(...defaultData.risks);
    raw.eventTasks.push(...defaultData.tasks);
    raw.eventSchedule.push(...defaultData.schedule);
  }

  if (raw.venueBlueprints.length === 0) {
    const fleaSeed = generateTemplatePlan("food_fest", "seed-bp-flea", "user_host_amanora", "Amanora Central Courtyard — Weekend Flea");
    fleaSeed.plan.location = "Amanora Mall Central Courtyard, Hadapsar";
    const holiSeed = generateTemplatePlan("concert", "seed-bp-holi", "user_host_amanora", "Sunburn & Holi Arena — Stage + Stalls");
    holiSeed.plan.location = "Mahalaxmi Lawns / Festival Ground, Pune";
    raw.venueBlueprints.push(
      buildVenueBlueprintFromPlan(fleaSeed, {
        id: "bp-amanora-flea",
        ownerId: "user_host_amanora",
        name: "Amanora Central Courtyard (Weekend Flea)",
        venueName: "Amanora Mall Central Courtyard",
        venueLocation: "Hadapsar, Pune",
        notes: "Standard 200x150ft weekend flea grid with stalls, main stage, food avenue, and North/South gates.",
      }),
      buildVenueBlueprintFromPlan(holiSeed, {
        id: "bp-festival-holi",
        ownerId: "user_host_amanora",
        name: "Festival & Holi Ground (Stage + Stalls + VIP Passes)",
        venueName: "Festival Courtyard Arena",
        venueLocation: "Pune",
        notes: "Reusable open-ground concert & Holi celebration blueprint with main stage, VIP/GA passes, stalls, and wide gates.",
      })
    );
  }
  if (raw.invoices.length === 0) {
    raw.invoices.push(
      {
        id: "inv_pos_1",
        invoiceNumber: "INV-2026-0001",
        shopId: "shop_kaju",
        customerName: "Amit Deshmukh",
        customerPhone: "9822114455",
        items: [
          { productId: "p_kaju_1", name: "Kaju katli box (250g)", qty: 2, unitPrice: 450, total: 900 },
          { productId: "p_kaju_2", name: "Cocoa bark (Almond & Dark)", qty: 1, unitPrice: 220, total: 220 },
        ],
        subtotal: 1120,
        taxTotal: 56,
        grandTotal: 1176,
        paymentMode: "upi",
        status: "paid",
        createdAt: "2026-11-26T16:30:00.000Z",
        notes: "Amanora Flea Stall Counter POS Checkout",
      },
      {
        id: "inv_pos_2",
        invoiceNumber: "INV-2026-0002",
        shopId: "shop_kaju",
        customerName: "Sneha Kulkarni",
        customerPhone: "9890223344",
        items: [
          { productId: "p_kaju_3", name: "Assorted Gift Box (8 Pcs)", qty: 1, unitPrice: 650, total: 650 },
        ],
        subtotal: 650,
        taxTotal: 33,
        grandTotal: 683,
        paymentMode: "cash",
        status: "paid",
        createdAt: "2026-11-27T10:15:00.000Z",
        notes: "Gate Walk-in Counter Sale",
      }
    );
  }
  for (const shop of raw.shops ?? []) {
    const sample = SAMPLE_SHOPS.find((item) => item.id === shop.id);
    if (!sample || shop.sign || shop.addressMode || shop.blockOrder) continue;
    shop.sign = sample.sign;
    shop.addressMode = sample.addressMode;
    shop.customDomain = sample.customDomain;
    shop.blockOrder = sample.blockOrder;
    shop.hiddenBlocks = sample.hiddenBlocks;
  }
  for (const shop of raw.shops ?? []) {
    const sample = SAMPLE_SHOPS.find((item) => item.id === shop.id);
    if (sample?.shelves && !shop.shelves) shop.shelves = sample.shelves.map((shelf) => ({ ...shelf }));
  }
  for (const product of raw.products ?? []) {
    if (product.shelfId) continue;
    const sample = SAMPLE_PRODUCTS.find((item) => item.id === product.id);
    if (sample?.shelfId) product.shelfId = sample.shelfId;
  }
  ensureMultiTenantState(raw);
  try {
    memoryDb = raw;
    lastMtimeMs = fs.statSync(FILE).mtimeMs;
  } catch {
    // ignore
  }
  return raw;
}

function save(db: Database) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE);
  memoryDb = db;
  try {
    lastMtimeMs = fs.statSync(FILE).mtimeMs;
  } catch {
    // ignore
  }
}

let chain: Promise<unknown> = Promise.resolve();

function enqueue<T>(job: () => T | Promise<T>): Promise<T> {
  const run = chain.then(job, job);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function readDb(): Promise<Database> {
  if (isPostgresConfigured()) {
    return postgresReadDb(() => seed()).then(async (db) => {
      ensureMultiTenantState(db);
      return isRelationalPostgresEnabled() ? loadRelationalSnapshotFromPostgres(db) : db;
    });
  }
  return enqueue(() => structuredClone(load()));
}

export function changeDb<T>(fn: (db: Database) => T): Promise<T> {
  if (isPostgresConfigured()) {
    return postgresChangeDb(() => seed(), (db) => {
      ensureMultiTenantState(db);
      const res = fn(db);
      if (isRelationalPostgresEnabled()) {
        void syncMultiTenantSnapshotToPostgres(db).catch((err) => {
          console.error("Relational Postgres sync failed:", err);
        });
      }
      return res;
    });
  }
  return enqueue(() => {
    const db = load();
    ensureMultiTenantState(db);
    const value = fn(db);
    save(db);
    return value;
  });
}

export function publicUser(user: DbUser): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}
