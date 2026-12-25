"use client";

import { useMarket } from "@/components/market-provider";
import { btnPrimary } from "@/components/ui";
import { listHosts } from "@/lib/directory";
import Link from "next/link";

export default function HostsPage() {
  const { events, state } = useMarket();
  const hosts = listHosts(events, state.hostProfile);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl leading-none">Hosts</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            A host is who you book with. Sometimes that is the mall desk or the society committee. Often it is the
            agency they hired.
          </p>
        </div>
        <Link href="/host/profile" className={btnPrimary}>
          {state.hostProfile.name.trim() ? "Your host profile" : "Become a host"}
        </Link>
      </div>
      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {hosts.map((host) => (
          <li key={host.id}>
            <Link href={`/hosts/${host.id}`} className="block h-full rounded-3xl border border-line bg-card p-5 hover:border-ink">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-3xl leading-none">{host.name}</h2>
                {host.verified ? (
                  <p className="text-right text-sm">
                    <span className="font-semibold">{host.rating.toFixed(1)}</span>
                    <span className="block text-xs text-muted">{host.eventsHosted} markets</span>
                  </p>
                ) : (
                  <p className="text-xs text-muted">New host</p>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">
                {host.kind === "agency" ? "Agency" : "Venue team"} · {host.city}
              </p>
              <p className="mt-3 text-sm leading-6">{host.bio || "Profile is live. Markets show up here once published."}</p>
              <p className="mt-3 text-sm text-muted">
                {host.placeNames.length > 0 ? host.placeNames.join(" · ") : "No place listed yet"}
                {host.eventIds.length > 0 ? ` · ${host.eventIds.length} upcoming` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
