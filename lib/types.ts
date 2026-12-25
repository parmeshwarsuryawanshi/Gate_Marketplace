export const CATEGORIES = [
  "Electronics",
  "Fashion",
  "Clothing",
  "Jewellery",
  "Beauty and Personal Care",
  "Home and Furniture",
  "Grocery",
  "Food and Beverages",
  "Sports and Fitness",
  "Automotive",
  "Books and Stationery",
  "Toys and Baby Products",
  "Hardware",
  "Agriculture",
  "Gifts and Accessories",
  "Health Products",
  "Footwear",
  "Chocolates",
  "Home food",
  "Plants",
  "Handmade",
  "Accessories",
  "Other Products",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const FOOD_CATEGORIES: readonly Category[] = ["Chocolates", "Home food", "Grocery", "Food and Beverages"];

export type Role = "customer" | "seller" | "host" | "admin";

export type VenueKind = "mall" | "society" | "corporate" | "lawn";

export type Theme =
  | "weekly"
  | "society"
  | "corporate"
  | "christmas"
  | "night"
  | "winter"
  | "expo"
  | "holi"
  | "dandiya"
  | "diwali"
  | "concert";

export type HostKind = "agency" | "venue_team";

export type BookingStatus =
  | "waitlist"
  | "pending_approval"
  | "payment_due"
  | "confirmed"
  | "cancelled"
  | "declined";

export type Policy = {
  id: "standard" | "festival";
  fullRefundDays: number;
  halfRefundDays: number;
  balanceDueHours: number;
  summary: string;
};

export type Venue = {
  id: string;
  name: string;
  kind: VenueKind;
  area: string;
  city: string;
  address: string;
};

export type Host = {
  id: string;
  name: string;
  kind: HostKind;
  rating: number;
  eventsHosted: number;
  verified: boolean;
};

export type SlotDetail = {
  reservedForCategory?: Category;
  reservedForStaller?: string;
  isBlocked?: boolean;
  isVip?: boolean;
  notes?: string;
};

export type StallType = {
  id: string;
  code: string;
  name: string;
  size: string;
  price: number;
  quantity: number;
  includes: string[];
  power: boolean;
  food: boolean;
  maxPerCategory: number;
  zoneName?: string;
  slotDetails?: Record<string, SlotDetail>;
};

export type RosterSeed = {
  id: string;
  businessName: string;
  category: Category;
  stallTypeId: string;
  stallNumber: string;
  status: "confirmed" | "pending_approval";
  balancePaid: boolean;
};

export type ShowSlot = {
  id: string;
  role: string;
  status: "booked" | "open";
  partner?: string;
  fee?: number;
  note: string;
};

export type FloorZone = {
  id: string;
  code: string;
  name: string;
  color: string;
  categoryRestriction?: Category;
};

export type CadStallItem = {
  id: string;
  code: string;
  zone: string;
  zoneColor: string;
  width: number;
  height: number;
  sizeLabel: string;
  price: number;
  x: number;
  y: number;
  rotation?: number; // degrees: 0, 45, 90, 180, 270
  canopyHeightFt?: number; // e.g. 10 ft stall canopy apex
  scheme?: "shell" | "bare" | "canopy";
  openSides?: 1 | 2 | 3 | 4;
  fasciaName?: string;
  gstin?: string;
  depositPercent?: number; // 30% booking deposit or 100%
  categoryRestriction?: string;
  food: boolean;
  power: boolean;
  status: "open" | "booked" | "blocked" | "reserved";
  notes?: string;
};

export type CadStageItem = {
  id: string;
  name: string;
  type: "main" | "anchor" | "dj" | "vip";
  width: number; // in ft
  height: number; // in ft
  x: number;
  y: number;
  rotation?: number;
  deckHeightFt?: number; // stage plinth height in ft (default 3–4 ft)
  trussHeightFt?: number; // overhead lighting truss rig height in ft (default 18–26 ft)
  label?: string;
  color?: string;
};

export type CadRoadItem = {
  id: string;
  name: string;
  orientation?: "horizontal" | "vertical";
  width: number; // in ft
  height: number; // in ft
  x: number;
  y: number;
  rotation?: number;
  label: string;
  color?: string;
};

export type CadGateItem = {
  id: string;
  name: string;
  type: "entry" | "vip" | "service" | "emergency";
  width: number; // in ft
  height: number; // in ft
  x: number;
  y: number;
  rotation?: number;
  archHeightFt?: number; // welcome portal height (default 14–20 ft)
  label: string;
};

export type CadDecorType =
  | "photo_booth"
  | "water"
  | "restroom"
  | "help_desk"
  | "dining"
  | "lights_tree"
  | "pagoda_tent"
  | "german_hangar"
  | "seating_theatre"
  | "banquet_pods"
  | "standing_pit"
  | "queue_barricade"
  | "dg_power";

export type CadDecorItem = {
  id: string;
  name: string;
  type: CadDecorType;
  width: number; // in ft
  height: number; // in ft
  x: number;
  y: number;
  rotation?: number;
  structureHeightFt?: number; // canopy, hangar, arch or truss height in ft
  capacityEstimate?: number; // seating / pit capacity
  powerKw?: number; // generator supply (kW) or structure demand
  label: string;
  icon?: string;
};

export type CadBridgeItem = {
  id: string;
  name: string;
  type: "truss" | "girder" | "skywalk" | "cable_stayed";
  spanLength: number; // in ft (e.g. 60 ft)
  deckWidth: number; // in ft (e.g. 12 ft)
  clearanceHeight: number; // in ft (e.g. 16 ft)
  piersCount: number; // e.g. 2
  x: number;
  y: number;
  rotation?: number; // 0 or 90
  label: string;
  loadRating?: string; // e.g. "5.0 kN/m² Pedestrian"
};

export type FloorLayout = {
  venuePreset?: "amanora_mall" | "society_lawn" | "corporate_techpark" | "custom";
  layoutName?: string;
  blueprintId?: string;
  blueprintName?: string;
  linkedPlanId?: string;
  walkwayLabel?: string;
  zones?: FloorZone[];
  backgroundImageUrl?: string;
  backgroundOpacity?: number;
  cadStalls?: CadStallItem[];
  stages?: CadStageItem[];
  roads?: CadRoadItem[];
  gates?: CadGateItem[];
  decorations?: CadDecorItem[];
  bridges?: CadBridgeItem[];
  venueWidthFt?: number; // e.g. 200 ft
  venueLengthFt?: number; // e.g. 150 ft
  canvasWidth?: number;
  canvasHeight?: number;
  gridSize?: number;
  halls?: Array<{
    id: string;
    name: string;
    floorLayout: FloorLayout;
  }>;
};

export type EventPassTier = {
  id: string;
  name: string;
  price: number; // in INR
  quantity: number;
  description: string;
};

export type MarketEvent = {
  id: string;
  organizationId?: string;
  slug: string;
  title: string;
  theme: Theme;
  summary: string;
  venue: Venue;
  host: Host;
  date: string;
  start: string;
  end: string;
  setup: string;
  teardown: string;
  footfall: string;
  /** How many people the host thinks will buy at one stall. Absent means the host has not said. */
  expectedBuyers?: number;
  entryNote: string;
  rules: string[];
  board: string[];
  stallTypes: StallType[];
  passes?: EventPassTier[];
  shows: ShowSlot[];
  policy: Policy;
  series?: string;
  seriesLabel?: string;
  roster: RosterSeed[];
  fcfsEnabled?: boolean;
  recurrence?: {
    cadence: "single" | "weekly" | "monthly";
    seriesCount?: number;
    seriesId?: string;
  };
  floorLayout?: FloorLayout;
  websiteConfig?: import("./builder/types").WebsiteConfig;
};

export type Partner = {
  id: string;
  name: string;
  roles: string[];
  city: string;
  feeFrom: number;
  blurb: string;
  eventsDone: number;
};

export type Booking = {
  id: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  eventDate: string;
  eventStart: string;
  eventEnd: string;
  setup: string;
  teardown: string;
  entryNote: string;
  venueName: string;
  area: string;
  hostId: string;
  hostName: string;
  stallTypeId: string;
  stallName: string;
  stallPrice: number;
  policy: Policy;
  businessName: string;
  category: Category;
  fssai?: string;
  status: BookingStatus;
  stallNumber?: string;
  balancePaid: boolean;
  createdAt: string;
  sellerId?: string;
  vendorOrgId?: string;
  organizerOrgId?: string;
};

export type Announcement = {
  id: string;
  eventId: string;
  text: string;
  createdAt: string;
};

export type Arrival = "in" | "no_show";

export type Profile = {
  businessName: string;
  category: Category;
  city: string;
  knownHostIds: string[];
};

export type HostProfile = {
  name: string;
  city: string;
  bio: string;
  kind: HostKind;
};

export type Place = Venue & {
  about: string;
  ownerId?: string;
};

export type CustomerProfile = {
  name: string;
  phone: string;
  area: string;
};

export type BrandKit = {
  businessName?: string;
  logoUrl?: string;
  secondaryLogoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: "Outfit" | "Playfair Display" | "Cinzel" | "Inter" | "Montserrat";
  tagline?: string;
  watermarkUrl?: string;
};

export type Shelf = {
  id: string;
  name: string;
};

export type Shop = {
  id: string;
  organizationId?: string;
  slug: string;
  name: string;
  category: Category;
  area: string;
  city: string;
  phone: string;
  about: string;
  ownerId?: string;
  sign?: "tomato" | "saffron" | "leaf" | "indigo";
  addressMode?: "gate" | "subdomain" | "connect" | "request";
  customDomain?: string;
  blockOrder?: ("story" | "menu" | "markets" | "contact")[];
  hiddenBlocks?: ("story" | "menu" | "markets" | "contact")[];
  shelves?: Shelf[];
  sitePlan?: import("./site-plan").SitePlan;
  websiteConfig?: import("./builder/types").WebsiteConfig;
  brandKit?: BrandKit;
  websiteMode?: "builder" | "external";
  externalWebsiteUrl?: string;
  externalEmbedMode?: "frame" | "redirect";
  expenses?: StallerExpense[];
  counterSales?: StallSaleEntry[];
  coupons?: StallCoupon[];
  customCategories?: string[];
  payoutConfig?: PayoutConfig;
};

export type PayoutConfig = {
  legalName: string;
  upiId: string;
  bankAccount: string;
  ifsc: string;
  gstin: string;
};

export type StallerExpense = {
  id: string;
  shopId: string;
  title: string;
  category: "stall_fee" | "travel" | "materials" | "packaging" | "helper" | "marketing" | "other";
  amount: number;
  date: string;
  marketEventId?: string;
  notes?: string;
};

export type StallSaleEntry = {
  id: string;
  shopId: string;
  title: string;
  amount: number;
  date: string;
  marketEventId?: string;
  paymentMode?: "cash" | "upi" | "card";
};

export type StallCoupon = {
  id: string;
  shopId: string;
  code: string;
  title: string;
  discountType: "percentage" | "flat";
  discountValue: number;
  minOrderValue: number;
  active: boolean;
  validUntil?: string;
  usedCount?: number;
};

export type ProductAttribute = {
  key: string;
  label: string;
  value: string;
};

export type ProductCatalogueTemplate = {
  category: Category | string;
  industry: string;
  fields: Array<{ key: string; label: string; type: "text" | "number" | "select"; options?: string[]; required?: boolean }>;
};

export type Product = {
  id: string;
  organizationId?: string;
  shopId: string;
  name: string;
  price: number;
  detail: string;
  shelfId?: string;
  image?: string;
  category?: string;
  brand?: string;
  stock?: number;
  discountPrice?: number;
  attributes?: Record<string, string | number>;
  sku?: string;
  barcode?: string;
  costPrice?: number;
  lowStockAlert?: number;
  location?: string;
  unit?: string;
  active?: boolean;
  status?: "published" | "draft" | "archived";
};

export type OrderStatus = "placed" | "accepted" | "ready" | "out" | "delivered" | "declined";

export type OrderLine = {
  productId: string;
  name: string;
  price: number;
  qty: number;
};

export type ShopOrder = {
  id: string;
  organizationId?: string;
  shopId: string;
  shopName: string;
  shopSlug: string;
  shopPhone: string;
  lines: OrderLine[];
  address: string;
  area: string;
  note: string;
  total: number;
  taxTotal?: number;
  couponCode?: string;
  discountAmount?: number;
  status: OrderStatus;
  createdAt: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  courierName?: string;
  trackingCode?: string;
  trackingUrl?: string;
  returnRequest?: {
    reason: string;
    status: "requested" | "approved" | "refunded" | "rejected";
    requestedAt: string;
    note?: string;
  };
};

export type AccountSettings = {
  orderAlerts: boolean;
  offers: boolean;
  sms: boolean;
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  area: string;
  city: string;
  address: string;
  bio: string;
  businessName: string;
  category: Category;
  hostId: string;
  hostKind: HostKind;
  knownHostIds: string[];
  active: boolean;
  createdAt: string;
  settings: AccountSettings;
  registrationFee?: number;
  registrationStatus?: "due" | "waived";
  websiteConfig?: import("./builder/types").WebsiteConfig;
  brandKit?: BrandKit;
  payoutConfig?: PayoutConfig;
};

export type ReviewKind = "product" | "stall" | "host" | "app";

export type Review = {
  id: string;
  userId: string;
  userName: string;
  shopId: string;
  productId: string;
  productName: string;
  orderId: string;
  rating: number;
  text: string;
  createdAt: string;
  kind?: ReviewKind;
  hostId?: string;
};

export type TicketStatus = "open" | "in_progress" | "resolved";

export type TicketReply = {
  id: string;
  author: string;
  role: Role;
  text: string;
  createdAt: string;
};

export type Ticket = {
  id: string;
  userId: string;
  userName: string;
  role: Role;
  orderId: string;
  shopId?: string;
  shopName?: string;
  category?: "delivery" | "refund" | "stall_domain" | "event_host" | "other";
  priority?: "normal" | "urgent";
  subject: string;
  body: string;
  status: TicketStatus;
  createdAt: string;
  replies: TicketReply[];
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  city: string;
  active: boolean;
  createdAt: string;
  registrationFee?: number;
  registrationStatus?: "due" | "waived";
  websiteConfig?: import("./builder/types").WebsiteConfig;
  brandKit?: BrandKit;
  payoutConfig?: PayoutConfig;
};

export type AuditEntry = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  action: string;
  detail: string;
};

export type StaffRole = "manager" | "cashier" | "inventory_clerk" | "designer";

export type StaffPermissions = {
  canManageProducts: boolean;
  canViewFinances: boolean;
  canOperatePOS: boolean;
  canEditDesign: boolean;
  canManageOrders: boolean;
};

export type StaffMember = {
  id: string;
  organizationId?: string;
  shopId: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  permissions: StaffPermissions;
  status: "active" | "invited" | "suspended";
  createdAt: string;
};

export type StockMovement = {
  id: string;
  organizationId?: string;
  shopId: string;
  productId: string;
  productName: string;
  delta: number;
  type: "received" | "sale" | "adjustment" | "return" | "waste";
  reason: string;
  at: string;
};

export type InvoiceItem = {
  productId?: string;
  name: string;
  qty: number;
  unitPrice: number;
  taxRate?: number;
  total: number;
};

export type Invoice = {
  id: string;
  organizationId?: string;
  invoiceNumber: string;
  shopId: string;
  orderId?: string;
  customerName: string;
  customerPhone?: string;
  customerGstin?: string;
  items: InvoiceItem[];
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
  paymentMode: "cash" | "upi" | "card";
  status: "paid" | "unpaid";
  createdAt: string;
  notes?: string;
};

export type CRMLead = {
  id: string;
  organizationId?: string;
  shopId: string;
  name: string;
  phone: string;
  email?: string;
  source: "website_enquiry" | "stall_visit" | "whatsapp" | "social_campaign" | "marketplace";
  stage: "new" | "contacted" | "interested" | "negotiating" | "converted" | "lost";
  estimatedValue?: number;
  notes?: string;
  createdAt: string;
};

export type EventAttendee = {
  id: string;
  eventId: string;
  eventSlug: string;
  name: string;
  phone: string;
  email: string;
  passType: "free" | "paid" | "vip" | "group";
  attendeesCount: number;
  gate: string;
  checkedInAt: string;
  ticketId: string;
  source: "pre_booked" | "gate_qr_scan" | "desk_walkin";
  invitedForUpcoming?: boolean;
};

export type BroadcastCampaign = {
  id: string;
  eventId: string;
  upcomingEventTitle: string;
  upcomingEventDate: string;
  targetCount: number;
  sentAt: string;
  channel: "whatsapp_sms_email";
  status: "delivered";
  rsvpCount?: number;
};

export type OrgType = "business" | "organizer" | "hybrid";
export type OrgStatus = "active" | "suspended" | "pending_review";
export type OrgMemberRole = "owner" | "admin" | "manager" | "staff" | "cashier" | "designer" | "inventory_clerk" | "event_coordinator";
export type PlanId = "plan_free" | "plan_pro" | "plan_enterprise";

export type SubscriptionPlanInfo = {
  id: PlanId;
  name: string;
  monthlyPriceInr: number;
  storageQuotaBytes: number;
  maxWebsites: number;
  maxProducts: number;
  maxStaff: number;
  commissionBps: number;
};

export const SUBSCRIPTION_PLANS: Record<PlanId, SubscriptionPlanInfo> = {
  plan_free: {
    id: "plan_free",
    name: "Starter Free",
    monthlyPriceInr: 0,
    storageQuotaBytes: 250 * 1024 * 1024, // 250 MB
    maxWebsites: 1,
    maxProducts: 25,
    maxStaff: 2,
    commissionBps: 500,
  },
  plan_pro: {
    id: "plan_pro",
    name: "Growth Pro",
    monthlyPriceInr: 999,
    storageQuotaBytes: 5 * 1024 * 1024 * 1024, // 5 GB
    maxWebsites: 5,
    maxProducts: 500,
    maxStaff: 15,
    commissionBps: 250,
  },
  plan_enterprise: {
    id: "plan_enterprise",
    name: "Enterprise Fleet",
    monthlyPriceInr: 4999,
    storageQuotaBytes: 50 * 1024 * 1024 * 1024, // 50 GB
    maxWebsites: 25,
    maxProducts: 5000,
    maxStaff: 100,
    commissionBps: 100,
  },
};

export type Organization = {
  id: string;
  slug: string;
  name: string;
  orgType: OrgType;
  status: OrgStatus;
  planId: PlanId;
  ownerUserId: string;
  linkedShopId?: string;
  linkedHostId?: string;
  storageQuotaBytes: number;
  storageUsedBytes: number;
  gstNumber?: string;
  city?: string;
  createdAt: string;
};

export type OrganizationMembership = {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: OrgMemberRole;
  permissions: StaffPermissions;
  status: "active" | "suspended";
  createdAt: string;
};

export type OrganizationInvitation = {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  email: string;
  name: string;
  role: OrgMemberRole;
  permissions: StaffPermissions;
  token: string;
  status: "pending" | "accepted" | "revoked";
  invitedByUserId: string;
  expiresAt: string;
  createdAt: string;
};

export type MediaAsset = {
  id: string;
  organizationId: string;
  uploadedByUserId?: string;
  fileName: string;
  storageKey: string;
  publicUrl: string;
  mimeType: string;
  byteSize: number;
  source: "website_studio" | "design_studio" | "product" | "event" | "import";
  createdAt: string;
};

export type DesignProject = {
  id: string;
  organizationId: string;
  createdByUserId?: string;
  title: string;
  presetId: string;
  width: number;
  height: number;
  canvasState: Record<string, unknown>;
  thumbnailAssetId?: string;
  updatedAt: string;
  createdAt: string;
};

export type CustomWebsiteTemplate = {
  id: string;
  organizationId: string;
  name: string;
  category: string;
  styleTag: string;
  config: import("./builder/types").WebsiteConfig;
  createdAt: string;
};

export type PaymentIntent = {
  id: string;
  organizationId: string;
  targetType: "stall_booking" | "stall_balance" | "ticket_booking" | "shop_order";
  targetId: string;
  expectedAmountPaise: number;
  currency: "INR";
  provider: "razorpay" | "manual";
  providerOrderId?: string;
  providerPaymentId?: string;
  status: "created" | "paid" | "failed" | "consumed";
  createdAt: string;
  verifiedAt?: string;
  consumedAt?: string;
  consumedById?: string;
};

export type ActivityHistoryEntry = {
  id: string;
  organizationId: string;
  actorUserId: string | null;
  actorName: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  diffPayload?: Record<string, unknown>;
  createdAt: string;
};

export type OrgUsageSummary = {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  orgType: OrgType;
  planId: PlanId;
  status: OrgStatus;
  storageUsedBytes: number;
  storageQuotaBytes: number;
  mediaCount: number;
  designProjectCount: number;
  productCount: number;
  websiteCount: number;
  orderCount: number;
  eventCount: number;
  memberCount: number;
  estimatedMonthlyInr: number;
  overageBytes: number;
  overageFeeInr: number;
};

export type PreviewState = {
  role: Role;
  actorId: string | null;
  account: PublicUser | null;
  profile: Profile;
  customer: CustomerProfile;
  shop: Shop | null;
  shops: Shop[];
  products: Product[];
  orders: ShopOrder[];
  reviews: Review[];
  tickets: Ticket[];
  people: AdminUser[];
  hostProfile: HostProfile;
  places: Place[];
  bookings: Booking[];
  customEvents: MarketEvent[];
  announcements: Announcement[];
  seedStatus: Record<string, BookingStatus>;
  arrivals: Record<string, Arrival>;
  blocked: Record<string, string[]>;
  showBooked: Record<string, { partner: string; fee: number }>;
  audit: AuditEntry[];
  staff: StaffMember[];
  stockMovements: StockMovement[];
  invoices: Invoice[];
  leads: CRMLead[];
  platformCategories?: string[];
  platformPlans?: Record<string, string>;
  activeOrganization?: Organization | null;
  myOrganizations?: Organization[];
  orgMemberships?: OrganizationMembership[];
  orgInvitations?: OrganizationInvitation[];
  mediaAssets?: MediaAsset[];
  designProjects?: DesignProject[];
  customWebsiteTemplates?: CustomWebsiteTemplate[];
  orgUsage?: OrgUsageSummary | null;
  activityHistory?: ActivityHistoryEntry[];
  allOrgUsage?: OrgUsageSummary[];
};

export type ActionResult =
  | { ok: true; message: string; bookingId?: string; invoiceId?: string; invoiceNumber?: string; [key: string]: unknown }
  | { ok: false; message: string };
