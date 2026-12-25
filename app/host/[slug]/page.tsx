"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { BrandLogo } from "@/components/brand-logo";
import { ArrowLeftIcon, btnBackPill } from "@/components/ui";
import { CadFloorPlanner } from "@/components/cad-floor-planner";
import { GateAccessScanner } from "@/components/gate-access-scanner";
import { CameraGateScanner } from "@/components/event-planner/camera-gate-scanner";
import type { FullEventPlanData } from "@/lib/event-planner/types";
import { rosterRows } from "@/lib/inventory";
import { quote } from "@/lib/money";
import { inr, statusLabel, whenLabel, longDate } from "@/lib/format";
import { Note, field, btnAccent, btnPrimary, btnGhost, statusClass } from "@/components/ui";

type ActiveTab = "overview" | "cad" | "bookings" | "gate" | "reports" | "announcements";

function HostEventContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const market = useMarket();

  const allEvents = [...market.events, ...market.state.customEvents];
  const event = allEvents.find((item) => item.slug === params.slug);

  const initialTab = (searchParams.get("tab") as ActiveTab) || "overview";
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    ["overview", "cad", "bookings", "gate", "reports", "announcements"].includes(initialTab)
      ? initialTab
      : "overview"
  );

  const [bookingFilter, setBookingFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [announcementText, setAnnouncementText] = useState("");
  const [partnerByShow, setPartnerByShow] = useState<Record<string, string>>({});
  const [showPrintReport, setShowPrintReport] = useState(false);
  const [gatePlanData, setGatePlanData] = useState<FullEventPlanData | null>(null);
  const [gatePlanLoading, setGatePlanLoading] = useState(false);

  useEffect(() => {
    if (!event?.slug) return;
    let cancelled = false;
    setGatePlanLoading(true);
    fetch(`/api/event-planner?slug=${encodeURIComponent(event.slug)}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json?.ok && json?.plan) {
          setGatePlanData(json as FullEventPlanData);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setGatePlanLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [event?.slug]);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as ActiveTab;
    if (tabParam && ["overview", "cad", "bookings", "gate", "reports", "announcements"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  if (!event) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#E23744] flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-slate-900">Event Not Found</h1>
          <p className="text-xs text-slate-500">
            This market may have been moved, archived, or was created in another browser session.
          </p>
          <Link
            href="/host"
            className={btnBackPill}
          >
            <ArrowLeftIcon />
            <span>Return to Host Desk</span>
          </Link>
        </div>
      </div>
    );
  }

  // Derive Roster Data (merge legacy BookPanel bookings + Event Planner layoutItems stalls)
  const legacyRows = rosterRows(event, market.state);
  const seenStallLabels = new Set(legacyRows.map((r) => r.stallNumber).filter(Boolean));
  const plannerBookedRows = (gatePlanData?.items || [])
    .filter((i) => i.kind === "stall" && (i.status === "booked" || i.status === "reserved"))
    .filter((i) => !i.label || !seenStallLabels.has(i.label))
    .map((i) => ({
      id: i.id,
      source: "yours" as const,
      businessName: i.vendorName || `Stall ${i.label || i.id}`,
      category: i.vendorCategory || "Flea Stall",
      stallTypeId: i.id,
      stallName: i.label ? `Stall ${i.label}` : "Flea Stall",
      stallPrice: Math.round((i.price || 0) / 100),
      stallNumber: i.label,
      status: (i.status === "booked" ? "confirmed" : "pending_approval") as "confirmed" | "pending_approval",
      balancePaid: (i.paid || 0) >= (i.price || 0),
      arrival: market.state.arrivals?.[i.id] === "in" ? ("in" as const) : undefined,
    }));
  const rows = [...legacyRows, ...plannerBookedRows];
  const confirmedRows = rows.filter((r) => r.status === "confirmed");
  const pendingRows = rows.filter((r) => r.status === "pending_approval");
  const waitlistRows = rows.filter((r) => r.status === "waitlist");

  const totalStallCapacity = Math.max(
    event.stallTypes.reduce((acc, t) => acc + t.quantity, 0),
    rows.length,
    8
  );
  const occupancyPercent = Math.min(100, Math.round((confirmedRows.length / totalStallCapacity) * 100));

  const realizedGMV = confirmedRows.reduce((sum, r) => sum + r.stallPrice, 0);
  const pendingGMV = pendingRows.reduce((sum, r) => sum + r.stallPrice, 0);
  const toRelease = realizedGMV;

  // GST Calculation (18% inclusive / forward)
  const baseTaxable = Math.round(realizedGMV / 1.18);
  const totalGST = realizedGMV - baseTaxable;
  const cgst = Math.round(totalGST / 2);
  const sgst = totalGST - cgst;

  // Filter Bookings
  const filteredBookings = useMemo(() => {
    return rows.filter((r) => {
      const matchFilter = bookingFilter === "all" || r.status === bookingFilter;
      const matchSearch =
        !searchQuery.trim() ||
        r.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.stallNumber && r.stallNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        r.stallName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });
  }, [rows, bookingFilter, searchQuery]);

  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}/events/${event.slug}` : `/events/${event.slug}`;
  const fastGateUrl = `/events/${event.slug}/checkin`;

  return (
    <div className="min-h-screen bg-[#FCF7EF] text-slate-900 flex flex-col font-sans">
      {/* 1. ENTERPRISE STUDIO HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-slate-900 border-b border-[#ECE5D8] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[60px] py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/host" className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition text-xs font-bold shrink-0 whitespace-nowrap">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Host Desk</span>
            </Link>

            <span className="h-4 w-px bg-slate-200" />

            <div className="flex items-center gap-2">
              <BrandLogo variant="mark" size="sm" className="shadow-xs" />
              <div className="flex flex-col leading-none">
                <span className="font-bold text-slate-900 text-sm truncate max-w-[200px] sm:max-w-xs">{event.title}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                  {event.venue.name} · {whenLabel(event.date, event.start, event.end)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href={fastGateUrl}
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 transition"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
              <span>Gate Fast Pass ↗</span>
            </Link>

            <Link
              href={`/events/${event.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E23744] text-white font-bold hover:bg-[#CB202D] transition shadow-xs"
            >
              <span>Public Page ↗</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. MAIN APPLICATION WORKSPACE WITH OPERATIONAL SIDEBAR */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
        {/* SIDEBAR NAVIGATION */}
        <aside className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 space-y-4 sticky top-20">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Operations Center
            </p>
            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                  activeTab === "overview"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>Event Overview</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === "overview" ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-500"}`}>
                  KPI
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("cad")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                  activeTab === "cad"
                    ? "bg-[#E23744] text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>2D Layout Planner</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === "cad" ? "bg-red-800 text-white" : "bg-red-50 text-[#E23744]"}`}>
                  2D
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("bookings")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                  activeTab === "bookings"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>Stalls &amp; Bookings</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === "bookings" ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-500"}`}>
                  {confirmedRows.length}/{totalStallCapacity}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("gate")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                  activeTab === "gate"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>Gate Control</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === "gate" ? "bg-slate-800 text-slate-300" : "bg-emerald-50 text-emerald-700"}`}>
                  Active
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("reports")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                  activeTab === "reports"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>Financial &amp; GST Audit</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === "reports" ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-500"}`}>
                  18%
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("announcements")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                  activeTab === "announcements"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>Broadcast &amp; Shows</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === "announcements" ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-500"}`}>
                  Live
                </span>
              </button>
            </nav>

            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider px-3 mt-4 mb-2">
              Studios &amp; Development
            </p>
            <nav className="space-y-1">
              <Link
                href={`/marketing?scope=event&slug=${event.slug}`}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>Event Digital Studio</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-red-50 text-[#E23744]">
                  Creatives
                </span>
              </Link>

              <Link
                href={`/studio?type=host&slug=${event.slug}`}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                  <span>Event Website Studio</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-[#FFF0F1] text-[#E23744]">
                  Site Dev
                </span>
              </Link>
            </nav>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-500 text-[11px]">
              <span>Stall Occupancy:</span>
              <strong className="text-slate-900">{occupancyPercent}%</strong>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#E23744] h-full rounded-full transition-all" style={{ width: `${occupancyPercent}%` }} />
            </div>

            <div className="flex items-center justify-between text-slate-500 text-[11px] pt-1">
              <span>Gross Realized:</span>
              <strong className="text-emerald-700 font-mono font-bold">{inr(realizedGMV)}</strong>
            </div>
          </div>
        </aside>

        {/* WORKSPACE CONTENT AREA */}
        <main className="space-y-6 min-w-0">
          <Note>{note}</Note>

          {/* TAB 1: EVENT OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* 4 Executive KPI Tiles */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Realized Gross GMV
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">{inr(realizedGMV)}</span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                      T+0
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Exhibition stall booking revenue</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Stall Allocation
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">
                      {confirmedRows.length} <span className="text-base text-slate-400">/ {totalStallCapacity}</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#E23744] bg-red-50 px-1.5 py-0.5 rounded">
                      {occupancyPercent}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{totalStallCapacity - confirmedRows.length} slots open for booking</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Pending Applications
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl sm:text-3xl font-black text-amber-600">{pendingRows.length}</span>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                      Review
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Value: {inr(pendingGMV)} held</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Gate Fast Passes
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl sm:text-3xl font-black text-emerald-600">840+</span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                      Live Gate
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">QR entry passes activated</p>
                </div>
              </div>

              {/* Event Metadata Banner */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      Live Marketplace Active
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-mono">
                      FCFS Lock Enabled
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-slate-900">{event.title}</h2>
                  <p className="text-xs text-slate-500">
                    {longDate(event.date)} · {event.start} to {event.end} · {event.venue.name}, {event.venue.area}
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTab("cad")}
                    className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-[#E23744] text-white text-xs font-bold hover:bg-[#CB202D] transition shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    <span>Launch 2D Layout Studio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("gate")}
                    className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 transition shadow-2xs flex items-center justify-center gap-1.5"
                  >
                    <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                    </svg>
                    <span>Gate Scanner</span>
                  </button>
                </div>
              </div>

              {/* Quick Actions & Recent Bookings Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Stall Types Breakdown */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 flex items-center justify-between">
                    <span>Stall Types &amp; Pricing</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("bookings")}
                      className="text-xs font-bold text-[#E23744] hover:underline"
                    >
                      View All Roster →
                    </button>
                  </h3>
                  <div className="space-y-3">
                    {event.stallTypes.map((st) => {
                      const bookedCountForType = confirmedRows.filter((r) => r.stallName === st.name).length;
                      return (
                        <div key={st.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-slate-900">{st.name} ({st.size})</p>
                            <p className="text-[11px] text-slate-500">{st.includes.slice(0, 2).join(" · ")}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-black text-slate-900">{inr(st.price)}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{bookedCountForType} of {st.quantity} booked</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Instant Viral Broadcast Card */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">
                      Instant Notification Hub
                    </span>
                    <h3 className="font-bold text-base text-slate-900">
                      Blast Event Invitations &amp; Updates
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Reach confirmed stall holders and attendees with setup instructions, loading ramp schedules, or public promotional links.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`🎪 You're Invited to ${event.title} at ${event.venue.name}!\n\n🗓 Date: ${whenLabel(event.date, event.start, event.end)}\n🎟 Get your free entry pass here: ${publicUrl}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:brightness-105 transition shadow-xs"
                    >
                      <span>Share on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveTab("announcements")}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 transition"
                    >
                      Post Stall Broadcast
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 2D CAD FLOOR PLANNER */}
          {activeTab === "cad" && (
            <div className="space-y-4">
              <CadFloorPlanner
                initialStalls={event.floorLayout?.cadStalls}
                initialStages={event.floorLayout?.stages}
                initialRoads={event.floorLayout?.roads}
                initialGates={event.floorLayout?.gates}
                initialDecorations={event.floorLayout?.decorations}
                initialLayout={{
                  venuePreset: event.floorLayout?.venuePreset || "society_lawn",
                  walkwayLabel: event.floorLayout?.walkwayLabel || "Central Visitor Promenade",
                  venueWidthFt: event.floorLayout?.venueWidthFt || 200,
                  venueLengthFt: event.floorLayout?.venueLengthFt || 150,
                }}
              />
            </div>
          )}

          {/* TAB 3: STALLS & BOOKINGS ROSTER */}
          {activeTab === "bookings" && (
            <div className="space-y-5">
              <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900">
                      Stall Bookings &amp; Applications ({rows.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Accept or decline stall applications, verify payments, track arrival, and assign slots.
                    </p>
                  </div>

                  {/* Status Filters */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                    {(["all", "confirmed", "pending_approval", "waitlist"] as const).map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setBookingFilter(filter)}
                        className={`px-3 py-1.5 rounded-xl font-bold transition capitalize shrink-0 cursor-pointer ${
                          bookingFilter === filter
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {filter === "all" ? "All Bookings" : filter.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by vendor name, category, or stall code (e.g. A-01)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-900 focus:border-[#E23744] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Booking List */}
                <div className="space-y-3">
                  {filteredBookings.map((row) => {
                    const priced = quote(row.stallPrice);
                    return (
                      <div
                        key={row.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-sm text-slate-900">
                                {row.businessName}
                              </span>
                              {row.source === "yours" && (
                                <span className="px-2 py-0.5 rounded bg-[#FFF0F1] text-[#C81E2B] text-[10px] font-bold border border-[#E23744]/25">
                                  Your Preview Stall
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {row.category} · {row.stallName}
                              {row.stallNumber && (
                                <span className="font-bold text-[#E23744]"> · Slot {row.stallNumber}</span>
                              )}
                            </p>
                          </div>

                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusClass(row.status)}`}>
                            {statusLabel(row.status)}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-50 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {row.status === "confirmed" && row.balancePaid
                              ? `Fee recorded: ${inr(priced.stallPrice)} paid to you in full.`
                              : row.status === "confirmed"
                              ? `Deposit recorded ${inr(priced.deposit)}. Balance ${inr(priced.balance)} due.`
                              : row.status === "pending_approval"
                              ? "Slot requested. Nothing charged until approved."
                              : row.status === "waitlist"
                              ? "Waiting for slot opening."
                              : statusLabel(row.status)}
                          </span>
                          <span className="font-mono font-bold text-slate-900">{inr(row.stallPrice)}</span>
                        </div>

                        {/* Host Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                          {row.status === "pending_approval" && (
                            <button
                              type="button"
                              className="px-3.5 py-1.5 rounded-lg bg-[#E23744] text-white font-bold hover:bg-[#CB202D] transition shadow-xs"
                              onClick={() => void market.accept(row.id).then((r) => setNote(r.message))}
                            >
                              Accept Application
                            </button>
                          )}

                          {row.status === "waitlist" && (
                            <button
                              type="button"
                              className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 transition shadow-xs"
                              onClick={() => void market.offerWaitlist(row.id).then((r) => setNote(r.message))}
                            >
                              Offer Slot
                            </button>
                          )}

                          {row.status === "confirmed" && (
                            <>
                              <button
                                type="button"
                                className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                                  row.arrival === "in"
                                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                                onClick={() => market.setArrival(row.id, row.arrival === "in" ? null : "in")}
                              >
                                {row.arrival === "in" ? "Arrived ✓" : "Mark Arrived"}
                              </button>

                              <button
                                type="button"
                                className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                                  row.arrival === "no_show"
                                    ? "bg-red-50 border-red-300 text-red-800"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                                onClick={() => market.setArrival(row.id, row.arrival === "no_show" ? null : "no_show")}
                              >
                                {row.arrival === "no_show" ? "Marked No-Show" : "No-Show"}
                              </button>
                            </>
                          )}

                          {row.status !== "declined" && row.status !== "cancelled" && (
                            <button
                              type="button"
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-bold transition"
                              onClick={() => void market.decline(row.id).then((r) => setNote(r.message))}
                            >
                              {row.status === "confirmed" ? "Remove & Refund" : "Decline"}
                            </button>
                          )}

                          <button
                            type="button"
                            className="px-2.5 py-1.5 text-slate-400 hover:text-red-600 text-xs transition"
                            onClick={() => {
                              market.blockStall(event.host.id, row.businessName);
                              setNote(`${row.businessName} has been blocked from booking with ${event.host.name}.`);
                            }}
                          >
                            Block
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {filteredBookings.length === 0 && (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <p className="text-xs text-slate-500">No bookings match the selected criteria.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GATE CONTROL & QR SCANNER */}
          {activeTab === "gate" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECE5D8] bg-white px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-slate-900">Live Event Booking Check-In Terminal</p>
                  <p className="text-[11px] text-slate-500">Validates passes issued from the storefront, ticket checkout, and visitor pass desk.</p>
                </div>
                <Link
                  href={`/events/${event.slug}/scan`}
                  className="px-3.5 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition"
                >
                  Open Full-Screen Turnstile Scanner →
                </Link>
              </div>
              {gatePlanData ? (
                <CameraGateScanner
                  planData={gatePlanData}
                  onCheckInSuccess={(updated) => {
                    setGatePlanData((prev) =>
                      prev
                        ? {
                            ...prev,
                            bookings: prev.bookings.map((b) => (b.id === updated.id ? updated : b)),
                          }
                        : prev
                    );
                  }}
                />
              ) : gatePlanLoading ? (
                <div className="rounded-2xl border border-[#ECE5D8] bg-white p-8 text-center text-xs text-slate-500">
                  Loading live event passes and bookings…
                </div>
              ) : (
                <GateAccessScanner
                  eventId={event.id}
                  eventSlug={event.slug}
                  eventTitle={event.title}
                  venueName={event.venue.name}
                  eventDate={event.date}
                />
              )}
            </div>
          )}

          {/* TAB 5: FINANCIAL & GST AUDIT REPORT */}
          {activeTab === "reports" && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                      Audited Financial Record
                    </span>
                    <span className="text-xs text-slate-400 font-mono">SAC: 998596</span>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 mt-1">
                    GST &amp; Financial Settlement Report
                  </h2>
                  <p className="text-xs text-slate-500">
                    Compliant exhibition services invoice ledger for GST return filing and business financial audit.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-[#E23744] transition flex items-center gap-1.5 self-start"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Print Tax Invoice / Audit</span>
                </button>
              </div>

              {/* Tax Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Taxable Service Value
                  </span>
                  <span className="text-2xl font-black text-slate-900 font-mono">{inr(baseTaxable)}</span>
                  <p className="text-[11px] text-slate-500">Net stall reservation fees</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Total GST @ 18%
                  </span>
                  <span className="text-2xl font-black text-[#E23744] font-mono">{inr(totalGST)}</span>
                  <p className="text-[11px] text-slate-500">CGST (9%): {inr(cgst)} · SGST (9%): {inr(sgst)}</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
                    Gross Host Payout Realized
                  </span>
                  <span className="text-2xl font-black text-emerald-700 font-mono">{inr(realizedGMV)}</span>
                  <p className="text-[11px] text-emerald-600">T+0 direct merchant payout</p>
                </div>
              </div>

              {/* Legal & Compliance Ledger Details */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3">Stall Code &amp; Business</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Taxable Value</th>
                      <th className="p-3">CGST (9%)</th>
                      <th className="p-3">SGST (9%)</th>
                      <th className="p-3 text-right">Total Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {confirmedRows.map((row) => {
                      const itemBase = Math.round(row.stallPrice / 1.18);
                      const itemGST = row.stallPrice - itemBase;
                      const itemCGST = Math.round(itemGST / 2);
                      const itemSGST = itemGST - itemCGST;
                      return (
                        <tr key={row.id} className="hover:bg-slate-50">
                          <td className="p-3">
                            <span className="font-bold text-slate-900">{row.businessName}</span>
                            <span className="text-[11px] text-slate-400 block font-mono">
                              Slot: {row.stallNumber || row.stallName}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600">{row.category}</td>
                          <td className="p-3 font-mono">{inr(itemBase)}</td>
                          <td className="p-3 font-mono text-slate-500">{inr(itemCGST)}</td>
                          <td className="p-3 font-mono text-slate-500">{inr(itemSGST)}</td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">{inr(row.stallPrice)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">Tax Compliance Declaration:</p>
                <p>
                  This statement is generated automatically by Gate Event Commerce Suite. SAC Code 998596 corresponds to Exhibition, Fair and Event Organizing Services under the Central Goods and Services Tax Act, 2017. Input Tax Credit (ITC) eligibility is subject to vendor GSTIN verification.
                </p>
              </div>
            </div>
          )}

          {/* TAB 6: BROADCAST ANNOUNCEMENTS & ENTERTAINMENT SHOWS */}
          {activeTab === "announcements" && (
            <div className="space-y-6">
              {/* Broadcast Form */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Broadcast Stall Announcement</h2>
                  <p className="text-xs text-slate-500">
                    Send an official operational notice to all confirmed stall holders at {event.title}.
                  </p>
                </div>

                <textarea
                  className={`${field} min-h-24 text-xs`}
                  value={announcementText}
                  maxLength={500}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  placeholder="e.g. Loading bay gate B is open from 8:00 AM. 15A high-power connections are live on North Wing..."
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-400 font-mono">
                    {500 - announcementText.length} characters left
                  </span>
                  <button
                    type="button"
                    disabled={!announcementText.trim()}
                    className="px-4 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold hover:bg-[#CB202D] transition shadow-xs disabled:opacity-50"
                    onClick={() => {
                      void market.announce(event.id, announcementText).then((res) => {
                        setNote(res.message);
                        if (res.ok) setAnnouncementText("");
                      });
                    }}
                  >
                    Broadcast Notice to Vendors
                  </button>
                </div>

                {/* Published Announcements List */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">Published Announcements:</span>
                  <ul className="space-y-2">
                    {market.state.announcements
                      .filter((a) => a.eventId === event.id)
                      .map((a) => (
                        <li key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-medium">
                          {a.text}
                        </li>
                      ))}
                    {event.board.map((b) => (
                      <li key={b} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800">
                        {b}
                      </li>
                    ))}
                    {market.state.announcements.filter((a) => a.eventId === event.id).length === 0 && event.board.length === 0 && (
                      <p className="text-xs text-slate-400">No broadcast announcements published yet.</p>
                    )}
                  </ul>
                </div>
              </div>

              {/* Show & Entertainment Artists */}
              {event.shows.length > 0 && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900">Live Stage &amp; Entertainment Slots</h2>
                    <p className="text-xs text-slate-500">
                      Manage verified performers, acoustic musicians, and sound crews for the main stage.
                    </p>
                  </div>

                  <ul className="space-y-3">
                    {event.shows.map((show) => {
                      const assigned = market.state.showBooked[show.id];
                      const partner = assigned?.partner ?? show.partner;
                      const options = market.partners.filter((item) => item.roles.includes(show.role));
                      return (
                        <li key={show.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-black text-sm text-slate-900">{show.role}</p>
                            <p className="text-slate-500">
                              {partner ? `Artist: ${partner}` : "Open Performance Slot"}
                              {assigned?.fee || show.fee ? ` · Budget: ${inr(assigned?.fee ?? show.fee ?? 0)}` : ""}
                            </p>
                          </div>

                          {partner ? (
                            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] self-start sm:self-auto">
                              Confirmed Performer ✓
                            </span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <select
                                className={`${field} text-xs py-1.5`}
                                value={partnerByShow[show.id] ?? options[0]?.id ?? ""}
                                onChange={(e) =>
                                  setPartnerByShow((curr) => ({ ...curr, [show.id]: e.target.value }))
                                }
                              >
                                {options.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name} (from {inr(opt.feeFrom)})
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-[#E23744] transition shrink-0"
                                onClick={() => {
                                  const partnerId = partnerByShow[show.id] ?? options[0]?.id;
                                  const picked = options.find((o) => o.id === partnerId);
                                  if (!picked) return;
                                  void market.assignShow(show.id, picked.name, picked.feeFrom).then((r) => setNote(r.message));
                                }}
                              >
                                Assign
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function HostEventPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading Host Workspace...</div>}>
      <HostEventContent />
    </Suspense>
  );
}
