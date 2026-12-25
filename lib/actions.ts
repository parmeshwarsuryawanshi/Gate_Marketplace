import { eventStart } from "./dates";
import { inr } from "./format";
import {
  existingInterest,
  isBlocked,
  isHolding,
  isReturning,
  nextStallNumber,
  occupiedNumbers,
  parseStallPick,
  seatsLeft,
  usedCategory,
} from "./inventory";
import { chargeForDeposit, quote, settlement } from "./money";
import type {
  ActionResult,
  Booking,
  Category,
  MarketEvent,
  PreviewState,
  StallType,
} from "./types";
import { FOOD_CATEGORIES } from "./types";

type Step = { state: PreviewState; result: ActionResult };

function done(state: PreviewState, message: string, bookingId?: string): Step {
  return { state, result: { ok: true, message, bookingId } };
}

function stop(state: PreviewState, message: string): Step {
  return { state, result: { ok: false, message } };
}

function needsFssai(stall: StallType, category: Category) {
  return stall.food && (FOOD_CATEGORIES as readonly string[]).includes(category);
}

function snapshot(
  event: MarketEvent,
  stall: StallType,
  state: PreviewState,
  extra: Pick<Booking, "id" | "status" | "stallNumber" | "balancePaid" | "createdAt" | "fssai">,
): Booking {
  return {
    ...extra,
    eventId: event.id,
    eventSlug: event.slug,
    eventTitle: event.title,
    eventDate: event.date,
    eventStart: event.start,
    eventEnd: event.end,
    setup: event.setup,
    teardown: event.teardown,
    entryNote: event.entryNote,
    venueName: event.venue.name,
    area: event.venue.area,
    hostId: event.host.id,
    hostName: event.host.name,
    stallTypeId: stall.id,
    stallName: stall.name,
    stallPrice: stall.price,
    policy: event.policy,
    businessName: state.profile.businessName.trim(),
    category: state.profile.category,
    ...(state.actorId ? { sellerId: state.actorId } : {}),
  };
}

export function placeBooking(
  state: PreviewState,
  events: MarketEvent[],
  input: { eventId: string; stallTypeId: string; stallNumber?: string; fssai?: string; id: string; now: Date },
): Step {
  const event = events.find((item) => item.id === input.eventId);
  if (!event) return stop(state, "That market is no longer listed.");
  const stall = event.stallTypes.find((item) => item.id === input.stallTypeId);
  if (!stall) return stop(state, "Pick a stall size.");

  const businessName = state.profile.businessName.trim();
  if (!businessName) return stop(state, "Add the name of your stall first.");
  if (isBlocked(state, event.host.id, businessName)) {
    return stop(state, `${event.host.name} is not taking bookings from this stall.`);
  }
  const mine = state.actorId ? state.bookings.filter((booking) => booking.sellerId === state.actorId) : state.bookings;
  if (existingInterest(mine, event.id)) {
    return stop(state, "You already have a place at this market. Open My bookings to pay, wait, or cancel.");
  }

  const fssai = input.fssai?.trim();
  if (needsFssai(stall, state.profile.category)) {
    if (!fssai || !/^[0-9]{14}$/.test(fssai)) {
      return stop(state, "A food stall needs a 14-digit FSSAI number before it can be requested.");
    }
  }

  let picked: string | undefined;
  if (input.stallNumber) {
    const number = parseStallPick(stall, input.stallNumber);
    if (!number) return stop(state, "Pick a stall on the floor map.");
    if (occupiedNumbers(event, stall, state).has(number)) {
      return stop(state, `${number} is already taken. Pick another stall.`);
    }
    const slotDetail = stall.slotDetails?.[number];
    if (slotDetail?.isBlocked) {
      return stop(state, `Slot ${number} is currently blocked by the host.`);
    }
    if (slotDetail?.reservedForCategory && slotDetail.reservedForCategory !== state.profile.category) {
      return stop(
        state,
        `Slot ${number} is reserved exclusively for ${slotDetail.reservedForCategory} stalls. Please select another slot.`,
      );
    }
    picked = number;
  }

  const categoryCount = usedCategory(event, stall.id, state.profile.category, state);
  const categoryFull = categoryCount >= stall.maxPerCategory;
  const left = seatsLeft(event, stall, state);
  const createdAt = input.now.toISOString();

  if (categoryFull || left <= 0) {
    const booking = snapshot(event, stall, state, {
      id: input.id,
      status: "waitlist",
      balancePaid: false,
      createdAt,
      fssai,
    });
    const message = categoryFull
      ? `This row already has ${stall.maxPerCategory} ${state.profile.category.toLowerCase()} stalls. You are on the waitlist if one drops.`
      : "That size is full. You are on the waitlist.";
    return done(
      { ...state, bookings: [...state.bookings, booking] },
      message,
      booking.id,
    );
  }

  if (event.fcfsEnabled) {
    const start = eventStart(event.date, event.start);
    const charge = chargeForDeposit(stall.price, start, input.now, event.policy);
    const booking = snapshot(event, stall, state, {
      id: input.id,
      status: "payment_due",
      stallNumber: picked ?? nextStallNumber(event, stall, state),
      balancePaid: false,
      createdAt,
      fssai,
    });
    return done(
      { ...state, bookings: [...state.bookings, booking] },
      `Instant FCFS reservation for slot ${booking.stallNumber}! Deposit of ${inr(charge.payNow)} is due to finalize.`,
      booking.id,
    );
  }

  if (!isReturning(state, events, event.host.id)) {
    const booking = snapshot(event, stall, state, {
      id: input.id,
      status: "pending_approval",
      stallNumber: picked,
      balancePaid: false,
      createdAt,
      fssai,
    });
    return done(
      { ...state, bookings: [...state.bookings, booking] },
      `Request sent to ${event.host.name}. The slot stays held. You pay the deposit only after they accept.`,
      booking.id,
    );
  }

  const start = eventStart(event.date, event.start);
  const charge = chargeForDeposit(stall.price, start, input.now, event.policy);
  const booking = snapshot(event, stall, state, {
    id: input.id,
    status: "confirmed",
    stallNumber: picked ?? nextStallNumber(event, stall, state),
    balancePaid: charge.balanceDueNow,
    createdAt,
    fssai,
  });
  const message = charge.balanceDueNow
    ? `Recorded ${inr(charge.payNow)} as paid to the host. The market is inside the balance window, so the stall fee and the Gate fee are both marked in. Gate did not collect this.`
    : `Recorded ${inr(charge.payNow)} as paid to the host. That is the deposit plus the Gate fee. The balance of ${inr(charge.balance)} is still due to the host. Gate did not collect this.`;
  return done({ ...state, bookings: [...state.bookings, booking] }, message, booking.id);
}

export function payDeposit(
  state: PreviewState,
  events: MarketEvent[],
  input: { bookingId: string; now: Date },
): Step {
  const booking = state.bookings.find((item) => item.id === input.bookingId);
  if (!booking) return stop(state, "Booking not found.");
  if (booking.status !== "payment_due") return stop(state, "This booking is not waiting for a deposit.");
  const event = events.find((item) => item.id === booking.eventId);
  const stall = event?.stallTypes.find((item) => item.id === booking.stallTypeId);
  if (!event || !stall) return stop(state, "That market is no longer listed.");

  const start = eventStart(booking.eventDate, booking.eventStart);
  const charge = chargeForDeposit(booking.stallPrice, start, input.now, booking.policy);
  const next = state.bookings.map((item) =>
    item.id === booking.id
      ? {
          ...item,
          status: "confirmed" as const,
          stallNumber: item.stallNumber ?? nextStallNumber(event, stall, state),
          balancePaid: charge.balanceDueNow,
        }
      : item,
  );
  const message = charge.balanceDueNow
    ? `Recorded ${inr(charge.payNow)} as paid to the host. The stall is confirmed and the balance is marked in. Gate did not collect this.`
    : `Recorded ${inr(charge.payNow)} as paid to the host. Stall confirmed. Balance ${inr(charge.balance)} is still due to the host. Gate did not collect this.`;
  return done({ ...state, bookings: next }, message, booking.id);
}

export function payBalance(state: PreviewState, bookingId: string): Step {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking) return stop(state, "Booking not found.");
  if (booking.status !== "confirmed") return stop(state, "Confirm the stall before paying the balance.");
  if (booking.balancePaid) return stop(state, "The balance is already paid.");
  const pricedBalance = quote(booking.stallPrice).balance;
  const next = state.bookings.map((item) =>
    item.id === bookingId ? { ...item, balancePaid: true } : item,
  );
  return done({ ...state, bookings: next }, `Recorded the balance of ${inr(pricedBalance)} as paid to the host. Gate did not collect it.`, bookingId);
}

export function cancelBooking(
  state: PreviewState,
  input: { bookingId: string; now: Date },
): Step {
  const booking = state.bookings.find((item) => item.id === input.bookingId);
  if (!booking) return stop(state, "Booking not found.");
  if (booking.status === "cancelled" || booking.status === "declined") {
    return stop(state, "This booking is already closed.");
  }

  let message = "Released. Nothing was charged.";
  if (booking.status === "confirmed") {
    const start = eventStart(booking.eventDate, booking.eventStart);
    const money = settlement(booking.stallPrice, booking.balancePaid, start, input.now, booking.policy);
    message =
      money.totalRefund > 0
        ? `${money.label} ${inr(money.totalRefund)} comes back.`
        : money.label;
  }

  const next = state.bookings.map((item) =>
    item.id === booking.id ? { ...item, status: "cancelled" as const } : item,
  );
  return done({ ...state, bookings: next }, message, booking.id);
}

export function acceptRequest(state: PreviewState, events: MarketEvent[], bookingId: string): Step {
  const local = state.bookings.find((item) => item.id === bookingId);
  if (local) {
    if (local.status !== "pending_approval") return stop(state, "This request is not waiting.");
    const next = state.bookings.map((item) =>
      item.id === bookingId ? { ...item, status: "payment_due" as const } : item,
    );
    return done(
      { ...state, bookings: next },
      `Accepted ${local.businessName}. They pay the deposit to you. Gate does not collect it.`,
      bookingId,
    );
  }

  for (const event of events) {
    const seed = event.roster.find((item) => item.id === bookingId);
    if (!seed) continue;
    const status = state.seedStatus[seed.id] ?? seed.status;
    if (status !== "pending_approval") return stop(state, "This request is not waiting.");
    return done(
      { ...state, seedStatus: { ...state.seedStatus, [seed.id]: "confirmed" } },
      `Accepted ${seed.businessName}.`,
      bookingId,
    );
  }

  return stop(state, "Booking not found.");
}

export function declineRequest(state: PreviewState, events: MarketEvent[], bookingId: string): Step {
  const local = state.bookings.find((item) => item.id === bookingId);
  if (local) {
    if (!isHolding(local.status) && local.status !== "waitlist") {
      return stop(state, "This booking is already closed.");
    }
    const next = state.bookings.map((item) =>
      item.id === bookingId ? { ...item, status: "declined" as const } : item,
    );
    if (local.status === "confirmed") {
      const priced = quote(local.stallPrice);
      const paid = priced.deposit + (local.balancePaid ? priced.balance : 0) + priced.platformFee;
      return done(
        { ...state, bookings: next },
        `Removed ${local.businessName}. ${inr(paid)} comes back. A host cancellation is always a full refund.`,
        bookingId,
      );
    }
    return done({ ...state, bookings: next }, `Declined ${local.businessName}. The slot is free.`, bookingId);
  }

  for (const event of events) {
    const seed = event.roster.find((item) => item.id === bookingId);
    if (!seed) continue;
    const status = state.seedStatus[seed.id] ?? seed.status;
    const message =
      status === "confirmed"
        ? `Removed ${seed.businessName}. Their stall fee returns in full.`
        : `Declined ${seed.businessName}. The slot is free.`;
    return done(
      { ...state, seedStatus: { ...state.seedStatus, [seed.id]: "declined" } },
      message,
      bookingId,
    );
  }

  return stop(state, "Booking not found.");
}

export function offerWaitlist(
  state: PreviewState,
  events: MarketEvent[],
  bookingId: string,
): Step {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.status !== "waitlist") return stop(state, "Nobody on the waitlist with that id.");
  const event = events.find((item) => item.id === booking.eventId);
  const stall = event?.stallTypes.find((item) => item.id === booking.stallTypeId);
  if (!event || !stall) return stop(state, "That market is no longer listed.");
  if (seatsLeft(event, stall, state) <= 0) return stop(state, "There is still no free stall of that size.");
  if (usedCategory(event, stall.id, booking.category, state) >= stall.maxPerCategory) {
    return stop(state, `The ${booking.category.toLowerCase()} cap on this row is still full.`);
  }
  const next = state.bookings.map((item) =>
    item.id === bookingId ? { ...item, status: "payment_due" as const } : item,
  );
  return done(
    { ...state, bookings: next },
    `Offered to ${booking.businessName}. The stall is held until they pay the deposit.`,
    bookingId,
  );
}

export function blockStall(state: PreviewState, events: MarketEvent[], hostId: string, businessName: string): PreviewState {
  const key = businessName.trim();
  const existing = state.blocked[hostId] ?? [];
  const blocked = {
    ...state.blocked,
    [hostId]: existing.some((name) => name.toLowerCase() === key.toLowerCase())
      ? existing
      : [...existing, key],
  };
  const closable = new Set<Booking["status"]>(["pending_approval", "payment_due", "waitlist"]);
  const bookings = state.bookings.map((booking) => {
    const sameStall = booking.businessName.trim().toLowerCase() === key.toLowerCase();
    const sameHost = booking.hostId === hostId;
    if (sameStall && sameHost && closable.has(booking.status)) {
      return { ...booking, status: "declined" as const };
    }
    return booking;
  });
  const seedStatus = { ...state.seedStatus };
  for (const event of events) {
    if (event.host.id !== hostId) continue;
    for (const row of event.roster) {
      const status = state.seedStatus[row.id] ?? row.status;
      if (row.businessName.toLowerCase() === key.toLowerCase() && status === "pending_approval") {
        seedStatus[row.id] = "declined";
      }
    }
  }
  return { ...state, blocked, bookings, seedStatus };
}

export function postAnnouncement(
  state: PreviewState,
  input: { eventId: string; text: string; id: string; now: Date },
): Step {
  const text = input.text.trim().slice(0, 500);
  if (text.length < 2) return stop(state, "Write the note you want every confirmed stall to see.");
  const announcement = { id: input.id, eventId: input.eventId, text, createdAt: input.now.toISOString() };
  return done(
    { ...state, announcements: [announcement, ...state.announcements] },
    "Sent to every stall on this market.",
    input.id,
  );
}

export function assignShow(
  state: PreviewState,
  events: MarketEvent[],
  input: { showId: string; partnerName: string; fee: number },
): Step {
  const show = events.flatMap((event) => event.shows).find((item) => item.id === input.showId);
  if (!show) return stop(state, "That show slot is not on this market.");
  if (show.status === "booked" && !state.showBooked[show.id]) {
    return stop(state, `${show.partner ?? "A partner"} is already booked for this.`);
  }
  return done(
    {
      ...state,
      showBooked: {
        ...state.showBooked,
        [show.id]: { partner: input.partnerName, fee: input.fee },
      },
    },
    `${input.partnerName} is on this market. The show fee stays separate from stall fees.`,
  );
}
