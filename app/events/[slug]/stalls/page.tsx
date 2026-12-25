"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { ArrowLeftIcon, btnBackPill } from "@/components/ui";
import type { FullEventPlanData, LayoutItem } from "@/lib/event-planner/types";
import { formatPaise } from "@/lib/event-planner/calculations";
import { computeGstInvoiceBreakdown, resolveHallPlanData } from "@/lib/event-planner/website-sync";
import { executeRazorpayPayment } from "@/lib/payments/client-checkout";
import { PublicInteractiveMap } from "@/components/event-planner/public-interactive-map";
import { BrandLogo } from "@/components/brand-logo";
import { QrCodeSvg } from "@/lib/event-planner/qr-code";

// Slug-scoped cache across navigation
const stallsPlanCache = new Map<string, FullEventPlanData>();

export default function PublicEventStallsPage() {
  const params = useParams<{ slug: string }>();
  const { events, state } = useMarket();
  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((e) => e.slug === params.slug);

  const cachedForSlug = stallsPlanCache.get(params.slug) || null;
  const [planData, setPlanData] = useState<FullEventPlanData | null>(cachedForSlug);
  const [isLoading, setIsLoading] = useState(!cachedForSlug);
  const [viewMode, setViewMode] = useState<"map" | "grid">("map");
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  // Client Session ID for BookMyShow-style 8-min cart holds
  const [sessionId, setSessionId] = useState<string>("");
  useEffect(() => {
    let sid = window.sessionStorage.getItem("gate_stall_sess_id");
    if (!sid) {
      sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem("gate_stall_sess_id", sid);
    }
    setSessionId(sid);
  }, []);

  // Selection & 8-Minute Hold State
  const [selectedStall, setSelectedStall] = useState<LayoutItem | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [showCheckoutDrawer, setShowCheckoutDrawer] = useState(false);

  // Form State
  const [vendorName, setVendorName] = useState("");
  const [vendorCategory, setVendorCategory] = useState("Handmade & Crafts");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [powerLoad, setPowerLoad] = useState("5A Standard Socket (Free)");
  const [boothScheme, setBoothScheme] = useState<"canopy" | "shell" | "bare">("canopy");
  const [fasciaName, setFasciaName] = useState("");
  const [gstin, setGstin] = useState("");
  const [depositPercent, setDepositPercent] = useState<100 | 30>(100);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Card" | "Bank transfer">("UPI");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<LayoutItem | null>(null);

  // Fetch plan data for this specific event slug
  const fetchPlan = useCallback(async () => {
    try {
      const res = await fetch(`/api/event-planner?slug=${encodeURIComponent(params.slug)}`);
      const fullData = await res.json();
      if (fullData.plan) {
        const resolvedData: FullEventPlanData = fullData.data || fullData;
        stallsPlanCache.set(params.slug, resolvedData);
        setPlanData(resolvedData);
      }
    } catch (err) {
      console.error("Failed to load plan", err);
    } finally {
      setIsLoading(false);
    }
  }, [params.slug]);

  useEffect(() => {
    fetchPlan();
    // Auto-refresh stall statuses every 15s to keep holds synced
    const interval = setInterval(fetchPlan, 15000);
    return () => clearInterval(interval);
  }, [fetchPlan]);

  // 8-Minute Countdown Timer
  useEffect(() => {
    if (!holdExpiresAt) {
      setSecondsRemaining(0);
      return;
    }
    const updateCountdown = () => {
      const diffSec = Math.max(0, Math.floor((new Date(holdExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsRemaining(diffSec);
      if (diffSec <= 0) {
        alert("Your 8-minute stall hold has expired. The stall has been released.");
        setSelectedStall(null);
        setHoldExpiresAt(null);
        setShowCheckoutDrawer(false);
        fetchPlan();
      }
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [holdExpiresAt, fetchPlan]);

  const eventHalls = event?.floorLayout?.halls || [];
  const [activeHallId, setActiveHallId] = useState<string>("");
  const displayedPlanData = useMemo(
    () => resolveHallPlanData(planData, event, activeHallId || eventHalls[0]?.id),
    [planData, event, activeHallId, eventHalls]
  );

  const stalls = useMemo(() => {
    if (!displayedPlanData) return [];
    return displayedPlanData.items.filter((item) => item.kind === "stall");
  }, [displayedPlanData]);

  // Acquire 8-Minute Hold on Click
  const handleSelectStall = async (stall: LayoutItem) => {
    if (!planData || !sessionId) return;

    // If clicking already selected stall, open drawer
    if (selectedStall?.id === stall.id) {
      setShowCheckoutDrawer(true);
      return;
    }

    try {
      // If switching from another stall, release old hold
      if (selectedStall && selectedStall.id !== stall.id) {
        await fetch("/api/event-planner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "releaseStallHold",
            planId: planData.plan.id,
            itemId: selectedStall.id,
            sessionId,
          }),
        });
      }

      // Request new hold from backend
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "holdStall",
          planId: planData.plan.id,
          itemId: stall.id,
          sessionId,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        alert(data.message || "Could not reserve stall.");
        fetchPlan();
        return;
      }

      setSelectedStall(data.data.item);
      setHoldExpiresAt(data.data.holdExpiresAt);
      setShowCheckoutDrawer(false);
      // Update local state
      setPlanData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((i) => (i.id === stall.id ? data.data.item : i)),
            }
          : prev
      );
    } catch (err: any) {
      alert("Hold failed: " + err.message);
    }
  };

  // Cancel / Release Hold
  const handleReleaseHold = async () => {
    if (!selectedStall || !planData) return;
    try {
      await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "releaseStallHold",
          planId: planData.plan.id,
          itemId: selectedStall.id,
          sessionId,
        }),
      });
    } catch (e) {
      // ignore
    } finally {
      setSelectedStall(null);
      setHoldExpiresAt(null);
      setShowCheckoutDrawer(false);
      fetchPlan();
    }
  };

  // Final Confirmation Booking
  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStall || !planData) return;
    setIsSubmitting(true);
    try {
      const vendorFull = `${vendorName.trim()} (${vendorCategory})`;
      const fullFeePaise = selectedStall.price || 0;
      const payableNowPaise = Math.round((fullFeePaise * depositPercent) / 100);

      // Launch Razorpay Checkout modal (live when configured; instant sandbox confirm locally)
      const paymentResult = await executeRazorpayPayment({
        kind: "stall",
        amountPaise: payableNowPaise,
        receipt: `stall_${selectedStall.label}_${Date.now().toString().slice(-6)}`,
        title: event?.title || planData.plan.name,
        description: `Stall ${selectedStall.label} (${boothScheme.toUpperCase()} · ${depositPercent}% Payment)`,
        prefill: {
          name: vendorName.trim(),
          email: contactEmail.trim(),
          contact: contactPhone.trim(),
        },
        notes: {
          planId: planData.plan.id,
          itemId: selectedStall.id,
          gstin: gstin.trim().toUpperCase(),
        },
      });
      if (!paymentResult.ok) {
        if (!paymentResult.cancelled) {
          alert(paymentResult.error || "Payment verification failed.");
        }
        setIsSubmitting(false);
        return;
      }

      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateStallBooking",
          planId: planData.plan.id,
          itemId: selectedStall.id,
          input: {
            vendorName: vendorFull,
            vendorPhone: contactPhone.trim(),
            vendorCategory,
            vendorEmail: contactEmail.trim() || undefined,
            powerLoad,
            scheme: boothScheme,
            fasciaName: fasciaName.trim() || vendorName.trim(),
            gstin: gstin.trim().toUpperCase() || undefined,
            depositPercent,
            status: "booked",
            paid: payableNowPaise,
            paymentMode: paymentMethod,
            paymentIntentId: paymentResult.paymentIntentId,
            vendorOrgId: state.activeOrganization?.id,
          },
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.message);

      setBookingSuccess(data.data);
      setSelectedStall(null);
      setHoldExpiresAt(null);
      setShowCheckoutDrawer(false);
      fetchPlan();
    } catch (err: any) {
      alert(err.message || "Stall reservation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Settle Remaining 70% Balance Payment for Advance Deposit Bookings
  const [settlingBalance, setSettlingBalance] = useState(false);
  const handleSettleRemainingBalance = async () => {
    if (!bookingSuccess || !planData) return;
    setSettlingBalance(true);
    try {
      const fullFee = bookingSuccess.price || 0;
      const balanceDue = Math.max(0, fullFee - (bookingSuccess.paid || 0));
      let balanceIntentId: string | undefined;
      if (balanceDue > 0) {
        const payRes = await executeRazorpayPayment({
          kind: "stall_balance",
          amountPaise: balanceDue,
          receipt: `bal_${bookingSuccess.label}_${Date.now().toString().slice(-6)}`,
          title: event?.title || planData.plan.name,
          description: `Remaining Balance for Stall ${bookingSuccess.label}`,
          prefill: {
            name: bookingSuccess.vendorName || vendorName,
            email: bookingSuccess.vendorEmail || contactEmail,
            contact: bookingSuccess.vendorPhone || contactPhone,
          },
          notes: {
            planId: planData.plan.id,
            itemId: bookingSuccess.id,
          },
        });
        if (!payRes.ok) {
          if (!payRes.cancelled) alert(payRes.error || "Balance payment failed");
          setSettlingBalance(false);
          return;
        }
        balanceIntentId = payRes.paymentIntentId;
      }
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateStallBooking",
          planId: planData.plan.id,
          itemId: bookingSuccess.id,
          input: {
            paid: fullFee,
            depositPercent: 100,
            paymentMode: paymentMethod,
            paymentIntentId: balanceIntentId,
          },
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.message || "Could not settle remaining balance");
      setBookingSuccess(data.data);
      fetchPlan();
    } catch (err: any) {
      alert(err.message || "Balance payment failed");
    } finally {
      setSettlingBalance(false);
    }
  };

  // Format timer MM:SS
  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-[#FCF7EF] text-slate-900 flex flex-col font-sans pb-28">
      {/* ---------------- TOP BAR ---------------- */}
      <header className="border-b border-[#ECE5D8] bg-white/95 backdrop-blur-md px-4 md:px-8 py-3.5 sticky top-0 z-40 shadow-xs">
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
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-xs text-slate-900">Live Stall Booking Portal</span>
            </div>
          </div>

          {/* View Mode Toggle & Exhibitor Link */}
          <div className="flex items-center gap-2">
            <Link
              href={`/events/${params.slug}/stalls/manage`}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF0F1] hover:bg-[#FFE4E6] border border-[#E23744]/25 text-[#C81E2B] font-bold text-xs transition shadow-2xs"
            >
              <span>🏪</span>
              <span>Exhibitor Hub</span>
            </Link>

            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                  viewMode === "map"
                    ? "bg-[#E23744] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>🗺️ Interactive Map</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                  viewMode === "grid"
                    ? "bg-[#E23744] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>📋 Stalls Roster ({stalls.length})</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN CONTENT AREA ---------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* Event Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C81E2B] bg-[#FFF0F1] border border-[#E23744]/25 px-2.5 py-0.5 rounded-md">
                Exhibitor &amp; Stall Allocation
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-emerald-700 font-medium">Instant Digital Confirmation</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 mt-1.5">
              {event?.title || planData?.plan.name || "Amanora Grand Courtyard Flea"}
            </h1>
            <p className="text-xs md:text-sm text-slate-600 mt-1">
              {planData?.plan.location || "Central Quad Venue"} · Select your preferred stall directly on the architectural map to place a hold.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white border border-slate-200 px-4 py-2 rounded-2xl shrink-0 shadow-2xs">
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Available Stalls</p>
              <p className="text-lg font-black text-emerald-700 font-mono">
                {stalls.filter((s) => s.status === "available" || !s.status).length} / {stalls.length}
              </p>
            </div>
            <span className="text-2xl">🏪</span>
          </div>
        </div>

        {/* Success Confirmation Card */}
        {bookingSuccess && (() => {
          const inv = computeGstInvoiceBreakdown(bookingSuccess.price || 0, bookingSuccess.paid);
          return (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-3xl text-emerald-950 space-y-4 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🎉</span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Stall {bookingSuccess.label} Reserved Successfully!</h3>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Confirmed for <strong className="text-slate-900">{bookingSuccess.fasciaName || bookingSuccess.vendorName}</strong> · Fee:{" "}
                      <strong className="text-slate-900">{formatPaise(inv.totalPaise)}</strong>{" "}
                      ({inv.isFullyPaid ? "Paid in Full" : `Paid ${formatPaise(inv.paidPaise)} · Balance Due ${formatPaise(inv.balanceDuePaise)}`})
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!inv.isFullyPaid && (
                    <button
                      type="button"
                      disabled={settlingBalance}
                      onClick={handleSettleRemainingBalance}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {settlingBalance ? "Settling..." : `Pay Balance (${formatPaise(inv.balanceDuePaise)})`}
                    </button>
                  )}
                  <Link
                    href={`/events/${params.slug}/stalls/manage?stall=${bookingSuccess.label}`}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <span>🎫</span>
                    <span>Manage Crew &amp; Standee →</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowInvoiceModal(true)}
                    className="px-3.5 py-1.5 bg-[#E23744] hover:bg-[#CB202D] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <span>📄</span>
                    <span>GST Tax Invoice &amp; Pass</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingSuccess(null)}
                    className="px-3.5 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3 rounded-2xl text-[11px] border border-emerald-200">
                <div>
                  <p className="text-slate-500">Build Scheme</p>
                  <p className="font-bold text-slate-900 uppercase">{bookingSuccess.scheme || "Canopy"} ({bookingSuccess.w}×{bookingSuccess.h} ft)</p>
                </div>
                <div>
                  <p className="text-slate-500">Power Connection</p>
                  <p className="font-bold text-emerald-700">{bookingSuccess.powerLoad || "5A Dedicated Socket"}</p>
                </div>
                <div>
                  <p className="text-slate-500">Exhibitor GSTIN</p>
                  <p className="font-mono text-slate-900">{bookingSuccess.gstin || "Unregistered (B2C)"}</p>
                </div>
                <div>
                  <p className="text-slate-500">Invoice Reference</p>
                  <p className="font-mono text-slate-700">INV-{bookingSuccess.label}-{bookingSuccess.id.slice(-4).toUpperCase()}</p>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ---------------- OFFICIAL STALL ALLOTMENT PASS & GST TAX INVOICE MODAL ---------------- */}
        {showInvoiceModal && bookingSuccess && (() => {
          const inv = computeGstInvoiceBreakdown(bookingSuccess.price || 0, bookingSuccess.paid);
          return (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white border border-slate-200 max-w-xl w-full rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl relative text-slate-900">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3">
                    <BrandLogo variant="ticket" size="md" />
                    <div>
                      <h2 className="text-lg font-black text-slate-900">GST Tax Invoice &amp; Stall Allotment</h2>
                      <p className="text-xs text-slate-500">HSN/SAC 998596 · Exhibition Space &amp; Booth Licensing</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInvoiceModal(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* Event & Stall Details */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Event</span>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">{displayedPlanData?.plan.name || event?.title || "Gate Flea & Expo"}</p>
                    <p className="text-[11px] text-slate-500">{displayedPlanData?.plan.location || "Amanora Town Centre"}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Allotted Stall</span>
                    <p className="font-black text-emerald-700 text-xl font-mono mt-0.5">{bookingSuccess.label}</p>
                    <p className="text-[11px] text-slate-600 font-mono">
                      {bookingSuccess.w} × {bookingSuccess.h} ft ({(bookingSuccess.scheme || "canopy").toUpperCase()})
                    </p>
                  </div>
                </div>

                {/* Vendor, Fascia & GSTIN */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
                    <span className="text-[10px] text-slate-500">Exhibitor / Fascia Name</span>
                    <p className="font-bold text-slate-900 truncate mt-0.5">{bookingSuccess.fasciaName || bookingSuccess.vendorName || "Confirmed Vendor"}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
                    <span className="text-[10px] text-slate-500">Customer GSTIN</span>
                    <p className="font-mono font-bold text-emerald-700 mt-0.5">{bookingSuccess.gstin || "B2C Unregistered"}</p>
                  </div>
                </div>

                {/* QR Verification & Security Hash */}
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="p-2 bg-white border border-slate-200 rounded-xl shadow-xs shrink-0">
                    <QrCodeSvg value={`GATE-STALL-${bookingSuccess.id}-${bookingSuccess.label}`} size={104} />
                  </div>
                  <div className="space-y-1.5 text-center sm:text-left">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${
                      inv.isFullyPaid
                        ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                        : "text-amber-800 bg-amber-50 border-amber-200"
                    }`}>
                      {inv.isFullyPaid ? "Paid in Full · Gate Verified" : "30% Advance Locked · Balance Due"}
                    </span>
                    <p className="text-xs text-slate-600 font-medium">
                      Present this QR at the Service / Vendor Gate for crew check-in and load-in clearance.
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      REF: INV-{bookingSuccess.label}-{bookingSuccess.id.slice(-4).toUpperCase()}
                    </p>
                  </div>
                </div>

                {/* Detailed GST Breakdown & Balance Due */}
                <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Value (HSN 998596):</span>
                    <span className="font-mono text-slate-900">{formatPaise(inv.taxableBasePaise)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST (9%):</span>
                    <span className="font-mono text-slate-900">{formatPaise(inv.cgstPaise)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST (9%):</span>
                    <span className="font-mono text-slate-900">{formatPaise(inv.sgstPaise)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total Invoice Value:</span>
                    <span className="font-mono text-slate-900">{formatPaise(inv.totalPaise)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-emerald-700">
                    <span>Amount Paid:</span>
                    <span className="font-mono">{formatPaise(inv.paidPaise)}</span>
                  </div>
                  {!inv.isFullyPaid && (
                    <div className="flex justify-between text-xs font-black text-amber-700">
                      <span>Remaining Balance Due:</span>
                      <span className="font-mono">{formatPaise(inv.balanceDuePaise)}</span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  {!inv.isFullyPaid && (
                    <button
                      type="button"
                      disabled={settlingBalance}
                      onClick={handleSettleRemainingBalance}
                      className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-xs transition cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {settlingBalance ? "Settling..." : `Pay Balance (${formatPaise(inv.balanceDuePaise)})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 py-3 bg-[#E23744] hover:bg-[#CB202D] text-white font-bold rounded-2xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <span>🖨️</span>
                    <span>Print GST Tax Invoice / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInvoiceModal(false)}
                    className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl text-xs transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Multi-Hall Venue Switcher */}
        {eventHalls.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2">
                Exhibition Halls:
              </span>
              {eventHalls.map((hall, idx) => {
                const isPicked = (activeHallId || eventHalls[0]?.id) === hall.id;
                return (
                  <button
                    key={hall.id || `stall-hall-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveHallId(hall.id);
                      setSelectedStall(null);
                      setHoldExpiresAt(null);
                      setShowCheckoutDrawer(false);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isPicked
                        ? "bg-[#E23744] text-white shadow-xs"
                        : "bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200"
                    }`}
                  >
                    {hall.name}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-slate-500 font-mono pr-2">
              {eventHalls.length} Interactive Halls
            </span>
          </div>
        )}

        {/* ---------------- VIEW 1: INTERACTIVE VECTOR VENUE MAP ---------------- */}
        {viewMode === "map" && displayedPlanData && (
          <div className="space-y-4">
            <PublicInteractiveMap
              plan={displayedPlanData.plan}
              items={displayedPlanData.items}
              selectedStallId={selectedStall?.id}
              onSelectStall={handleSelectStall}
              sessionId={sessionId}
              mode="stalls"
              theme="light"
            />
          </div>
        )}

        {/* Loading Map Blueprint Skeleton */}
        {viewMode === "map" && !planData && (
          <div className="relative w-full h-[540px] md:h-[600px] rounded-3xl bg-white border border-slate-200 flex flex-col items-center justify-center space-y-4">
            <div className="w-10 h-10 rounded-full border-4 border-[#E23744]/40 border-t-[#E23744] animate-spin" />
            <div className="space-y-1 text-center">
              <p className="text-sm font-bold text-slate-900">Generating 2D Venue Map Blueprint...</p>
              <p className="text-xs text-slate-500">Syncing live stall availability and BookMyShow-style cart locks</p>
            </div>
          </div>
        )}

        {/* ---------------- VIEW 2: ROSTER CARDS GRID ---------------- */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {stalls.map((stall) => {
              const isAvailable = (stall.status || "available") === "available";
              const isSelected = selectedStall?.id === stall.id;

              return (
                <div
                  key={stall.id}
                  className={`p-5 rounded-2xl border transition flex flex-col justify-between ${
                    isSelected
                      ? "bg-[#FFF0F1] border-[#E23744]/40 ring-2 ring-[#E23744]/30 shadow-md"
                      : isAvailable
                      ? "bg-white border-slate-200 hover:border-[#E23744]/40 cursor-pointer shadow-2xs"
                      : "bg-slate-50 border-slate-200 opacity-70"
                  }`}
                  onClick={() => isAvailable && handleSelectStall(stall)}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-lg font-black text-slate-900">{stall.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isAvailable
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {stall.status || "available"}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 mt-2 font-mono">
                      {stall.w} × {stall.h} ft ({stall.w * stall.h} sq ft)
                    </p>
                    <p className="text-xl font-black text-emerald-700 mt-1">{formatPaise(stall.price || 0)}</p>

                    {stall.vendorName && (
                      <p className="text-xs text-slate-500 mt-2 truncate">Occupied: {stall.vendorName}</p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200">
                    {isAvailable ? (
                      <button
                        type="button"
                        onClick={() => handleSelectStall(stall)}
                        className={`w-full py-2 font-bold rounded-xl text-xs transition cursor-pointer ${
                          isSelected ? "bg-[#CB202D] text-white" : "bg-[#E23744] hover:bg-[#CB202D] text-white"
                        }`}
                      >
                        {isSelected ? "Selected (Held)" : "Reserve This Stall"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 bg-slate-100 text-slate-500 font-medium rounded-xl text-xs cursor-not-allowed"
                      >
                        Unavailable
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ---------------- BOOKMYSHOW-STYLE FLOATING BOTTOM BAR ---------------- */}
      {selectedStall && (
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E23744]/25 px-4 md:px-8 py-3.5 z-40 shadow-lg animate-in slide-in-from-bottom-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Left: Selected Stall badge & Fee */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="w-10 h-10 rounded-xl bg-[#FFF0F1] border border-[#E23744]/25 flex items-center justify-center font-mono font-black text-[#C81E2B] text-base shadow-2xs">
                {selectedStall.label}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-slate-900 leading-tight">
                    Stall {selectedStall.label}
                  </h4>
                  <span className="text-[11px] text-slate-500 font-mono">
                    ({selectedStall.w} × {selectedStall.h} ft · {selectedStall.w * selectedStall.h} sq ft)
                  </span>
                </div>
                <p className="text-xs font-black text-emerald-700 font-mono">
                  {formatPaise(selectedStall.price || 0)} <span className="text-slate-500 font-normal text-[10px]">Total Stall Fee</span>
                </p>
              </div>
            </div>

            {/* Center: Live 8-Minute Hold Timer */}
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full text-xs text-amber-800">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              <span className="font-mono font-bold">⏱️ Hold: {formatTimer(secondsRemaining)}</span>
              <span className="text-[10px] text-amber-700 hidden md:inline">(Locked exclusively for you)</span>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleReleaseHold}
                className="px-3 py-2 text-xs text-slate-600 hover:text-slate-900 font-medium transition cursor-pointer"
              >
                Release
              </button>
              <button
                type="button"
                onClick={() => setShowCheckoutDrawer(true)}
                className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] text-white font-bold rounded-xl text-xs transition shadow-sm shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Book</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- CHECKOUT DRAWER / MODAL ---------------- */}
      {showCheckoutDrawer && selectedStall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 md:p-8 space-y-5 shadow-2xl animate-in zoom-in-95 text-slate-900">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-[#C81E2B] text-sm">STALL {selectedStall.label}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-mono text-[10px] font-bold">
                    ⏱️ {formatTimer(secondsRemaining)} left
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">Exhibitor Registration &amp; Payment</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckoutDrawer(false)}
                className="text-slate-500 hover:text-slate-900 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold uppercase mb-1">
                  Brand / Business Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kashmiri Shawls &amp; Crafts"
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold uppercase mb-1">Product Category</label>
                <select
                  value={vendorCategory}
                  onChange={(e) => setVendorCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                >
                  <option value="Handmade & Crafts">Handmade &amp; Crafts</option>
                  <option value="Apparel & Fashion">Apparel &amp; Fashion</option>
                  <option value="Food & Beverages">Food &amp; Beverages</option>
                  <option value="Jewelry & Accessories">Jewelry &amp; Accessories</option>
                  <option value="Home Decor & Plants">Home Decor &amp; Plants</option>
                  <option value="Art & Collectibles">Art &amp; Collectibles</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold uppercase mb-1">
                    WhatsApp Phone <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 00000"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold uppercase mb-1">Email for Pass</label>
                  <input
                    type="email"
                    required
                    placeholder="brand@email.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold uppercase mb-1">Power Load Requirement</label>
                <select
                  value={powerLoad}
                  onChange={(e) => setPowerLoad(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                >
                  <option value="5A Standard Socket (Free)">5A Standard Socket (Included)</option>
                  <option value="15A Heavy Power (Ovens / Coffee / Heaters)">15A Heavy Power (Food / Electronics / Machinery)</option>
                  <option value="3-Phase Industrial Load (Expo)">3-Phase Industrial Load (B2B Expo Machinery)</option>
                  <option value="No Power Required">No Power Required</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold uppercase mb-1">Booth Build Scheme</label>
                  <select
                    value={boothScheme}
                    onChange={(e) => setBoothScheme(e.target.value as "canopy" | "shell" | "bare")}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                  >
                    <option value="canopy">Flea / Festive Canopy</option>
                    <option value="shell">Octanorm Shell Scheme (Expo)</option>
                    <option value="bare">Bare Space (Custom Structure)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold uppercase mb-1">Payment Schedule</label>
                  <select
                    value={depositPercent}
                    onChange={(e) => setDepositPercent(Number(e.target.value) === 30 ? 30 : 100)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                  >
                    <option value={100}>100% Full Payment (Instant Confirm)</option>
                    <option value={30}>30% Booking Deposit (Balance Later)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold uppercase mb-1">Fascia / Board Name</label>
                  <input
                    type="text"
                    placeholder="Optional board text"
                    value={fasciaName}
                    onChange={(e) => setFasciaName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold uppercase mb-1">Company GSTIN (Optional)</label>
                  <input
                    type="text"
                    placeholder="27ABCDE1234F1Z5"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#E23744]/40"
                  />
                </div>
              </div>

              {/* Payment Mode Selection */}
              <div>
                <label className="block text-slate-700 font-semibold uppercase mb-1">Select Payment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["UPI", "Card", "Bank transfer"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMethod(mode)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        paymentMethod === mode
                          ? "bg-[#E23744] text-white border-[#E23744]/40 shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>{mode === "UPI" ? "⚡" : mode === "Card" ? "💳" : "🏦"}</span>
                      <span>{mode}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pricing breakdown */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Stall Fee ({selectedStall.w}×{selectedStall.h} ft · {boothScheme.toUpperCase()}):</span>
                  <span className="font-mono font-bold text-slate-900">{formatPaise(selectedStall.price || 0)}</span>
                </div>
                {depositPercent === 30 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Payable Today (30% Advance Lock):</span>
                    <span className="font-mono">{formatPaise(Math.round(((selectedStall.price || 0) * 30) / 100))}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>GST (18% inclusive):</span>
                  <span className="text-slate-600">₹0 extra</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold">
                  <span className="text-slate-900">Amount Due Now:</span>
                  <span className="font-mono text-emerald-700">
                    {formatPaise(Math.round(((selectedStall.price || 0) * depositPercent) / 100))}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCheckoutDrawer(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                >
                  Back to Map
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] text-white font-bold rounded-xl transition shadow-sm shadow-orange-500/20 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting
                    ? "Locking & Confirming..."
                    : `Pay ${formatPaise(Math.round(((selectedStall.price || 0) * depositPercent) / 100))}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
