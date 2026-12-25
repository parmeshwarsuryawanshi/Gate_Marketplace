"use client";

import { useMarket } from "@/components/market-provider";
import { Pass } from "@/components/pass";
import { Note, btnAccent, btnGhost, btnPrimary, field, statusClass } from "@/components/ui";
import { eventStart } from "@/lib/dates";
import { inr, longDate, statusLabel } from "@/lib/format";
import { myBookings } from "@/lib/inventory";
import { quote, settlement } from "@/lib/money";
import { CATEGORIES } from "@/lib/types";
import Link from "next/link";
import { useState } from "react";

export default function BookingsPage() {
  const market = useMarket();
  const { state, setProfile } = market;
  const [stallName, setStallName] = useState(state.profile.businessName);
  const [prevBusinessName, setPrevBusinessName] = useState(state.profile.businessName);
  if (state.profile.businessName !== prevBusinessName) {
    setPrevBusinessName(state.profile.businessName);
    setStallName(state.profile.businessName);
  }
  const [note, setNote] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const bookings = myBookings(state).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10">
      <h1 className="font-display text-5xl">My bookings</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        You are booking as this stall. Amanora confirms on payment because this stall has sold there. A society or a
        new host asks you to request first.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Stall name
          <input
            className={`${field} mt-1`}
            value={stallName}
            onChange={(input) => setStallName(input.target.value)}
            onBlur={() => void setProfile({ businessName: stallName })}
          />
        </label>
        <label className="text-sm">
          What you sell
          <select
            className={`${field} mt-1`}
            value={state.profile.category}
            onChange={(input) => {
              const category = CATEGORIES.find((item) => item === input.target.value);
              if (category) setProfile({ category });
            }}
          >
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
      </div>
      <Note>{note}</Note>

      {bookings.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-line p-5 text-sm leading-6">
          <p>No stall yet.</p>
          <p className="mt-2 text-muted">
            Book the Saturday bazaar for an instant confirmation. Book the Nyati Estate lawn to send a request, then
            accept it from the host desk.
          </p>
          <Link href="/events" className={`${btnPrimary} mt-4`}>
            Find a market
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const priced = quote(booking.stallPrice);
            const refund =
              booking.status === "confirmed"
                ? settlement(
                    booking.stallPrice,
                    booking.balancePaid,
                    eventStart(booking.eventDate, booking.eventStart),
                    new Date(),
                    booking.policy,
                  )
                : null;
            return (
              <li key={booking.id} className="rounded-3xl border border-line bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl">{booking.eventTitle}</h2>
                    <p className="text-sm text-muted">
                      {longDate(booking.eventDate)} · {booking.venueName} · {booking.stallName}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs ${statusClass(booking.status)}`}>
                    {statusLabel(booking.status)}
                  </span>
                </div>
                {booking.status === "confirmed" ? (
                  <div className="mt-4">
                    <Pass booking={booking} />
                  </div>
                ) : null}
                {booking.status === "confirmed" && !booking.balancePaid ? (
                  <p className="mt-3 text-sm">Balance due: {inr(priced.balance)}.</p>
                ) : null}
                {refund ? <p className="mt-3 text-sm text-muted">If you cancel now: {refund.label}</p> : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/events/${booking.eventSlug}`} className={btnGhost}>
                    Market
                  </Link>
                  {booking.status === "payment_due" ? (
                    <button type="button" className={btnAccent} onClick={() => void market.payDeposit(booking.id).then((result) => setNote(result.message))}>
                      Record deposit paid to the host
                    </button>
                  ) : null}
                  {booking.status === "confirmed" && !booking.balancePaid ? (
                    <button type="button" className={btnPrimary} onClick={() => void market.payBalance(booking.id).then((result) => setNote(result.message))}>
                      Record balance paid to the host
                    </button>
                  ) : null}
                  {booking.status !== "cancelled" && booking.status !== "declined" ? (
                    armed === booking.id ? (
                      <button
                        type="button"
                        className={btnGhost}
                        onClick={() => void market.cancelBooking(booking.id).then((result) => setNote(result.message))}
                      >
                        {refund && refund.totalRefund > 0 ? `Cancel and return ${inr(refund.totalRefund)}` : "Confirm cancel"}
                      </button>
                    ) : (
                      <button type="button" className={btnGhost} onClick={() => setArmed(booking.id)}>
                        Cancel
                      </button>
                    )
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
