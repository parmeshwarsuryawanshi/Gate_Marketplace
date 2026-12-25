"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { ArrowLeftIcon, btnBackPill } from "@/components/ui";
import type { FullEventPlanData } from "@/lib/event-planner/types";
import { CameraGateScanner } from "@/components/event-planner/camera-gate-scanner";

// Fast in-memory slug-keyed cache across navigation for instant scanner startup
const scanPlanCache = new Map<string, FullEventPlanData>();

export default function GateCheckInScannerPage() {
  const params = useParams<{ slug: string }>();
  const { events, state } = useMarket();
  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((e) => e.slug === params.slug);

  const initialCached = scanPlanCache.get(params.slug) ?? null;
  const [planData, setPlanData] = useState<FullEventPlanData | null>(initialCached);
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [authRequired, setAuthRequired] = useState(false);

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
        scanPlanCache.set(params.slug, fullData);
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

  if (authRequired) {
    return (
      <div className="min-h-screen bg-[#FCF7EF] text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#ECE5D8] p-8 text-center space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Host Access Required</h2>
          <p className="text-xs text-slate-600">
            Sign in with the hosting organizer account to scan visitor passes at the gate turnstile.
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
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#E23744] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Connecting to Gate Access Control...</p>
        </div>
      </div>
    );
  }

  const { plan, passes, bookings } = planData;
  const totalTicketsIssued = bookings.reduce((sum, b) => sum + b.quantity, 0);
  const totalCheckedIn = bookings.reduce((sum, b) => sum + (b.checkedInCount || 0), 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      {/* ---------------- SCANNER APP TOP BAR ---------------- */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 md:px-8 py-3.5 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/events/${params.slug}`}
              className={btnBackPill}
            >
              <ArrowLeftIcon />
              <span>Back</span>
            </Link>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-xs text-slate-900">Mobile Gate Access Turnstile</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-bold">
              ● SCANNER ONLINE
            </span>
            <Link
              href="/events/manage"
              className="hidden sm:inline-block text-xs text-slate-700 hover:text-slate-900 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 transition font-medium"
            >
              Event Suite ↗
            </Link>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN SCANNER PAGE ---------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* Event Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#C81E2B] bg-[#FFF0F1] border border-[#E23744]/25 px-2 py-0.5 rounded">
                Turnstile Validation System
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-slate-600">{plan.location || "Venue Ground"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              {event?.title || plan.name}
            </h1>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-4 bg-white border border-slate-200 px-4 py-2 rounded-2xl shrink-0 text-xs shadow-2xs">
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Total Admitted</p>
              <p className="font-mono font-black text-emerald-700 text-lg">
                {totalCheckedIn} <span className="text-xs font-normal text-slate-500">/ {totalTicketsIssued}</span>
              </p>
            </div>
            <div className="border-l border-slate-200 pl-4">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Gate Throughput</p>
              <p className="font-mono font-bold text-slate-900 text-sm">
                {plan.entryThroughputPerGatePerHour} <span className="text-[10px] font-normal text-slate-500">/hr</span>
              </p>
            </div>
          </div>
        </div>

        {/* ---------------- CAMERA SCANNER COMPONENT ---------------- */}
        <CameraGateScanner
          planData={planData}
          onCheckInSuccess={() => {
            fetchPlan();
          }}
        />

        {/* ---------------- PASSES CHECK-IN BREAKDOWN ---------------- */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Attendance Breakdown by Pass Category
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {passes.map((pass) => {
              const passBookings = bookings.filter((b) => b.passId === pass.id);
              const issued = passBookings.reduce((sum, b) => sum + b.quantity, 0);
              const admitted = passBookings.reduce((sum, b) => sum + (b.checkedInCount || 0), 0);
              const pct = issued > 0 ? Math.round((admitted / issued) * 100) : 0;

              return (
                <div
                  key={pass.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{pass.name}</h4>
                      <p className="text-[10px] text-slate-500">{pass.description || "Admission Tier"}</p>
                    </div>
                    <span className="font-mono font-bold text-[#C81E2B] bg-[#FFF0F1] px-2 py-0.5 rounded border border-[#E23744]/25 text-[10px]">
                      {admitted} / {issued}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E23744] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>{pct}% Admitted</span>
                    <span>{issued - admitted} Remaining</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
