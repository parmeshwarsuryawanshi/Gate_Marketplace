"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import type { EventPlan, LayoutItem } from "@/lib/event-planner/types";
import { formatPaise } from "@/lib/event-planner/calculations";

interface PublicInteractiveMapProps {
  plan: EventPlan;
  items: LayoutItem[];
  selectedStallId?: string | null;
  onSelectStall?: (stall: LayoutItem) => void;
  sessionId?: string;
  mode?: "stalls" | "tickets" | "attendee";
  onSelectZone?: (zoneName: string) => void;
  searchQuery?: string;
  bookmarkedIds?: string[];
  theme?: "dark" | "light";
}

export function PublicInteractiveMap({
  plan,
  items,
  selectedStallId,
  onSelectStall,
  sessionId,
  mode = "stalls",
  onSelectZone,
  searchQuery = "",
  bookmarkedIds = [],
  theme = "dark",
}: PublicInteractiveMapProps) {
  const isLight = theme === "light";
  const containerRef = useRef<HTMLDivElement>(null);

  // Zoom & Pan State
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Hover Tooltip State
  const [hoveredItem, setHoveredItem] = useState<LayoutItem | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Filter State
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "available">("all");

  // Coordinate scaling: venue dimensions in feet converted to canvas pixels
  const venueW = plan.venueWidthFt || 200;
  const venueH = plan.venueDepthFt || 150;

  // Scale: 6 pixels per foot for crisp vector rendering
  const SCALE = 6;
  const mapW = venueW * SCALE;
  const mapH = venueH * SCALE;
  const PADDING = 60; // border margin for rulers & gates
  const canvasW = mapW + PADDING * 2;
  const canvasH = mapH + PADDING * 2;

  // Auto-fit ground on mount
  useEffect(() => {
    function fitMap() {
      if (!containerRef.current) return;
      const cW = containerRef.current.clientWidth;
      const cH = containerRef.current.clientHeight || 520;
      const scaleX = (cW - 24) / canvasW;
      const scaleY = (cH - 24) / canvasH;
      const initialZoom = Math.min(1.2, Math.max(0.35, Number(Math.min(scaleX, scaleY).toFixed(2))));
      setZoom(initialZoom);
      setPan({
        x: Math.round((cW - canvasW * initialZoom) / 2),
        y: Math.round((cH - canvasH * initialZoom) / 2),
      });
    }

    const timer = setTimeout(fitMap, 80);
    window.addEventListener("resize", fitMap);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", fitMap);
    };
  }, [canvasW, canvasH]);

  // Global mouse listeners for fluid panning with RAF throttling
  useEffect(() => {
    if (!isPanning) return;
    let rafId: number | null = null;
    function handleMove(e: MouseEvent) {
      if (rafId !== null) return;
      const nextX = e.clientX - panStart.x;
      const nextY = e.clientY - panStart.y;
      rafId = requestAnimationFrame(() => {
        setPan({ x: nextX, y: nextY });
        rafId = null;
      });
    }
    function handleUp() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      setIsPanning(false);
    }
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [isPanning, panStart]);

  // Wheel zoom & trackpad pan
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setZoom((z) => Math.min(2.5, Math.max(0.35, Number((z + delta).toFixed(2)))));
      } else {
        setPan((p) => ({
          x: p.x - e.deltaX,
          y: p.y - e.deltaY,
        }));
      }
    }
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  // Filtered stalls
  const allStalls = useMemo(() => items.filter((i) => i.kind === "stall"), [items]);
  const roads = useMemo(() => items.filter((i) => i.kind === "road"), [items]);
  const stages = useMemo(() => items.filter((i) => i.kind === "stage"), [items]);
  const gates = useMemo(() => items.filter((i) => i.kind === "gate" || i.kind === "exit"), [items]);
  const facilities = useMemo(
    () => items.filter((i) => ["food", "wc", "park", "seat", "deco", "box", "oval"].includes(i.kind)),
    [items]
  );

  const availableCount = allStalls.filter((s) => {
    const isBooked = s.status === "booked";
    const isReserved = s.status === "reserved" && s.holdExpiresAt && new Date(s.holdExpiresAt).getTime() > Date.now();
    return !isBooked && !isReserved;
  }).length;

  // Determine stall status
  function getEffectiveStallStatus(stall: LayoutItem): "available" | "mine" | "held" | "booked" {
    if (stall.status === "booked") return "booked";
    const now = Date.now();
    const hasHold = stall.status === "reserved" && stall.holdExpiresAt && new Date(stall.holdExpiresAt).getTime() > now;
    if (hasHold) {
      if (stall.heldBy && stall.heldBy === sessionId) return "mine";
      return "held";
    }
    return "available";
  }

  // Handle Pan Click
  function handleMouseDown(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest("[data-clickable='true']")) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  }

  function handleFitView() {
    if (!containerRef.current) return;
    const cW = containerRef.current.clientWidth;
    const cH = containerRef.current.clientHeight || 520;
    const scaleX = (cW - 24) / canvasW;
    const scaleY = (cH - 24) / canvasH;
    const bestZoom = Math.min(1.2, Math.max(0.35, Number(Math.min(scaleX, scaleY).toFixed(2))));
    setZoom(bestZoom);
    setPan({
      x: Math.round((cW - canvasW * bestZoom) / 2),
      y: Math.round((cH - canvasH * bestZoom) / 2),
    });
  }

  return (
    <div
      className={`relative rounded-3xl border overflow-hidden flex flex-col select-none ${
        isLight
          ? "bg-white border-zinc-200 shadow-sm text-zinc-900"
          : "bg-[#070B14] border-slate-800 shadow-2xl text-slate-100"
      }`}
    >
      {/* ---------------- TOP CONTROL BAR ---------------- */}
      <div
        className={`backdrop-blur-md border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3 z-20 ${
          isLight
            ? "bg-white/95 border-zinc-200"
            : "bg-slate-900/90 border-slate-800/80"
        }`}
      >
        {/* Left: Venue info & Quick stats */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${isLight ? "bg-emerald-500" : "bg-emerald-400"}`} />
            <span className={`font-bold text-xs ${isLight ? "text-zinc-900" : "text-white"}`}>
              Live 2D Venue Map
            </span>
          </div>
          <span className={`hidden sm:inline ${isLight ? "text-zinc-300" : "text-slate-600"}`}>|</span>
          <p className={`text-[11px] hidden sm:inline ${isLight ? "text-zinc-500" : "text-slate-400"}`}>
            <span className={`font-semibold ${isLight ? "text-zinc-800" : "text-slate-200"}`}>
              {venueW} × {venueH} ft
            </span>{" "}
            ({(venueW * venueH).toLocaleString()} sq ft) ·{" "}
            <span className={`font-bold ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>
              {mode === "attendee" ? `${allStalls.length} Exhibitor Booths` : `${availableCount} of ${allStalls.length} Stalls Open`}
            </span>
          </p>
        </div>

        {/* Center: Status Legend */}
        <div className="flex items-center gap-3 text-[11px] font-medium">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-3 h-3 rounded-md border shadow-xs ${
                isLight ? "bg-emerald-50 border-emerald-500" : "bg-emerald-500/20 border-emerald-400"
              }`}
            />
            <span className={isLight ? "text-emerald-800" : "text-emerald-300"}>
              {mode === "attendee" ? "Open Booth" : "Available"}
            </span>
          </div>
          {mode !== "attendee" && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-amber-500/30 border border-amber-400 animate-pulse" />
                <span className={isLight ? "text-amber-700" : "text-amber-300"}>In Checkout</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-3 h-3 rounded-md border ${
                    isLight ? "bg-zinc-200 border-zinc-300" : "bg-slate-800 border-slate-700"
                  }`}
                />
                <span className={isLight ? "text-zinc-500" : "text-slate-400"}>Sold</span>
              </div>
            </>
          )}
          <div className="flex items-center gap-1.5">
            <span
              className={`w-3 h-3 rounded-md border shadow-sm ${
                isLight ? "bg-[#E23744] border-[#E23744]" : "bg-[#E23744] border-[#E23744]/25"
              }`}
            />
            <span className={`font-bold ${isLight ? "text-[#E23744]" : "text-indigo-300"}`}>Selected</span>
          </div>
        </div>

        {/* Right: Zoom & Navigation Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFitView}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${
              isLight
                ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200"
                : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
            }`}
            title="Fit full venue to screen"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            <span>Fit Map</span>
          </button>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
            className={`w-7 h-7 rounded-lg font-bold flex items-center justify-center border transition cursor-pointer text-xs ${
              isLight
                ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-zinc-200"
                : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
            }`}
            title="Zoom out"
          >
            -
          </button>
          <span className={`font-mono text-xs font-bold w-10 text-center ${isLight ? "text-zinc-700" : "text-slate-300"}`}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
            className={`w-7 h-7 rounded-lg font-bold flex items-center justify-center border transition cursor-pointer text-xs ${
              isLight
                ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-zinc-200"
                : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
            }`}
            title="Zoom in"
          >
            +
          </button>
        </div>
      </div>

      {/* ---------------- MAP CANVAS WORKSPACE ---------------- */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className={`relative w-full h-[500px] md:h-[560px] overflow-hidden flex items-center justify-center ${
          isLight ? "bg-[#F1F5F9]" : "bg-[#070B14]"
        } ${isPanning ? "cursor-grabbing" : "cursor-grab"}`}
      >
        {/* Transformable Canvas Surface */}
        <div
          style={{
            width: canvasW,
            height: canvasH,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "0 0",
            willChange: isPanning ? "transform" : "auto",
          }}
          className="relative shrink-0 pointer-events-auto"
        >
          {/* Ground Plot Floor (Asphalt/Plaza architectural grid) */}
          <div
            style={{
              left: PADDING,
              top: PADDING,
              width: mapW,
              height: mapH,
            }}
            className={`absolute rounded-2xl border-2 overflow-hidden ${
              isLight
                ? "border-zinc-300 bg-white shadow-lg"
                : "border-slate-700/80 bg-radial from-slate-900/90 to-[#0B0F19] shadow-2xl"
            }`}
          >
            {/* Subtle Architectural Grid Lines */}
            <div
              className={`absolute inset-0 pointer-events-none ${isLight ? "opacity-50" : "opacity-20"}`}
              style={{
                backgroundImage: isLight
                  ? `
                    linear-gradient(to right, rgba(148, 163, 184, 0.2) 1px, transparent 1px),
                    linear-gradient(to bottom, rgba(148, 163, 184, 0.2) 1px, transparent 1px)
                  `
                  : `
                    linear-gradient(to right, rgba(99, 102, 241, 0.3) 1px, transparent 1px),
                    linear-gradient(to bottom, rgba(99, 102, 241, 0.3) 1px, transparent 1px)
                  `,
                backgroundSize: `${20 * SCALE}px ${20 * SCALE}px`,
              }}
            />

            {/* Perimeter Compass Indicators */}
            <span
              className={`absolute top-2 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold tracking-widest px-3 py-0.5 rounded-full border ${
                isLight
                  ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                  : "text-emerald-400/80 bg-slate-900/90 border-emerald-500/30"
              }`}
            >
              ← NORTH BOUNDARY: {venueW} FT →
            </span>
            <span
              className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold tracking-widest px-3 py-0.5 rounded-full border ${
                isLight
                  ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                  : "text-emerald-400/80 bg-slate-900/90 border-emerald-500/30"
              }`}
            >
              ← SOUTH BOUNDARY: {venueW} FT →
            </span>
            <span
              style={{ writingMode: "vertical-rl" }}
              className={`absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-mono font-bold tracking-widest px-1 py-3 rounded-full border ${
                isLight
                  ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                  : "text-emerald-400/80 bg-slate-900/90 border-emerald-500/30"
              }`}
            >
              WEST: {venueH} FT
            </span>
            <span
              style={{ writingMode: "vertical-rl" }}
              className={`absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-mono font-bold tracking-widest px-1 py-3 rounded-full border ${
                isLight
                  ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                  : "text-emerald-400/80 bg-slate-900/90 border-emerald-500/30"
              }`}
            >
              EAST: {venueH} FT
            </span>
          </div>

          {/* 1. ROADS & WALKING PROMENADES (Draw underneath) */}
          {roads.map((road) => (
            <div
              key={road.id}
              style={{
                left: PADDING + road.x * SCALE,
                top: PADDING + road.y * SCALE,
                width: road.w * SCALE,
                height: road.h * SCALE,
              }}
              className={`absolute rounded-lg border pointer-events-none flex items-center justify-center overflow-hidden z-1 ${
                isLight ? "bg-zinc-200/80 border-zinc-300" : "bg-slate-800/80 border-slate-700/60"
              }`}
            >
              <div
                className="w-full h-full opacity-30"
                style={{
                  backgroundImage: isLight
                    ? "radial-gradient(#64748B 1px, transparent 1px)"
                    : "radial-gradient(#94A3B8 1px, transparent 1px)",
                  backgroundSize: "8px 8px",
                }}
              />
              <span className={`absolute font-mono text-[9px] font-bold uppercase tracking-wider ${isLight ? "text-zinc-600" : "text-slate-400"}`}>
                {road.label || "Avenue Walkway"}
              </span>
            </div>
          ))}

          {/* 2. STAGES & PERFORMANCE ZONES */}
          {stages.map((stage) => (
            <div
              key={stage.id}
              data-clickable={mode === "tickets" ? "true" : undefined}
              onClick={() => mode === "tickets" && onSelectZone && onSelectZone("VIP Pit / Stage Front")}
              style={{
                left: PADDING + stage.x * SCALE,
                top: PADDING + stage.y * SCALE,
                width: stage.w * SCALE,
                height: stage.h * SCALE,
              }}
              className={`absolute rounded-xl border-2 shadow-xl flex flex-col items-center justify-center p-2 z-5 text-center ${
                isLight
                  ? "bg-linear-to-b from-rose-50 via-amber-50 to-white border-[#E23744] text-zinc-900"
                  : "bg-linear-to-b from-indigo-950 via-purple-950 to-slate-950 border-[#E23744]/40/80 text-white"
              } ${
                mode === "tickets" ? "cursor-pointer hover:ring-2 hover:ring-[#E23744]/50" : ""
              }`}
            >
              <div
                className={`w-full flex items-center justify-between text-[8px] font-mono border-b pb-0.5 mb-1 ${
                  isLight ? "text-[#E23744] border-red-200" : "text-indigo-300 border-[#E23744]/40"
                }`}
              >
                <span>STAGE RIG</span>
                <span>{stage.w}×{stage.h} FT</span>
              </div>
              <span className="text-base">🎤</span>
              <p className={`font-bold text-xs leading-tight mt-0.5 ${isLight ? "text-zinc-900" : "text-white"}`}>
                {stage.label || "Main Stage"}
              </p>
              {mode === "tickets" && (
                <span
                  className={`mt-1 px-2 py-0.5 text-[8px] font-bold rounded-full ${
                    isLight ? "bg-[#E23744] text-white" : "bg-[#E23744]/40 text-indigo-200"
                  }`}
                >
                  Click for VIP Stage Pass
                </span>
              )}
            </div>
          ))}

          {/* 3. GATES & EXITS */}
          {gates.map((gate) => {
            const isEntry = gate.kind === "gate";
            return (
              <div
                key={gate.id}
                style={{
                  left: PADDING + gate.x * SCALE,
                  top: PADDING + gate.y * SCALE,
                  width: gate.w * SCALE,
                  height: gate.h * SCALE,
                }}
                className={`absolute rounded-lg border-2 flex items-center justify-center text-center font-bold text-[9px] z-6 shadow-md ${
                  isLight
                    ? isEntry
                      ? "bg-emerald-100 border-emerald-600 text-emerald-900"
                      : "bg-rose-100 border-rose-500 text-rose-900"
                    : isEntry
                    ? "bg-emerald-950 border-emerald-500 text-emerald-300"
                    : "bg-rose-950 border-rose-500 text-rose-300"
                }`}
              >
                <span>{isEntry ? "🚪 " : "🚨 "}</span>
                <span className="truncate">{gate.label}</span>
              </div>
            );
          })}

          {/* 4. FACILITIES (Food court, WC, Seating, Photo booths) */}
          {facilities.map((fac) => (
            <div
              key={fac.id}
              data-clickable={mode === "tickets" ? "true" : undefined}
              onClick={() => mode === "tickets" && onSelectZone && onSelectZone(fac.label)}
              style={{
                left: PADDING + fac.x * SCALE,
                top: PADDING + fac.y * SCALE,
                width: fac.w * SCALE,
                height: fac.h * SCALE,
              }}
              className={`absolute rounded-xl border shadow-sm p-2 flex flex-col items-center justify-center text-center z-4 ${
                isLight
                  ? "border-amber-200 bg-amber-50/90 text-zinc-900"
                  : "border-slate-700 bg-slate-900/90 text-slate-200"
              } ${mode === "tickets" ? "cursor-pointer hover:border-[#E23744]" : ""}`}
            >
              <span className="text-sm">
                {fac.kind === "food" ? "🍔" : fac.kind === "wc" ? "🚻" : fac.kind === "seat" ? "🪑" : "📸"}
              </span>
              <p className={`font-bold text-[10px] mt-0.5 truncate max-w-full ${isLight ? "text-zinc-900" : "text-slate-200"}`}>
                {fac.label}
              </p>
              <p className={`font-mono text-[8px] ${isLight ? "text-zinc-500" : "text-slate-500"}`}>
                {fac.w}×{fac.h} ft
              </p>
            </div>
          ))}

          {/* 5. INTERACTIVE STALLS (The BookMyShow Core) */}
          {allStalls.map((stall) => {
            const status = getEffectiveStallStatus(stall);
            const isSelected = selectedStallId === stall.id;
            const isAvailable = status === "available";
            const isHeldByMe = status === "mine";
            const isHeldByOther = status === "held";
            const isBooked = status === "booked";

            const isBookmarked = bookmarkedIds.includes(stall.id);
            const q = searchQuery.trim().toLowerCase();
            const isSearchMatch =
              !q ||
              stall.label.toLowerCase().includes(q) ||
              (stall.vendorName && stall.vendorName.toLowerCase().includes(q)) ||
              (stall.vendorCategory && stall.vendorCategory.toLowerCase().includes(q));

            // Filter visibility
            if (statusFilter === "available" && !isAvailable && !isHeldByMe) return null;

            const attendeeCardClasses = isLight
              ? isSelected
                ? "bg-red-50 border-[#E23744] ring-4 ring-[#E23744]/25 shadow-xl scale-[1.04] z-30 cursor-pointer"
                : isSearchMatch
                ? "bg-white border-emerald-500 hover:border-[#E23744] hover:bg-red-50/30 hover:scale-[1.02] shadow-md cursor-pointer"
                : "opacity-35 border-zinc-200 bg-zinc-100 cursor-pointer"
              : isSelected
              ? "bg-[#E23744]/40 border-[#E23744]/25 ring-4 ring-indigo-400/60 shadow-2xl scale-[1.04] z-30 cursor-pointer"
              : isSearchMatch
              ? "bg-slate-900/95 border-emerald-500/70 hover:border-white hover:bg-emerald-950/40 hover:scale-[1.02] shadow-md cursor-pointer"
              : "opacity-35 border-slate-800 bg-slate-950 cursor-pointer";

            const stallCardClasses = isLight
              ? isSelected
                ? "bg-red-50 border-[#E23744] ring-4 ring-[#E23744]/25 shadow-xl scale-[1.03] z-30 cursor-pointer"
                : isHeldByMe
                ? "bg-cyan-50 border-cyan-500 ring-2 ring-cyan-400/40 shadow-md cursor-pointer"
                : isHeldByOther
                ? "bg-amber-50 border-amber-400 opacity-85 cursor-not-allowed"
                : isBooked
                ? "bg-zinc-100 border-zinc-300 opacity-65 cursor-not-allowed"
                : "bg-white border-emerald-500 hover:border-[#E23744] hover:scale-[1.02] shadow-sm cursor-pointer"
              : isSelected
              ? "bg-[#E23744]/30 border-[#E23744]/25 ring-4 ring-indigo-400/50 shadow-2xl scale-[1.03] z-30 cursor-pointer"
              : isHeldByMe
              ? "bg-cyan-950/80 border-cyan-400 ring-2 ring-cyan-400/40 shadow-xl cursor-pointer"
              : isHeldByOther
              ? "bg-amber-950/60 border-amber-500/70 opacity-80 cursor-not-allowed"
              : isBooked
              ? "bg-slate-900/90 border-slate-800 opacity-60 cursor-not-allowed"
              : "bg-slate-900/95 border-emerald-500/70 hover:border-white hover:bg-emerald-950/40 hover:scale-[1.02] shadow-md cursor-pointer";

            return (
              <div
                key={stall.id}
                data-clickable="true"
                onClick={(e) => {
                  e.stopPropagation();
                  if ((mode === "attendee" || isAvailable || isHeldByMe) && onSelectStall) {
                    onSelectStall(stall);
                  }
                }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const containerRect = containerRef.current?.getBoundingClientRect();
                  if (containerRect) {
                    setTooltipPos({
                      x: rect.left - containerRect.left + rect.width / 2,
                      y: rect.top - containerRect.top - 10,
                    });
                  }
                  setHoveredItem(stall);
                }}
                onMouseLeave={() => setHoveredItem(null)}
                style={{
                  left: PADDING + stall.x * SCALE,
                  top: PADDING + stall.y * SCALE,
                  width: stall.w * SCALE,
                  height: stall.h * SCALE,
                }}
                className={`absolute rounded-xl border-2 transition-all duration-150 z-10 flex flex-col justify-between p-1.5 overflow-hidden ${
                  mode === "attendee" ? attendeeCardClasses : stallCardClasses
                }`}
              >
                {/* Stall Header: Code & Status */}
                <div className="flex items-center justify-between leading-none">
                  <span
                    className={`font-mono text-[10px] font-black flex items-center gap-1 ${
                      isLight
                        ? isSelected
                          ? "text-[#E23744]"
                          : "text-zinc-900"
                        : isSelected
                        ? "text-indigo-200"
                        : isHeldByMe
                        ? "text-cyan-300"
                        : isAvailable
                        ? "text-white"
                        : "text-slate-400"
                    }`}
                  >
                    <span>{stall.label}</span>
                    {isBookmarked && <span className="text-[9px]">❤️</span>}
                  </span>
                  {isSelected ? (
                    <span className={`w-2 h-2 rounded-full animate-ping ${isLight ? "bg-[#E23744]" : "bg-indigo-400"}`} />
                  ) : mode !== "attendee" && isHeldByOther ? (
                    <span className="text-[8px] font-bold text-amber-500">⏳ Hold</span>
                  ) : mode !== "attendee" && isBooked ? (
                    <span className={`text-[8px] font-bold ${isLight ? "text-zinc-400" : "text-slate-500"}`}>Sold</span>
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </div>

                {/* Stall Body */}
                <div className="my-auto text-center">
                  {mode === "attendee" ? (
                    <p
                      className={`text-[9px] font-bold truncate px-0.5 ${
                        isLight ? "text-zinc-700" : "text-slate-200"
                      }`}
                    >
                      {stall.vendorName || stall.vendorCategory || "Artisan Booth"}
                    </p>
                  ) : isBooked ? (
                    <p className={`text-[8px] font-medium truncate ${isLight ? "text-zinc-500" : "text-slate-500"}`}>
                      {stall.vendorName || "Booked"}
                    </p>
                  ) : isHeldByOther ? (
                    <p className="text-[8px] font-bold text-amber-500">In Cart</p>
                  ) : (
                    <p
                      className={`font-mono font-black text-[10px] ${
                        isLight
                          ? isSelected
                            ? "text-[#E23744]"
                            : "text-emerald-700"
                          : isSelected
                          ? "text-indigo-200 font-extrabold"
                          : "text-emerald-400"
                      }`}
                    >
                      {formatPaise(stall.price || 0)}
                    </p>
                  )}
                </div>

                {/* Stall Footer: Size */}
                <div className={`flex items-center justify-between text-[7px] font-mono ${isLight ? "text-zinc-400" : "text-slate-400"}`}>
                  <span>{stall.w}×{stall.h} ft</span>
                  <span>{stall.w * stall.h} sqft</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ---------------- HOVER TOOLTIP ---------------- */}
        {hoveredItem && (
          <div
            style={{
              left: tooltipPos.x,
              top: tooltipPos.y,
              transform: "translate(-50%, -100%)",
            }}
            className={`absolute pointer-events-none z-50 rounded-xl shadow-2xl border p-2.5 text-xs whitespace-nowrap min-w-[175px] ${
              isLight ? "bg-white text-zinc-900 border-zinc-200" : "bg-slate-900 text-white border-slate-700"
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-1 mb-1.5 ${isLight ? "border-zinc-100" : "border-slate-800"}`}>
              <span className={`font-mono font-bold text-sm ${isLight ? "text-[#E23744]" : "text-indigo-400"}`}>
                {hoveredItem.label}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                  isLight
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : hoveredItem.status === "booked"
                    ? "bg-slate-800 text-slate-400"
                    : hoveredItem.status === "reserved"
                    ? "bg-amber-900/60 text-amber-300"
                    : "bg-emerald-900/60 text-emerald-300"
                }`}
              >
                {mode === "attendee" ? hoveredItem.vendorCategory || "Exhibitor" : hoveredItem.status || "available"}
              </span>
            </div>
            <div className={`space-y-0.5 text-[11px] ${isLight ? "text-zinc-600" : "text-slate-300"}`}>
              {hoveredItem.vendorName && (
                <p className={`font-bold truncate max-w-[190px] ${isLight ? "text-zinc-900" : "text-white"}`}>
                  {hoveredItem.vendorName}
                </p>
              )}
              <p>
                <span className="opacity-70">Dimensions:</span> {hoveredItem.w} × {hoveredItem.h} ft ({hoveredItem.w * hoveredItem.h} sq ft)
              </p>
              {mode !== "attendee" && (
                <p>
                  <span className="opacity-70">Stall Fee:</span>{" "}
                  <span className={`font-mono font-bold ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>
                    {formatPaise(hoveredItem.price || 0)}
                  </span>
                </p>
              )}
            </div>
            <p className={`mt-1.5 pt-1 border-t text-[9px] font-semibold ${isLight ? "border-zinc-100 text-[#E23744]" : "border-slate-800 text-indigo-300"}`}>
              {mode === "attendee" ? "Click booth for vendor & directions" : hoveredItem.status === "booked" ? "Stall is taken" : "Click to hold & reserve"}
            </p>
          </div>
        )}
      </div>

      {/* ---------------- MAP FOOTER TIPS ---------------- */}
      <div
        className={`px-4 py-2 border-t flex items-center justify-between text-[11px] ${
          isLight
            ? "bg-zinc-50 border-zinc-200 text-zinc-600"
            : "bg-slate-950 border-slate-800/80 text-slate-400"
        }`}
      >
        <div className="flex items-center gap-2">
          <span>💡</span>
          <span>
            {mode === "attendee"
              ? "Click any booth on the floor plan to see walking distance and vendor store."
              : "Click any available stall on the map to trigger an 8-minute reservation hold."}
          </span>
        </div>
        <div className={`hidden sm:flex items-center gap-2 font-mono text-[10px] ${isLight ? "text-zinc-400" : "text-slate-500"}`}>
          <span>Drag to pan</span>
          <span>•</span>
          <span>Scroll to zoom</span>
        </div>
      </div>
    </div>
  );
}
