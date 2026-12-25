import type { Invoice, ShopOrder } from "@/lib/types";
import type { BookingOrder, LayoutItem } from "@/lib/event-planner/types";

export type CustomerChannel = "E-Commerce" | "Retail POS" | "Event Pass" | "Exhibitor";

export interface UnifiedCustomer360 {
  id: string;
  name: string;
  phone: string;
  company?: string;
  gstin?: string;
  totalOrders: number;
  eventsCount: number;
  eventNames: string[];
  channels: CustomerChannel[];
  totalSpent: number; // INR rupees
  lastActivityDate: string;
  segment:
    | "High Value VIP"
    | "Multi-Channel (Product + Event)"
    | "Repeat Customer"
    | "First-time Buyer";
}

function normalizePhoneKey(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function buildUnifiedCustomer360(params: {
  orders?: ShopOrder[];
  invoices?: Invoice[];
  eventBookings?: BookingOrder[];
  bookedStalls?: LayoutItem[];
  planNamesById?: Record<string, string>;
}): UnifiedCustomer360[] {
  const map = new Map<string, UnifiedCustomer360>();
  const planNames = params.planNamesById || {};

  const upsert = (
    rawPhone: string | undefined,
    rawName: string | undefined,
    opts: {
      channel: CustomerChannel;
      orderCountDelta?: number;
      spentInrDelta: number;
      dateIso: string;
      eventName?: string;
      company?: string;
      gstin?: string;
    }
  ) => {
    const phoneKey = normalizePhoneKey(rawPhone);
    const nameClean = (rawName || "").trim() || "Customer";
    const key = phoneKey || `name:${nameClean.toLowerCase()}`;

    let entry = map.get(key);
    if (!entry) {
      entry = {
        id: key,
        name: nameClean,
        phone: rawPhone?.trim() || "N/A",
        company: opts.company,
        gstin: opts.gstin,
        totalOrders: 0,
        eventsCount: 0,
        eventNames: [],
        channels: [],
        totalSpent: 0,
        lastActivityDate: opts.dateIso,
        segment: "First-time Buyer",
      };
      map.set(key, entry);
    }

    if (entry.name === "Customer" && nameClean !== "Customer") entry.name = nameClean;
    if (entry.phone === "N/A" && rawPhone) entry.phone = rawPhone.trim();
    if (!entry.company && opts.company) entry.company = opts.company;
    if (!entry.gstin && opts.gstin) entry.gstin = opts.gstin;
    if (!entry.channels.includes(opts.channel)) entry.channels.push(opts.channel);

    entry.totalOrders += opts.orderCountDelta || 0;
    entry.totalSpent += Math.max(0, Math.round(opts.spentInrDelta));
    if (opts.dateIso > entry.lastActivityDate) entry.lastActivityDate = opts.dateIso;

    if (opts.eventName && !entry.eventNames.includes(opts.eventName)) {
      entry.eventNames.push(opts.eventName);
      entry.eventsCount = entry.eventNames.length;
    } else if (
      (opts.channel === "Event Pass" || opts.channel === "Exhibitor") &&
      entry.eventsCount === 0
    ) {
      entry.eventsCount = 1;
    }
  };

  for (const ord of params.orders || []) {
    upsert(ord.customerPhone, ord.customerName, {
      channel: "E-Commerce",
      orderCountDelta: 1,
      spentInrDelta: ord.total,
      dateIso: ord.createdAt,
    });
  }

  for (const inv of params.invoices || []) {
    upsert(inv.customerPhone, inv.customerName, {
      channel: "Retail POS",
      orderCountDelta: 1,
      spentInrDelta: inv.grandTotal,
      dateIso: inv.createdAt,
    });
  }

  for (const bk of params.eventBookings || []) {
    upsert(bk.phone, bk.buyerName, {
      channel: "Event Pass",
      orderCountDelta: 0,
      spentInrDelta: Math.round((bk.total || 0) / 100),
      dateIso: bk.createdAt,
      eventName: planNames[bk.planId] || "Live Gate Event",
      company: bk.buyerCompany,
    });
  }

  for (const stall of params.bookedStalls || []) {
    if (!stall.vendorName && stall.status !== "booked") continue;
    upsert(stall.vendorPhone, stall.fasciaName || stall.vendorName, {
      channel: "Exhibitor",
      orderCountDelta: 0,
      spentInrDelta: Math.round((stall.paid || stall.price || 0) / 100),
      dateIso: stall.updatedAt || stall.createdAt,
      eventName: planNames[stall.planId] || "Live Gate Expo",
      company: stall.fasciaName || stall.vendorName,
      gstin: stall.gstin,
    });
  }

  return Array.from(map.values())
    .map((c) => {
      const hasProduct = c.channels.includes("E-Commerce") || c.channels.includes("Retail POS");
      const hasEvent = c.channels.includes("Event Pass") || c.channels.includes("Exhibitor");
      if (c.totalSpent >= 5000 || c.totalOrders >= 5) {
        c.segment = "High Value VIP";
      } else if (hasProduct && hasEvent) {
        c.segment = "Multi-Channel (Product + Event)";
      } else if (c.totalOrders + c.eventsCount > 1) {
        c.segment = "Repeat Customer";
      }
      return c;
    })
    .sort((a, b) => b.totalSpent - a.totalSpent);
}
