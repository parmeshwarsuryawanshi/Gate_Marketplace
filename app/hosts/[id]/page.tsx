"use client";

import { EventCard } from "@/components/event-card";
import { useMarket } from "@/components/market-provider";
import { ReviewForm } from "@/components/review-form";
import { listHosts, listPlaces } from "@/lib/directory";
import { placeLabel } from "@/lib/format";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function HostProfilePage() {
  const params = useParams<{ id: string }>();
  const { events, state } = useMarket();
  const allLiveEvents = Array.from(
    new Map([...events, ...(state.customEvents || [])].map((ev) => [ev.id, ev])).values()
  );
  const host = listHosts(allLiveEvents, state.hostProfile).find((item) => item.id === params.id);

  if (!host) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-16">
        <h1 className="font-display text-4xl">This host is not listed.</h1>
        <Link href="/hosts" className="mt-4 inline-block text-sm underline">
          All hosts
        </Link>
      </div>
    );
  }

  const markets = allLiveEvents.filter((event) => host.eventIds.includes(event.id) || event.host.id === host.id);
  const places = listPlaces(allLiveEvents, state.places).filter(
    (place) =>
      host.placeNames.includes(place.name) || (host.id === "host_you" && state.places.some((item) => item.id === place.id)),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8">
      <Link href="/hosts" className="text-sm text-muted">
        Hosts
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.16em] text-muted uppercase">
            {host.kind === "agency" ? "Agency" : "Venue team"} · {host.city}
          </p>
          <h1 className="mt-2 font-display text-5xl leading-none">{host.name}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6">
            {host.bio || "This host publishes dates, prices the stalls, and checks sellers in on the day."}
          </p>
        </div>
        {host.verified ? (
          <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
            <span className="font-display text-3xl">{host.rating.toFixed(1)}</span>
            <span className="mt-1 block text-muted">{host.eventsHosted} markets hosted</span>
          </p>
        ) : (
          <p className="text-sm text-muted">New on Gate</p>
        )}
      </div>

      <h2 className="mt-10 font-display text-3xl">Places</h2>
      {places.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No place yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((place) => (
            <li key={place.id}>
              <Link href={`/places/${place.id}`} className="block rounded-3xl border border-line bg-card p-4 hover:border-ink">
                <p className="text-xs tracking-[0.14em] text-muted uppercase">{placeLabel(place.kind)}</p>
                <h3 className="mt-2 font-display text-2xl leading-none">{place.name}</h3>
                <p className="mt-2 text-sm text-muted">{place.area}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 font-display text-3xl">Events, Expos &amp; Weekly Markets ({markets.length})</h2>
      {markets.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No date is open yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {markets.map((event) => (
            <div key={event.id} className="flex flex-col gap-2">
              <EventCard event={event} />
              <div className="flex flex-wrap items-center gap-2 px-1 text-xs">
                <Link
                  href={`/events/${event.slug}/tickets`}
                  className="rounded-lg border border-line bg-card px-2.5 py-1 font-semibold hover:border-ink"
                >
                  Passes / Register
                </Link>
                <Link
                  href={`/events/${event.slug}/stalls`}
                  className="rounded-lg border border-line bg-card px-2.5 py-1 font-semibold hover:border-ink"
                >
                  Book Stall Map
                </Link>
                <Link
                  href={`/marketplace?event=${encodeURIComponent(event.slug)}`}
                  className="rounded-lg border border-line bg-card px-2.5 py-1 font-semibold hover:border-ink"
                >
                  Shop Stalls
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
      <h2 className="mt-10 text-xl font-semibold">What stallers say</h2>
      <HostReviews hostId={host.id} hostName={host.name} />
    </div>
  );
}

function HostReviews({ hostId, hostName }: { hostId: string; hostName: string }) {
  const { state, addReview } = useMarket();
  const rows = state.reviews.filter((review) => review.kind === "host" && review.hostId === hostId);
  const mine = rows.find((review) => review.userId === state.actorId);
  const canRate = state.role === "seller" && state.bookings.some((booking) => booking.sellerId === state.actorId && booking.hostId === hostId && booking.status === "confirmed");
  return (
    <div className="mt-3">
      {rows.length === 0 ? <p className="text-sm text-[#696969]">No staller reviews yet.</p> : null}
      <ul className="space-y-2">
        {rows.map((review) => (
          <li key={review.id} className="text-sm">
            <span className="font-semibold text-[#24963f]">{review.rating} ★</span> {review.userName}
            {review.text ? <span className="text-[#696969]"> · {review.text}</span> : null}
          </li>
        ))}
      </ul>
      {mine ? <p className="mt-3 text-sm text-[#24963f]">You rated {hostName} {mine.rating} ★</p> : null}
      {canRate && !mine ? (
        <ReviewForm title={`Rate ${hostName}`} onSubmit={async (rating, text) => (await addReview({ kind: "host", hostId, rating, text })).message} />
      ) : null}
      {state.role === "seller" && !canRate && !mine ? (
        <p className="mt-3 text-sm text-[#696969]">Get a stall confirmed here, then you can rate this host.</p>
      ) : null}
    </div>
  );
}
