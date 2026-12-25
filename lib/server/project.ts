import { defaultPreview } from "../state";
import { CATEGORIES } from "../types";
import type { Booking, PreviewState, Product, Shop, ShopOrder, Ticket } from "../types";
import { type Database, publicUser, type DbUser, type Session } from "./db";
import {
  computeOrgUsageSummary,
  resolveActiveOrganization,
  userOrganizations,
} from "./tenancy";

function activeShopForUser(
  db: Database,
  user: DbUser | null,
  activeOrg: ReturnType<typeof resolveActiveOrganization>
): Shop | null {
  if (!user) return null;
  if (activeOrg?.linkedShopId) {
    const linked = db.shops.find((s) => s.id === activeOrg.linkedShopId);
    if (linked) return linked;
  }
  return db.shops.find((item) => item.ownerId === user.id) ?? null;
}

function visibleOrders(
  db: Database,
  user: DbUser | null,
  activeShop: Shop | null,
  myOrgIds: Set<string>
): ShopOrder[] {
  if (!user) return [];
  if (user.role === "admin") return db.orders;
  if (activeShop && (activeShop.ownerId === user.id || (activeShop.organizationId && myOrgIds.has(activeShop.organizationId)))) {
    return db.orders.filter((order) => order.shopId === activeShop.id);
  }
  if (user.role === "seller") {
    const shop = db.shops.find((item) => item.ownerId === user.id);
    return shop ? db.orders.filter((order) => order.shopId === shop.id) : [];
  }
  return db.orders.filter((order) => order.customerId === user.id);
}

function visibleTickets(db: Database, user: DbUser | null, activeShop: Shop | null): Ticket[] {
  if (!user) return [];
  if (user.role === "admin") return db.tickets;
  const shop = activeShop ?? (user.role === "seller" ? db.shops.find((item) => item.ownerId === user.id) : undefined);
  return db.tickets.filter((ticket) => {
    if (ticket.userId === user.id) return true;
    if (!shop) return false;
    if (ticket.shopId && ticket.shopId === shop.id) return true;
    if (!ticket.orderId) return false;
    return db.orders.some((order) => order.id === ticket.orderId && order.shopId === shop.id);
  });
}

function visibleBookings(
  db: Database,
  user: DbUser | null,
  activeOrg: ReturnType<typeof resolveActiveOrganization>
): Booking[] {
  return db.bookings.map((booking) => {
    const owns =
      user &&
      (user.role === "admin" ||
        booking.sellerId === user.id ||
        (activeOrg && (booking.vendorOrgId === activeOrg.id || booking.organizerOrgId === activeOrg.id)) ||
        (user.role === "host" && booking.hostId === user.hostId));
    if (owns) return booking;
    const copy = { ...booking };
    delete copy.fssai;
    return copy;
  });
}

function sanitizePublicShop(shop: Shop, canReadPrivate: boolean): Shop {
  if (canReadPrivate) return shop;
  const { expenses: _exp, counterSales: _cs, payoutConfig: _pay, ...safe } = shop;
  return safe;
}

function sanitizePublicProduct(product: Product, canReadPrivate: boolean): Product | null {
  if (!canReadPrivate) {
    if (product.active === false || product.status === "draft" || product.status === "archived") {
      return null;
    }
    const { costPrice: _cost, ...safe } = product;
    return safe;
  }
  return product;
}

export function project(
  db: Database,
  user: DbUser | null,
  session?: Session | null
): PreviewState {
  const base = defaultPreview();
  const activeOrganization = resolveActiveOrganization(db, user, session);
  const myOrganizations = user ? userOrganizations(db, user.id) : [];
  const myOrgIds = new Set(myOrganizations.map((o) => o.id));

  const shop = activeShopForUser(db, user, activeOrganization);
  const account = user ? publicUser(user) : null;

  const isOrgShopMember = Boolean(
    shop &&
      user &&
      (user.role === "admin" ||
        shop.ownerId === user.id ||
        (shop.organizationId && myOrgIds.has(shop.organizationId)))
  );

  const sanitizedShops = db.shops.map((item) => {
    const canSeePrivate = Boolean(
      user &&
        (user.role === "admin" ||
          item.ownerId === user.id ||
          (item.organizationId && myOrgIds.has(item.organizationId)))
    );
    return sanitizePublicShop(item, canSeePrivate);
  });

  const sanitizedProducts = db.products
    .map((item) => {
      const canSeePrivate = Boolean(
        user &&
          (user.role === "admin" ||
            (item.organizationId && myOrgIds.has(item.organizationId)) ||
            (shop && item.shopId === shop.id))
      );
      return sanitizePublicProduct(item, canSeePrivate);
    })
    .filter((item): item is Product => item !== null);

  const activeOrgId = activeOrganization?.id ?? null;
  const orgMemberships = activeOrgId
    ? (db.organizationMemberships ?? []).filter((m) => m.organizationId === activeOrgId)
    : [];
  const userEmailLower = user?.email.toLowerCase() ?? "";
  const orgInvitations = (db.organizationInvitations ?? []).filter(
    (inv) =>
      (activeOrgId && inv.organizationId === activeOrgId) ||
      (userEmailLower && inv.email.toLowerCase() === userEmailLower && inv.status === "pending")
  );
  const mediaAssets = activeOrgId
    ? (db.mediaAssets ?? []).filter((m) => m.organizationId === activeOrgId)
    : [];
  const designProjects = activeOrgId
    ? (db.designProjects ?? []).filter((d) => d.organizationId === activeOrgId)
    : [];
  const customWebsiteTemplates = activeOrgId
    ? (db.customWebsiteTemplates ?? []).filter((t) => t.organizationId === activeOrgId)
    : [];
  const orgUsage = activeOrganization ? computeOrgUsageSummary(db, activeOrganization) : null;
  const activityHistory =
    user?.role === "admin"
      ? (db.activityHistory ?? [])
      : activeOrgId
        ? (db.activityHistory ?? []).filter((h) => h.organizationId === activeOrgId)
        : [];
  const allOrgUsage =
    user?.role === "admin"
      ? (db.organizations ?? []).map((o) => computeOrgUsageSummary(db, o))
      : [];

  return {
    ...base,
    role: user?.role ?? "customer",
    actorId: user?.id ?? null,
    account,
    profile: user
      ? {
          businessName: shop?.name || activeOrganization?.name || user.businessName || user.name,
          category: shop?.category || user.category,
          city: user.city || "Pune",
          knownHostIds: user.knownHostIds,
        }
      : { businessName: "", category: "Handmade", city: "Pune", knownHostIds: [] },
    customer: {
      name: user?.name ?? "",
      phone: user?.phone ?? "",
      area: user?.area || "Hadapsar",
    },
    shop: user?.role === "seller" || user?.role === "admin" || isOrgShopMember ? shop : null,
    shops: sanitizedShops,
    products: sanitizedProducts,
    orders: visibleOrders(db, user, shop, myOrgIds),
    reviews: db.reviews,
    tickets: visibleTickets(db, user, shop),
    people:
      user?.role === "admin"
        ? db.users.map((item) => ({
            id: item.id,
            name: item.name,
            email: item.email,
            phone: item.phone,
            role: item.role,
            city: item.city,
            active: item.active,
            createdAt: item.createdAt,
            registrationFee: item.registrationFee,
            registrationStatus: item.registrationStatus,
          }))
        : [],
    hostProfile: {
      name: user?.role === "host" || user?.role === "admin" ? user.name : "",
      city: user?.city || "Pune",
      bio: user?.bio ?? "",
      kind: user?.hostKind ?? "venue_team",
    },
    places: db.places,
    bookings: visibleBookings(db, user, activeOrganization),
    customEvents: db.customEvents,
    announcements: db.announcements,
    audit: user?.role === "admin" ? (db.audit ?? []) : [],
    seedStatus: db.seedStatus,
    arrivals: db.arrivals,
    blocked: db.blocked,
    showBooked: db.showBooked,
    staff: isOrgShopMember && shop
      ? (db.staff ?? []).filter((s) => s.shopId === shop.id)
      : user?.role === "admin"
        ? (db.staff ?? [])
        : [],
    stockMovements: isOrgShopMember && shop
      ? (db.stockMovements ?? []).filter((m) => m.shopId === shop.id)
      : user?.role === "admin"
        ? (db.stockMovements ?? [])
        : [],
    invoices: isOrgShopMember && shop
      ? (db.invoices ?? []).filter((i) => i.shopId === shop.id)
      : user?.role === "admin"
        ? (db.invoices ?? [])
        : [],
    leads: isOrgShopMember && shop
      ? (db.leads ?? []).filter((l) => l.shopId === shop.id)
      : user?.role === "admin"
        ? (db.leads ?? [])
        : [],
    platformCategories: db.platformCategories ?? [...CATEGORIES],
    platformPlans: db.platformPlans ?? {
      user_kaju: "Pro Studio",
      user_aai: "Pro Studio",
      user_thread: "Enterprise",
      user_leaf: "Free",
    },
    activeOrganization,
    myOrganizations,
    orgMemberships,
    orgInvitations,
    mediaAssets,
    designProjects,
    customWebsiteTemplates,
    orgUsage,
    activityHistory,
    allOrgUsage,
  };
}

export function engineState(db: Database, user: DbUser): PreviewState {
  const base = project(db, user);
  return {
    ...base,
    shops: db.shops,
    products: db.products,
    orders: db.orders,
    tickets: db.tickets,
    bookings: db.bookings,
  };
}

export function absorb(db: Database, state: PreviewState) {
  db.orders = state.orders;
  db.tickets = state.tickets;
  db.bookings = state.bookings;
  db.reviews = state.reviews;
  db.shops = state.shops;
  db.products = state.products;
  db.places = state.places;
  db.customEvents = state.customEvents;
  db.announcements = state.announcements;
  db.seedStatus = state.seedStatus;
  db.arrivals = state.arrivals;
  db.blocked = state.blocked;
  db.showBooked = state.showBooked;
  db.stockMovements = state.stockMovements;
}
