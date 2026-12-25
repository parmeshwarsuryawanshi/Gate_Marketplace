export type LayoutItemKind =
  | "stage"
  | "gate"
  | "exit"
  | "road"
  | "stall"
  | "deco"
  | "seat"
  | "food"
  | "park"
  | "wc"
  | "box"
  | "oval";

export type StallStatus = "available" | "reserved" | "booked";
export type OfferType = "percent" | "flat";
export type PaymentMode = "UPI" | "Cash" | "Card" | "Bank transfer";
export type VendorStatus = "Pending" | "Confirmed" | "Paid";
export type GuestGroup = "General" | "VIP" | "Family" | "Staff" | "Press";
export type GuestStatus = "Invited" | "Confirmed" | "Attended" | "Declined";
export type SponsorPackage = "Title" | "Gold" | "Silver" | "Associate";
export type RiskStatus = "Open" | "In progress" | "Done";
export type EventPlanStatus = "draft" | "published" | "completed" | "archived";

export interface EventPlan {
  id: string;
  ownerId: string;
  orgId?: string;
  name: string;
  type: string;
  date: string; // ISO date
  location: string;
  venueWidthFt: number; // 20 to 2000 ft
  venueDepthFt: number;
  snapFt: number; // 0, 1, 2, 5
  showGrid: boolean;
  expectedAttendees: number;
  entryThroughputPerGatePerHour: number;
  simpleMode: boolean;
  gstRatePct: number;
  pricesIncludeGst: boolean;
  status: EventPlanStatus;
  sourcePlanId?: string;
  blueprintId?: string;
  linkedEventSlug?: string;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LayoutItem {
  id: string;
  planId: string;
  kind: LayoutItemKind;
  label: string;
  x: number; // feet
  y: number;
  w: number;
  h: number;
  colour?: string;
  locked: boolean;
  vendorName?: string;
  vendorPhone?: string;
  vendorCategory?: string;
  vendorEmail?: string;
  powerLoad?: string; // "5A Standard Socket (Free)" | "15A Heavy Power"
  instagramHandle?: string;
  storefrontSlug?: string;
  vendorOrgId?: string;
  participationStatus?: "pending" | "approved" | "rejected";
  crewPasses?: {
    id: string;
    name: string;
    phone: string;
    code: string;
    checkedIn?: boolean;
  }[];
  status?: StallStatus;
  holdExpiresAt?: string; // ISO string for BookMyShow-style 8-min cart hold
  heldBy?: string; // session or user token
  scheme?: "shell" | "bare" | "canopy";
  fasciaName?: string;
  gstin?: string;
  depositPercent?: number;
  price: number; // paise
  paid: number; // paise
  createdAt: string;
  updatedAt: string;
}

export interface Pass {
  id: string;
  planId: string;
  name: string;
  price: number; // paise
  quantity: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Offer {
  id: string;
  planId: string;
  code: string; // uppercase unique per plan
  type: OfferType;
  value: number; // percent or paise
  passId: string | null; // null = applies to all
  maxUses: number; // 0 = unlimited
  usedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingOrder {
  id: string;
  planId: string;
  organizerOrgId?: string;
  buyerUserId?: string;
  ticketNo: string; // T-0001
  buyerName: string;
  phone: string;
  buyerCompany?: string;
  buyerEmail?: string;
  isFreeRegistration?: boolean;
  passId: string;
  quantity: number;
  offerCode?: string;
  discount: number; // paise
  total: number; // paise
  paid: number; // paise
  paymentMode: PaymentMode;
  checkedInCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  planId: string;
  bookingId?: string;
  layoutItemId?: string;
  amount: number; // paise
  mode: PaymentMode;
  reference: string;
  receivedAt: string; // ISO
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory =
  | "Venue"
  | "Decoration"
  | "Advertising"
  | "Staff"
  | "Security"
  | "Sound & lights"
  | "Food & catering"
  | "Permits"
  | "Transport"
  | "Other";

export interface Expense {
  id: string;
  planId: string;
  name: string;
  category: ExpenseCategory;
  amount: number; // paise
  paidAmount: number; // paise
  createdAt: string;
  updatedAt: string;
}

export interface VendorContact {
  id: string;
  planId: string;
  name: string;
  service: string;
  phone: string;
  status: VendorStatus;
  cost: number; // paise
  createdAt: string;
  updatedAt: string;
}

export interface StaffMemberPlan {
  id: string;
  planId: string;
  name: string;
  role: string;
  phone: string;
  shift: string;
  createdAt: string;
  updatedAt: string;
}

export interface GuestContact {
  id: string;
  planId: string;
  name: string;
  phone: string;
  group: GuestGroup;
  people: number;
  status: GuestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SponsorPlan {
  id: string;
  planId: string;
  name: string;
  package: SponsorPackage;
  promised: number; // paise
  received: number; // paise
  deliverables: string;
  createdAt: string;
  updatedAt: string;
}

export interface RiskItem {
  id: string;
  planId: string;
  text: string;
  owner: string;
  status: RiskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  planId: string;
  text: string;
  done: boolean;
  dueDate: string; // ISO date
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleSlot {
  id: string;
  planId: string;
  day: string; // e.g. "Day 1"
  time: string; // e.g. "10:00 AM"
  zone: string;
  activity: string;
  createdAt: string;
  updatedAt: string;
}

export interface FullEventPlanData {
  plan: EventPlan;
  items: LayoutItem[];
  passes: Pass[];
  offers: Offer[];
  bookings: BookingOrder[];
  payments: PaymentRecord[];
  expenses: Expense[];
  vendors: VendorContact[];
  staff: StaffMemberPlan[];
  guests: GuestContact[];
  sponsors: SponsorPlan[];
  risks: RiskItem[];
  tasks: TaskItem[];
  schedule: ScheduleSlot[];
}

export interface AlertItem {
  severity: "red" | "amber" | "green";
  text: string;
  category: string;
}

export interface LayoutCheckResult {
  hasEntryGate: boolean;
  hasExitGate: boolean;
  exitGateCount: number;
  entryGateCount: number;
  attendeesAboveCapacity: boolean;
  entryTimeMinutes: number;
  entryTimeWarning: boolean;
  exitGateDeficit: boolean;
  outOfBoundsItems: string[];
  overlappingPairs: Array<[string, string]>;
  comfortableCapacity: number;
  errors: string[];
  warnings: string[];
}

export interface BlueprintPassTemplate {
  name: string;
  price: number; // paise
  quantity: number;
  description: string;
}

export interface BlueprintOfferTemplate {
  code: string;
  type: OfferType;
  value: number;
  maxUses: number;
}

export interface VenueLayoutBlueprint {
  id: string;
  ownerId: string;
  name: string;
  venueName: string;
  venueLocation: string;
  eventType: string;
  venueWidthFt: number;
  venueDepthFt: number;
  snapFt: number;
  items: LayoutItem[];
  passes: BlueprintPassTemplate[];
  offers: BlueprintOfferTemplate[];
  floorLayout?: import("../types").FloorLayout;
  sourcePlanId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
