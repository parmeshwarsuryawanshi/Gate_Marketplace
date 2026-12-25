"use client";

import { inr } from "@/lib/format";
import { outlookByHost, OUTLOOK_NOTE, type HostOutlook } from "@/lib/revenue";
import { kolkataToday } from "@/lib/dates";
import type { MarketEvent } from "@/lib/types";
import Link from "next/link";

export function HostRevenue({ events, titled = true, limit, noteClass }: { events: MarketEvent[]; titled?: boolean; limit?: number; noteClass?: string }) {
  const rows = outlookByHost(events, kolkataToday()).slice(0, limit);
  if (rows.length === 0) return null;
  return (
    <section>
      {titled ? <h2 className="text-[22px] font-semibold">Hosts, by their own buyer estimate</h2> : null}
      <p className={noteClass ?? "max-w-2xl text-sm text-[#696969]"}>{OUTLOOK_NOTE}</p>
      <ul className="mt-4 divide-y divide-[#E4E4E7] rounded-2xl border border-[#E4E4E7] bg-[#fffdf8] text-[#1C1C1C]">
        {rows.map((row) => (
          <RevenueRow key={row.hostId} row={row} />
        ))}
      </ul>
    </section>
  );
}

function RevenueRow({ row }: { row: HostOutlook }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="font-semibold">{row.hostName}</p>
        <p className="truncate text-sm text-[#696969]">
          {row.event.title} · {row.event.venue.area}
          {row.outlook.stated ? ` · host says ${row.outlook.buyers.toLocaleString("en-IN")} buyers` : " · no buyer estimate yet"}
        </p>
        <p className="text-sm text-[#696969]">
          Host receives {inr(row.outlook.hostReceives)} · you pay {inr(row.outlook.stallerPays)} including {inr(row.outlook.gateFee)} Gate fee
        </p>
      </div>
      <Link href={`/events/${row.event.slug}`} className="text-sm font-semibold text-[#E23744]">
        Apply
      </Link>
    </li>
  );
}
