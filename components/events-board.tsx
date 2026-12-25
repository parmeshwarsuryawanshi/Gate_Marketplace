"use client";

import { EventCard } from "@/components/event-card";
import { BmsHeroCarousel } from "@/components/events/bms-hero-carousel";
import { BmsQuickViewModal } from "@/components/events/bms-quick-view-modal";
import { WeekendVibeMatcher } from "@/components/events/weekend-vibe-matcher";
import {
  BriefcaseIcon,
  CalendarIcon,
  FlameIcon,
  GridIcon,
  HomeModernIcon,
  LeafIcon,
  MapPinIcon,
  MusicNoteIcon,
  ShoppingBagIcon,
  SparklesIcon,
  StoreIcon,
  TicketIcon,
} from "@/components/events/icons";
import { HostRevenue } from "@/components/host-revenue";
import { useMarket } from "@/components/market-provider";
import { addCalendarDays, kolkataToday, nextWeekday } from "@/lib/dates";
import { acceptsCategory, seatsLeft } from "@/lib/inventory";
import { CATEGORIES, type Category, type MarketEvent, type VenueKind } from "@/lib/types";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useMemo, useRef, useState } from "react";

const BMS_CATEGORIES = [
  { id: "all", label: "All Events", icon: GridIcon },
  { id: "weekly_flea", label: "Weekly Fleas", icon: ShoppingBagIcon },
  { id: "expo", label: "B2B Expos", icon: BriefcaseIcon },
  { id: "holi", label: "Holi & Colors", icon: FlameIcon },
  { id: "dandiya", label: "Dandiya & Garba", icon: SparklesIcon },
  { id: "diwali", label: "Diwali Melas", icon: SparklesIcon },
  { id: "weekend", label: "This Weekend", icon: CalendarIcon },
  { id: "show", label: "Live Shows & Music", icon: MusicNoteIcon },
  { id: "mall", label: "Mall Melas", icon: ShoppingBagIcon },
  { id: "society", label: "Society Bazaars", icon: HomeModernIcon },
  { id: "corporate", label: "Corporate Expos", icon: BriefcaseIcon },
  { id: "lawn", label: "Open-Air Lawns", icon: LeafIcon },
] as const;

type BmsCategory = (typeof BMS_CATEGORIES)[number]["id"];

type SortOption = "featured" | "date_asc" | "price_asc" | "price_desc" | "stalls_left";

type PriceFilter = "all" | "under_2000" | "2000_3500" | "above_3500";

function weekendDates() {
  const saturday = nextWeekday(6, 0);
  const sunday = nextWeekday(0, 0);
  return saturday <= sunday ? [saturday, sunday] : [sunday];
}

function hrefFor(params: {
  view?: string;
  q?: string;
  cat?: string;
  area?: string;
  date?: string;
  sort?: string;
  price?: string;
}) {
  const search = new URLSearchParams();
  if (params.view && params.view !== "all") search.set("view", params.view);
  if (params.q) search.set("q", params.q);
  if (params.cat) search.set("cat", params.cat);
  if (params.area) search.set("area", params.area);
  if (params.date && params.date !== "all") search.set("date", params.date);
  if (params.sort && params.sort !== "featured") search.set("sort", params.sort);
  if (params.price && params.price !== "all") search.set("price", params.price);

  const query = search.toString();
  return query ? `/events?${query}` : "/events";
}

// Horizontal Event Shelf / Reel Component (BookMyShow "The Best of Live Events" / "Trending")
function EventShelf({
  title,
  subtitle,
  icon,
  badge,
  events,
  onQuickView,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: string;
  events: MarketEvent[];
  onQuickView?: (event: MarketEvent) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const offset = direction === "left" ? -340 : 340;
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  if (events.length === 0) return null;

  return (
    <section className="my-8">
      {/* Shelf Header */}
      <div className="flex items-end justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            {icon && <span className="inline-flex items-center justify-center">{icon}</span>}
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-900">
              {title}
            </h2>
            {badge && (
              <span className="rounded-full bg-[#E23744]/10 text-[#E23744] px-2.5 py-0.5 text-xs font-bold">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
        </div>

        {/* Scroll Arrows */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scroll("left")}
            className="w-8 h-8 rounded-full border border-zinc-200 bg-white hover:bg-zinc-100 flex items-center justify-center text-zinc-600 transition cursor-pointer shadow-2xs"
            aria-label="Scroll left"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            className="w-8 h-8 rounded-full border border-zinc-200 bg-white hover:bg-zinc-100 flex items-center justify-center text-zinc-600 transition cursor-pointer shadow-2xs"
            aria-label="Scroll right"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Horizontal Scroll Track */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-3 pt-1 scroll-smooth snap-x snap-mandatory scrollbar-none"
        style={{ scrollbarWidth: "none" }}
      >
        {events.map((event) => (
          <div key={event.id} className="w-[260px] sm:w-[280px] shrink-0 snap-start">
            <EventCard event={event} onQuickView={onQuickView} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function EventsBoard() {
  const router = useRouter();
  const params = useSearchParams();

  // URL Query States
  const requestedView = params.get("view");
  const view: BmsCategory = BMS_CATEGORIES.some((c) => c.id === requestedView)
    ? (requestedView as BmsCategory)
    : "all";

  const q = (params.get("q") ?? "").trim();
  const area = (params.get("area") ?? "").trim();
  const dateFilter = params.get("date") ?? "all";
  const sort = (params.get("sort") ?? "featured") as SortOption;
  const priceFilter = (params.get("price") ?? "all") as PriceFilter;

  const requestedCat = params.get("cat");
  const cat: Category | null = CATEGORIES.some((c) => c === requestedCat)
    ? (requestedCat as Category)
    : null;

  // Local Search Input state for smooth typing
  const [searchInput, setSearchInput] = useState(q);
  const [quickViewEvent, setQuickViewEvent] = useState<MarketEvent | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const { events, state } = useMarket();
  const allLiveEvents = useMemo(() => {
    const dedup = new Map<string, MarketEvent>();
    for (const ev of [...events, ...(state.customEvents || [])]) {
      if (!dedup.has(ev.id)) dedup.set(ev.id, ev);
    }
    return Array.from(dedup.values());
  }, [events, state.customEvents]);

  // Dates computation
  const today = kolkataToday();
  const tomorrow = addCalendarDays(today, 1);
  const weekend = weekendDates();

  const areas = useMemo(
    () => [...new Set(allLiveEvents.map((event) => event.venue.area))].sort(),
    [allLiveEvents]
  );

  // Filtered Events
  const filteredEvents = useMemo(() => {
    const needle = q.toLowerCase();

    return allLiveEvents.filter((event) => {
      // 1. BMS Category / Occasion / Format Filter
      if (view === "weekend" && !weekend.includes(event.date)) return false;
      if (view === "show" && event.shows.length === 0 && event.theme !== "concert") return false;
      if (view === "weekly_flea" && event.theme !== "weekly" && !event.recurrence?.cadence?.includes("weekly")) return false;
      if (view === "expo" && event.theme !== "expo" && event.theme !== "corporate" && !event.title.toLowerCase().includes("expo")) return false;
      if (view === "holi" && event.theme !== "holi" && !event.title.toLowerCase().includes("holi")) return false;
      if (view === "dandiya" && event.theme !== "dandiya" && !event.title.toLowerCase().includes("dandiya") && !event.title.toLowerCase().includes("garba")) return false;
      if (view === "diwali" && event.theme !== "diwali" && !event.title.toLowerCase().includes("diwali")) return false;
      if (
        (view === "mall" || view === "society" || view === "corporate" || view === "lawn") &&
        event.venue.kind !== (view as VenueKind)
      ) {
        return false;
      }

      // 2. Area Filter
      if (area && event.venue.area.toLowerCase() !== area.toLowerCase()) return false;

      // 3. Date Filter (today, tomorrow, weekend)
      if (dateFilter === "today" && event.date !== today) return false;
      if (dateFilter === "tomorrow" && event.date !== tomorrow) return false;
      if (dateFilter === "weekend" && !weekend.includes(event.date)) return false;
      if (dateFilter === "upcoming" && event.date < today) return false;

      // 4. Stall Price Filter
      if (priceFilter !== "all") {
        const lowestStall = Math.min(...event.stallTypes.map((s) => s.price));
        if (priceFilter === "under_2000" && lowestStall >= 2000) return false;
        if (priceFilter === "2000_3500" && (lowestStall < 2000 || lowestStall > 3500)) return false;
        if (priceFilter === "above_3500" && lowestStall <= 3500) return false;
      }

      // 5. Category (for seller)
      if (cat && state.role === "seller" && !acceptsCategory(event, cat, state)) return false;

      // 6. Text Search (title, summary, venue, area, host)
      if (needle) {
        const haystack = [
          event.title,
          event.summary,
          event.venue.name,
          event.venue.area,
          event.host.name,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }

      return true;
    });
  }, [allLiveEvents, view, area, dateFilter, priceFilter, cat, state, q, today, tomorrow, weekend]);

  // Sorted Events
  const sortedEvents = useMemo(() => {
    const list = [...filteredEvents];

    if (sort === "date_asc") {
      list.sort((a, b) => a.date.localeCompare(b.date));
    } else if (sort === "price_asc") {
      list.sort((a, b) => {
        const minA = Math.min(...a.stallTypes.map((s) => s.price));
        const minB = Math.min(...b.stallTypes.map((s) => s.price));
        return minA - minB;
      });
    } else if (sort === "price_desc") {
      list.sort((a, b) => {
        const minA = Math.min(...a.stallTypes.map((s) => s.price));
        const minB = Math.min(...b.stallTypes.map((s) => s.price));
        return minB - minA;
      });
    } else if (sort === "stalls_left") {
      list.sort((a, b) => {
        const leftA = a.stallTypes.reduce((sum, s) => sum + seatsLeft(a, s, state), 0);
        const leftB = b.stallTypes.reduce((sum, s) => sum + seatsLeft(b, s, state), 0);
        return leftB - leftA;
      });
    }

    return list;
  }, [filteredEvents, sort, state]);

  // Curated Sub-Lists for BMS Horizontal Rails
  const trendingEvents = useMemo(
    () => events.filter((e) => e.shows.length > 0 || e.stallTypes.length >= 3).slice(0, 6),
    [events]
  );
  const weekendEvents = useMemo(
    () => events.filter((e) => weekend.includes(e.date)),
    [events, weekend]
  );
  const liveShowEvents = useMemo(
    () => events.filter((e) => e.shows.length > 0),
    [events]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      hrefFor({ view, q: searchInput, cat: cat ?? "", area, date: dateFilter, sort, price: priceFilter })
    );
  };

  const handleClearFilters = () => {
    setSearchInput("");
    router.push("/events");
  };

  const hasActiveFilters = Boolean(
    view !== "all" || q || area || dateFilter !== "all" || priceFilter !== "all" || cat
  );

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-zinc-900 pb-20">
      {/* 1. TOP BOOKMYSHOW BRAND STRIP & CITY HEADER */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Brand & City Dropdown */}
          <div className="flex items-center gap-4">
            <Link href="/events" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-[#E23744] flex items-center justify-center text-white font-extrabold text-sm shadow-md group-hover:scale-105 transition">
                G
              </div>
              <span className="font-extrabold text-xl tracking-tight text-zinc-950 font-display">
                GATE <span className="text-[#E23744] font-normal">Events</span>
              </span>
            </Link>

            {/* City Selector (BookMyShow Style with standard SVG icon) */}
            <div className="flex items-center gap-1.5 pl-3 border-l border-zinc-200 text-xs font-bold text-zinc-700 bg-zinc-50 px-2.5 py-1.5 rounded-full">
              <MapPinIcon className="w-3.5 h-3.5 text-[#E23744]" />
              <span>Pune</span>
              <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Search Bar (BookMyShow Live Search) */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 max-w-lg relative flex items-center"
          >
            <svg
              className="absolute left-3.5 w-4 h-4 text-zinc-400 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search for Flea Markets, Bazaars, Live Music, Malls, Society Melas..."
              className="w-full pl-10 pr-20 py-2 text-xs sm:text-sm rounded-full border border-zinc-200 bg-zinc-50/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E23744]/25 focus:border-[#E23744] transition"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  router.push(
                    hrefFor({ view, q: "", cat: cat ?? "", area, date: dateFilter, sort, price: priceFilter })
                  );
                }}
                className="absolute right-14 text-zinc-400 hover:text-zinc-600 text-xs font-bold px-1"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1 px-3 py-1 bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold rounded-full transition shadow-xs cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Shopper vs Seller Mode Badge with standard SVG icon */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 rounded-full text-zinc-600 text-[11px] font-bold">
            {state.role === "seller" ? (
              <>
                <StoreIcon className="w-3.5 h-3.5 text-zinc-700" />
                <span>Merchant View</span>
              </>
            ) : (
              <>
                <TicketIcon className="w-3.5 h-3.5 text-zinc-700" />
                <span>Shopper View</span>
              </>
            )}
          </div>
        </div>

        {/* BMS Genre & Category Navigation Bar with standard SVG icons */}
        <div className="border-t border-zinc-100 bg-zinc-50/70 overflow-x-auto scrollbar-none">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center gap-1.5 py-2">
            {BMS_CATEGORIES.map((c) => {
              const isActive = view === c.id;
              const IconComp = c.icon;
              return (
                <Link
                  key={c.id}
                  href={hrefFor({
                    view: c.id,
                    q,
                    cat: cat ?? "",
                    area,
                    date: dateFilter,
                    sort,
                    price: priceFilter,
                  })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? "bg-[#E23744] text-white shadow-xs"
                      : "bg-white text-zinc-700 hover:bg-zinc-200/70 border border-zinc-200/80"
                  }`}
                >
                  <IconComp className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-zinc-600"}`} />
                  <span>{c.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTAINER */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-6">
        {/* HERO SPOTLIGHT CAROUSEL (BookMyShow Headliner Banner) */}
        {!q && view === "all" && !area && dateFilter === "all" && (
          <div className="mb-8">
            <BmsHeroCarousel events={events} onQuickView={setQuickViewEvent} />
          </div>
        )}

        {/* AI WEEKEND VIBE MATCHER & INTERACTIVE REELS */}
        <WeekendVibeMatcher events={events} />

        {/* CURATED BOOKMYSHOW REELS (Visible when no specific query/filter is active) */}
        {!q && view === "all" && !area && dateFilter === "all" && (
          <>
            <EventShelf
              title="Trending Flea Markets in Pune"
              subtitle="Top-rated weekend melas with handcrafted goods, live food, and music."
              icon={<FlameIcon className="w-5 h-5 text-orange-500" />}
              badge="Fast Filling"
              events={trendingEvents}
              onQuickView={setQuickViewEvent}
            />

            <EventShelf
              title="This Weekend's Special Bazaars"
              subtitle="Happening this Saturday & Sunday across Amanora, Nyati and Kharadi."
              icon={<SparklesIcon className="w-5 h-5 text-[#E23744]" />}
              badge="Sat & Sun"
              events={weekendEvents}
              onQuickView={setQuickViewEvent}
            />

            {liveShowEvents.length > 0 && (
              <EventShelf
                title="Markets with Live Shows & Music"
                subtitle="Live acoustic bands, garba troupes, DJ atriums and cultural evenings."
                icon={<MusicNoteIcon className="w-5 h-5 text-purple-600" />}
                badge="Entertainment"
                events={liveShowEvents}
                onQuickView={setQuickViewEvent}
              />
            )}
          </>
        )}

        {/* 3. BROWSE ALL EVENTS SECTION WITH SIDEBAR FILTERS */}
        <div className="mt-8 pt-4 border-t border-zinc-200">
          {/* Section Subheader & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-black text-zinc-950 tracking-tight">
                {view === "all" ? "Explore Events in Pune" : BMS_CATEGORIES.find((c) => c.id === view)?.label}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
                {filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"} found
                {area ? ` in ${area}` : ""}
                {q ? ` matching "${q}"` : ""}
              </p>
            </div>

            {/* Quick Sort & Mobile Filter Toggle */}
            <div className="flex items-center gap-2.5">
              {/* Mobile Filter Button */}
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 bg-white border border-zinc-200 rounded-xl text-zinc-800 shadow-2xs"
              >
                <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>Filters {hasActiveFilters && "•"}</span>
              </button>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-600 bg-white border border-zinc-200 px-3 py-1.5 rounded-xl">
                <span>Sort by:</span>
                <select
                  value={sort}
                  onChange={(e) =>
                    router.push(
                      hrefFor({
                        view,
                        q,
                        cat: cat ?? "",
                        area,
                        date: dateFilter,
                        sort: e.target.value,
                        price: priceFilter,
                      })
                    )
                  }
                  className="font-bold text-zinc-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="featured">Featured (Default)</option>
                  <option value="date_asc">Date (Earliest First)</option>
                  <option value="price_asc">Stall Fee (Low to High)</option>
                  <option value="price_desc">Stall Fee (High to Low)</option>
                  <option value="stalls_left">Most Stalls Open</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Filter Pills Bar */}
          {hasActiveFilters && (
            <div className="mb-6 flex flex-wrap items-center gap-2 p-3 bg-zinc-50 rounded-2xl border border-zinc-200 text-xs">
              <span className="font-bold text-zinc-600">Active Filters:</span>

              {view !== "all" && (
                <span className="inline-flex items-center gap-1 bg-white text-zinc-800 px-2.5 py-1 rounded-full border border-zinc-200 font-medium">
                  Category: {BMS_CATEGORIES.find((c) => c.id === view)?.label}
                  <Link
                    href={hrefFor({ view: "all", q, cat: cat ?? "", area, date: dateFilter, sort, price: priceFilter })}
                    className="hover:text-red-600 font-bold ml-1"
                  >
                    ×
                  </Link>
                </span>
              )}

              {area && (
                <span className="inline-flex items-center gap-1 bg-white text-zinc-800 px-2.5 py-1 rounded-full border border-zinc-200 font-medium">
                  Area: {area}
                  <Link
                    href={hrefFor({ view, q, cat: cat ?? "", area: "", date: dateFilter, sort, price: priceFilter })}
                    className="hover:text-red-600 font-bold ml-1"
                  >
                    ×
                  </Link>
                </span>
              )}

              {dateFilter !== "all" && (
                <span className="inline-flex items-center gap-1 bg-white text-zinc-800 px-2.5 py-1 rounded-full border border-zinc-200 font-medium">
                  Date: {dateFilter.toUpperCase()}
                  <Link
                    href={hrefFor({ view, q, cat: cat ?? "", area, date: "all", sort, price: priceFilter })}
                    className="hover:text-red-600 font-bold ml-1"
                  >
                    ×
                  </Link>
                </span>
              )}

              {priceFilter !== "all" && (
                <span className="inline-flex items-center gap-1 bg-white text-zinc-800 px-2.5 py-1 rounded-full border border-zinc-200 font-medium">
                  Budget: {priceFilter.replace(/_/g, " ")}
                  <Link
                    href={hrefFor({ view, q, cat: cat ?? "", area, date: dateFilter, sort, price: "all" })}
                    className="hover:text-red-600 font-bold ml-1"
                  >
                    ×
                  </Link>
                </span>
              )}

              {q && (
                <span className="inline-flex items-center gap-1 bg-white text-zinc-800 px-2.5 py-1 rounded-full border border-zinc-200 font-medium">
                  Search: "{q}"
                  <Link
                    href={hrefFor({ view, q: "", cat: cat ?? "", area, date: dateFilter, sort, price: priceFilter })}
                    className="hover:text-red-600 font-bold ml-1"
                  >
                    ×
                  </Link>
                </span>
              )}

              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-bold text-[#E23744] hover:underline ml-auto cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          )}

          {/* TWO-COLUMN LAYOUT: FILTER SIDEBAR (260px) + MAIN GRID */}
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* LEFT FILTER SIDEBAR */}
            <aside
              className={`w-full lg:w-64 shrink-0 space-y-6 ${
                isFilterDrawerOpen ? "block" : "hidden lg:block"
              }`}
            >
              {/* Filter 1: Date Filter (BookMyShow Quick Date Strip) */}
              <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-2xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                  Date
                </span>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {[
                    { id: "all", label: "All Dates" },
                    { id: "today", label: "Today" },
                    { id: "tomorrow", label: "Tomorrow" },
                    { id: "weekend", label: "This Weekend" },
                  ].map((d) => (
                    <Link
                      key={d.id}
                      href={hrefFor({
                        view,
                        q,
                        cat: cat ?? "",
                        area,
                        date: d.id,
                        sort,
                        price: priceFilter,
                      })}
                      className={`px-3 py-1.5 rounded-xl font-bold transition ${
                        dateFilter === d.id
                          ? "bg-[#E23744] text-white"
                          : "bg-zinc-50 text-zinc-700 hover:bg-zinc-100 border border-zinc-200"
                      }`}
                    >
                      {d.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Filter 2: Area / Neighborhood */}
              <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Neighborhood
                  </span>
                  {area && (
                    <Link
                      href={hrefFor({ view, q, cat: cat ?? "", area: "", date: dateFilter, sort, price: priceFilter })}
                      className="text-[11px] font-bold text-[#E23744]"
                    >
                      Reset
                    </Link>
                  )}
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1 text-xs">
                  <Link
                    href={hrefFor({ view, q, cat: cat ?? "", area: "", date: dateFilter, sort, price: priceFilter })}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition ${
                      !area ? "font-bold text-[#E23744] bg-red-50" : "text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    <span>All Pune Areas</span>
                    <span className="text-zinc-400">({events.length})</span>
                  </Link>

                  {areas.map((a) => {
                    const count = events.filter((e) => e.venue.area === a).length;
                    return (
                      <Link
                        key={a}
                        href={hrefFor({ view, q, cat: cat ?? "", area: a, date: dateFilter, sort, price: priceFilter })}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition ${
                          area === a ? "font-bold text-[#E23744] bg-red-50" : "text-zinc-600 hover:bg-zinc-50"
                        }`}
                      >
                        <span>{a}</span>
                        <span className="text-zinc-400">({count})</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Filter 3: Stall Budget Filter */}
              <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-2xs space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                  Stall Fee Budget
                </span>
                <div className="space-y-1 text-xs">
                  {[
                    { id: "all", label: "All Prices" },
                    { id: "under_2000", label: "Under ₹2,000" },
                    { id: "2000_3500", label: "₹2,000 to ₹3,500" },
                    { id: "above_3500", label: "Above ₹3,500" },
                  ].map((p) => (
                    <Link
                      key={p.id}
                      href={hrefFor({
                        view,
                        q,
                        cat: cat ?? "",
                        area,
                        date: dateFilter,
                        sort,
                        price: p.id,
                      })}
                      className={`block px-2.5 py-1.5 rounded-lg transition ${
                        priceFilter === p.id
                          ? "font-bold text-[#E23744] bg-red-50"
                          : "text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      {p.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Host Revenue P&L card for Sellers */}
              {state.role === "seller" && view === "all" && !q && !area && (
                <div className="pt-2">
                  <HostRevenue events={events} />
                </div>
              )}
            </aside>

            {/* MAIN EVENTS GRID (BookMyShow Movie/Event Posters) */}
            <div className="flex-1 min-w-0">
              {sortedEvents.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {sortedEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onQuickView={setQuickViewEvent}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center bg-white rounded-3xl border border-zinc-200">
                  <div className="w-16 h-16 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-4 text-zinc-400">
                    <CalendarIcon className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-zinc-900">No events found</h3>
                  <p className="text-xs sm:text-sm text-zinc-500 mt-1 max-w-sm mx-auto">
                    We couldn't find any events matching your selected filters. Try broadening your criteria or reset filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-5 px-5 py-2.5 bg-[#E23744] text-white text-xs font-bold rounded-xl shadow-sm hover:bg-[#CB202D] transition cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* QUICK VIEW MODAL (Interactive Event Detail Drawer) */}
      <BmsQuickViewModal
        event={quickViewEvent}
        onClose={() => setQuickViewEvent(null)}
      />
    </div>
  );
}
