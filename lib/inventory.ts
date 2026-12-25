import type {
  Booking,
  BookingStatus,
  Category,
  MarketEvent,
  PreviewState,
  RosterSeed,
  StallType,
} from "./types";

const HOLDING: ReadonlySet<BookingStatus> = new Set([
  "pending_approval",
  "payment_due",
  "confirmed",
]);

export function isHolding(status: BookingStatus) {
  return HOLDING.has(status);
}

export function seedStatus(seed: RosterSeed, overlay: PreviewState["seedStatus"]) {
  return overlay[seed.id] ?? seed.status;
}

export function usedSlots(
  event: MarketEvent,
  stallTypeId: string,
  state: PreviewState,
) {
  const fromSeed = event.roster.filter(
    (row) => row.stallTypeId === stallTypeId && isHolding(seedStatus(row, state.seedStatus)),
  ).length;
  const fromYou = state.bookings.filter(
    (booking) =>
      booking.eventId === event.id &&
      booking.stallTypeId === stallTypeId &&
      isHolding(booking.status),
  ).length;
  return fromSeed + fromYou;
}

export function usedCategory(
  event: MarketEvent,
  stallTypeId: string,
  category: Category,
  state: PreviewState,
) {
  const fromSeed = event.roster.filter(
    (row) =>
      row.stallTypeId === stallTypeId &&
      row.category === category &&
      isHolding(seedStatus(row, state.seedStatus)),
  ).length;
  const fromYou = state.bookings.filter(
    (booking) =>
      booking.eventId === event.id &&
      booking.stallTypeId === stallTypeId &&
      booking.category === category &&
      isHolding(booking.status),
  ).length;
  return fromSeed + fromYou;
}

export function seatsLeft(event: MarketEvent, stall: StallType, state: PreviewState) {
  return Math.max(0, stall.quantity - usedSlots(event, stall.id, state));
}

export function acceptsCategory(event: MarketEvent, category: Category, state: PreviewState) {
  return event.stallTypes.some(
    (stall) => seatsLeft(event, stall, state) > 0 && usedCategory(event, stall.id, category, state) < stall.maxPerCategory,
  );
}

export function existingInterest(bookings: Booking[], eventId: string) {
  return bookings.find(
    (booking) =>
      booking.eventId === eventId &&
      booking.status !== "cancelled" &&
      booking.status !== "declined",
  );
}

export function myBookings(state: PreviewState) {
  if (!state.actorId) return [];
  return state.bookings.filter((booking) => booking.sellerId === state.actorId);
}

export function isReturning(state: PreviewState, events: MarketEvent[], hostId: string) {
  const bookings = state.actorId ? myBookings(state) : state.bookings;
  if (state.profile.knownHostIds.includes(hostId)) return true;
  return bookings.some((booking) => {
    if (booking.status !== "confirmed") return false;
    const event = events.find((item) => item.id === booking.eventId);
    return event?.host.id === hostId || booking.hostId === hostId;
  });
}

export function occupiedNumbers(event: MarketEvent, stall: StallType, state: PreviewState) {
  const taken = new Set<string>();
  const hold = (status: BookingStatus, number?: string) => {
    if (!number) return;
    if (status === "declined" || status === "cancelled" || status === "waitlist") return;
    taken.add(number);
  };
  for (const row of event.roster) {
    if (row.stallTypeId !== stall.id) continue;
    hold(seedStatus(row, state.seedStatus), row.stallNumber);
  }
  for (const booking of state.bookings) {
    if (booking.eventId !== event.id || booking.stallTypeId !== stall.id) continue;
    hold(booking.status, booking.stallNumber);
  }
  return taken;
}

export function parseStallPick(stall: StallType, raw: string) {
  const match = new RegExp(`^${stall.code}-(\\d+)$`, "i").exec(raw.trim());
  if (!match) return null;
  const index = Number(match[1]);
  if (!Number.isInteger(index) || index < 1 || index > stall.quantity) return null;
  return `${stall.code}-${index}`;
}

export type SlotCell = {
  number: string;
  label: string;
  state: "open" | "booked" | "yours" | "blocked" | "category_reserved";
  businessName?: string;
  category?: Category;
  reservedForCategory?: Category;
  reservedForStaller?: string;
  isBlocked?: boolean;
  isVip?: boolean;
};

export function stallSlots(event: MarketEvent, stall: StallType, state: PreviewState): SlotCell[] {
  const names = new Map<string, { yours: boolean; businessName: string; category?: Category }>();
  for (const row of event.roster) {
    if (row.stallTypeId !== stall.id || !row.stallNumber) continue;
    const status = seedStatus(row, state.seedStatus);
    if (status === "declined" || status === "cancelled" || status === "waitlist") continue;
    names.set(row.stallNumber, { yours: false, businessName: row.businessName, category: row.category });
  }
  for (const booking of state.bookings) {
    if (booking.eventId !== event.id || booking.stallTypeId !== stall.id || !booking.stallNumber) continue;
    if (booking.status === "declined" || booking.status === "cancelled" || booking.status === "waitlist") continue;
    names.set(booking.stallNumber, { yours: true, businessName: booking.businessName, category: booking.category });
  }
  return Array.from({ length: stall.quantity }, (_, index) => {
    const number = `${stall.code}-${index + 1}`;
    const hit = names.get(number);
    const detail = stall.slotDetails?.[number];

    let cellState: "open" | "booked" | "yours" | "blocked" | "category_reserved" = "open";
    if (hit) {
      cellState = hit.yours ? "yours" : "booked";
    } else if (detail?.isBlocked) {
      cellState = "blocked";
    } else if (detail?.reservedForCategory) {
      cellState = "category_reserved";
    }

    return {
      number,
      label: `${stall.code}${index + 1}`,
      state: cellState,
      businessName: hit?.businessName || detail?.reservedForStaller,
      category: hit?.category,
      reservedForCategory: detail?.reservedForCategory,
      reservedForStaller: detail?.reservedForStaller,
      isBlocked: detail?.isBlocked,
      isVip: detail?.isVip,
    };
  });
}

export function nextStallNumber(event: MarketEvent, stall: StallType, state: PreviewState) {
  const taken = new Set<string>();
  for (const row of event.roster) {
    const status = seedStatus(row, state.seedStatus);
    if (row.stallTypeId === stall.id && status !== "declined" && row.stallNumber) {
      taken.add(row.stallNumber);
    }
  }
  for (const booking of state.bookings) {
    if (
      booking.eventId === event.id &&
      booking.stallTypeId === stall.id &&
      booking.status !== "declined" &&
      booking.stallNumber
    ) {
      taken.add(booking.stallNumber);
    }
  }
  let number = 1;
  while (taken.has(`${stall.code}-${number}`)) number += 1;
  return `${stall.code}-${number}`;
}

export type RosterRow = {
  id: string;
  source: "seed" | "yours";
  businessName: string;
  category: string;
  stallTypeId: string;
  stallName: string;
  stallPrice: number;
  stallNumber?: string;
  status: BookingStatus;
  balancePaid: boolean;
  arrival?: "in" | "no_show";
};

const STATUS_ORDER: BookingStatus[] = [
  "pending_approval",
  "payment_due",
  "waitlist",
  "confirmed",
  "declined",
  "cancelled",
];

export function rosterRows(event: MarketEvent, state: PreviewState): RosterRow[] {
  const stalls = new Map(event.stallTypes.map((stall) => [stall.id, stall]));
  const rows: RosterRow[] = [];

  for (const seed of event.roster) {
    const stall = stalls.get(seed.stallTypeId);
    if (!stall) continue;
    rows.push({
      id: seed.id,
      source: "seed",
      businessName: seed.businessName,
      category: seed.category,
      stallTypeId: seed.stallTypeId,
      stallName: stall.name,
      stallPrice: stall.price,
      stallNumber: seed.stallNumber,
      status: seedStatus(seed, state.seedStatus),
      balancePaid: seed.balancePaid,
      arrival: state.arrivals[seed.id],
    });
  }

  for (const booking of state.bookings) {
    if (booking.eventId !== event.id) continue;
    rows.push({
      id: booking.id,
      source: "yours",
      businessName: booking.businessName,
      category: booking.category,
      stallTypeId: booking.stallTypeId,
      stallName: booking.stallName,
      stallPrice: booking.stallPrice,
      stallNumber: booking.stallNumber,
      status: booking.status,
      balancePaid: booking.balancePaid,
      arrival: state.arrivals[booking.id],
    });
  }

  return rows.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
}

export function isBlocked(state: PreviewState, hostId: string, businessName: string) {
  const names = state.blocked[hostId] ?? [];
  const needle = businessName.trim().toLowerCase();
  return names.some((name) => name.toLowerCase() === needle);
}
