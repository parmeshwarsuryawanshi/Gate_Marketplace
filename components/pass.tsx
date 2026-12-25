import { formatTime, longDate } from "@/lib/format";
import type { Booking } from "@/lib/types";

export function Pass({ booking }: { booking: Booking }) {
  const cells = Array.from({ length: 25 }, (_, index) => {
    const code = booking.id.charCodeAt(index % booking.id.length) + index;
    return code % 3 !== 0;
  });

  return (
    <div className="overflow-hidden rounded-2xl bg-ink text-paper">
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 text-[11px] tracking-[0.16em] uppercase">
        <span>Gate pass</span>
        <span>{booking.stallNumber ?? "Number on confirm"}</span>
      </div>
      <div className="grid gap-4 px-4 py-4 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="font-display text-2xl leading-none">{booking.businessName}</p>
          <p className="mt-2 text-sm text-white/75">
            {booking.eventTitle} · {booking.venueName}, {booking.area}
          </p>
          <p className="mt-3 text-sm">{longDate(booking.eventDate)}</p>
          <p className="text-sm text-white/75">
            Setup {booking.setup} · open {formatTime(booking.eventStart)} to {formatTime(booking.eventEnd)} · out by{" "}
            {booking.teardown}
          </p>
          <p className="mt-3 text-sm leading-5 text-white/80">{booking.entryNote}</p>
        </div>
        <div className="grid h-24 w-24 grid-cols-5 gap-1 self-center" aria-hidden="true">
          {cells.map((on, index) => (
            <span key={index} className={on ? "bg-marigold" : "bg-white/15"} />
          ))}
        </div>
      </div>
      <p className="border-t border-white/15 px-4 py-2 font-mono text-xs tracking-[0.18em]">{booking.id}</p>
    </div>
  );
}
