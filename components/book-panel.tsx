"use client";

import { eventStart } from "@/lib/dates";
import { inr, statusLabel } from "@/lib/format";
import { existingInterest, isReturning, myBookings, seatsLeft, usedCategory } from "@/lib/inventory";
import { chargeForDeposit, quote } from "@/lib/money";
import { CATEGORIES, FOOD_CATEGORIES, type MarketEvent } from "@/lib/types";
import Link from "next/link";
import { useState } from "react";
import { FloorMap, type StallPick } from "./floor-map";
import { useMarket } from "./market-provider";
import { Pass } from "./pass";
import { Note, btnAccent, btnGhost, btnPrimary, field, statusClass } from "./ui";

export function BookPanel({ event }: { event: MarketEvent }) {
  const market = useMarket();
  const { state, setProfile } = market;
  const [pick, setPick] = useState<StallPick | null>(null);
  const [fssai, setFssai] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [armCancel, setArmCancel] = useState(false);

  const mine = myBookings(state);
  const booking = existingInterest(mine, event.id);
  const declined = mine.some((item) => item.eventId === event.id && item.status === "declined");
  const stall =
    event.stallTypes.find((item) => item.id === (pick?.stallTypeId ?? "")) ?? null;
  const returning = isReturning(state, market.events, event.host.id);
  const start = eventStart(event.date, event.start);
  const needsFood =
    Boolean(stall?.food) && (FOOD_CATEGORIES as readonly string[]).includes(state.profile.category);

  async function onPlace(stallTypeId: string, stallNumber?: string) {
    const result = await market.placeBooking({ eventId: event.id, stallTypeId, stallNumber, fssai });
    setNote(result.message);
  }

  if (booking) {
    const priced = quote(booking.stallPrice);
    return (
      <section className="rounded-3xl border border-line bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-3xl">Your stall</h2>
          <span className={`rounded-full px-2 py-1 text-xs ${statusClass(booking.status)}`}>
            {statusLabel(booking.status)}
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted">
          {booking.stallNumber ? <span className="font-semibold text-ink">{booking.stallNumber} · </span> : null}
          {booking.stallName} · {booking.category}
        </p>
        {booking.status === "pending_approval" ? (
          <p className="mt-3 text-sm leading-6">
            {booking.hostName} has the request.{" "}
            {booking.stallNumber ? `${booking.stallNumber} stays held.` : "The slot stays held."} Nothing is charged
            until they accept. The host sees this request on their desk.
          </p>
        ) : null}
        {booking.status === "payment_due" ? (
          <p className="mt-3 text-sm leading-6">
            Accepted. Pay {inr(chargeForDeposit(booking.stallPrice, start, new Date(), booking.policy).payNow)} to
            the host to keep {booking.stallNumber ?? "the stall"}. Gate does not collect it. Record it here after you pay them.
          </p>
        ) : null}
        {booking.status === "waitlist" ? (
          <p className="mt-3 text-sm leading-6">
            You are waiting for a {booking.stallName.toLowerCase()}. The host offers it when one frees.
          </p>
        ) : null}
        {booking.status === "confirmed" ? (
          <div className="mt-4">
            <Pass booking={booking} />
          </div>
        ) : null}
        {booking.status === "confirmed" && !booking.balancePaid ? (
          <p className="mt-3 text-sm">Balance due before the market: {inr(priced.balance)}.</p>
        ) : null}
        <Note>{note}</Note>
        <div className="mt-4 flex flex-wrap gap-2">
          {booking.status === "payment_due" ? (
            <button type="button" className={btnAccent} onClick={() => void market.payDeposit(booking.id).then((result) => setNote(result.message))}>
              Record deposit paid to the host
            </button>
          ) : null}
          {booking.status === "confirmed" && !booking.balancePaid ? (
            <button type="button" className={btnPrimary} onClick={() => void market.payBalance(booking.id).then((result) => setNote(result.message))}>
              Record balance paid to the host {inr(priced.balance)}
            </button>
          ) : null}
          <Link href={`/host/${event.slug}`} className={btnGhost}>
            Host desk
          </Link>
          {armCancel ? (
            <button type="button" className={btnGhost} onClick={() => void market.cancelBooking(booking.id).then((result) => setNote(result.message))}>
              Confirm cancel
            </button>
          ) : (
            <button type="button" className={btnGhost} onClick={() => setArmCancel(true)}>
              {booking.status === "waitlist" ? "Leave waitlist" : "Cancel"}
            </button>
          )}
        </div>
      </section>
    );
  }

  const left = stall ? seatsLeft(event, stall, state) : 0;
  const categoryFull = stall
    ? usedCategory(event, stall.id, state.profile.category, state) >= stall.maxPerCategory
    : false;
  const waiting = Boolean(stall) && (categoryFull || left <= 0);
  const charge = stall ? chargeForDeposit(stall.price, start, new Date(), event.policy) : null;
  const fullTypes = event.stallTypes.filter((item) => seatsLeft(event, item, state) <= 0);
  const cappedTypes = event.stallTypes.filter(
    (item) =>
      seatsLeft(event, item, state) > 0 &&
      usedCategory(event, item.id, state.profile.category, state) >= item.maxPerCategory,
  );

  const actionLabel = !stall
    ? "Select a stall"
    : waiting
      ? "Join the waitlist"
      : returning
        ? `Pay ${inr(charge?.payNow ?? 0)}`
        : "Request this stall";

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <FloorMap event={event} selected={pick} onSelect={setPick} />
      <section className="rounded-3xl border border-line bg-card p-4 lg:sticky lg:top-28">
        <p className="text-xs tracking-[0.14em] text-muted uppercase">Checkout</p>
        <h2 className="mt-1 font-display text-3xl leading-none">
          {pick ? pick.number : "No stall yet"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {returning
            ? `You have sold with ${event.host.name} before. An open stall confirms when you pay.`
            : `First time with ${event.host.name}. They accept, then you pay. Nothing is charged on the request.`}
        </p>
        {declined ? <p className="mt-2 text-sm text-clay">Your last request for this market was declined.</p> : null}

        <label className="mt-4 block text-sm font-medium" htmlFor="business-name">
          Stall name
        </label>
        <input
          id="business-name"
          className={`${field} mt-1`}
          value={state.profile.businessName}
          onChange={(input) => setProfile({ businessName: input.target.value })}
        />
        <label className="mt-3 block text-sm font-medium" htmlFor="category">
          What you sell
        </label>
        <select
          id="category"
          className={`${field} mt-1`}
          value={state.profile.category}
          onChange={(input) => {
            const category = CATEGORIES.find((item) => item === input.target.value);
            if (category) {
              setProfile({ category });
              setPick(null);
            }
          }}
        >
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>

        {stall && charge ? (
          <>
            <p className="mt-4 text-sm font-medium">
              {stall.name} · {stall.size}
            </p>
            <p className="text-xs leading-5 text-muted">{stall.includes.join(", ")}</p>
            <dl className="mt-3 space-y-1 text-sm">
              <Row label="Stall fee, host receives" value={inr(charge.stallPrice)} />
              <Row label="Gate fee, 8%" value={inr(charge.platformFee)} />
              <Row
                label={charge.balanceDueNow ? "Due now, market is close" : "Due now to confirm"}
                value={inr(charge.payNow)}
              />
              <Row
                label={charge.balanceDueNow ? "Balance" : `Balance, ${event.policy.balanceDueHours}h before setup`}
                value={charge.balanceDueNow ? "Included above" : inr(charge.balance)}
              />
            </dl>
          </>
        ) : (
          <p className="mt-4 text-sm leading-6 text-muted">Tap an open stall on the map. Each row has its own price.</p>
        )}

        {needsFood ? (
          <>
            <label className="mt-4 block text-sm font-medium" htmlFor="fssai">
              FSSAI number
            </label>
            <input
              id="fssai"
              inputMode="numeric"
              maxLength={14}
              placeholder="14 digits"
              className={`${field} mt-1`}
              value={fssai}
              onChange={(input) => setFssai(input.target.value.replace(/\D/g, "").slice(0, 14))}
            />
          </>
        ) : null}

        {waiting ? (
          <p className="mt-3 text-sm leading-6">
            {categoryFull
              ? `This row already has ${stall?.maxPerCategory} ${state.profile.category.toLowerCase()} stalls.`
              : "This size is full."}{" "}
            The waitlist is free. The host offers a stall if one opens.
          </p>
        ) : null}
        <p className="mt-3 text-xs leading-5 text-muted">{event.policy.summary}</p>
        <Note>{note}</Note>
        <div className="mt-4 hidden lg:block">
          <button
            type="button"
            disabled={!stall}
            className={`${waiting ? btnGhost : btnAccent} w-full`}
            onClick={() => stall && onPlace(stall.id, waiting ? undefined : pick?.number)}
          >
            {actionLabel}
          </button>
        </div>
        {fullTypes.length > 0 || cappedTypes.length > 0 ? (
          <div className="mt-3 space-y-2">
            {[...cappedTypes, ...fullTypes].map((item) => (
              <button key={item.id} type="button" className={`${btnGhost} w-full`} onClick={() => onPlace(item.id)}>
                Join waitlist · {item.name}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{pick ? pick.number : "Select a stall"}</p>
            <p className="truncate text-xs text-muted">
              {charge ? inr(charge.payNow) + " now" : "Price shows after you tap a stall"}
            </p>
          </div>
          <button
            type="button"
            disabled={!stall}
            className={waiting ? btnGhost : btnAccent}
            onClick={() => stall && onPlace(stall.id, waiting ? undefined : pick?.number)}
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
