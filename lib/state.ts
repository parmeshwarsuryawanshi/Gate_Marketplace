import {
  CATEGORIES,
  type Category,
  type CustomerProfile,
  type HostProfile,
  type OrderStatus,
  type Place,
  type PreviewState,
  type Product,
  type Role,
  type Shop,
  type ShopOrder,
  type Shelf,
  type VenueKind,
} from "./types";
import { isAddressMode, isStallBlock, isStallSign } from "./stall-page";
import { normalizePlan } from "./site-plan";

export function defaultPreview(): PreviewState {
  return {
    role: "customer",
    actorId: null,
    account: null,
    profile: {
      businessName: "Mitti & Cocoa",
      category: "Chocolates",
      city: "Pune",
      knownHostIds: ["host_amanora"],
    },
    customer: { name: "", phone: "", area: "Hadapsar" },
    shop: null,
    shops: [],
    products: [],
    orders: [],
    reviews: [],
    tickets: [],
    people: [],
    hostProfile: {
      name: "",
      city: "Pune",
      bio: "",
      kind: "venue_team",
    },
    places: [],
    bookings: [],
    customEvents: [],
    announcements: [],
    seedStatus: {},
    arrivals: {},
    blocked: {},
    showBooked: {},
    audit: [],
    staff: [],
    stockMovements: [],
    invoices: [],
    leads: [],
    platformCategories: [...CATEGORIES],
    platformPlans: {
      user_kaju: "Pro Studio",
      user_aai: "Pro Studio",
      user_thread: "Enterprise",
      user_leaf: "Free",
    },
  };
}

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, never> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizePreview(value: unknown): PreviewState {
  const base = defaultPreview();
  if (!value || typeof value !== "object") return base;
  const raw = value as Partial<PreviewState>;
  const profile = raw.profile;
  return {
    role: normalizeRole(raw.role),
    actorId: typeof raw.actorId === "string" ? raw.actorId : null,
    account: null,
    profile: {
      businessName:
        typeof profile?.businessName === "string" && profile.businessName.trim()
          ? profile.businessName
          : base.profile.businessName,
      category: isCategory(profile?.category) ? profile.category : base.profile.category,
      city: typeof profile?.city === "string" && profile.city.trim() ? profile.city : "Pune",
      knownHostIds: Array.isArray(profile?.knownHostIds)
        ? profile.knownHostIds.filter((item): item is string => typeof item === "string")
        : base.profile.knownHostIds,
    },
    customer: normalizeCustomer(raw.customer, base.customer),
    shop: normalizeShop(raw.shop),
    shops: [],
    products: normalizeProducts(raw.products),
    orders: normalizeOrders(raw.orders),
    reviews: [],
    tickets: [],
    people: [],
    hostProfile: normalizeHost(raw.hostProfile, base.hostProfile),
    places: normalizePlaces(raw.places),
    bookings: Array.isArray(raw.bookings) ? raw.bookings : [],
    customEvents: Array.isArray(raw.customEvents) ? raw.customEvents : [],
    announcements: Array.isArray(raw.announcements) ? raw.announcements : [],
    seedStatus: isRecord(raw.seedStatus) ? raw.seedStatus : {},
    arrivals: isRecord(raw.arrivals) ? raw.arrivals : {},
    blocked: isRecord(raw.blocked) ? raw.blocked : {},
    showBooked: isRecord(raw.showBooked) ? raw.showBooked : {},
    audit: [],
    staff: Array.isArray(raw.staff) ? raw.staff : [],
    stockMovements: Array.isArray(raw.stockMovements) ? raw.stockMovements : [],
    invoices: Array.isArray(raw.invoices) ? raw.invoices : [],
    leads: Array.isArray(raw.leads) ? raw.leads : [],
    activeOrganization: raw.activeOrganization ?? null,
    myOrganizations: Array.isArray(raw.myOrganizations) ? raw.myOrganizations : [],
    orgMemberships: Array.isArray(raw.orgMemberships) ? raw.orgMemberships : [],
    orgInvitations: Array.isArray(raw.orgInvitations) ? raw.orgInvitations : [],
    mediaAssets: Array.isArray(raw.mediaAssets) ? raw.mediaAssets : [],
    designProjects: Array.isArray(raw.designProjects) ? raw.designProjects : [],
    customWebsiteTemplates: Array.isArray(raw.customWebsiteTemplates) ? raw.customWebsiteTemplates : [],
    orgUsage: raw.orgUsage ?? null,
    activityHistory: Array.isArray(raw.activityHistory) ? raw.activityHistory : [],
    allOrgUsage: Array.isArray(raw.allOrgUsage) ? raw.allOrgUsage : [],
  };
}

function normalizeRole(value: unknown): Role {
  if (value === "host") return "host";
  if (value === "seller" || value === "stall") return "seller";
  if (value === "admin") return "admin";
  return "customer";
}

function normalizeCustomer(value: unknown, base: CustomerProfile): CustomerProfile {
  if (!isRecord(value)) return base;
  const raw = value as Partial<CustomerProfile>;
  return {
    name: typeof raw.name === "string" ? raw.name : "",
    phone: typeof raw.phone === "string" ? raw.phone.replace(/\D/g, "").slice(0, 10) : "",
    area: typeof raw.area === "string" && raw.area.trim() ? raw.area : base.area,
  };
}

function normalizeShelves(value: unknown): Shelf[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const shelves: Shelf[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const row = item as Partial<Shelf>;
    if (typeof row.id !== "string" || typeof row.name !== "string" || row.name.trim().length < 2) continue;
    shelves.push({ id: row.id, name: row.name.trim().slice(0, 40) });
  }
  return shelves;
}

function normalizeShop(value: unknown): Shop | null {
  if (!isRecord(value)) return null;
  const raw = value as Partial<Shop>;
  if (typeof raw.id !== "string" || typeof raw.slug !== "string" || typeof raw.name !== "string" || !raw.name.trim()) {
    return null;
  }
  if (!isCategory(raw.category)) return null;
  return {
    id: raw.id,
    slug: raw.slug,
    name: raw.name.trim(),
    category: raw.category,
    area: typeof raw.area === "string" && raw.area.trim() ? raw.area : "Pune",
    city: typeof raw.city === "string" && raw.city.trim() ? raw.city : "Pune",
    phone: typeof raw.phone === "string" ? raw.phone.replace(/\D/g, "").slice(0, 10) : "",
    about: typeof raw.about === "string" ? raw.about : "",
    ownerId: typeof raw.ownerId === "string" ? raw.ownerId : undefined,
    sign: isStallSign(raw.sign) ? raw.sign : undefined,
    addressMode: isAddressMode(raw.addressMode) ? raw.addressMode : undefined,
    customDomain: typeof raw.customDomain === "string" ? raw.customDomain : undefined,
    blockOrder: Array.isArray(raw.blockOrder) ? raw.blockOrder.filter(isStallBlock) : undefined,
    hiddenBlocks: Array.isArray(raw.hiddenBlocks) ? raw.hiddenBlocks.filter(isStallBlock) : undefined,
    shelves: normalizeShelves(raw.shelves),
    sitePlan: raw.sitePlan ? normalizePlan(raw.sitePlan) : undefined,
  };
}

function normalizeProducts(value: unknown): Product[] {
  if (!Array.isArray(value)) return [];
  const products: Product[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const row = item as Partial<Product>;
    if (typeof row.id !== "string" || typeof row.shopId !== "string" || typeof row.name !== "string" || !row.name.trim()) {
      continue;
    }
    const price = typeof row.price === "number" ? row.price : Number.NaN;
    if (!Number.isFinite(price) || price <= 0) continue;
    products.push({
      id: row.id,
      shopId: row.shopId,
      name: row.name.trim(),
      price: Math.round(price),
      detail: typeof row.detail === "string" ? row.detail : "",
      shelfId: typeof row.shelfId === "string" && row.shelfId ? row.shelfId : undefined,
    });
  }
  return products;
}

const ORDER_STATUS: readonly OrderStatus[] = ["placed", "accepted", "ready", "out", "delivered", "declined"];

function normalizeOrders(value: unknown): ShopOrder[] {
  if (!Array.isArray(value)) return [];
  const orders: ShopOrder[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const row = item as Partial<ShopOrder>;
    if (typeof row.id !== "string" || typeof row.shopId !== "string" || !Array.isArray(row.lines)) continue;
    if (typeof row.status !== "string" || !ORDER_STATUS.includes(row.status as OrderStatus)) continue;
    orders.push({
      id: row.id,
      shopId: row.shopId,
      shopName: typeof row.shopName === "string" ? row.shopName : "Shop",
      shopSlug: typeof row.shopSlug === "string" ? row.shopSlug : "",
      shopPhone: typeof row.shopPhone === "string" ? row.shopPhone : "",
      lines: row.lines.flatMap((line) => {
        if (!isRecord(line)) return [];
        const entry = line as Partial<ShopOrder["lines"][number]>;
        if (typeof entry.name !== "string" || typeof entry.price !== "number" || typeof entry.qty !== "number") return [];
        return [{ productId: typeof entry.productId === "string" ? entry.productId : "", name: entry.name, price: entry.price, qty: entry.qty }];
      }),
      address: typeof row.address === "string" ? row.address : "",
      area: typeof row.area === "string" ? row.area : "",
      note: typeof row.note === "string" ? row.note : "",
      total: typeof row.total === "number" ? row.total : 0,
      status: row.status as OrderStatus,
      createdAt: typeof row.createdAt === "string" ? row.createdAt : new Date(0).toISOString(),
      customerId: typeof row.customerId === "string" ? row.customerId : undefined,
      customerName: typeof row.customerName === "string" ? row.customerName : undefined,
      customerPhone: typeof row.customerPhone === "string" ? row.customerPhone : undefined,
    });
  }
  return orders;
}

function normalizeHost(value: unknown, base: HostProfile): HostProfile {
  if (!isRecord(value)) return base;
  const raw = value as Partial<HostProfile>;
  return {
    name: typeof raw.name === "string" ? raw.name : "",
    city: typeof raw.city === "string" && raw.city.trim() ? raw.city : "Pune",
    bio: typeof raw.bio === "string" ? raw.bio : "",
    kind: raw.kind === "agency" ? "agency" : "venue_team",
  };
}

function isVenueKind(value: unknown): value is VenueKind {
  return value === "mall" || value === "society" || value === "corporate" || value === "lawn";
}

function normalizePlaces(value: unknown): Place[] {
  if (!Array.isArray(value)) return [];
  const places: Place[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const row = item as Partial<Place>;
    if (typeof row.id !== "string" || typeof row.name !== "string" || !row.name.trim()) continue;
    places.push({
      id: row.id,
      name: row.name.trim(),
      kind: isVenueKind(row.kind) ? row.kind : "society",
      area: typeof row.area === "string" && row.area.trim() ? row.area : "Pune",
      city: typeof row.city === "string" && row.city.trim() ? row.city : "Pune",
      address: typeof row.address === "string" && row.address.trim() ? row.address : row.name.trim(),
      about: typeof row.about === "string" ? row.about : "",
      ownerId: typeof row.ownerId === "string" ? row.ownerId : undefined,
    });
  }
  return places;
}
