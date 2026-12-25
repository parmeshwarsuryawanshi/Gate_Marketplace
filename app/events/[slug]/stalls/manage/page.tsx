"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { BrandLogo } from "@/components/brand-logo";
import { ArrowLeftIcon, btnBackPill } from "@/components/ui";
import type { FullEventPlanData, LayoutItem } from "@/lib/event-planner/types";
import { formatPaise } from "@/lib/event-planner/calculations";
import { QrCodeSvg } from "@/lib/event-planner/qr-code";

export default function StallOwnerManagePage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const requestedStallLabel = searchParams.get("stall");

  const { events, state } = useMarket();
  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((e) => e.slug === params.slug);

  const [planData, setPlanData] = useState<FullEventPlanData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [activeTab, setActiveTab] = useState<"badges" | "standee" | "storefront" | "schedule">("badges");

  // Selected Stall
  const [selectedStallId, setSelectedStallId] = useState<string>("");

  // Form Fields
  const [vendorName, setVendorName] = useState("");
  const [vendorPhone, setVendorPhone] = useState("");
  const [vendorCategory, setVendorCategory] = useState("Handmade & Crafts");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [storefrontSlug, setStorefrontSlug] = useState("");
  const [powerLoad, setPowerLoad] = useState("5A Standard Socket (Free)");

  // Crew Passes
  const [crew1Name, setCrew1Name] = useState("");
  const [crew1Phone, setCrew1Phone] = useState("");
  const [crew2Name, setCrew2Name] = useState("");
  const [crew2Phone, setCrew2Phone] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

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

  // Booked stalls list
  const bookedStalls = useMemo(() => {
    if (!planData) return [];
    return planData.items.filter((i) => i.kind === "stall");
  }, [planData]);

  // Auto-select stall
  useEffect(() => {
    if (bookedStalls.length === 0) return;
    if (selectedStallId) return;

    if (requestedStallLabel) {
      const match = bookedStalls.find(
        (s) => s.label.toLowerCase() === requestedStallLabel.toLowerCase()
      );
      if (match) {
        setSelectedStallId(match.id);
        return;
      }
    }
    // Default to first stall with vendor or first stall
    const firstWithVendor = bookedStalls.find((s) => s.vendorName) || bookedStalls[0];
    setSelectedStallId(firstWithVendor.id);
  }, [bookedStalls, requestedStallLabel, selectedStallId]);

  const currentStall = bookedStalls.find((s) => s.id === selectedStallId) || bookedStalls[0];

  // Populate fields when current stall changes
  useEffect(() => {
    if (!currentStall) return;
    setVendorName(currentStall.vendorName || "Artisan Boutique");
    setVendorPhone(currentStall.vendorPhone || "9820011223");
    setVendorCategory(currentStall.vendorCategory || "Handmade & Crafts");
    setInstagramHandle(currentStall.instagramHandle || `@${currentStall.vendorName?.toLowerCase().replace(/\s+/g, "_") || "artisan_stall"}`);
    setStorefrontSlug(currentStall.storefrontSlug || (event?.slug || "amanora-flea"));
    setPowerLoad(currentStall.powerLoad || "5A Standard Socket (Free)");

    const cp = currentStall.crewPasses || [];
    setCrew1Name(cp[0]?.name || currentStall.vendorName || "Lead Exhibitor");
    setCrew1Phone(cp[0]?.phone || currentStall.vendorPhone || "9820011223");
    setCrew2Name(cp[1]?.name || "Assistant Staff");
    setCrew2Phone(cp[1]?.phone || "9820099887");
  }, [currentStall, event?.slug]);

  // Save Stall Hub Updates
  const handleSaveHub = async () => {
    if (!planData || !currentStall) return;
    setIsSaving(true);
    setSaveSuccessMsg(null);

    const crewPasses = [
      {
        id: `crew-${currentStall.label}-1`,
        name: crew1Name,
        phone: crew1Phone,
        code: `CREW-${currentStall.label}-1`,
      },
      {
        id: `crew-${currentStall.label}-2`,
        name: crew2Name,
        phone: crew2Phone,
        code: `CREW-${currentStall.label}-2`,
      },
    ];

    try {
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateStallVendorHub",
          planId: planData.plan.id,
          itemId: currentStall.id,
          input: {
            vendorName,
            vendorPhone,
            vendorCategory,
            instagramHandle,
            storefrontSlug,
            powerLoad,
            crewPasses,
          },
        }),
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.message);

      setSaveSuccessMsg("All stall preferences, passes & digital storefront linked successfully!");
      fetchPlan();
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      alert(err.message || "Failed to update stall hub");
    } finally {
      setIsSaving(false);
    }
  };

  // WhatsApp Pass Dispatch URL
  const getWhatsAppPassUrl = (crewNo: 1 | 2) => {
    const name = crewNo === 1 ? crew1Name : crew2Name;
    const phone = (crewNo === 1 ? crew1Phone : crew2Phone).replace(/\D/g, "");
    const code = `CREW-${currentStall?.label || "S01"}-${crewNo}`;
    const eventTitle = planData?.plan.name || event?.title || "Gate Flea & Expo";

    const msg = `🎟️ *GATE EXHIBITOR CREW PASS*\n\n` +
      `*Event:* ${eventTitle}\n` +
      `*Stall:* ${currentStall?.label || "S-01"} (${currentStall?.w || 10}×${currentStall?.h || 10} ft)\n` +
      `*Exhibitor:* ${vendorName}\n` +
      `*Staff Member:* ${name}\n` +
      `*Entry Badge Code:* ${code}\n` +
      `*Access Gates:* Gate 1 & Gate 2\n` +
      `*Load-in Time:* 8:00 AM - 10:30 AM\n\n` +
      `Show your QR Pass or Badge Code at turnstiles for complimentary exhibitor entry.\n` +
      `View Digital Pass: ${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/events/${params.slug}/stalls/manage?stall=${currentStall?.label}`;

    return `https://wa.me/${phone.startsWith("91") ? phone : `91${phone}`}?text=${encodeURIComponent(msg)}`;
  };

  if (authRequired) {
    return (
      <div className="min-h-screen bg-[#FCF7EF] text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#ECE5D8] p-8 text-center space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Organizer Login Required</h2>
          <p className="text-xs text-slate-600">
            Sign in with your Host or Admin account to edit stall vendor hub passes and electrical specs.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition"
            >
              Sign in to Gate
            </Link>
            <Link
              href={`/events/${params.slug}/stalls`}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition"
            >
              View Public Stalls
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !planData || !currentStall) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#E23744] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Loading Stall Owner Hub...</p>
        </div>
      </div>
    );
  }

  const storefrontFullUrl = `${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/shops/${storefrontSlug || "amanora-flea"}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans pb-24">
      {/* ---------------- PRINT ONLY STANDEE STYLES ---------------- */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-standee-section,
          #print-standee-section * {
            visibility: visible;
          }
          #print-standee-section {
            position: absolute;
            left: 0;
            top: 0;
            width: 100vw;
            height: 100vh;
            margin: 0;
            padding: 30px;
            background: #ffffff !important;
            color: #000000 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: center !important;
          }
        }
      `}</style>

      {/* ---------------- TOP NAV BAR ---------------- */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 md:px-8 py-3.5 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/events/${params.slug}/stalls`}
              className={btnBackPill}
            >
              <ArrowLeftIcon />
              <span>Back to Map</span>
            </Link>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-xs text-slate-900">Stall Owner Self-Serve Hub</span>
            </div>
          </div>

          {/* Stall Selector Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 hidden sm:inline">Active Stall:</span>
            <select
              value={selectedStallId}
              onChange={(e) => setSelectedStallId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#E23744]/40 cursor-pointer"
            >
              {bookedStalls.map((s) => (
                <option key={s.id} value={s.id}>
                  Stall {s.label} · {s.vendorName || "Available"} ({s.w}×{s.h} ft)
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN CONTAINER ---------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* Banner Card */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                ✓ Confirmed Exhibitor
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-slate-600 font-mono font-semibold">STALL {currentStall.label}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {vendorName || "Your Artisan Boutique"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {planData.plan.name} · {planData.plan.location} · Spot: <strong className="text-emerald-700">{currentStall.label}</strong> ({currentStall.w} × {currentStall.h} ft)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/shops/${storefrontSlug}`}
              target="_blank"
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs border border-slate-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <span>🌐</span>
              <span>Preview Live Storefront</span>
            </Link>
            <button
              type="button"
              onClick={() => setActiveTab("standee")}
              className="px-4 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span>🏷️</span>
              <span>Print Tabletop Standee</span>
            </button>
          </div>
        </div>

        {/* Success Alert */}
        {saveSuccessMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-xs animate-fade-in">
            <div className="flex items-center gap-2">
              <span>🎉</span>
              <span>{saveSuccessMsg}</span>
            </div>
            <button type="button" onClick={() => setSaveSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-950">✕</button>
          </div>
        )}

        {/* ---------------- NAVIGATION TABS ---------------- */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-thin">
          {[
            { id: "badges", label: "🎫 Crew Entry Passes", icon: "🎫" },
            { id: "standee", label: "🏷️ Tabletop QR Standee", icon: "🏷️" },
            { id: "storefront", label: "🏪 Digital Storefront Link", icon: "🏪" },
            { id: "schedule", label: "⏱️ Load-in & Electricity", icon: "⏱️" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? "bg-[#E23744] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* =========================================================================
            TAB 1: CREW ENTRY PASSES & WHATSAPP DISPATCH
           ========================================================================= */}
        {activeTab === "badges" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Complimentary Exhibitor Crew Badges</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Every booked stall receives 2 complimentary entry passes with scannable gate QR codes.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveHub}
                disabled={isSaving}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs self-start sm:self-auto"
              >
                <span>💾</span>
                <span>{isSaving ? "Saving..." : "Save Crew Details"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Badge 1: Lead Exhibitor */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#FFF0F1] text-[#C81E2B] font-mono text-[9px] font-bold px-3 py-1 rounded-bl-xl border-l border-b border-[#E23744]/25">
                  CREW BADGE #1
                </div>

                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-2xl shadow-2xs shrink-0">
                    <QrCodeSvg value={`CREW-${currentStall.label}-1`} size={110} />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      All-Day Access
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">{crew1Name || "Staff Member 1"}</h4>
                    <p className="text-xs text-slate-600 font-mono">Code: CREW-{currentStall.label}-1</p>
                    <p className="text-[11px] text-slate-500">Stall {currentStall.label} · Gate 1 &amp; 2</p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-200">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Crew Member Full Name</label>
                    <input
                      type="text"
                      value={crew1Name}
                      onChange={(e) => setCrew1Name(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Mobile Phone (for WhatsApp pass)</label>
                    <input
                      type="tel"
                      value={crew1Phone}
                      onChange={(e) => setCrew1Phone(e.target.value)}
                      placeholder="e.g. 9820011223"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                    />
                  </div>

                  <a
                    href={getWhatsAppPassUrl(1)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    <span>💬</span>
                    <span>Send Pass via WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Badge 2: Assistant Staff */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#FFF0F1] text-[#C81E2B] font-mono text-[9px] font-bold px-3 py-1 rounded-bl-xl border-l border-b border-[#E23744]/25">
                  CREW BADGE #2
                </div>

                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-2xl shadow-2xs shrink-0">
                    <QrCodeSvg value={`CREW-${currentStall.label}-2`} size={110} />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      All-Day Access
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">{crew2Name || "Staff Member 2"}</h4>
                    <p className="text-xs text-slate-600 font-mono">Code: CREW-{currentStall.label}-2</p>
                    <p className="text-[11px] text-slate-500">Stall {currentStall.label} · Gate 1 &amp; 2</p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-200">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Crew Member Full Name</label>
                    <input
                      type="text"
                      value={crew2Name}
                      onChange={(e) => setCrew2Name(e.target.value)}
                      placeholder="e.g. Priya Patil"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Mobile Phone (for WhatsApp pass)</label>
                    <input
                      type="tel"
                      value={crew2Phone}
                      onChange={(e) => setCrew2Phone(e.target.value)}
                      placeholder="e.g. 9820099887"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                    />
                  </div>

                  <a
                    href={getWhatsAppPassUrl(2)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    <span>💬</span>
                    <span>Send Pass via WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: PRINTABLE TABLETOP COUNTER STANDEE (A4 / A5)
           ========================================================================= */}
        {activeTab === "standee" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Tabletop Booth Standee</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Print this standee in A4 or A5 format and place it on your physical counter to convert visitors into online patrons.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 bg-[#E23744] hover:bg-[#CB202D] text-white rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
              >
                <span>🖨️</span>
                <span>Print Standee (A4 / A5)</span>
              </button>
            </div>

            {/* Standee Preview Container */}
            <div className="flex justify-center py-4">
              <div
                id="print-standee-section"
                className="w-full max-w-md bg-white text-zinc-900 rounded-3xl p-8 shadow-xl border-4 border-slate-200 flex flex-col items-center text-center space-y-6"
              >
                {/* Event Header */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <BrandLogo variant="ticket" size="md" />
                    <BrandLogo variant="wordmark" size="md" />
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FCF7EF] text-zinc-800 text-[10px] font-black uppercase tracking-widest border border-[#ECE5D8]">
                    <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                    <span>{planData.plan.name}</span>
                  </div>
                  <h2 className="text-3xl font-black text-zinc-900 tracking-tight pt-2">
                    {vendorName || "Artisan Boutique"}
                  </h2>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {vendorCategory} · {currentStall.label}
                  </p>
                </div>

                {/* Stall Number Badge */}
                <div className="px-6 py-2.5 rounded-2xl bg-[#E23744] text-white font-mono font-black text-2xl tracking-wider shadow-md">
                  STALL {currentStall.label}
                </div>

                {/* High-Resolution QR Matrix */}
                <div className="p-4 bg-zinc-50 rounded-3xl border-2 border-dashed border-zinc-300 shadow-inner">
                  <QrCodeSvg value={storefrontFullUrl} size={200} fgColor="#18181B" bgColor="#F4F4F5" />
                </div>

                {/* Action Callout */}
                <div className="space-y-1.5 max-w-xs">
                  <h4 className="font-extrabold text-sm text-zinc-900">
                    Scan to Browse Full Catalogue
                  </h4>
                  <p className="text-xs text-zinc-600 font-medium leading-relaxed">
                    Explore all collections, request custom sizes, and pay via UPI directly from your phone.
                  </p>
                </div>

                {/* Social & Payment Badges */}
                <div className="w-full pt-4 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-700 font-semibold px-2">
                  <div className="flex items-center gap-1.5">
                    <span>📸</span>
                    <span className="font-mono text-[11px]">{instagramHandle || "@brand_studio"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <span>⚡</span>
                    <span>Instant UPI Accepted</span>
                  </div>
                </div>

                <div className="text-[9px] font-mono text-zinc-400">
                  Powered by Gate Host Studio · {storefrontSlug}.gate.in
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: DIGITAL STOREFRONT LINKING & PROFILE
           ========================================================================= */}
        {activeTab === "storefront" && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs max-w-3xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Digital Storefront &amp; Brand Integration</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Link your Gate Website Studio storefront so booth visitors land on your branded website.
                </p>
              </div>
              <Link
                href="/studio"
                target="_blank"
                className="px-3.5 py-1.5 bg-[#FFF0F1] hover:bg-[#FFE4E6] text-[#C81E2B] rounded-xl text-xs font-bold border border-[#E23744]/25 transition cursor-pointer"
              >
                Open Studio Builder ↗
              </Link>
            </div>

            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Brand / Business Name</label>
                  <input
                    type="text"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="e.g. Aarohi Silver Studio"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Product Category</label>
                  <input
                    type="text"
                    value={vendorCategory}
                    onChange={(e) => setVendorCategory(e.target.value)}
                    placeholder="e.g. Handcrafted Silver &amp; Gemstone Jewellery"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Primary Contact Phone</label>
                  <input
                    type="tel"
                    value={vendorPhone}
                    onChange={(e) => setVendorPhone(e.target.value)}
                    placeholder="e.g. 9820011223"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Instagram Handle</label>
                  <input
                    type="text"
                    value={instagramHandle}
                    onChange={(e) => setInstagramHandle(e.target.value)}
                    placeholder="e.g. @aarohi_silver"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Storefront Slug (Custom URL path)</label>
                <div className="mt-1.5 flex rounded-xl border border-slate-300 bg-white overflow-hidden text-xs">
                  <span className="px-3 py-2 bg-slate-50 text-slate-500 font-mono border-r border-slate-200">
                    gate.in/shops/
                  </span>
                  <input
                    type="text"
                    value={storefrontSlug}
                    onChange={(e) => setStorefrontSlug(e.target.value)}
                    placeholder="aarohi-silver"
                    className="flex-1 px-3 py-2 text-slate-900 font-medium focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSaveHub}
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <span>💾</span>
                  <span>{isSaving ? "Saving..." : "Save Storefront Link"}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: FESTIVAL DAY SCHEDULE & LOAD-IN GUIDELINES
           ========================================================================= */}
        {activeTab === "schedule" && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
              <div>
                <h3 className="text-base font-bold text-slate-900">Festival Day Operations &amp; Load-in Guide</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Essential timing, electricity specs, and safety protocols for exhibitors at {planData.plan.name}.
                </p>
              </div>

              {/* Timeline */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Phase 1</span>
                  <p className="font-black text-slate-900 text-base">08:00 AM</p>
                  <p className="text-slate-700 font-semibold">Exhibitor Load-In</p>
                  <p className="text-[11px] text-slate-500">Unloading at Gate 1 via dedicated vendor lane.</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">Phase 2</span>
                  <p className="font-black text-slate-900 text-base">10:30 AM</p>
                  <p className="text-slate-700 font-semibold">Safety Inspection</p>
                  <p className="text-[11px] text-slate-500">Stall setup deadline &amp; electrical testing.</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-[#C81E2B] uppercase tracking-widest">Phase 3</span>
                  <p className="font-black text-slate-900 text-base">11:00 AM</p>
                  <p className="text-slate-700 font-semibold">Public Turnstiles Open</p>
                  <p className="text-[11px] text-slate-500">General and VIP attendee entry begins.</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-[#C81E2B] uppercase tracking-widest">Phase 4</span>
                  <p className="font-black text-slate-900 text-base">10:00 PM</p>
                  <p className="text-slate-700 font-semibold">Event Close &amp; Pack-up</p>
                  <p className="text-[11px] text-slate-500">Venue cleared under security supervision.</p>
                </div>
              </div>

              {/* Power & Amenities Card */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <span>⚡</span>
                  <span>Allocated Stall Utilities</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 text-[11px]">Electricity Connection</span>
                    <p className="font-bold text-emerald-700 mt-0.5">{powerLoad}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">MCB protected circuit at rear of stall.</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Stall Furniture Provided</span>
                    <p className="font-bold text-slate-900 mt-0.5">1 Table (4×2 ft) + 2 Chairs</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">White linen drape included.</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Waste Disposal</span>
                    <p className="font-bold text-slate-900 mt-0.5">Daily Stall Sweeper</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Segregated dry and wet bin provided.</p>
                  </div>
                </div>
              </div>

              {/* Emergency Contacts */}
              <div className="p-5 rounded-2xl bg-[#FFF0F1] border border-[#E23744]/25 space-y-3">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <span>📞</span>
                  <span>On-Duty Event Operations Contacts</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-[#E23744]/25">
                    <p className="text-[10px] text-slate-500">Festival Operations Manager</p>
                    <p className="font-bold text-slate-900 mt-0.5">Rohit Verma</p>
                    <p className="font-mono text-[#C81E2B]">+91 98200 44556</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#E23744]/25">
                    <p className="text-[10px] text-slate-500">Chief Electrician</p>
                    <p className="font-bold text-slate-900 mt-0.5">Kailash Jadhav</p>
                    <p className="font-mono text-[#C81E2B]">+91 98200 77889</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#E23744]/25">
                    <p className="text-[10px] text-slate-500">Gate Security &amp; Passes Desk</p>
                    <p className="font-bold text-slate-900 mt-0.5">Main Gate 1 Control</p>
                    <p className="font-mono text-[#C81E2B]">Intercom Ext #402</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
