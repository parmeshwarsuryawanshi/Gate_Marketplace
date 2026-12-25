"use client";

import { inr, whenLabel } from "@/lib/format";
import { seatsLeft } from "@/lib/inventory";
import { hostEstimate } from "@/lib/revenue";
import type { MarketEvent } from "@/lib/types";
import Link from "next/link";
import React, { useState } from "react";
import { getEventHeroImage } from "./events/bms-hero-carousel";
import { EyeIcon, MapPinIcon, StarIcon } from "./events/icons";
import { useMarket } from "./market-provider";

export function EventCard({
  event,
  onQuickView,
}: {
  event: MarketEvent;
  onQuickView?: (event: MarketEvent) => void;
}) {
  const { state } = useMarket();
  const [isBookmarked, setIsBookmarked] = useState(false);

  const left = event.stallTypes.reduce((sum, stall) => sum + seatsLeft(event, stall, state), 0);
  const from = Math.min(...event.stallTypes.map((stall) => stall.price));
  const estimate = hostEstimate(event, from);
  const posterImage = getEventHeroImage(event);

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsBookmarked(!isBookmarked);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onQuickView) onQuickView(event);
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl bg-white border border-zinc-200 shadow-xs hover:shadow-xl hover:border-zinc-300 transition duration-300">
      {/* 1. BMS Movie / Event Poster Image Aspect Ratio */}
      <Link href={`/events/${event.slug}`} className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-900 block">
        <img
          src={posterImage}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Gradient Vignette Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30 pointer-events-none" />

        {/* Top Badges Row */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
          <div className="flex flex-wrap items-center gap-1.5">
            {event.shows.length > 0 ? (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black shadow-xs">
                Live Show
              </span>
            ) : (
              <span className="rounded-full bg-black/60 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white border border-white/20">
                {event.venue.kind}
              </span>
            )}
            {left <= 3 && left > 0 && (
              <span className="rounded-full bg-[#E23744] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs animate-pulse">
                Filling Fast
              </span>
            )}
          </div>

          {/* Bookmark / Wishlist Heart Icon */}
          <button
            type="button"
            onClick={handleBookmark}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition cursor-pointer ${
              isBookmarked
                ? "bg-[#E23744] text-white shadow-md"
                : "bg-black/40 text-white/90 hover:bg-black/70 hover:text-white"
            }`}
            title={isBookmarked ? "Saved to Interested" : "Mark Interested"}
          >
            <svg
              className="w-4 h-4"
              fill={isBookmarked ? "currentColor" : "none"}
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </button>
        </div>

        {/* Quick View Button on Hover */}
        {onQuickView && (
          <button
            type="button"
            onClick={handleQuickView}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-white/95 hover:bg-white text-zinc-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm cursor-pointer z-10 scale-95 group-hover:scale-100 inline-flex items-center gap-1.5"
          >
            <EyeIcon className="w-3.5 h-3.5 text-zinc-700" />
            <span>Quick View</span>
          </button>
        )}

        {/* Bottom Poster Info (Date & Rating) */}
        <div className="absolute bottom-2.5 inset-x-3 text-white pointer-events-none">
          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-300 mb-0.5">
            <span className="inline-flex items-center gap-1">
              <StarIcon className="w-3 h-3 text-amber-400" />
              <span>{event.host.rating} ({event.host.eventsHosted * 18}+)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-white/90 font-medium">
              <MapPinIcon className="w-3 h-3 text-white/80" />
              <span>{event.venue.area}</span>
            </span>
          </div>
          <p className="text-xs font-bold text-white tracking-wide truncate">
            {whenLabel(event.date, event.start, event.end).split("·")[0]}
          </p>
        </div>
      </Link>

      {/* 2. Card Content & Booking Info */}
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          {/* Title */}
          <Link href={`/events/${event.slug}`} className="block">
            <h2 className="font-bold text-base text-zinc-900 group-hover:text-[#E23744] transition-colors line-clamp-1">
              {event.title}
            </h2>
          </Link>

          {/* Venue & Host */}
          <p className="text-xs text-zinc-500 mt-0.5 truncate">
            {event.venue.name} · {event.host.name}
          </p>

          {/* Genre / Tagline */}
          <p className="text-[11px] text-zinc-400 mt-1 line-clamp-1">
            {event.summary}
          </p>
        </div>

        {/* Bottom Pricing & CTA Row */}
        <div className="mt-3.5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] text-zinc-400 block font-medium">
              {state.role === "seller" ? "Stall Fee" : "Walk-in Entry"}
            </span>
            <span className="text-sm font-extrabold text-zinc-900">
              {state.role === "seller" ? inr(from) : "FREE"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {left > 0 ? (
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {left} open
              </span>
            ) : (
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                Waitlist
              </span>
            )}

            <Link
              href={`/events/${event.slug}`}
              className="text-xs font-bold bg-[#E23744] hover:bg-[#CB202D] text-white px-3 py-1.5 rounded-xl shadow-xs transition active:scale-95"
            >
              Book
            </Link>
          </div>
        </div>

        {/* Seller Specific Extra Data */}
        {state.role === "seller" && (
          <div className="mt-2 text-[10px] text-zinc-500 bg-zinc-50 px-2 py-1 rounded-lg border border-zinc-200/60 flex items-center justify-between">
            <span>Gate fee {inr(estimate.gateFee)}</span>
            <span>{estimate.stated ? `~${estimate.buyers} buyers` : "Footfall open"}</span>
          </div>
        )}
      </div>
    </div>
  );
}
