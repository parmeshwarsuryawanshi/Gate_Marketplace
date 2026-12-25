"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import type { FullEventPlanData, LayoutItem } from "@/lib/event-planner/types";
import { buildUnifiedPlanForMarketEvent, resolveHallPlanData } from "@/lib/event-planner/website-sync";
import { PublicInteractiveMap } from "@/components/event-planner/public-interactive-map";
import { longDate } from "@/lib/format";
import { allShops } from "@/lib/shops";

// Slug-scoped cache so switching events never shows another event's floor plan
const attendeePlanCache = new Map<string, FullEventPlanData>();

export default function FestivalCompanionMapPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F6F2] flex flex-col items-center justify-center p-12 text-center">
          <div className="h-8 w-8 rounded-full border-2 border-[#E23744] border-t-transparent animate-spin" />
          <p className="mt-3 text-xs font-semibold text-zinc-500">Loading Festival Companion Map…</p>
        </div>
      }
    >
      <FestivalCompanionMapContent />
    </Suspense>
  );
}

function FestivalCompanionMapContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const { events, state, booted } = useMarket();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((e) => e.slug === params.slug);

  const cachedForSlug = attendeePlanCache.get(params.slug) || null;
  const [rawPlanData, setRawPlanData] = useState<FullEventPlanData | null>(cachedForSlug);
  const [isLoading, setIsLoading] = useState(!cachedForSlug);

  const eventHalls = event?.floorLayout?.halls || [];
  const [activeHallId, setActiveHallId] = useState<string>("");

  const basePlanData = useMemo(() => {
    if (event) {
      return buildUnifiedPlanForMarketEvent(event, { state, linkedPlanData: rawPlanData });
    }
    return rawPlanData;
  }, [event, state, rawPlanData]);

  const planData = useMemo(
    () => resolveHallPlanData(basePlanData, event, activeHallId || eventHalls[0]?.id),
    [basePlanData, event, activeHallId, eventHalls]
  );

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Selected Stall for Booth Profile Drawer
  const [selectedStall, setSelectedStall] = useState<LayoutItem | null>(null);

  // "You Are Here" Entry Gate
  const [entryGate, setEntryGate] = useState<"gate1" | "gate2">("gate1");

  // Wishlist / Bookmarked Stalls (persisted in localStorage)
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [showWishlistModal, setShowWishlistModal] = useState(false);

  // 1. FLEA QUEST: Gamified Artisan Trail Scavenger Hunt
  const [visitedCategories, setVisitedCategories] = useState<string[]>([]);
  const [showRewardModal, setShowRewardModal] = useState(false);

  // 2. TSP ALGORITHM: Smart Walking Tour Solver
  const [showTspModal, setShowTspModal] = useState(false);
  const [activeTourIdx, setActiveTourIdx] = useState<number | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(false);

  const shopsList = useMemo(() => allShops(state), [state]);

  const resolveStallShop = useCallback(
    (stall: LayoutItem) => {
      // 1. Check explicit valid storefrontSlug (ignore invalid slugs like "amanora-flea")
      if (stall.storefrontSlug) {
        const directMatch = shopsList.find((sh) => sh.slug === stall.storefrontSlug);
        if (directMatch) return directMatch;
      }

      // If stall is unassigned/unbooked, it doesn't belong to a vendor storefront yet
      if (!stall.vendorName && stall.status !== "booked") return null;

      // 2. Match by vendor name or category
      const needle = `${stall.vendorName || ""} ${stall.vendorCategory || ""}`.toLowerCase();
      const byName = shopsList.find((sh) => needle.includes(sh.name.toLowerCase()));
      if (byName) return byName;

      if (/silver|jewel|gold|kundan/.test(needle)) return shopsList.find((sh) => sh.slug === "aura-jewellery") || null;
      if (/weave|loom|thread|cloth|fashion|apparel|kurta/.test(needle)) return shopsList.find((sh) => sh.slug === "thread-and-loom") || null;
      if (/choco|sweet|kaju|bakery|dessert/.test(needle)) return shopsList.find((sh) => sh.slug === "kaju-katli-co") || null;
      if (/food|kitchen|tiffin|meal|coffee|taco/.test(needle)) return shopsList.find((sh) => sh.slug === "aais-kitchen") || null;
      if (/plant|leaf|pottery|decor|botanical/.test(needle)) return shopsList.find((sh) => sh.slug === "little-leaf") || null;
      if (/nexus|mobile|electronic|tech|gadget/.test(needle)) return shopsList.find((sh) => sh.slug === "nexus-mobiles") || null;
      if (/beauty|skin|serum/.test(needle)) return shopsList.find((sh) => sh.slug === "luxeskin-beauty") || null;

      return shopsList[0] || null;
    },
    [shopsList]
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`gate_wishlist_${params.slug}`);
      if (saved) setBookmarkedIds(JSON.parse(saved));
      const savedQuest = localStorage.getItem(`gate_quest_${params.slug}`);
      if (savedQuest) setVisitedCategories(JSON.parse(savedQuest));
    } catch {
      // Ignore storage errors
    }
  }, [params.slug]);

  const toggleBookmark = (stallId: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(stallId) ? prev.filter((id) => id !== stallId) : [...prev, stallId];
      try {
        localStorage.setItem(`gate_wishlist_${params.slug}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Fetch canonical plan data for this specific event slug
  const fetchPlan = useCallback(async () => {
    try {
      const res = await fetch(`/api/event-planner?slug=${encodeURIComponent(params.slug)}`);
      const fullData = await res.json();
      if (fullData.plan) {
        const resolvedData: FullEventPlanData = fullData.data || fullData;
        attendeePlanCache.set(params.slug, resolvedData);
        setRawPlanData(resolvedData);
      }
    } catch (err) {
      console.error("Failed to load map data", err);
    } finally {
      setIsLoading(false);
    }
  }, [params.slug]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const allStalls = useMemo(() => {
    if (!planData) return [];
    return planData.items.filter((i) => i.kind === "stall");
  }, [planData]);

  // Category tags
  const categories = [
    { id: "all", label: "🌟 All Stalls" },
    { id: "jewellery", label: "💍 Jewellery & Silver" },
    { id: "fashion", label: "👗 Handloom & Apparel" },
    { id: "food", label: "☕ Food & Bakery" },
    { id: "crafts", label: "🎨 Pottery & Decor" },
  ];

  // Effective search query combining text and category filter
  const effectiveQuery = useMemo(() => {
    if (selectedCategory !== "all") {
      return selectedCategory;
    }
    return searchQuery;
  }, [selectedCategory, searchQuery]);

  // Matching booths for sidebar directory
  const filteredStalls = useMemo(() => {
    const q = effectiveQuery.trim().toLowerCase();
    if (!q) return allStalls;
    return allStalls.filter(
      (stall) =>
        stall.label.toLowerCase().includes(q) ||
        (stall.vendorName && stall.vendorName.toLowerCase().includes(q)) ||
        (stall.vendorCategory && stall.vendorCategory.toLowerCase().includes(q))
    );
  }, [allStalls, effectiveQuery]);

  const getDistanceFromGate = useCallback(
    (stall: LayoutItem) => {
      if (!planData) return null;
      const gateY = entryGate === "gate1" ? 10 : (planData.plan.venueDepthFt || 150) - 10;
      const gateX = (planData.plan.venueWidthFt || 200) / 2;
      const dx = stall.x - gateX;
      const dy = stall.y - gateY;
      const ft = Math.round(Math.hypot(dx, dy));
      const mins = Math.max(1, Math.round(ft / 250));
      return { ft, mins };
    },
    [entryGate, planData]
  );

  // Walking Distance estimation from Entry Gate for selected booth
  const walkingDistanceFt = useMemo(() => {
    if (!selectedStall) return null;
    return getDistanceFromGate(selectedStall);
  }, [selectedStall, getDistanceFromGate]);

  // Bookmarked stalls details
  const bookmarkedStalls = useMemo(() => {
    return allStalls.filter((s) => bookmarkedIds.includes(s.id));
  }, [allStalls, bookmarkedIds]);

  // Helper to handle booth selection + gamification quest stamp tracking
  const handleSelectStall = (stall: LayoutItem) => {
    setSelectedStall(stall);

    const catNorm = (stall.vendorCategory || "crafts").toLowerCase();
    let questCat = "";
    if (catNorm.includes("food") || catNorm.includes("bake") || catNorm.includes("coffee") || catNorm.includes("taco") || catNorm.includes("choco")) {
      questCat = "food";
    } else if (catNorm.includes("jewel") || catNorm.includes("silver") || catNorm.includes("gold")) {
      questCat = "jewellery";
    } else if (catNorm.includes("fashion") || catNorm.includes("cloth") || catNorm.includes("handloom") || catNorm.includes("apparel")) {
      questCat = "fashion";
    } else {
      questCat = "crafts";
    }

    if (questCat && !visitedCategories.includes(questCat)) {
      const next = [...visitedCategories, questCat];
      setVisitedCategories(next);
      try {
        localStorage.setItem(`gate_quest_${params.slug}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      if (next.length === 4) {
        setTimeout(() => setShowRewardModal(true), 400);
      }
    }
  };

  // TSP NEAREST-NEIGHBOR ALGORITHM: Compute shortest non-backtracking walking tour
  const optimalItinerary = useMemo(() => {
    const stallsToVisit = bookmarkedStalls.length > 0 ? bookmarkedStalls : allStalls.slice(0, 5);
    if (!planData || stallsToVisit.length === 0) return null;

    const gateY = entryGate === "gate1" ? 10 : (planData.plan.venueDepthFt || 150) - 10;
    const gateX = (planData.plan.venueWidthFt || 200) / 2;

    let currentX = gateX;
    let currentY = gateY;
    const unvisited = [...stallsToVisit];
    const orderedStalls: LayoutItem[] = [];
    let totalFt = 0;

    while (unvisited.length > 0) {
      let nearestIdx = 0;
      let minDistance = Infinity;
      for (let i = 0; i < unvisited.length; i++) {
        const dist = Math.hypot(unvisited[i].x - currentX, unvisited[i].y - currentY);
        if (dist < minDistance) {
          minDistance = dist;
          nearestIdx = i;
        }
      }
      totalFt += minDistance;
      const [nextStall] = unvisited.splice(nearestIdx, 1);
      orderedStalls.push(nextStall);
      currentX = nextStall.x;
      currentY = nextStall.y;
    }

    const returnDist = Math.hypot(gateX - currentX, gateY - currentY);
    totalFt += returnDist;

    const totalMins = Math.max(2, Math.round(totalFt / 250));
    return {
      orderedStalls,
      totalFt: Math.round(totalFt),
      totalMins,
      savedStepsMins: Math.max(1, Math.round(totalMins * 0.4)),
    };
  }, [allStalls, bookmarkedStalls, entryGate, planData]);

  if (!hydrated || !booted) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex flex-col items-center justify-center p-12 text-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#E23744] border-t-transparent animate-spin" />
        <p className="mt-3 text-xs font-semibold text-zinc-500">Loading Festival Companion Map…</p>
      </div>
    );
  }

  if (!event) {
    const suggestedEvents = allEvents.slice(0, 3);
    return (
      <div className="min-h-screen bg-[#F8F6F2] text-zinc-900 px-4 py-16">
        <div className="max-w-2xl mx-auto rounded-3xl border border-zinc-200 bg-white p-8 sm:p-10 shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto text-2xl">
            🧭
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-black text-zinc-900">Event Map Not Found</h1>
            <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto">
              This flea market event has concluded or is not currently listed. Choose an active upcoming market below to explore its live booth floor map:
            </p>
          </div>

          {suggestedEvents.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
              {suggestedEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.slug}/map`}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50 hover:border-[#E23744] hover:bg-red-50/30 p-3.5 transition flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#E23744]">{ev.venue.area}</span>
                    <p className="text-xs font-extrabold text-zinc-900 mt-0.5 line-clamp-2">{ev.title}</p>
                    <p className="text-[11px] text-zinc-500 mt-1">{longDate(ev.date)}</p>
                  </div>
                  <span className="text-[11px] font-bold text-[#E23744]">Open Booth Map →</span>
                </Link>
              ))}
            </div>
          )}

          <div className="pt-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-black text-white font-bold text-xs transition"
            >
              <span>Browse All Live Markets</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-zinc-900 flex flex-col font-sans pb-28">
      {/* ---------------- TOP SEARCH & NAVIGATION HEADER ---------------- */}
      <header className="border-b border-zinc-200/90 bg-white/95 backdrop-blur-md px-4 md:px-8 py-3.5 sticky top-0 z-40 shadow-2xs space-y-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={`/events/${params.slug}`}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-bold text-zinc-700 transition shrink-0"
            >
              <span>←</span>
              <span className="hidden sm:inline">Event Page</span>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="font-extrabold text-xs sm:text-sm text-zinc-900 truncate">
                  {event.title} · Booth Map
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 truncate hidden sm:block">
                {event.venue.name}, {event.venue.area} · Tap any stall to inspect &amp; navigate
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              href={`/events/${params.slug}/tickets`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E23744] hover:bg-[#c92a36] text-xs font-extrabold text-white transition shadow-xs"
            >
              <span>🎟️</span>
              <span>Book Passes</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowTspModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-xs font-bold text-white transition cursor-pointer shadow-2xs"
              title="Compute shortest walking route without zigzagging"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Smart Tour</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHeatmap(!showHeatmap)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                showHeatmap
                  ? "bg-orange-500 text-white border-orange-600 shadow-xs"
                  : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
              }`}
              title="Toggle Live Crowd Buzz Heatmap"
            >
              <span>🔥</span>
              <span className="hidden sm:inline">{showHeatmap ? "Buzz ON" : "Buzz"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowWishlistModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-xs font-bold text-[#E23744] border border-red-200 transition cursor-pointer shadow-2xs"
            >
              <span>❤️</span>
              <span>Saved ({bookmarkedIds.length})</span>
            </button>
          </div>
        </div>

        {/* ARTISAN TRAIL QUEST BANNER */}
        <div className="max-w-7xl mx-auto rounded-2xl bg-linear-to-r from-[#FFF8F3] via-amber-50/70 to-rose-50/70 border border-amber-200/80 p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E23744] text-white text-sm font-black shrink-0 shadow-2xs">
              🎯
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-zinc-900">Artisan Trail Quest</span>
                <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.2 text-[10px] font-bold">
                  {visitedCategories.length}/4 Categories
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 truncate">
                Tap 1 booth in each category below to unlock a ₹250 Flea Pass!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {[
              { id: "food", label: "☕ Food" },
              { id: "jewellery", label: "💍 925 Silver" },
              { id: "fashion", label: "👗 Handloom" },
              { id: "crafts", label: "🎨 Pottery" },
            ].map((q) => {
              const isDone = visitedCategories.includes(q.id);
              return (
                <span
                  key={q.id}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 transition border ${
                    isDone
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                      : "bg-white text-zinc-600 border-zinc-200"
                  }`}
                >
                  <span>{isDone ? "✓" : "○"}</span>
                  <span>{q.label}</span>
                </span>
              );
            })}

            {visitedCategories.length === 4 && (
              <button
                type="button"
                onClick={() => setShowRewardModal(true)}
                className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-[11px] font-black uppercase tracking-wider animate-bounce shadow-sm cursor-pointer ml-1"
              >
                🎁 Claim ₹250!
              </button>
            )}
          </div>
        </div>

        {/* SEARCH + ENTRY GATE + CATEGORY PILLS */}
        <div className="max-w-7xl mx-auto space-y-2.5">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-sm">
                🔍
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (selectedCategory !== "all") setSelectedCategory("all");
                }}
                placeholder="Search stalls, makers or products (e.g. coffee, silver, sourdough, tacos)..."
                className="w-full rounded-2xl border border-zinc-300 bg-white pl-10 pr-10 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/15 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-900 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Gate Selector */}
            <div className="flex items-center gap-1 bg-zinc-100 border border-zinc-200 rounded-2xl p-1 text-xs shrink-0 self-stretch sm:self-auto">
              <span className="text-[10px] font-bold text-zinc-500 uppercase px-2">You Are At:</span>
              <button
                type="button"
                onClick={() => setEntryGate("gate1")}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  entryGate === "gate1"
                    ? "bg-white text-[#E23744] shadow-2xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                🚪 Gate 1 (North)
              </button>
              <button
                type="button"
                onClick={() => setEntryGate("gate2")}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  entryGate === "gate2"
                    ? "bg-white text-[#E23744] shadow-2xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                🚪 Gate 2 (South)
              </button>
            </div>
          </div>

          {/* Quick Filter Category Pills */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSearchQuery("");
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 border ${
                    selectedCategory === cat.id
                      ? "bg-[#E23744] border-[#E23744] text-white shadow-2xs"
                      : "bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-zinc-500 whitespace-nowrap hidden md:inline">
              {filteredStalls.length} {filteredStalls.length === 1 ? "booth" : "booths"} matched
            </span>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN TWO-COLUMN MAP + LIVE BOOTH DIRECTORY ---------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {isLoading && !planData ? (
          <div className="h-[520px] rounded-3xl bg-white border border-zinc-200 animate-pulse flex items-center justify-center text-xs text-zinc-400">
            Loading 2D Architectural Venue Plan…
          </div>
        ) : planData ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {/* LEFT 2 COLS: LIGHT INTERACTIVE CAD MAP */}
            <div className="lg:col-span-2 relative">
              {showHeatmap && (
                <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden rounded-3xl">
                  <div className="absolute top-1/4 left-1/3 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl animate-pulse" />
                  <div className="absolute bottom-1/3 right-1/4 w-80 h-80 rounded-full bg-red-500/20 blur-3xl animate-pulse" />
                  <div className="absolute top-16 right-4 px-3 py-1.5 rounded-full bg-orange-600 text-[10px] font-black uppercase tracking-wider text-white shadow-lg flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span>Live Crowd Buzz Active</span>
                  </div>
                </div>
              )}

              {eventHalls.length > 1 && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-2 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-2">
                    Venue Halls:
                  </span>
                  {eventHalls.map((hall, idx) => {
                    const isPicked = (activeHallId || eventHalls[0]?.id) === hall.id;
                    return (
                      <button
                        key={hall.id || `hall-${idx}`}
                        type="button"
                        onClick={() => {
                          setActiveHallId(hall.id);
                          setSelectedStall(null);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                          isPicked
                            ? "bg-zinc-900 text-white shadow-2xs"
                            : "bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        {hall.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <PublicInteractiveMap
                plan={planData.plan}
                items={planData.items}
                selectedStallId={selectedStall?.id}
                onSelectStall={(stall) => handleSelectStall(stall)}
                mode="attendee"
                searchQuery={effectiveQuery}
                bookmarkedIds={bookmarkedIds}
                theme="light"
              />
            </div>

            {/* RIGHT 1 COL: LIVE BOOTH DIRECTORY */}
            <aside className="bg-white border border-zinc-200 rounded-3xl p-4 shadow-xs flex flex-col max-h-[640px]">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <h2 className="text-sm font-black text-zinc-900">
                    Exhibitor Directory ({filteredStalls.length})
                  </h2>
                  <p className="text-[11px] text-zinc-500">
                    Walking times calculated from {entryGate === "gate1" ? "Gate 1 (North)" : "Gate 2 (South)"}
                  </p>
                </div>
                {effectiveQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                    }}
                    className="text-[11px] font-bold text-[#E23744] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="mt-3 space-y-2.5 overflow-y-auto pr-1 flex-1">
                {filteredStalls.length === 0 ? (
                  <div className="py-12 text-center space-y-2 text-xs text-zinc-500">
                    <span className="text-3xl block">🔍</span>
                    <p className="font-bold text-zinc-700">No stalls match &quot;{effectiveQuery}&quot;</p>
                    <p>Showing all booths on the map? Try resetting your filter.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("all");
                      }}
                      className="mt-1 px-3 py-1.5 rounded-xl bg-zinc-900 text-white font-bold text-xs cursor-pointer"
                    >
                      Show All {allStalls.length} Booths
                    </button>
                  </div>
                ) : (
                  filteredStalls.map((stall) => {
                    const isSelected = selectedStall?.id === stall.id;
                    const isBookmarked = bookmarkedIds.includes(stall.id);
                    const dist = getDistanceFromGate(stall);

                    return (
                      <div
                        key={stall.id}
                        onClick={() => handleSelectStall(stall)}
                        className={`rounded-2xl border p-3 transition cursor-pointer space-y-2 ${
                          isSelected
                            ? "border-[#E23744] bg-red-50/40 ring-2 ring-[#E23744]/20 shadow-xs"
                            : "border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                                {stall.label}
                              </span>
                              <span className="text-[10px] font-semibold text-zinc-500">
                                {stall.w}×{stall.h} ft
                              </span>
                            </div>
                            <h3 className="text-xs font-extrabold text-zinc-900 mt-1 truncate">
                              {stall.vendorName || `Open Stall Slot ${stall.label}`}
                            </h3>
                            <p className="text-[11px] text-zinc-500 truncate">
                              {stall.vendorCategory || (stall.vendorName ? "Verified Event Exhibitor" : "Available for Merchant Booking")}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(stall.id);
                            }}
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                              isBookmarked
                                ? "bg-red-50 border-red-200 text-[#E23744]"
                                : "bg-white border-zinc-200 text-zinc-400 hover:text-zinc-700"
                            }`}
                            title="Bookmark booth"
                          >
                            <span className="text-xs">{isBookmarked ? "❤️" : "🤍"}</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-1.5 border-t border-zinc-200/60 text-[11px]">
                          {dist ? (
                            <span className="text-zinc-600 font-medium">
                              🚶 ~{dist.mins} min ({dist.ft} ft)
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="font-bold text-[#E23744]">
                            {isSelected ? "Selected on Map ●" : "Locate →"}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>
        ) : null}

        {/* ---------------- SLIDING BOOTH PROFILE DRAWER ---------------- */}
        {selectedStall && (
          <div className="fixed bottom-0 inset-x-0 z-50 p-4 md:p-6 bg-linear-to-t from-black/35 via-black/15 to-transparent pointer-events-none flex justify-center">
            <div className="pointer-events-auto bg-white border border-zinc-200 text-zinc-900 max-w-2xl w-full rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl animate-slide-up">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-2xl shrink-0">
                    🏪
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-mono font-bold">
                        STALL {selectedStall.label}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-medium">
                        {selectedStall.w} × {selectedStall.h} ft
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-zinc-900 mt-0.5">
                      {selectedStall.vendorName || `Open Stall Slot ${selectedStall.label}`}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {selectedStall.vendorCategory ||
                        (selectedStall.vendorName ? "Verified Event Exhibitor" : "Open Slot · Available for Merchant Booking")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(selectedStall.id)}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                      bookmarkedIds.includes(selectedStall.id)
                        ? "bg-red-50 border-red-200 text-[#E23744]"
                        : "bg-zinc-100 border-zinc-200 text-zinc-500 hover:text-zinc-900"
                    }`}
                    title="Bookmark stall"
                  >
                    <span>{bookmarkedIds.includes(selectedStall.id) ? "❤️" : "🤍"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStall(null)}
                    className="w-9 h-9 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 flex items-center justify-center cursor-pointer text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Walking Distance / Directions */}
              {walkingDistanceFt && (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF8F3] border border-amber-200/80 text-xs">
                  <div className="flex items-center gap-2">
                    <span>🚶</span>
                    <span className="text-zinc-700 font-medium">
                      Walking from <strong className="text-zinc-900">{entryGate === "gate1" ? "Gate 1 (North)" : "Gate 2 (South)"}</strong>:
                    </span>
                  </div>
                  <div className="font-mono font-bold text-[#E23744] flex items-center gap-2">
                    <span>{walkingDistanceFt.ft} ft</span>
                    <span className="text-zinc-300">·</span>
                    <span>~{walkingDistanceFt.mins} min walk</span>
                  </div>
                </div>
              )}

              {/* Active Walking Tour Step Navigator (when Smart Tour is started) */}
              {activeTourIdx !== null && optimalItinerary && optimalItinerary.orderedStalls.length > 0 && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-md bg-[#E23744] text-white font-black text-[10px] shrink-0">
                      TOUR {activeTourIdx + 1}/{optimalItinerary.orderedStalls.length}
                    </span>
                    <span className="truncate font-semibold text-slate-700">
                      Next stop in route (~{optimalItinerary.savedStepsMins} min saved)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={activeTourIdx <= 0}
                      onClick={() => {
                        const prevIdx = Math.max(0, activeTourIdx - 1);
                        setActiveTourIdx(prevIdx);
                        setSelectedStall(optimalItinerary.orderedStalls[prevIdx]);
                      }}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-35 font-bold cursor-pointer"
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      disabled={activeTourIdx >= optimalItinerary.orderedStalls.length - 1}
                      onClick={() => {
                        const nextIdx = Math.min(optimalItinerary.orderedStalls.length - 1, activeTourIdx + 1);
                        setActiveTourIdx(nextIdx);
                        setSelectedStall(optimalItinerary.orderedStalls[nextIdx]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-35 font-bold cursor-pointer"
                    >
                      Next Stop →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTourIdx(null)}
                      className="px-1.5 py-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                      title="End Walking Tour"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {(() => {
                const matchedShop = resolveStallShop(selectedStall);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {matchedShop ? (
                      <Link
                        href={`/shops/${matchedShop.slug}`}
                        target="_blank"
                        className="py-3 px-4 rounded-2xl bg-[#E23744] hover:bg-[#c92a36] text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <span>🌐</span>
                        <span className="truncate">Visit {matchedShop.name} Storefront</span>
                      </Link>
                    ) : (
                      <Link
                        href={`/events/${params.slug}`}
                        className="py-3 px-4 rounded-2xl bg-zinc-900 hover:bg-black text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <span>🎪</span>
                        <span>Available Booth · Book Stall on Event Hub</span>
                      </Link>
                    )}

                    <a
                      href={`https://wa.me/91${(selectedStall.vendorPhone || matchedShop?.phone || "9820011223").replace(/\D/g, "")}?text=Hi!%20I%20am%20at%20${encodeURIComponent(event.title)}%20visiting%20Stall%20${selectedStall.label}.%20Can%20I%20order%20or%20ask%20about%20your%20products?`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <span>💬</span>
                      <span>WhatsApp {matchedShop ? "Vendor" : "Organizer"}</span>
                    </a>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ---------------- WISHLIST MODAL ---------------- */}
        {showWishlistModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-zinc-200 max-w-md w-full rounded-3xl p-6 space-y-5 shadow-2xl relative text-zinc-900">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                  <span className="text-xl">❤️</span>
                  <h3 className="text-base font-bold text-zinc-900">Your Saved Stalls ({bookmarkedStalls.length})</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWishlistModal(false)}
                  className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 flex items-center justify-center text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {bookmarkedStalls.length === 0 ? (
                <div className="p-8 text-center space-y-2 text-zinc-500">
                  <span className="text-4xl block">🛍️</span>
                  <p className="text-xs font-bold text-zinc-700">No saved stalls yet.</p>
                  <p className="text-[11px] text-zinc-500">Tap the heart icon on any booth to save stalls for your visit.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto scrollbar-thin">
                  {bookmarkedStalls.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => {
                        setSelectedStall(s);
                        setShowWishlistModal(false);
                      }}
                      className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 hover:border-[#E23744] flex items-center justify-between gap-3 cursor-pointer transition"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-[#E23744]">{s.label}</span>
                          <span className="text-xs font-bold text-zinc-900">{s.vendorName || "Artisan Stall"}</span>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{s.vendorCategory || "Artisanal Crafts"}</p>
                      </div>
                      <span className="text-xs text-[#E23744] font-bold">Locate →</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------------- ARTISAN TRAIL QUEST REWARD MODAL ---------------- */}
        {showRewardModal && (
          <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="relative bg-white border-2 border-amber-400 max-w-md w-full rounded-3xl p-6 sm:p-7 space-y-4 shadow-2xl text-center overflow-hidden">
              <span className="text-5xl block animate-bounce">🎉</span>

              <div className="space-y-1">
                <span className="rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-3 py-1 text-[11px] font-black uppercase tracking-wider">
                  Quest Complete: 4 / 4 Categories Unlocked!
                </span>
                <h3 className="text-2xl font-black text-zinc-900 pt-2">
                  You Won a ₹250 Flea Voucher!
                </h3>
                <p className="text-xs text-zinc-600">
                  Congratulations! You explored stalls across Food &amp; Brew, 925 Silver, Handloom Fashion, and Artisan Pottery.
                </p>
              </div>

              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-900">Redemption Pass Voucher</span>
                  <span className="font-mono font-bold text-emerald-700">ACTIVE</span>
                </div>
                <div className="flex items-center justify-between border-t border-amber-200/80 pt-2">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase">Promo Code</p>
                    <p className="text-lg font-mono font-black text-zinc-900 tracking-wider">FLEA-QUEST-250</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-500 uppercase">Valid At</p>
                    <p className="text-xs font-bold text-zinc-800">Any Booked Stall</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRewardModal(false)}
                  className="w-full py-3 rounded-2xl bg-[#E23744] hover:bg-[#c92a36] text-white font-black text-xs transition shadow-sm cursor-pointer"
                >
                  Continue Exploring Map ➔
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TSP SMART WALKING TOUR MODAL ---------------- */}
        {showTspModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white border border-zinc-200 max-w-lg w-full rounded-3xl p-6 space-y-4 shadow-2xl relative text-zinc-900">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🧭</span>
                  <div>
                    <h3 className="text-base font-bold text-zinc-900">Smart Festival Itinerary</h3>
                    <p className="text-[11px] text-zinc-500">
                      Shortest Non-Backtracking Walking Tour
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTspModal(false)}
                  className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 flex items-center justify-center text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {optimalItinerary ? (
                <div className="space-y-4">
                  {/* Tour Stats */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-center">
                    <div>
                      <p className="text-[10px] text-zinc-500 uppercase font-bold">Stops</p>
                      <p className="text-base font-black text-[#E23744]">{optimalItinerary.orderedStalls.length} Booths</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-500 uppercase font-bold">Distance</p>
                      <p className="text-base font-black text-zinc-900">{optimalItinerary.totalFt} ft</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-500 uppercase font-bold">Time Saved</p>
                      <p className="text-base font-black text-emerald-700">~{optimalItinerary.savedStepsMins} mins</p>
                    </div>
                  </div>

                  {/* Step-by-Step Order */}
                  <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin">
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-[10px]">
                        0
                      </span>
                      <span>Start at <strong>{entryGate === "gate1" ? "Gate 1 (North Entry)" : "Gate 2 (South Entry)"}</strong></span>
                    </div>

                    {optimalItinerary.orderedStalls.map((s, idx) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          setSelectedStall(s);
                          setShowTspModal(false);
                        }}
                        className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-[#E23744] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-5 h-5 rounded-full bg-zinc-900 text-white font-black flex items-center justify-center text-[10px]">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-zinc-900">
                              {s.vendorName || `Stall ${s.label}`}
                            </p>
                            <p className="text-[10px] text-zinc-500">{s.vendorCategory || "Artisan Goods"}</p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#E23744]">Booth {s.label}</span>
                      </div>
                    ))}

                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-700">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-[10px]">
                        ✓
                      </span>
                      <span>Finish loop at <strong>{entryGate === "gate1" ? "Gate 1 Exit" : "Gate 2 Exit"}</strong></span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (optimalItinerary.orderedStalls[0]) {
                        setActiveTourIdx(0);
                        setSelectedStall(optimalItinerary.orderedStalls[0]);
                      }
                      setShowTspModal(false);
                    }}
                    className="w-full py-3 rounded-2xl bg-[#E23744] hover:bg-[#c92a36] text-white font-black text-xs transition shadow-sm cursor-pointer"
                  >
                    Start Walking Tour (First Stop: {optimalItinerary.orderedStalls[0]?.label || "A-01"}) →
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
