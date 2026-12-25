import assert from "node:assert/strict";
import { test } from "node:test";
import {
  acceptRequest,
  cancelBooking,
  declineRequest,
  offerWaitlist,
  payDeposit,
  placeBooking,
} from "./actions";
import { getCatalog, STANDARD_POLICY } from "./catalog";
import { eventStart, weekdayIndex } from "./dates";
import { seatsLeft, usedCategory } from "./inventory";
import { quote, settlement } from "./money";
import { defaultPreview } from "./state";

const now = new Date("2026-11-21T09:00:00+05:30");

test("21 Nov 2026 is a Saturday and the chocolate caps are set", () => {
  assert.equal(weekdayIndex("2026-11-21"), 6);
  const events = getCatalog(now).events;
  const saturday = events.find((event) => event.id === "amanora-sat-2026-11-21");
  assert.ok(saturday);
  const empty = defaultPreview();
  assert.equal(usedCategory(saturday, "craft", "Chocolates", empty), 3);
  assert.equal(usedCategory(saturday, "food", "Chocolates", empty), 2);
  assert.equal(seatsLeft(saturday, saturday.stallTypes.find((stall) => stall.id === "corner")!, empty), 0);
  assert.ok(seatsLeft(saturday, saturday.stallTypes.find((stall) => stall.id === "craft")!, empty) > 0);
});

test("stall fee, deposit, and gate fee add up", () => {
  const priced = quote(1800);
  assert.equal(priced.platformFee, 144);
  assert.equal(priced.deposit, 540);
  assert.equal(priced.balance, 1260);
  assert.equal(priced.deposit + priced.balance, priced.stallPrice);
  assert.equal(priced.hostReceives, 1800);
  assert.equal(priced.total, 1944);
});

test("a known host confirms on payment, and the balance stays open a week out", () => {
  const events = getCatalog(now).events;
  const nextSaturday = events.find((event) => event.series === "amanora-sat" && event.date !== "2026-11-21");
  assert.ok(nextSaturday);
  const step = placeBooking(defaultPreview(), events, {
    eventId: nextSaturday.id,
    stallTypeId: "craft",
    id: "bk-1",
    now,
  });
  assert.equal(step.result.ok, true);
  assert.equal(step.state.bookings[0]?.status, "confirmed");
  assert.equal(step.state.bookings[0]?.balancePaid, false);
  assert.equal(step.state.bookings[0]?.stallNumber, "A-6");
});

test("the first booking with a society is a request, then a deposit", () => {
  const events = getCatalog(now).events;
  const society = events.find((event) => event.host.id === "host_nyati");
  assert.ok(society);
  const requested = placeBooking(defaultPreview(), events, {
    eventId: society.id,
    stallTypeId: "craft",
    id: "bk-2",
    now,
  });
  assert.equal(requested.state.bookings[0]?.status, "pending_approval");
  const accepted = acceptRequest(requested.state, events, "bk-2");
  assert.equal(accepted.state.bookings[0]?.status, "payment_due");
  const paid = payDeposit(accepted.state, events, { bookingId: "bk-2", now });
  assert.equal(paid.state.bookings[0]?.status, "confirmed");
  assert.ok(paid.state.bookings[0]?.stallNumber);
});

test("food stalls need FSSAI, and a full chocolate row waits", () => {
  const events = getCatalog(now).events;
  const saturday = events.find((event) => event.id === "amanora-sat-2026-11-21");
  const society = events.find((event) => event.host.id === "host_nyati");
  assert.ok(saturday && society);
  const missing = placeBooking(defaultPreview(), events, {
    eventId: society.id,
    stallTypeId: "food",
    id: "bk-3",
    now,
  });
  assert.equal(missing.result.ok, false);
  const waiting = placeBooking(defaultPreview(), events, {
    eventId: saturday.id,
    stallTypeId: "food",
    fssai: "12345678901234",
    id: "bk-4",
    now,
  });
  assert.equal(waiting.state.bookings[0]?.status, "waitlist");
});

test("freeing a corner lets the host offer the waitlist", () => {
  const events = getCatalog(now).events;
  const saturday = events.find((event) => event.id === "amanora-sat-2026-11-21");
  assert.ok(saturday);
  const waiting = placeBooking(defaultPreview(), events, {
    eventId: saturday.id,
    stallTypeId: "corner",
    id: "bk-w",
    now,
  });
  const seed = saturday.roster.find((row) => row.stallTypeId === "corner");
  assert.ok(seed);
  const freed = declineRequest(waiting.state, events, seed.id);
  const offered = offerWaitlist(freed.state, events, "bk-w");
  assert.equal(offered.result.ok, true);
  assert.equal(offered.state.bookings[0]?.status, "payment_due");
});

test("cancellation refunds follow the window", () => {
  const full = settlement(1800, false, eventStart("2026-12-20", "11:00"), now, STANDARD_POLICY);
  assert.equal(full.totalRefund, 540 + 144);

  const half = settlement(
    1800,
    false,
    eventStart("2026-11-25", "11:00"),
    new Date("2026-11-21T10:00:00+05:30"),
    STANDARD_POLICY,
  );
  assert.equal(half.stallRefund, 270);
  assert.equal(half.feeRefund, 0);

  const none = settlement(
    1800,
    true,
    eventStart("2026-11-22", "11:00"),
    new Date("2026-11-21T12:00:00+05:30"),
    STANDARD_POLICY,
  );
  assert.equal(none.totalRefund, 0);
});

test("a seller can hold a specific open stall", () => {
  const events = getCatalog(now).events;
  const nextSaturday = events.find((event) => event.series === "amanora-sat" && event.date !== "2026-11-21");
  assert.ok(nextSaturday);
  const taken = placeBooking(defaultPreview(), events, {
    eventId: nextSaturday.id,
    stallTypeId: "craft",
    stallNumber: "A-1",
    id: "bk-seat",
    now,
  });
  assert.equal(taken.result.ok, false);
  const open = placeBooking(defaultPreview(), events, {
    eventId: nextSaturday.id,
    stallTypeId: "craft",
    stallNumber: "A-12",
    id: "bk-open",
    now,
  });
  assert.equal(open.result.ok, true);
  assert.equal(open.state.bookings[0]?.stallNumber, "A-12");
  assert.equal(open.state.bookings[0]?.status, "confirmed");
});

test("a confirmed stall can be cancelled for a refund", () => {
  const events = getCatalog(now).events;
  const nextSaturday = events.find((event) => event.series === "amanora-sat" && event.date !== "2026-11-21");
  assert.ok(nextSaturday);
  const booked = placeBooking(defaultPreview(), events, {
    eventId: nextSaturday.id,
    stallTypeId: "craft",
    id: "bk-c",
    now,
  });
  const cancelled = cancelBooking(booked.state, { bookingId: "bk-c", now });
  assert.equal(cancelled.state.bookings[0]?.status, "cancelled");
  assert.match(cancelled.result.ok ? cancelled.result.message : "", /684/);
});
