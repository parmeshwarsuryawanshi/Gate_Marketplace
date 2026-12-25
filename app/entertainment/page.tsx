"use client";

import { useMarket } from "@/components/market-provider";
import { inr, longDate } from "@/lib/format";
import Link from "next/link";

export default function EntertainmentPage() {
  const { partners, events, state } = useMarket();
  const calls = events.flatMap((event) =>
    event.shows
      .filter((show) => {
        const assigned = state.showBooked[show.id];
        return show.status === "open" && !assigned && !show.partner;
      })
      .map((show) => ({ event, show })),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="font-display text-5xl">Shows</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Dandiya, garba, a Diwali evening, Christmas, a DJ night. The show sits on the same event as the stalls. The
        host books it here. The fee is its own payment, and visitors still walk the stalls for free.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {partners.map((partner) => (
          <article key={partner.id} className="rounded-3xl border border-line bg-card p-4">
            <p className="text-xs tracking-[0.14em] text-muted uppercase">{partner.roles.join(" · ")}</p>
            <h2 className="mt-1 font-display text-3xl">{partner.name}</h2>
            <p className="mt-2 text-sm leading-6">{partner.blurb}</p>
            <p className="mt-3 text-sm text-muted">
              From {inr(partner.feeFrom)} · {partner.eventsDone} markets · {partner.city}
            </p>
          </article>
        ))}
      </div>
      <h2 className="mt-10 font-display text-3xl">Open calls</h2>
      <ul className="mt-3 space-y-2">
        {calls.map(({ event, show }) => (
          <li key={show.id} className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
            <Link href={`/host/${event.slug}`} className="font-medium underline decoration-marigold underline-offset-4">
              {show.role} · {event.title}
            </Link>
            <p className="text-muted">
              {longDate(event.date)} · {event.venue.name} · {show.note}
            </p>
          </li>
        ))}
      </ul>
      {calls.length === 0 ? <p className="mt-3 text-sm text-muted">Every listed show is booked.</p> : null}
    </div>
  );
}
