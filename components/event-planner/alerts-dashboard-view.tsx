"use client";

import React, { useMemo } from "react";
import type {
  EventPlan,
  LayoutItem,
  Pass,
  BookingOrder,
  Expense,
  VendorContact,
  StaffMemberPlan,
  RiskItem,
  SponsorPlan,
  AlertItem,
} from "@/lib/event-planner/types";
import {
  calculateComfortableCapacity,
  calculateEntryTimeMinutes,
  calculatePnl,
  generateRankedAlerts,
  performLayoutChecks,
} from "@/lib/event-planner/calculations";
import { SuiteIcon } from "./suite-icons";

interface AlertsDashboardViewProps {
  plan: EventPlan;
  items: LayoutItem[];
  passes: Pass[];
  bookings: BookingOrder[];
  expenses: Expense[];
  vendors: VendorContact[];
  staff: StaffMemberPlan[];
  risks: RiskItem[];
  sponsors: SponsorPlan[];
  onNavigateTab: (tabKey: string) => void;
}

export function AlertsDashboardView({
  plan,
  items,
  passes,
  bookings,
  expenses,
  vendors,
  staff,
  risks,
  sponsors,
  onNavigateTab,
}: AlertsDashboardViewProps) {
  // P&L calculation
  const pnl = useMemo(() => {
    return calculatePnl(plan, items, passes, bookings, sponsors, expenses);
  }, [plan, items, passes, bookings, sponsors, expenses]);

  // Layout Checks & Capacity & Queue time
  const layoutChecks = useMemo(() => {
    return performLayoutChecks(plan, items);
  }, [plan, items]);

  const capacityStats = useMemo(() => {
    const comfortableCap = calculateComfortableCapacity(plan.venueWidthFt, plan.venueDepthFt, items);
    const entryGates = items.filter((i) => i.kind === "gate").length;
    const clearanceMin = calculateEntryTimeMinutes(
      plan.expectedAttendees,
      entryGates,
      plan.entryThroughputPerGatePerHour || 350
    );
    return { comfortableCap, entryGates, clearanceMin };
  }, [plan, items]);

  // Ranked Alerts
  const alerts: AlertItem[] = useMemo(() => {
    return generateRankedAlerts(
      plan,
      items,
      passes,
      bookings,
      expenses,
      sponsors,
      vendors,
      [],
      [],
      risks,
      layoutChecks
    );
  }, [plan, items, passes, bookings, expenses, sponsors, vendors, risks, layoutChecks]);

  // Total pass capacity and tickets sold
  const ticketStats = useMemo(() => {
    const totalCap = passes.reduce((sum, p) => sum + p.quantity, 0);
    const sold = bookings.reduce((sum, b) => sum + b.quantity, 0);
    const pct = totalCap > 0 ? Math.round((sold / totalCap) * 100) : 0;
    return { totalCap, sold, pct };
  }, [passes, bookings]);

  // Event Date Countdown
  const countdown = useMemo(() => {
    if (!plan.date) return { label: "Date Not Set", days: 0, sub: "Configure date in event settings" };
    const eventTime = new Date(plan.date).getTime();
    const now = Date.now();
    const diff = eventTime - now;

    if (diff < 0) {
      const daysAgo = Math.floor(Math.abs(diff) / (1000 * 60 * 60 * 24));
      return {
        label: "Event Concluded",
        days: daysAgo,
        sub: daysAgo === 0 ? "Happening today!" : `${daysAgo} day(s) ago`,
      };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return {
      label: "Countdown to Event",
      days,
      hours,
      sub: `${days} days, ${hours} hrs remaining`,
    };
  }, [plan.date]);

  // Stalls Progress
  const stallStats = useMemo(() => {
    const stalls = items.filter((i) => i.kind === "stall");
    const booked = stalls.filter((s) => s.status === "booked" || s.status === "reserved").length;
    const percent = stalls.length > 0 ? Math.round((booked / stalls.length) * 100) : 0;
    return { total: stalls.length, booked, percent };
  }, [items]);

  // Checklist Progress
  const safetyStats = useMemo(() => {
    const done = risks.filter((r) => r.status === "Done").length;
    const percent = risks.length > 0 ? Math.round((done / (risks.length || 1)) * 100) : 0;
    return { total: risks.length, done, percent };
  }, [risks]);

  const formatRupees = (paise: number) => {
    return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  };

  return (
    <div className="space-y-6">
      {/* =========================================================
          BANNER / COUNTDOWN + OVERVIEW
         ========================================================= */}
      <div className="bg-gradient-to-br from-[#FCF7EF] via-white to-[#FFF7F5] rounded-2xl p-6 md:p-7 border border-[#ECE5D8] text-slate-900 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFF0F1] text-[#E23744] border border-[#E23744]/20">
              <SuiteIcon name="festival" className="w-3.5 h-3.5" />
              {plan.type} Event
            </span>
            <span className="text-xs text-slate-300">·</span>
            <span className="text-xs font-medium text-slate-600">{plan.location || "Location TBD"}</span>
          </div>

          <h2 className="text-2xl md:text-3xl font-black mt-2 tracking-tight text-slate-900">{plan.name}</h2>
          <p className="text-xs text-slate-600 mt-1">
            Venue: {plan.venueWidthFt} × {plan.venueDepthFt} ft ({(plan.venueWidthFt * plan.venueDepthFt).toLocaleString()} sq ft) · Expected Attendees: {plan.expectedAttendees.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-2xl px-5 py-4 border border-[#ECE5D8] shadow-xs text-center min-w-[200px]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">{countdown.label}</p>
          <p className="text-3xl font-black text-slate-900 mt-1">
            {countdown.days}{" "}
            <span className="text-sm font-semibold text-slate-500">Days</span>
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{countdown.sub}</p>
        </div>
      </div>

      {/* =========================================================
          KEY OPERATIONAL METRIC CARDS
         ========================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Net Profit */}
        <div
          onClick={() => onNavigateTab("finance")}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition group"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500 uppercase">Projected Net Profit</span>
            <span className="text-slate-400 group-hover:text-[#E23744] transition">→</span>
          </div>
          <p
            className={`text-2xl font-black mt-1 ${
              pnl.projectedProfitPaise >= 0 ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {formatRupees(pnl.projectedProfitPaise)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cash in hand: {formatRupees(pnl.profitSoFarPaise)}
          </p>
        </div>

        {/* Stalls Occupancy */}
        <div
          onClick={() => onNavigateTab("stalls")}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition group"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500 uppercase">Stalls Booked</span>
            <span className="text-slate-400 group-hover:text-[#E23744] transition">→</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{stallStats.booked}</span>
            <span className="text-xs text-slate-400">of {stallStats.total}</span>
            <span className="text-xs font-bold text-emerald-600 ml-auto">{stallStats.percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${stallStats.percent}%` }} />
          </div>
        </div>

        {/* Tickets Sold */}
        <div
          onClick={() => onNavigateTab("tickets")}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition group"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500 uppercase">Tickets Sold</span>
            <span className="text-slate-400 group-hover:text-[#E23744] transition">→</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{ticketStats.sold}</span>
            <span className="text-xs text-slate-400">of {ticketStats.totalCap}</span>
            <span className="text-xs font-bold text-[#E23744] ml-auto">{ticketStats.pct}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#E23744] rounded-full"
              style={{ width: `${Math.min(100, ticketStats.pct)}%` }}
            />
          </div>
        </div>

        {/* Safety & Tasks */}
        <div
          onClick={() => onNavigateTab("team")}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition group"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500 uppercase">Safety Protocol</span>
            <span className="text-slate-400 group-hover:text-[#E23744] transition">→</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{safetyStats.done}</span>
            <span className="text-xs text-slate-400">of {safetyStats.total} done</span>
            <span className="text-xs font-bold text-emerald-600 ml-auto">{safetyStats.percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${safetyStats.percent}%` }} />
          </div>
        </div>
      </div>

      {/* =========================================================
          CRITICAL ATTENTION ALERTS (RED / AMBER / GREEN)
         ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <SuiteIcon name="alert" className="w-4 h-4 text-[#F59E0B]" />
              <span>Action Items &amp; Problem Alerts</span>
            </h3>
            <p className="text-xs text-slate-500">Ranked by severity: Critical issues require immediate resolution</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
            {alerts.length} item(s) logged
          </span>
        </div>

        <div className="space-y-2.5">
          {alerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">No alerts. Everything is on track!</p>
          ) : (
            alerts.map((alt, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 transition ${
                  alt.severity === "red"
                    ? "bg-red-50/70 border-red-200 text-red-900"
                    : alt.severity === "amber"
                    ? "bg-amber-50/70 border-amber-200 text-amber-900"
                    : "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                      alt.severity === "red"
                        ? "bg-[#E23744]"
                        : alt.severity === "amber"
                        ? "bg-[#F59E0B]"
                        : "bg-emerald-500"
                    }`}
                  />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/60">
                      {alt.category}
                    </span>
                    <p className="text-xs font-medium text-slate-800 mt-1">{alt.text}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* =========================================================
          VENUE CAPACITY & GATE CLEARANCE AUDIT
         ========================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Venue Capacity */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <SuiteIcon name="users" className="w-4 h-4 text-[#E23744]" />
              <span>Venue Crowd Capacity</span>
            </h4>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                plan.expectedAttendees > capacityStats.comfortableCap
                  ? "bg-red-100 text-red-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {plan.expectedAttendees > capacityStats.comfortableCap ? "Over Capacity" : "Safe Capacity"}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">
              {capacityStats.comfortableCap.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">Max Comfortable Visitors</span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Standard crowd safety formula: 10 sq ft open floor area per standing visitor + 6 sq ft per seated visitor (excluding roads and access gates).
            Expected attendees: <strong>{plan.expectedAttendees.toLocaleString()}</strong>.
          </p>
        </div>

        {/* Gate Throughput */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <SuiteIcon name="gate" className="w-4 h-4 text-[#E23744]" />
              <span>Entry Queue Clearance Time</span>
            </h4>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                capacityStats.clearanceMin > 60
                  ? "bg-red-100 text-red-700"
                  : capacityStats.clearanceMin > 30
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {capacityStats.clearanceMin} Minutes
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{capacityStats.clearanceMin} min</span>
            <span className="text-xs text-slate-500">to clear entry queues</span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            With {capacityStats.entryGates} entry gate(s) processing {plan.entryThroughputPerGatePerHour} attendees/hr, clearing {plan.expectedAttendees} expected visitors takes approximately {capacityStats.clearanceMin} minutes. (Recommended max: 45 min).
          </p>
        </div>
      </div>

      {/* =========================================================
          OPERATIONAL ROSTER COUNTS (Vendors, Staff, Sponsors)
         ========================================================= */}
      <div className="grid grid-cols-3 gap-4">
        <div
          onClick={() => onNavigateTab("team")}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition text-center"
        >
          <p className="text-xs font-semibold text-slate-500 uppercase">External Vendors</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{vendors.length}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Sound, Stage, Decor, Catering</p>
        </div>

        <div
          onClick={() => onNavigateTab("team")}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition text-center"
        >
          <p className="text-xs font-semibold text-slate-500 uppercase">On-Site Crew &amp; Staff</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{staff.length}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Security, Scanners, Ushers</p>
        </div>

        <div
          onClick={() => onNavigateTab("team")}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs cursor-pointer hover:border-[#E23744]/25 transition text-center"
        >
          <p className="text-xs font-semibold text-slate-500 uppercase">Corporate Sponsors</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{sponsors.length}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Title, Gold, Silver Partners</p>
        </div>
      </div>
    </div>
  );
}
