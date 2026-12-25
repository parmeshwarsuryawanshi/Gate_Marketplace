"use client";

import { inr, whenLabel } from "@/lib/format";
import { seatsLeft } from "@/lib/inventory";
import { hostEstimate } from "@/lib/revenue";
import type { MarketEvent } from "@/lib/types";
import { useMarket } from "../market-provider";
import { getEventHeroImage } from "./bms-hero-carousel";
import { ClockIcon, FlameIcon, MapPinIcon, MusicNoteIcon, StarIcon } from "./icons";
import Link from "next/link";
import React, { useEffect } from "react";

export function BmsQuickViewModal({
  event,
  onClose,
}: {
  event: MarketEvent | null;
  onClose: () => void;
}) {
  const { state } = useMarket();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (event) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [event, onClose]);

  if (!event) return null;

  const totalSeats = event.stallTypes.reduce((sum, s) => sum + seatsLeft(event, s, state), 0);
  const minPrice = Math.min(...event.stallTypes.map((s) => s.price));
  const estimate = hostEstimate(event, minPrice);
  const heroImage = getEventHeroImage(event);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl transition-all max-h-[90vh] flex flex-col">
        {/* Header Cover Banner */}
        <div className="relative h-56 sm:h-64 w-full shrink-0 overflow-hidden bg-zinc-900">
          <img
            src={heroImage}
            alt={event.title}
            className="h-full w-full object-cover brightness-[0.75]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition cursor-pointer border border-white/20"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Header Floating Info */}
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="rounded-full bg-[#E23744] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                {event.venue.kind.toUpperCase()}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/25 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <MapPinIcon className="w-3 h-3 text-white/90" />
                <span>{event.venue.area}</span>
              </span>
              {totalSeats > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <FlameIcon className="w-3 h-3 text-white" />
                  <span>{totalSeats} Stalls Available</span>
                </span>
              ) : (
                <span className="rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-black">
                  Waitlist Active
                </span>
              )}
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-sm">
              {event.title}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 font-medium mt-0.5">
              {whenLabel(event.date, event.start, event.end)}
            </p>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {/* Summary & Host Line */}
          <div>
            <p className="text-sm text-zinc-700 leading-relaxed">{event.summary}</p>
            <div className="mt-3 flex items-center gap-3 p-3 rounded-2xl bg-zinc-50 border border-zinc-200">
              <div className="w-10 h-10 rounded-full bg-[#E23744]/10 text-[#E23744] font-bold flex items-center justify-center shrink-0">
                {event.host.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-zinc-900 truncate">
                  Organized by {event.host.name}
                </p>
                <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                  <span>{event.host.eventsHosted} events hosted</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                    <StarIcon className="w-3 h-3 text-amber-500" />
                    <span>{event.host.rating} Host Rating</span>
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                Verified
              </span>
            </div>
          </div>

          {/* Location & Timings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl border border-zinc-200 bg-white">
              <div className="flex items-center gap-1.5 font-bold text-zinc-900 mb-1">
                <MapPinIcon className="w-3.5 h-3.5 text-[#E23744]" />
                <span>Venue Address</span>
              </div>
              <p className="text-zinc-600">{event.venue.address || `${event.venue.name}, ${event.venue.area}, Pune`}</p>
            </div>
            <div className="p-3.5 rounded-2xl border border-zinc-200 bg-white">
              <div className="flex items-center gap-1.5 font-bold text-zinc-900 mb-1">
                <ClockIcon className="w-3.5 h-3.5 text-zinc-600" />
                <span>Setup & Teardown</span>
              </div>
              <p className="text-zinc-600">Setup: {event.setup} · Teardown: {event.teardown}</p>
            </div>
          </div>

          {/* Stalls & Pricing Grid */}
          <div>
            <h4 className="text-xs font-bold tracking-wider text-zinc-500 uppercase mb-2.5">
              Available Stall Types & Pricing
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {event.stallTypes.map((stall) => {
                const openCount = seatsLeft(event, stall, state);
                return (
                  <div
                    key={stall.id}
                    className="p-3 rounded-2xl border border-zinc-200 bg-zinc-50 hover:bg-white hover:border-[#E23744]/40 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900">{stall.name}</span>
                      <span className="text-[10px] font-semibold text-zinc-500">{stall.size}</span>
                    </div>
                    <p className="text-base font-extrabold text-[#E23744] mt-1">{inr(stall.price)}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {openCount > 0 ? `${openCount} of ${stall.quantity} stalls open` : "Sold out"}
                    </p>
                    <div className="mt-2 pt-2 border-t border-zinc-200/60 flex flex-wrap gap-1">
                      {stall.includes.slice(0, 2).map((inc, i) => (
                        <span key={i} className="text-[10px] bg-white text-zinc-600 px-1.5 py-0.5 rounded border border-zinc-200">
                          {inc}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Shows & Performances if any */}
          {event.shows.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
              <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-1.5">
                <MusicNoteIcon className="w-4 h-4 text-amber-700" />
                <span>Live Shows & Stage Lineup</span>
              </h4>
              <div className="space-y-1 text-xs text-amber-800">
                {event.shows.map((show) => (
                  <p key={show.id}>
                    • <strong className="font-semibold">{show.role}:</strong> {show.partner || "Open slot"} — {show.note}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Seller Revenue Insights */}
          {state.role === "seller" && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold tracking-wide text-slate-800">
                  Seller Economics &amp; Footfall
                </span>
                <span className="text-[11px] text-emerald-700 font-bold">
                  Gate Fee: {inr(estimate.gateFee)}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Footfall: {event.footfall}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {estimate.stated
                  ? `Host estimate: ${estimate.buyers} expected buyers. (Not a sales guarantee)`
                  : "Host has not provided specific buyer estimates."}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between shrink-0">
          <div>
            <span className="text-xs text-zinc-500 block">Stall Booking / Visitor Pass</span>
            <span className="text-lg font-black text-zinc-950">
              {inr(minPrice)} <span className="text-xs font-medium text-zinc-500">onwards</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-200 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-[#E23744]/20 transition active:scale-95"
            >
              <span>Book Stall / View Event</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
