"use client";

import type {
  ActionResult,
  Arrival,
  Category,
  CustomerProfile,
  HostKind,
  HostProfile,
  MarketEvent,
  OrderStatus,
  Place,
  PreviewState,
  Profile,
  StallType,
} from "@/lib/types";
import type { AddressMode, StallBlock, StallSign } from "@/lib/stall-page";
import { PARTNERS, withCustomEvents } from "@/lib/catalog";
import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { getBooted, getServerBooted, getServerSnapshot, getSnapshot, postJson, refresh, subscribe } from "./market-store";

type MarketApi = {
  state: PreviewState;
  booted: boolean;
  events: ReturnType<typeof withCustomEvents>;
  partners: typeof PARTNERS;
  setProfile: (patch: Partial<Profile>) => Promise<ActionResult>;
  setCustomer: (patch: Partial<CustomerProfile>) => Promise<ActionResult>;
  saveShop: (input: {
    name: string;
    category: Profile["category"];
    area: string;
    city: string;
    phone: string;
    about: string;
    sign?: StallSign;
    addressMode?: AddressMode;
    customDomain?: string;
    blockOrder?: StallBlock[];
    hiddenBlocks?: StallBlock[];
    shopId?: string;
    sitePlan?: import("@/lib/site-plan").SitePlan;
    websiteConfig?: import("@/lib/builder/types").WebsiteConfig;
    websiteMode?: "builder" | "external";
    externalWebsiteUrl?: string;
    externalEmbedMode?: "frame" | "redirect";
    brandKit?: import("@/lib/types").BrandKit;
  }) => Promise<ActionResult>;
  saveWebsiteConfig: (config: import("@/lib/builder/types").WebsiteConfig, shopId?: string, eventSlug?: string) => Promise<ActionResult>;
  saveBrandKit: (brandKit: import("@/lib/types").BrandKit) => Promise<ActionResult>;
  addProduct: (input: {
    name: string;
    price: number;
    detail: string;
    shelfId?: string;
    category?: string;
    stock?: number;
    discountPrice?: number;
    sku?: string;
    image?: string;
    attributes?: Record<string, string | number>;
  }) => Promise<ActionResult>;
  editProduct: (input: {
    productId: string;
    name?: string;
    price?: number;
    detail?: string;
    shelfId?: string;
    category?: string;
    stock?: number;
    discountPrice?: number;
    sku?: string;
    image?: string;
    attributes?: Record<string, string | number>;
  }) => Promise<ActionResult>;
  removeProduct: (productId: string) => Promise<ActionResult>;
  addShelf: (name: string) => Promise<ActionResult>;
  editShelf: (input: { shelfId: string; name: string }) => Promise<ActionResult>;
  removeShelf: (shelfId: string) => Promise<ActionResult>;
  syncStallToWebsite: () => Promise<ActionResult>;
  placeOrder: (input: {
    shopId: string;
    lines: { productId: string; qty: number; name?: string; price?: number }[];
    address: string;
    area: string;
    note: string;
    name: string;
    phone: string;
    couponCode?: string;
  }) => Promise<ActionResult>;
  moveOrder: (orderId: string, to: OrderStatus) => Promise<ActionResult>;
  updateOrderTracking: (input: { orderId: string; courierName?: string; trackingCode?: string; trackingUrl?: string }) => Promise<ActionResult>;
  requestOrderReturn: (input: { orderId: string; reason: string }) => Promise<ActionResult>;
  resolveOrderReturn: (input: { orderId: string; status: "approved" | "refunded" | "rejected"; note?: string }) => Promise<ActionResult>;
  addExpense: (input: { title: string; category: string; amount: number; date?: string; marketEventId?: string; notes?: string }) => Promise<ActionResult>;
  removeExpense: (expenseId: string) => Promise<ActionResult>;
  addCounterSale: (input: { title: string; amount: number; date?: string; marketEventId?: string; paymentMode?: string }) => Promise<ActionResult>;
  removeCounterSale: (saleId: string) => Promise<ActionResult>;
  addCoupon: (input: { code: string; title?: string; discountType: "percentage" | "flat"; discountValue: number; minOrderValue?: number; validUntil?: string }) => Promise<ActionResult>;
  toggleCoupon: (couponId: string, active?: boolean) => Promise<ActionResult>;
  removeCoupon: (couponId: string) => Promise<ActionResult>;
  setHostProfile: (patch: Partial<HostProfile>) => Promise<ActionResult>;
  savePlace: (place: Place) => Promise<ActionResult>;
  removePlace: (placeId: string) => Promise<ActionResult>;
  placeBooking: (input: { eventId: string; stallTypeId: string; stallNumber?: string; fssai?: string }) => Promise<ActionResult>;
  payDeposit: (bookingId: string) => Promise<ActionResult>;
  payBalance: (bookingId: string) => Promise<ActionResult>;
  cancelBooking: (bookingId: string) => Promise<ActionResult>;
  accept: (bookingId: string) => Promise<ActionResult>;
  decline: (bookingId: string) => Promise<ActionResult>;
  offerWaitlist: (bookingId: string) => Promise<ActionResult>;
  blockStall: (hostId: string, businessName: string) => Promise<ActionResult>;
  setArrival: (id: string, arrival: Arrival | null) => Promise<ActionResult>;
  announce: (eventId: string, text: string) => Promise<ActionResult>;
  assignShow: (showId: string, partnerName: string, fee: number) => Promise<ActionResult>;
  publish: (event: MarketEvent, place?: Place) => Promise<ActionResult>;
  updateFloorPlan: (input: {
    eventId: string;
    stallTypes?: StallType[];
    fcfsEnabled?: boolean;
    floorLayout?: import("@/lib/types").FloorLayout;
  }) => Promise<ActionResult>;
  reserveSlot: (input: {
    eventId: string;
    stallTypeId: string;
    slotNumber: string;
    reservedForCategory?: Category;
    reservedForStaller?: string;
    isBlocked?: boolean;
    isVip?: boolean;
    notes?: string;
  }) => Promise<ActionResult>;
  addReview: (input: {
    kind?: "product" | "stall" | "host" | "app";
    orderId?: string;
    productId?: string;
    shopId?: string;
    hostId?: string;
    rating: number;
    text: string;
  }) => Promise<ActionResult>;
  repeatEvent: (eventId: string, date: string) => Promise<ActionResult>;
  openTicket: (input: { subject: string; body: string; orderId?: string; shopId?: string; category?: string; priority?: "normal" | "urgent" }) => Promise<ActionResult>;
  replyTicket: (ticketId: string, text: string) => Promise<ActionResult>;
  setTicketStatus: (ticketId: string, status: "open" | "in_progress" | "resolved") => Promise<ActionResult>;
  setActive: (userId: string, active: boolean) => Promise<ActionResult>;
  addStaff: (input: { name: string; email: string; phone: string; role: string; permissions?: Record<string, boolean> }) => Promise<ActionResult>;
  removeStaff: (staffId: string) => Promise<ActionResult>;
  updateStaff: (input: { staffId: string; role?: string; permissions?: Record<string, boolean>; status?: string }) => Promise<ActionResult>;
  adjustStock: (input: { productId: string; delta: number; movementType?: string; reason?: string }) => Promise<ActionResult>;
  bulkImportProducts: (products: Array<Record<string, unknown>>) => Promise<ActionResult>;
  createInvoice: (input: { customerName: string; customerPhone?: string; customerGstin?: string; items: Array<{ productId?: string; name: string; qty: number; unitPrice: number; total: number }>; subtotal: number; taxTotal: number; grandTotal: number; paymentMode?: string; notes?: string }) => Promise<ActionResult & { invoiceNumber?: string; invoiceId?: string }>;
  createLead: (input: { name: string; phone: string; email?: string; source?: string; stage?: string; estimatedValue?: number; notes?: string }) => Promise<ActionResult>;
  updateLeadStage: (input: { leadId: string; stage: string; notes?: string }) => Promise<ActionResult>;
  checkinStaller: (input: { eventId?: string; bookingId: string; status?: string }) => Promise<ActionResult>;
  saveCustomCategories: (categories: string[]) => Promise<ActionResult>;
  savePayoutConfig: (config: { legalName: string; upiId: string; bankAccount: string; ifsc: string; gstin: string }) => Promise<ActionResult>;
  savePlatformTaxonomy: (categories: string[]) => Promise<ActionResult>;
  saveAccountPlan: (userId: string, plan: "Free" | "Pro Studio" | "Enterprise") => Promise<ActionResult>;
  logout: () => Promise<ActionResult>;
};

const MarketContext = createContext<MarketApi | null>(null);

async function accountPatch(state: PreviewState, patch: Record<string, unknown>) {
  const account = state.account;
  if (!account) return { ok: false as const, message: "Log in to save this." };
  return postJson("/api/act", {
    type: "updateAccount",
    name: account.name,
    phone: account.phone,
    area: account.area,
    city: account.city,
    address: account.address,
    bio: account.bio,
    businessName: account.businessName,
    category: account.category,
    hostKind: account.hostKind,
    settings: account.settings,
    ...patch,
  });
}

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const booted = useSyncExternalStore(subscribe, getBooted, getServerBooted);
  const events = withCustomEvents(state.customEvents);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 12000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const api: MarketApi = {
    state,
    booted,
    events,
    partners: PARTNERS,
    setProfile: (patch) => accountPatch(state, patch),
    setCustomer: (patch) => accountPatch(state, patch),
    saveShop: (input) => postJson("/api/act", { type: "saveShop", ...input }),
    saveWebsiteConfig: (config, shopId, eventSlug) => postJson("/api/act", { type: "saveWebsiteConfig", config, shopId, eventSlug }),
    saveBrandKit: (brandKit) => postJson("/api/act", { type: "saveBrandKit", brandKit }),
    addProduct: (input) => postJson("/api/act", { type: "addProduct", ...input }),
    editProduct: (input) => postJson("/api/act", { type: "editProduct", ...input }),
    removeProduct: (productId) => postJson("/api/act", { type: "removeProduct", productId }),
    addShelf: (name) => postJson("/api/act", { type: "addShelf", name }),
    editShelf: (input) => postJson("/api/act", { type: "editShelf", ...input }),
    removeShelf: (shelfId) => postJson("/api/act", { type: "removeShelf", shelfId }),
    syncStallToWebsite: () => postJson("/api/act", { type: "syncStallToWebsite" }),
    placeOrder: (input) => postJson("/api/act", { type: "placeOrder", ...input }),
    moveOrder: (orderId, to) => postJson("/api/act", { type: "moveOrder", orderId, to }),
    updateOrderTracking: (input) => postJson("/api/act", { type: "updateOrderTracking", ...input }),
    requestOrderReturn: (input) => postJson("/api/act", { type: "requestOrderReturn", ...input }),
    resolveOrderReturn: (input) => postJson("/api/act", { type: "resolveOrderReturn", ...input }),
    addExpense: (input) => postJson("/api/act", { type: "addExpense", ...input }),
    removeExpense: (expenseId) => postJson("/api/act", { type: "removeExpense", expenseId }),
    addCounterSale: (input) => postJson("/api/act", { type: "addCounterSale", ...input }),
    removeCounterSale: (saleId) => postJson("/api/act", { type: "removeCounterSale", saleId }),
    addCoupon: (input) => postJson("/api/act", { type: "addCoupon", ...input }),
    toggleCoupon: (couponId, active) => postJson("/api/act", { type: "toggleCoupon", couponId, active }),
    removeCoupon: (couponId) => postJson("/api/act", { type: "removeCoupon", couponId }),
    setHostProfile: (patch) =>
      accountPatch(state, {
        name: patch.name,
        city: patch.city,
        bio: patch.bio,
        hostKind: patch.kind as HostKind | undefined,
      }),
    savePlace: (place) => postJson("/api/act", { type: "savePlace", place }),
    removePlace: (placeId) => postJson("/api/act", { type: "removePlace", placeId }),
    placeBooking: (input) => postJson("/api/act", { type: "placeBooking", ...input }),
    payDeposit: (bookingId) => postJson("/api/act", { type: "payDeposit", bookingId }),
    payBalance: (bookingId) => postJson("/api/act", { type: "payBalance", bookingId }),
    cancelBooking: (bookingId) => postJson("/api/act", { type: "cancelBooking", bookingId }),
    accept: (bookingId) => postJson("/api/act", { type: "accept", bookingId }),
    decline: (bookingId) => postJson("/api/act", { type: "decline", bookingId }),
    offerWaitlist: (bookingId) => postJson("/api/act", { type: "offerWaitlist", bookingId }),
    blockStall: (hostId, businessName) => postJson("/api/act", { type: "blockStall", hostId, businessName }),
    setArrival: (id, arrival) => postJson("/api/act", { type: "setArrival", id, arrival }),
    announce: (eventId, text) => postJson("/api/act", { type: "announce", eventId, text }),
    assignShow: (showId, partnerName, fee) => postJson("/api/act", { type: "assignShow", showId, partnerName, fee }),
    publish: (event, place) => postJson("/api/act", { type: "publish", event, place }),
    updateFloorPlan: (input) => postJson("/api/act", { type: "updateFloorPlan", ...input }),
    reserveSlot: (input) => postJson("/api/act", { type: "reserveSlot", ...input }),
    addReview: (input) => postJson("/api/act", { type: "addReview", ...input }),
    repeatEvent: (eventId, date) => postJson("/api/act", { type: "repeatEvent", eventId, date }),
    openTicket: (input) => postJson("/api/act", { type: "openTicket", ...input }),
    replyTicket: (ticketId, text) => postJson("/api/act", { type: "replyTicket", ticketId, text }),
    setTicketStatus: (ticketId, status) => postJson("/api/act", { type: "setTicketStatus", ticketId, status }),
    setActive: (userId, active) => postJson("/api/act", { type: "setActive", userId, active }),
    addStaff: (input) => postJson("/api/act", { type: "addStaff", ...input }),
    removeStaff: (staffId) => postJson("/api/act", { type: "removeStaff", staffId }),
    updateStaff: (input) => postJson("/api/act", { type: "updateStaff", ...input }),
    adjustStock: (input) => postJson("/api/act", { type: "adjustStock", ...input }),
    bulkImportProducts: (products) => postJson("/api/act", { type: "bulkImportProducts", products }),
    createInvoice: (input) => postJson("/api/act", { type: "createInvoice", ...input }),
    createLead: (input) => postJson("/api/act", { type: "createLead", ...input }),
    updateLeadStage: (input) => postJson("/api/act", { type: "updateLeadStage", ...input }),
    saveCustomCategories: (categories) => postJson("/api/act", { type: "saveCustomCategories", categories }),
    savePayoutConfig: (config) => postJson("/api/act", { type: "savePayoutConfig", ...config }),
    savePlatformTaxonomy: (categories) => postJson("/api/act", { type: "savePlatformTaxonomy", categories }),
    saveAccountPlan: (userId, plan) => postJson("/api/act", { type: "saveAccountPlan", userId, plan }),
    checkinStaller: (input) => postJson("/api/act", { type: "checkinStaller", ...input }),
    logout: () => postJson("/api/auth", { kind: "logout" }),
  };

  return <MarketContext.Provider value={api}>{children}</MarketContext.Provider>;
}

export function useMarket() {
  const value = useContext(MarketContext);
  if (!value) throw new Error("useMarket must be used inside MarketProvider");
  return value;
}
