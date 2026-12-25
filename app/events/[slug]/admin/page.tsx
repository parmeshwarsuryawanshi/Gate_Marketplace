"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { DoorwayGMark } from "@/components/brand-logo";
import { ArrowLeftIcon, btnBackPill, btnPrimary, btnSecondary, btnOutline } from "@/components/ui";
import type { FullEventPlanData, LayoutItem } from "@/lib/event-planner/types";
import { formatPaise } from "@/lib/event-planner/calculations";

export default function EventHostAdminPage() {
  const params = useParams<{ slug: string }>();
  const { events, state } = useMarket();
  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((e) => e.slug === params.slug);

  const [planData, setPlanData] = useState<FullEventPlanData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);

  // Filter & Broadcast State
  const [vendorFilter, setVendorFilter] = useState<"all" | "paid" | "due">("all");
  const [templateType, setTemplateType] = useState<"allotment" | "loadin" | "advisory">("allotment");
  const [selectedStallForPayment, setSelectedStallForPayment] = useState<LayoutItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Cash" | "Card" | "Bank transfer">("UPI");
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Fetch plan
  const fetchPlan = useCallback(async () => {
    try {
      const res = await fetch(`/api/event-planner?slug=${encodeURIComponent(params.slug)}`);
      const fullData = await res.json();
      if (fullData.isPublicPreview) {
        setAuthRequired(true);
        setPlanData(null);
        return;
      }
      if (fullData.plan) {
        setAuthRequired(false);
        setPlanData(fullData);
      }
    } catch (err) {
      console.error("Failed to load plan", err);
    } finally {
      setIsLoading(false);
    }
  }, [params.slug]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const stalls = useMemo(() => {
    if (!planData) return [];
    return planData.items.filter((i) => i.kind === "stall");
  }, [planData]);

  const bookedStalls = useMemo(() => {
    return stalls.filter((s) => s.status === "booked" || s.vendorName);
  }, [stalls]);

  const filteredVendors = useMemo(() => {
    if (vendorFilter === "all") return bookedStalls;
    if (vendorFilter === "paid") return bookedStalls.filter((s) => (s.price || 0) <= (s.paid || 0));
    return bookedStalls.filter((s) => (s.price || 0) > (s.paid || 0));
  }, [bookedStalls, vendorFilter]);

  // Turnstile Metrics
  const totalTickets = planData?.bookings.reduce((sum, b) => sum + b.quantity, 0) || 0;
  const checkedInCount = planData?.bookings.reduce((sum, b) => sum + (b.checkedInCount || 0), 0) || 0;
  const checkInRatePct = totalTickets > 0 ? Math.round((checkedInCount / totalTickets) * 100) : 0;

  // Financial Metrics
  const totalStallRevenuePaise = stalls.filter((s) => s.status === "booked").reduce((sum, s) => sum + (s.price || 0), 0);
  const totalStallCollectedPaise = stalls.reduce((sum, s) => sum + (s.paid || 0), 0);
  const totalStallDuePaise = Math.max(0, totalStallRevenuePaise - totalStallCollectedPaise);

  const totalTicketRevenuePaise = planData?.bookings.reduce((sum, b) => sum + (b.paid || 0), 0) || 0;

  // WhatsApp Message Generator
  const generateWhatsAppMessage = (stall: LayoutItem) => {
    const eventName = planData?.plan.name || event?.title || "Gate Flea & Expo";
    const vendorName = stall.vendorName || "Exhibitor";
    const portalUrl = `${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/events/${params.slug}/stalls/manage?stall=${stall.label}`;

    if (templateType === "allotment") {
      return (
        `🎪 *OFFICIAL STALL ALLOTMENT & ENTRY BADGES*\n\n` +
        `Dear *${vendorName}*,\n` +
        `Your stall *${stall.label}* at *${eventName}* is confirmed!\n\n` +
        `📍 *Spot:* Stall ${stall.label} (${stall.w}×${stall.h} ft)\n` +
        `🎫 *Crew Passes:* 2 Exhibitor Entry Badges Included\n` +
        `⚡ *Electricity:* ${stall.powerLoad || "5A Dedicated Socket"}\n` +
        `💰 *Status:* ${(stall.price || 0) <= (stall.paid || 0) ? "Paid in Full ✓" : `Balance Due: ${formatPaise((stall.price || 0) - (stall.paid || 0))}`}\n\n` +
        `Access your Exhibitor Self-Serve Hub & print your Tabletop Standee:\n` +
        `👉 ${portalUrl}\n\n` +
        `See you at Gate 1 load-in!`
      );
    } else if (templateType === "loadin") {
      return (
        `🚚 *LOAD-IN & SETUP INSTRUCTIONS*\n\n` +
        `Dear *${vendorName}* (Stall ${stall.label}),\n` +
        `Exhibitor gates open tomorrow at *08:00 AM* via Gate 1 (North Entrance).\n\n` +
        `⏰ *Timeline:*\n` +
        `• 08:00 AM: Vendor Vehicle Load-in\n` +
        `• 10:30 AM: Setup Deadline & Electrical Check\n` +
        `• 11:00 AM: Public Turnstiles Open\n\n` +
        `Show your digital crew badge at the gate:\n` +
        `👉 ${portalUrl}`
      );
    } else {
      return (
        `📢 *EVENT ADVISORY & SCHEDULE UPDATE*\n\n` +
        `Dear *${vendorName}* (Stall ${stall.label}),\n` +
        `Weather is clear and our footfall queue is live! Expecting high afternoon attendance.\n` +
        `Ensure your tabletop QR standee is placed on your counter for instant digital UPI payments.\n\n` +
        `Manage Hub: ${portalUrl}`
      );
    }
  };

  // 1-Click Master Compliance CSV Export
  const handleExportCSV = () => {
    if (!planData) return;
    const headers = [
      "Stall Label",
      "Vendor Name",
      "Phone",
      "Category",
      "Dimensions (ft)",
      "Power Spec",
      "Status",
      "Total Fee (INR)",
      "Paid (INR)",
      "Balance Due (INR)",
    ];

    const rows = stalls.map((s) => [
      s.label,
      `"${s.vendorName || "Available"}"`,
      `"${s.vendorPhone || "N/A"}"`,
      `"${s.vendorCategory || "N/A"}"`,
      `"${s.w}x${s.h}"`,
      `"${s.powerLoad || "5A Standard Socket"}"`,
      s.status || "available",
      ((s.price || 0) / 100).toFixed(2),
      ((s.paid || 0) / 100).toFixed(2),
      (Math.max(0, (s.price || 0) - (s.paid || 0)) / 100).toFixed(2),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Master_Vendor_Roster_${params.slug}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Record Offline Balance Payment
  const handleRecordPayment = async () => {
    if (!planData || !selectedStallForPayment) return;
    setIsRecordingPayment(true);
    try {
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateStallBooking",
          planId: planData.plan.id,
          itemId: selectedStallForPayment.id,
          input: {
            paid: (selectedStallForPayment.paid || 0) + paymentAmount * 100,
            paymentMode,
            status: "booked",
          },
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.message);
      setSelectedStallForPayment(null);
      setToastMessage(`Recorded ₹${paymentAmount.toLocaleString()} (${paymentMode}) for ${selectedStallForPayment.label}`);
      fetchPlan();
    } catch (err: unknown) {
      setToastMessage(err instanceof Error ? err.message : "Failed to record payment");
    } finally {
      setIsRecordingPayment(false);
    }
  };

  if (authRequired) {
    return (
      <div className="min-h-screen bg-[#FCF7EF] text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#ECE5D8] p-8 text-center space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Host Operations Access Required</h2>
          <p className="text-xs text-slate-600">
            Sign in with the hosting organizer account to manage stall payouts, check-ins, and guest broadcasts.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition"
            >
              Sign in as Host
            </Link>
            <Link
              href={`/events/${params.slug}`}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition"
            >
              Back to Event
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !planData) {
    return (
      <div className="min-h-screen bg-[#FCF7EF] text-[#0F172A] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#EA580C] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Loading Host Operations Command Center…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCF7EF] text-[#0F172A] flex flex-col font-sans pb-28">
      {/* ---------------- TOP NAV BAR ---------------- */}
      <header className="border-b border-[#ECE5D8] bg-white/95 backdrop-blur-md px-4 md:px-8 py-3.5 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/events/${params.slug}`}
              className={btnBackPill}
            >
              <ArrowLeftIcon />
              <span>Event</span>
            </Link>
            <span className="text-[#ECE5D8]">|</span>
            <div className="flex items-center gap-2.5">
              <DoorwayGMark className="w-7 h-7" />
              <div className="flex flex-col">
                <span className="font-bold text-xs text-[#0F172A]">Host Operations Command Center</span>
                <span className="text-[10px] text-slate-500 font-medium">{planData.plan.name || event?.title}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href={`/events/${params.slug}/scan`} className={`${btnPrimary} py-2 px-3.5 text-xs`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7V5a2 2 0 012-2h2m10 0h2a2 2 0 012 2v2m0 10v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2" />
              </svg>
              <span>Gate Turnstile Scanner</span>
            </Link>
            <button type="button" onClick={handleExportCSV} className={`${btnSecondary} py-2 px-3.5 text-xs`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Export Compliance CSV</span>
            </button>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN DASHBOARD ---------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {toastMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
            <span>{toastMessage}</span>
            <button type="button" onClick={() => setToastMessage(null)} className="text-emerald-700 font-bold cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {/* Real-time KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Live Admissions */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECE5D8] space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Turnstile Admissions</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-3xl font-black text-[#0F172A] font-mono">{checkedInCount}</p>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Expected: {totalTickets || planData.plan.expectedAttendees}</span>
              <span className="text-emerald-700 font-bold">{checkInRatePct}% Checked-In</span>
            </div>
          </div>

          {/* KPI 2: Stall Allocation */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECE5D8] space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Stalls Booked</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-black text-emerald-700 font-mono">
              {bookedStalls.length} <span className="text-slate-400 text-base font-normal">/ {stalls.length}</span>
            </p>
            <p className="text-xs text-slate-500">
              Occupancy: <strong className="text-[#0F172A]">{stalls.length > 0 ? Math.round((bookedStalls.length / stalls.length) * 100) : 0}%</strong>
            </p>
          </div>

          {/* KPI 3: Stall Revenue */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECE5D8] space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Stall Fees Collected</span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-black text-[#0F172A] font-mono">{formatPaise(totalStallCollectedPaise)}</p>
            <p className="text-xs text-amber-700 font-semibold">
              Due to Collect: {formatPaise(totalStallDuePaise)}
            </p>
          </div>

          {/* KPI 4: Ticket Revenue */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECE5D8] space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Ticket Revenue</span>
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FFF1F2] to-[#FEF3C7] border border-[#FDBA74]/60 text-[#9A3412] flex items-center justify-center">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-black text-[#9A3412] font-mono">{formatPaise(totalTicketRevenuePaise)}</p>
            <p className="text-xs text-slate-500">
              Total Passes Sold: <strong className="text-[#0F172A]">{totalTickets}</strong>
            </p>
          </div>
        </div>

        {/* ---------------- 1-CLICK WHATSAPP BROADCAST CENTER ---------------- */}
        <div className="bg-white rounded-3xl border border-[#ECE5D8] p-6 space-y-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ECE5D8] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </span>
                <h3 className="text-base font-bold text-[#0F172A]">1-Click Vendor WhatsApp Broadcast Center</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Dispatch personalized allotment passes, entry gate codes, and setup advisories to all {bookedStalls.length} exhibitors.
              </p>
            </div>

            {/* Template Selector */}
            <div className="flex items-center gap-1.5 bg-[#F5EFE4] p-1 rounded-2xl border border-[#ECE5D8] text-xs">
              <button
                type="button"
                onClick={() => setTemplateType("allotment")}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  templateType === "allotment"
                    ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Allotment &amp; QR Pass
              </button>
              <button
                type="button"
                onClick={() => setTemplateType("loadin")}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  templateType === "loadin"
                    ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Load-In Directions
              </button>
              <button
                type="button"
                onClick={() => setTemplateType("advisory")}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  templateType === "advisory"
                    ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Event Advisory
              </button>
            </div>
          </div>

          {/* Vendor Filter Tabs */}
          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Show:</span>
              <button
                type="button"
                onClick={() => setVendorFilter("all")}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  vendorFilter === "all"
                    ? "bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/70"
                    : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                All Booked ({bookedStalls.length})
              </button>
              <button
                type="button"
                onClick={() => setVendorFilter("paid")}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  vendorFilter === "paid" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Paid in Full ({bookedStalls.filter((s) => (s.price || 0) <= (s.paid || 0)).length})
              </button>
              <button
                type="button"
                onClick={() => setVendorFilter("due")}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  vendorFilter === "due" ? "bg-amber-50 text-amber-800 border border-amber-300" : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Balance Due ({bookedStalls.filter((s) => (s.price || 0) > (s.paid || 0)).length})
              </button>
            </div>

            <span className="text-[11px] text-slate-500 font-mono">
              Ready to send: {filteredVendors.length} vendors
            </span>
          </div>

          {/* Vendors Dispatch Table */}
          <div className="overflow-x-auto rounded-2xl border border-[#ECE5D8] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FCF7EF] text-slate-600 text-[10px] font-mono uppercase tracking-wider border-b border-[#ECE5D8]">
                <tr>
                  <th className="px-4 py-3">Stall</th>
                  <th className="px-4 py-3">Vendor / Business</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Fee Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE5D8] text-slate-700">
                {filteredVendors.map((stall) => {
                  const due = Math.max(0, (stall.price || 0) - (stall.paid || 0));
                  const isPaid = due === 0;
                  const waUrl = `https://wa.me/91${(stall.vendorPhone || "9820011223").replace(/\D/g, "")}?text=${encodeURIComponent(
                    generateWhatsAppMessage(stall)
                  )}`;

                  return (
                    <tr key={stall.id} className="hover:bg-[#FCF7EF]/60 transition">
                      <td className="px-4 py-3 font-mono font-bold text-[#9A3412]">{stall.label}</td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0F172A]">{stall.vendorName || "Artisan Vendor"}</p>
                        <p className="text-[10px] text-slate-500">{stall.vendorCategory || "Handmade"}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">{stall.vendorPhone || "9820011223"}</td>
                      <td className="px-4 py-3">
                        {isPaid ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">
                            Paid ({formatPaise(stall.paid || 0)})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                            Due: {formatPaise(due)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!isPaid && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStallForPayment(stall);
                                setPaymentAmount(due / 100);
                              }}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white rounded-lg text-[10px] font-bold border border-amber-300 transition cursor-pointer"
                            >
                              Collect Fee
                            </button>
                          )}
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition inline-flex items-center gap-1 shadow-xs cursor-pointer"
                          >
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ---------------- COLLECT PAYMENT MODAL ---------------- */}
        {selectedStallForPayment && (
          <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-[#ECE5D8] max-w-md w-full rounded-3xl p-6 space-y-4 shadow-2xl relative">
              <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-3">
                <h3 className="text-base font-bold text-[#0F172A]">
                  Record Stall Payment · {selectedStallForPayment.label}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedStallForPayment(null)}
                  className="w-7 h-7 rounded-full bg-[#FCF7EF] hover:bg-[#F5EFE4] text-slate-600 hover:text-[#0F172A] flex items-center justify-center text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-3 bg-[#FCF7EF] border border-[#ECE5D8] rounded-xl text-xs space-y-1">
                <p className="text-slate-600">Vendor: <strong className="text-[#0F172A]">{selectedStallForPayment.vendorName}</strong></p>
                <p className="text-slate-600">Total Price: <strong className="text-[#0F172A]">{formatPaise(selectedStallForPayment.price || 0)}</strong></p>
                <p className="text-slate-600">Already Paid: <strong className="text-emerald-700">{formatPaise(selectedStallForPayment.paid || 0)}</strong></p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Amount to Record (₹)</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-sm text-[#0F172A] font-mono font-bold focus:outline-none focus:bg-white focus:border-[#E23744]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as "UPI" | "Cash" | "Card" | "Bank transfer")}
                    className="mt-1 w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs text-[#0F172A] font-bold focus:outline-none focus:bg-white focus:border-[#E23744]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash (On-Site Collection)</option>
                    <option value="Card">Card POS</option>
                    <option value="Bank transfer">NEFT / Bank Transfer</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRecordPayment}
                    disabled={isRecordingPayment || paymentAmount <= 0}
                    className={`flex-1 py-2.5 text-xs ${btnPrimary}`}
                  >
                    {isRecordingPayment ? "Recording…" : `Confirm Payment (₹${paymentAmount.toLocaleString()})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStallForPayment(null)}
                    className={`${btnOutline} py-2.5 px-4 text-xs`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
