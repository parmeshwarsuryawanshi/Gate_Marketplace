"use client";

import { useMarket } from "@/components/market-provider";
import { btnPrimary } from "@/components/ui";
import { listPlaces } from "@/lib/directory";
import { inr, placeLabel } from "@/lib/format";
import Link from "next/link";

export default function PlacesPage() {
  const { events, state } = useMarket();
  const places = listPlaces(events, state.places);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl leading-none">Places</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Where the floor actually is. A host can run several dates at the same mall or society.
          </p>
        </div>
        <Link href="/host/profile" className={btnPrimary}>
          Add your place
        </Link>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {places.map((place) => (
          <li key={place.id}>
            <Link href={`/places/${place.id}`} className="block h-full rounded-3xl border border-line bg-card p-5 hover:border-ink">
              <p className="text-xs tracking-[0.14em] text-muted uppercase">{placeLabel(place.kind)}</p>
              <h2 className="mt-2 font-display text-3xl leading-none">{place.name}</h2>
              <p className="mt-2 text-sm text-muted">
                {place.area}
                {place.city ? `, ${place.city}` : ""}
              </p>
              <p className="mt-3 text-sm leading-6">{place.about || place.address}</p>
              <p className="mt-3 text-sm font-medium">
                {place.from !== null ? `Stalls from ${inr(place.from)}` : "Dates coming"}
              </p>
              <p className="text-xs text-muted">
                {place.eventIds.length} {place.eventIds.length === 1 ? "market" : "markets"}
                {place.hostNames.length > 0 ? ` · ${place.hostNames.join(", ")}` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
