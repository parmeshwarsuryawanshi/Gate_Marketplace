"use client";

import { EventCard } from "@/components/event-card";
import { useMarket } from "@/components/market-provider";
import { listPlaces } from "@/lib/directory";
import { inr, placeLabel } from "@/lib/format";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function PlacePage() {
  const params = useParams<{ id: string }>();
  const { events, state } = useMarket();
  const place = listPlaces(events, state.places).find((item) => item.id === params.id);

  if (!place) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-16">
        <h1 className="font-display text-4xl">This place is not listed.</h1>
        <Link href="/places" className="mt-4 inline-block text-sm underline">
          All places
        </Link>
      </div>
    );
  }

  const markets = events.filter((event) => place.eventIds.includes(event.id));

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8">
      <Link href="/places" className="text-sm text-muted">
        Places
      </Link>
      <p className="mt-3 text-xs tracking-[0.16em] text-muted uppercase">{placeLabel(place.kind)}</p>
      <h1 className="mt-2 font-display text-5xl leading-none">{place.name}</h1>
      <p className="mt-3 text-sm text-muted">
        {place.address}
        {place.area ? ` · ${place.area}` : ""}
      </p>
      {place.about ? <p className="mt-3 max-w-2xl text-sm leading-6">{place.about}</p> : null}
      <p className="mt-3 text-sm">
        {place.from !== null ? `Stalls from ${inr(place.from)}` : "No priced stall yet"}
        {place.hostNames.length > 0 ? ` · Hosted by ${place.hostNames.join(", ")}` : ""}
      </p>
      <h2 className="mt-10 font-display text-3xl">Dates at this place</h2>
      {markets.length === 0 ? (
        <p className="mt-3 text-sm text-muted">The host has not published a date here yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {markets.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
