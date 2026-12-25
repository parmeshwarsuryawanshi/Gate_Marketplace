"use client";

import { inr, whenLabel } from "@/lib/format";
import type { MarketEvent } from "@/lib/types";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { MapPinIcon, MusicNoteIcon } from "./icons";

export function getEventHeroImage(event: MarketEvent): string {
  const slug = event.slug.toLowerCase();
  const title = event.title.toLowerCase();

  if (slug.includes("night") || title.includes("night")) return "/media/flea-night-market.jpg";
  if (slug.includes("garba") || title.includes("garba") || slug.includes("navratri")) return "/media/flea-festival-lights.jpg";
  if (slug.includes("diwali") || title.includes("diwali")) return "/media/flea-brass-lanterns.jpg";
  if (slug.includes("christmas") || title.includes("carols")) return "/media/flea-decor-lanterns.jpg";
  if (event.shows.length > 0) return "/media/flea-lawn-dj.jpg";
  if (event.venue.kind === "mall") return "/media/flea-mall-courtyard.jpg";
  if (event.venue.kind === "corporate") return "/media/flea-corporate-mela.jpg";
  if (event.venue.kind === "lawn") return "/media/lawn.jpg";
  return "/media/flea-artisan-evening.jpg";
}

export function BmsHeroCarousel({
  events,
  onQuickView,
}: {
  events: MarketEvent[];
  onQuickView?: (event: MarketEvent) => void;
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Pick top 5 featured events
  const featured = events.slice(0, 5);

  useEffect(() => {
    if (featured.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % featured.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [featured.length, isPaused]);

  if (featured.length === 0) return null;

  const event = featured[currentIdx];
  const lowestPrice = Math.min(...event.stallTypes.map((s) => s.price));
  const heroImage = getEventHeroImage(event);

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-zinc-950 text-white shadow-xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Background Cinematic Slide */}
      <div className="relative h-[340px] sm:h-[400px] md:h-[440px] w-full overflow-hidden">
        <img
          key={event.id}
          src={heroImage}
          alt={event.title}
          className="h-full w-full object-cover transition duration-700 ease-out scale-100 filter brightness-[0.78]"
        />

        {/* Gradient Vignette Overlays (BookMyShow Cinema Style) */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />

        {/* Content Box */}
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 md:p-12 max-w-2xl">
          {/* Top Badges */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E23744] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              Featured Event
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white">
              <MapPinIcon className="w-3.5 h-3.5 text-white/90" />
              <span>{event.venue.area} • {event.venue.name}</span>
            </span>
            {event.shows.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 backdrop-blur-md px-3 py-1 text-xs font-semibold text-black">
                <MusicNoteIcon className="w-3.5 h-3.5" />
                <span>Live Shows & Music</span>
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow-md">
            {event.title}
          </h2>

          {/* Subtitle / Summary */}
          <p className="mt-2 line-clamp-2 text-sm sm:text-base text-zinc-300 font-medium">
            {event.summary}
          </p>

          {/* Date, Timing & Pricing Row */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-zinc-200">
            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-white/10">
              <svg className="w-4 h-4 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{whenLabel(event.date, event.start, event.end)}</span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-white/10">
              <span className="text-emerald-400 font-bold">Stall from {inr(lowestPrice)}</span>
              <span className="text-zinc-400">· Free Visitor Walk-in</span>
            </div>
          </div>

          {/* CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#E23744]/25 transition active:scale-95"
            >
              <span>Book Stall / Attend</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>

            {onQuickView && (
              <button
                type="button"
                onClick={() => onQuickView(event)}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md px-5 py-3 text-sm font-semibold text-white border border-white/20 transition active:scale-95 cursor-pointer"
              >
                <span>Quick View</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Carousel Navigation Arrows */}
        <button
          type="button"
          onClick={() => setCurrentIdx((prev) => (prev - 1 + featured.length) % featured.length)}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md flex items-center justify-center text-white border border-white/20 transition cursor-pointer"
          aria-label="Previous slide"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setCurrentIdx((prev) => (prev + 1) % featured.length)}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md flex items-center justify-center text-white border border-white/20 transition cursor-pointer"
          aria-label="Next slide"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Slide Indicators / Dots */}
        <div className="absolute bottom-4 right-6 sm:right-10 flex items-center gap-2">
          {featured.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`h-2 transition-all rounded-full cursor-pointer ${
                idx === currentIdx ? "w-8 bg-[#E23744]" : "w-2 bg-white/40 hover:bg-white/70"
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
