"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import type { FullEventPlanData, BookingOrder } from "@/lib/event-planner/types";
import { calculateOfferDiscount, formatPaise } from "@/lib/event-planner/calculations";
import { executeRazorpayPayment } from "@/lib/payments/client-checkout";
import { PublicInteractiveMap } from "@/components/event-planner/public-interactive-map";
import { QrCodeSvg } from "@/lib/event-planner/qr-code";
import { getEventHeroImage } from "@/components/events/bms-hero-carousel";
import { longDate, whenLabel } from "@/lib/format";

// Slug-scoped cache across navigation
const ticketsPlanCache = new Map<string, FullEventPlanData>();

export default function PublicEventTicketsPage() {
  const params = useParams<{ slug: string }>();
  const { events, state, booted } = useMarket();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((e) => e.slug === params.slug);

  const cachedForSlug = ticketsPlanCache.get(params.slug) || null;
  const [planData, setPlanData] = useState<FullEventPlanData | null>(cachedForSlug);
  const [isLoading, setIsLoading] = useState(!cachedForSlug);
  const [showVenueMap, setShowVenueMap] = useState<boolean>(false);

  const [selectedPassId, setSelectedPassId] = useState<string>(
    cachedForSlug?.passes?.[0]?.id || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState(state.customer?.name || state.account?.name || "");
  const [buyerPhone, setBuyerPhone] = useState(state.customer?.phone || state.account?.phone || "");
  const [buyerCompany, setBuyerCompany] = useState("");
  const [buyerEmail, setBuyerEmail] = useState(state.account?.email || "");
  const [offerCode, setOfferCode] = useState("");
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Card" | "Cash">("UPI");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingOrder | null>(null);

  // Sync customer contact defaults if user state loads after initial mount
  useEffect(() => {
    const defaultName = state.customer?.name || state.account?.name;
    const defaultPhone = state.customer?.phone || state.account?.phone;
    if (!buyerName && defaultName) setBuyerName(defaultName);
    if (!buyerPhone && defaultPhone) setBuyerPhone(defaultPhone);
  }, [state.customer?.name, state.customer?.phone, state.account?.name, state.account?.phone, buyerName, buyerPhone]);

  // Fetch plan & pass tiers for this specific event slug
  const fetchPlan = useCallback(async () => {
    try {
      const res = await fetch(`/api/event-planner?slug=${encodeURIComponent(params.slug)}`);
      const fullData = await res.json();
      if (fullData.plan) {
        const resolvedData: FullEventPlanData = fullData.data || fullData;
        ticketsPlanCache.set(params.slug, resolvedData);
        setPlanData(resolvedData);
        if (resolvedData.passes && resolvedData.passes.length > 0) {
          setSelectedPassId((prev) => prev || resolvedData.passes[0].id);
        }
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

  const passes = planData?.passes || [];
  const offers = planData?.offers || [];
  const selectedPass = passes.find((p) => p.id === selectedPassId) || passes[0];

  // Live Pricing & Discount calculation
  const pricing = useMemo(() => {
    if (!selectedPass) return { subtotalPaise: 0, discountPaise: 0, totalPaise: 0 };
    const subtotal = selectedPass.price * quantity;
    const matchedOffer = offers.find(
      (o) => o.code.toUpperCase() === offerCode.trim().toUpperCase()
    );
    const discountRes = calculateOfferDiscount(subtotal, matchedOffer, selectedPass.id);
    return {
      subtotalPaise: subtotal,
      discountPaise: discountRes.discountPaise,
      totalPaise: subtotal - discountRes.discountPaise,
      error: discountRes.error,
      appliedCode: discountRes.discountPaise > 0 ? matchedOffer?.code : undefined,
    };
  }, [selectedPass, quantity, offers, offerCode]);

  // Map zone click auto-selects matching pass tier
  const handleSelectZone = (zoneName: string) => {
    if (zoneName.toLowerCase().includes("vip") || zoneName.toLowerCase().includes("stage")) {
      const vipPass = passes.find((p) => p.name.toLowerCase().includes("vip"));
      if (vipPass) {
        setSelectedPassId(vipPass.id);
        return;
      }
    }
    const genPass = passes.find((p) => p.name.toLowerCase().includes("general")) || passes[0];
    if (genPass) {
      setSelectedPassId(genPass.id);
    }
  };

  const handleBuyTickets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPass || !planData) return;
    setBookingError(null);
    setIsSubmitting(true);
    try {
      const amountPaid = paymentMode === "Cash" ? 0 : pricing.totalPaise;
      let paymentIntentId: string | undefined;
      if (amountPaid > 0) {
        const payRes = await executeRazorpayPayment({
          kind: "ticket",
          amountPaise: amountPaid,
          receipt: `tkt_${selectedPass.id}_${Date.now().toString().slice(-6)}`,
          title: eventTitle,
          description: `${quantity} × ${selectedPass.name}`,
          prefill: {
            name: buyerName.trim(),
            email: buyerEmail.trim(),
            contact: buyerPhone.trim(),
          },
          notes: {
            planId: planData.plan.id,
            passId: selectedPass.id,
            quantity: String(quantity),
            ...(offerCode.trim() ? { offerCode: offerCode.trim().toUpperCase() } : {}),
          },
        });
        if (!payRes.ok) {
          if (!payRes.cancelled) {
            setBookingError(payRes.error || "Payment failed or could not be verified.");
          }
          setIsSubmitting(false);
          return;
        }
        paymentIntentId = payRes.paymentIntentId;
      }
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createTicketBooking",
          planId: planData.plan.id,
          input: {
            passId: selectedPass.id,
            quantity,
            buyerName: buyerName.trim(),
            phone: buyerPhone.trim(),
            buyerCompany: buyerCompany.trim() || undefined,
            buyerEmail: buyerEmail.trim() || undefined,
            isFreeRegistration: pricing.totalPaise === 0,
            offerCode: offerCode.trim() || undefined,
            paymentMode,
            paymentIntentId,
            amountPaid,
          },
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; message?: string; error?: string; data?: BookingOrder } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error("Server returned an unexpected response while issuing ticket.");
        }
      }
      if (!res.ok || !data.ok || !data.data) {
        throw new Error(data.message || data.error || "Ticket booking failed. Please try again.");
      }

      setConfirmedBooking(data.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Ticket booking failed. Please verify your details.";
      setBookingError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const eventTitle = event?.title || planData?.plan.name || "Amanora Courtyard Artisan Flea";
  const eventVenue = event
    ? `${event.venue.name}, ${event.venue.area}`
    : planData?.plan.location || "Amanora Central Courtyard, Pune";
  const eventSchedule = event
    ? `${longDate(event.date)} · ${whenLabel(event.date, event.start, event.end)}`
    : planData?.plan.date || "Upcoming Weekend · 11 AM – 10 PM";
  const heroImage = event ? getEventHeroImage(event) : "/media/flea-festival-lights.jpg";

  if (!hydrated || !booted) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex flex-col items-center justify-center p-12 text-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#E23744] border-t-transparent animate-spin" />
        <p className="mt-3 text-xs font-semibold text-zinc-500">Loading event passes…</p>
      </div>
    );
  }

  if (!event) {
    const suggestedEvents = allEvents.slice(0, 3);
    return (
      <div className="min-h-screen bg-[#F8F6F2] text-zinc-900 px-4 py-16">
        <div className="max-w-2xl mx-auto rounded-3xl border border-zinc-200 bg-white p-8 sm:p-10 shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto text-2xl">
            🎟️
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-black text-zinc-900">Event Not Found</h1>
            <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto">
              Passes cannot be booked because this flea market event has concluded, moved, or is not listed. Choose an active upcoming market below:
            </p>
          </div>

          {suggestedEvents.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
              {suggestedEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.slug}/tickets`}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50 hover:border-[#E23744] hover:bg-red-50/30 p-3.5 transition flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#E23744]">{ev.venue.area}</span>
                    <p className="text-xs font-extrabold text-zinc-900 mt-0.5 line-clamp-2">{ev.title}</p>
                    <p className="text-[11px] text-zinc-500 mt-1">{longDate(ev.date)}</p>
                  </div>
                  <span className="text-[11px] font-bold text-[#E23744]">Book Passes →</span>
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

  const shareWhatsAppPassUrl = confirmedBooking
    ? `https://wa.me/?text=${encodeURIComponent(
        `🎟️ My Gate Festival Pass Confirmed!\n\nEvent: ${eventTitle}\nVenue: ${eventVenue}\nPass: ${selectedPass?.name} (×${confirmedBooking.quantity})\nTicket ID: ${confirmedBooking.ticketNo}\n\nExplore stalls & map: ${typeof window !== "undefined" ? `${window.location.origin}/events/${params.slug}/map` : ""}`
      )}`
    : "#";

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-zinc-900 flex flex-col font-sans pb-24">
      {/* ---------------- TOP LIGHT NAVIGATION BAR ---------------- */}
      <header className="border-b border-zinc-200/90 bg-white/95 backdrop-blur-md px-4 md:px-8 py-3.5 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={`/events/${params.slug}`}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-bold text-zinc-700 transition shrink-0"
            >
              <span>←</span>
              <span className="hidden sm:inline">Event Details</span>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="font-extrabold text-xs sm:text-sm text-zinc-900 truncate">
                  {eventTitle}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 truncate hidden sm:block">
                Official Entry Pass &amp; Fast-Track QR Checkout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/events/${params.slug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800 transition shadow-2xs"
            >
              <span>🌐</span>
              <span>Event Public Page</span>
            </Link>

            <Link
              href={`/events/${params.slug}/map`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-700 transition shadow-2xs"
            >
              <span>🧭</span>
              <span>Booth Map</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowVenueMap(!showVenueMap)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer shadow-2xs ${
                showVenueMap
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-red-50 text-[#E23744] border-red-200 hover:bg-red-100"
              }`}
            >
              <span>🗺️</span>
              <span>{showVenueMap ? "Hide Venue Map" : "View Zone Map"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN CONTENT ---------------- */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-8 pt-6 space-y-6">
        {/* HERO EVENT SUMMARY STRIP + DIRECT EVENT WEBSITE LINK */}
        <section className="rounded-3xl border border-zinc-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={heroImage} alt={eventTitle} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#E23744]">
                    🎟️ Instant QR Entry Pass
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    ✓ Live Availability
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight truncate">
                  {eventTitle}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 font-medium">
                  <span>📍 {eventVenue}</span>
                  <span className="text-zinc-300 hidden sm:inline">•</span>
                  <span>📅 {eventSchedule}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-zinc-100 shrink-0">
              <Link
                href={`/events/${params.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white px-4 py-2.5 text-xs font-extrabold transition shadow-xs"
              >
                <span>🌐</span>
                <span>View Official Event Website</span>
                <span>↗</span>
              </Link>
              <Link
                href={`/events/${params.slug}/map`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 px-3.5 py-2.5 text-xs font-bold transition"
              >
                <span>🧭</span>
                <span>Explore Stalls</span>
              </Link>
            </div>
          </div>

          {/* About This Event Preview */}
          <div className="rounded-2xl bg-[#FFF8F3] border border-amber-200/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block">
                About This Event
              </span>
              <p className="text-xs text-zinc-700 leading-relaxed line-clamp-2">
                {event?.summary ||
                  "Discover curated local artisans, handcrafted jewellery, boutique fashion, gourmet food stalls, and live acoustic performances."}
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-zinc-700 shrink-0">
              <span className="rounded-lg bg-white border border-amber-200/80 px-2.5 py-1">
                🎪 {event?.stallTypes?.length || 4}+ Booth Categories
              </span>
              {event?.shows && event.shows.length > 0 && (
                <span className="rounded-lg bg-white border border-amber-200/80 px-2.5 py-1">
                  🎵 {event.shows.length} Live Performances
                </span>
              )}
            </div>
          </div>
        </section>

        {/* COLLAPSIBLE INTERACTIVE VENUE MAP DRAWER */}
        {showVenueMap && planData && (
          <section className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm space-y-3 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-sm font-extrabold text-zinc-900 flex items-center gap-1.5">
                  <span>📍 Interactive Venue &amp; Stage Map</span>
                </h2>
                <p className="text-xs text-zinc-500">
                  Tap Stage / VIP Lounge on the map to select VIP Pass, or tap General Courtyard for General Access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVenueMap(false)}
                className="text-xs font-bold text-zinc-500 hover:text-zinc-900 px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 transition cursor-pointer"
              >
                Close Map ✕
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden border border-zinc-200">
              <PublicInteractiveMap
                plan={planData.plan}
                items={planData.items}
                mode="tickets"
                onSelectZone={handleSelectZone}
                theme="light"
              />
            </div>
          </section>
        )}

        {/* ---------------- BOOKING CONFIRMATION M-TICKET ---------------- */}
        {confirmedBooking ? (
          <section className="max-w-md mx-auto">
            <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-xl animate-in zoom-in-95">
              {/* Crimson Header Strip */}
              <div className="bg-gradient-to-r from-[#E23744] to-[#CB202D] px-6 py-5 text-white text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-xs px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                  ✓ Booking Confirmed
                </span>
                <h2 className="text-2xl font-black mt-2">{eventTitle}</h2>
                <p className="text-xs text-white/90 mt-1">{eventVenue}</p>
              </div>

              {/* Ticket Body with QR */}
              <div className="p-6 text-center space-y-5">
                <div className="inline-block rounded-2xl border-2 border-zinc-200 bg-zinc-50 p-4 shadow-2xs">
                  <QrCodeSvg value={confirmedBooking.ticketNo} size={160} />
                  <p className="font-mono text-xs font-black text-zinc-900 mt-2.5 tracking-wider">
                    {confirmedBooking.ticketNo}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                    Scan at Entry Gate Turnstile
                  </p>
                </div>

                {/* Perforated Divider */}
                <div className="relative flex items-center py-1">
                  <div className="w-5 h-5 rounded-full bg-[#F8F6F2] border-r border-zinc-200 -ml-8.5" />
                  <div className="flex-1 border-t-2 border-dashed border-zinc-200 mx-2" />
                  <div className="w-5 h-5 rounded-full bg-[#F8F6F2] border-l border-zinc-200 -mr-8.5" />
                </div>

                {/* Details */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200/80 p-4 text-xs space-y-2.5 text-left">
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-medium">Attendee</span>
                    <span className="font-bold text-zinc-900">{confirmedBooking.buyerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-medium">Pass Tier</span>
                    <span className="font-bold text-zinc-900">
                      {selectedPass?.name} × {confirmedBooking.quantity}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-medium">Payment Status</span>
                    {confirmedBooking.paid >= confirmedBooking.total ? (
                      <span className="font-mono font-extrabold text-emerald-700">
                        {formatPaise(confirmedBooking.paid)} · Paid ({confirmedBooking.paymentMode || paymentMode})
                      </span>
                    ) : (
                      <span className="font-mono font-extrabold text-amber-700">
                        Pay at Entry Gate · Due {formatPaise(confirmedBooking.total - confirmedBooking.paid)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={shareWhatsAppPassUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-xs flex items-center justify-center gap-1.5"
                    >
                      <span>💬</span>
                      <span>Save on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-black text-white font-bold text-xs transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>🖨️</span>
                      <span>Print / PDF</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href={`/events/${params.slug}/map`}
                      className="py-2.5 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <span>🧭</span>
                      <span>Explore Booth Map</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmedBooking(null)}
                      className="py-2.5 px-3 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 font-bold text-xs transition cursor-pointer"
                    >
                      + Book More Passes
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ---------------- PASS TIERS & CHECKOUT GRID ---------------- */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* LEFT 2 COLUMNS: PASS SELECTION + DETAILS FORM */}
            <div className="lg:col-span-2 space-y-6">
              {/* STEP 1: PASS TIERS */}
              <section className="bg-white border border-zinc-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E23744]">
                      Step 1 of 3
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-zinc-900">
                      Choose Your Entry Pass
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVenueMap((v) => !v)}
                    className="text-xs font-bold text-[#E23744] hover:underline cursor-pointer"
                  >
                    {showVenueMap ? "Hide Map" : "Compare Zones on Map →"}
                  </button>
                </div>

                {isLoading && passes.length === 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-36 rounded-2xl bg-zinc-100 animate-pulse border border-zinc-200" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {passes.map((pass) => {
                      const isSelected = pass.id === selectedPass?.id;
                      const isVip = pass.name.toLowerCase().includes("vip");
                      const perks = isVip
                        ? ["Priority Fast-Track Entry Lane", "Front-Row Acoustic Stage Lounge", "Complimentary Welcome Refreshment"]
                        : ["Full Day Access to 50+ Artisan Stalls", "Live Music & Food Court Access", "Digital Stall Map & Quest Pass"];

                      return (
                        <div
                          key={pass.id}
                          onClick={() => setSelectedPassId(pass.id)}
                          className={`relative p-4 sm:p-5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? "border-[#E23744] bg-[#FFF8F8] shadow-md"
                              : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50"
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span
                                  className={`inline-block text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1.5 ${
                                    isVip
                                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                                      : "bg-zinc-100 text-zinc-700 border border-zinc-200"
                                  }`}
                                >
                                  {isVip ? "👑 VIP Fast-Track" : "🎟️ Standard Entry"}
                                </span>
                                <h3 className="font-extrabold text-zinc-900 text-base leading-tight">
                                  {pass.name}
                                </h3>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-mono font-black text-zinc-900 text-lg block">
                                  {formatPaise(pass.price)}
                                </span>
                                <span className="text-[10px] text-zinc-500 font-medium">per person</span>
                              </div>
                            </div>

                            {pass.description && (
                              <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
                                {pass.description}
                              </p>
                            )}

                            <ul className="mt-3 space-y-1.5">
                              {perks.map((perk) => (
                                <li key={perk} className="flex items-center gap-1.5 text-[11px] text-zinc-700 font-medium">
                                  <span className="text-emerald-600 font-bold">✓</span>
                                  <span>{perk}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="mt-4 pt-3 border-t border-zinc-200/70 flex items-center justify-between text-[11px]">
                            <span className="text-zinc-500 font-semibold">
                              {pass.quantity > 0 ? `${pass.quantity} passes available` : "Instant QR"}
                            </span>
                            <span
                              className={`font-extrabold px-2.5 py-0.5 rounded-full ${
                                isSelected
                                  ? "bg-[#E23744] text-white"
                                  : "bg-zinc-100 text-zinc-700"
                              }`}
                            >
                              {isSelected ? "✓ Selected" : "Select"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* STEP 2 & 3: QUANTITY, PROMO OFFERS, AND ATTENDEE DETAILS */}
              <form
                id="ticket-checkout-form"
                onSubmit={handleBuyTickets}
                className="bg-white border border-zinc-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-6"
              >
                {/* Quantity & Offers */}
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E23744]">
                      Step 2 of 3
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-zinc-900">
                      Passes &amp; Promo Offers
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Quantity Picker */}
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-zinc-800">Number of Passes</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            className="w-8 h-8 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 font-bold border border-zinc-300 flex items-center justify-center cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-mono font-black text-sm text-zinc-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                            className="w-8 h-8 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 font-bold border border-zinc-300 flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "1 Solo", qty: 1 },
                          { label: "2 Couple", qty: 2 },
                          { label: "4 Friends", qty: 4 },
                          { label: "6 Group", qty: 6 },
                        ].map((preset) => (
                          <button
                            key={preset.qty}
                            type="button"
                            onClick={() => setQuantity(preset.qty)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                              quantity === preset.qty
                                ? "bg-zinc-900 text-white border-zinc-900"
                                : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300"
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Promo Code + 1-Click Available Offers */}
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3.5 space-y-2.5">
                      <label className="text-xs font-bold text-zinc-800 block">
                        Promo / Festival Coupon
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Enter code (e.g. EARLYBIRD)"
                          value={offerCode}
                          onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                          className="flex-1 px-3 py-1.5 text-xs uppercase font-mono rounded-xl border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#E23744]"
                        />
                        {offerCode && (
                          <button
                            type="button"
                            onClick={() => setOfferCode("")}
                            className="px-2.5 py-1.5 rounded-xl bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-xs font-bold cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {offers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {offers.map((offer) => {
                            const isApplied = offerCode.trim().toUpperCase() === offer.code.toUpperCase();
                            const badgeText =
                              offer.type === "percent"
                                ? `${offer.value}% OFF`
                                : `${formatPaise(offer.value)} OFF`;

                            return (
                              <button
                                key={offer.id}
                                type="button"
                                onClick={() => setOfferCode(isApplied ? "" : offer.code)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                  isApplied
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                                    : "bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50"
                                }`}
                              >
                                <span>🏷️ {offer.code}</span>
                                <span className="opacity-80">({badgeText})</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Attendee Contact Info */}
                <div className="space-y-4 pt-4 border-t border-zinc-200/80">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E23744]">
                      Step 3 of 3
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-zinc-900">
                      Attendee Details &amp; Payment
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Your scannable QR pass is sent instantly to your WhatsApp mobile number.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Full Name <span className="text-[#E23744]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Priya Sharma"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]/20 focus:border-[#E23744]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        WhatsApp Mobile <span className="text-[#E23744]">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9876543210"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]/20 focus:border-[#E23744]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Organization / Company <span className="text-zinc-400 font-normal">(Optional · For B2B / Expo Badge)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Precision Robotics Pvt Ltd"
                        value={buyerCompany}
                        onChange={(e) => setBuyerCompany(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]/20 focus:border-[#E23744]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Email <span className="text-zinc-400 font-normal">(For E-Pass &amp; GST Receipt)</span>
                      </label>
                      <input
                        type="email"
                        placeholder="you@company.com"
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]/20 focus:border-[#E23744]"
                      />
                    </div>
                  </div>

                  {/* Payment Rail (hidden automatically for ₹0 Free Visitor Registrations) */}
                  {pricing.totalPaise === 0 ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between">
                      <div>
                        <p className="font-bold">Free Visitor Registration (₹0)</p>
                        <p className="text-[11px] text-emerald-700">No payment needed — your instant scannable QR entry badge is generated immediately.</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase shrink-0">
                        FREE PASS
                      </span>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                        Payment Method
                      </label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {([
                          { id: "UPI" as const, icon: "⚡", label: "UPI / GPay / PhonePe" },
                          { id: "Card" as const, icon: "💳", label: "Card / NetBanking" },
                          { id: "Cash" as const, icon: "💵", label: "Pay at Entry Gate" },
                        ]).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPaymentMode(m.id)}
                            className={`py-2.5 px-3 text-xs font-bold rounded-xl border-2 transition cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1.5 text-center ${
                              paymentMode === m.id
                                ? "border-[#E23744] bg-red-50/70 text-[#E23744]"
                                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                            }`}
                          >
                            <span>{m.icon}</span>
                            <span className="truncate">{m.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {bookingError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                      ⚠️ {bookingError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || !selectedPass}
                    className="w-full py-3.5 bg-[#E23744] hover:bg-[#c92a36] text-white font-extrabold rounded-2xl text-sm transition shadow-lg shadow-red-200 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>
                      {isSubmitting
                        ? "Locking Pass & Generating QR..."
                        : pricing.totalPaise === 0
                        ? "Complete Free Registration · Instant QR"
                        : `Confirm & Issue QR Pass · ${formatPaise(pricing.totalPaise)}`}
                    </span>
                    <span>→</span>
                  </button>
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN: STICKY ORDER SUMMARY */}
            <aside className="lg:sticky lg:top-24 space-y-4">
              <div className="bg-white border border-zinc-200/90 rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                  <h3 className="font-extrabold text-zinc-900 text-base">Booking Summary</h3>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                    {quantity} {quantity === 1 ? "Pass" : "Passes"}
                  </span>
                </div>

                <div className="text-xs space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-zinc-500 font-medium">Selected Tier</span>
                    <span className="font-bold text-zinc-900 text-right">
                      {selectedPass?.name || "Loading…"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-medium">Pass Price</span>
                    <span className="font-mono font-semibold text-zinc-800">
                      {formatPaise(selectedPass?.price || 0)} × {quantity}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-medium">Subtotal</span>
                    <span className="font-mono font-semibold text-zinc-800">
                      {formatPaise(pricing.subtotalPaise)}
                    </span>
                  </div>

                  {pricing.discountPaise > 0 && (
                    <div className="flex justify-between items-center text-emerald-700 font-bold bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                      <span>Coupon ({pricing.appliedCode})</span>
                      <span className="font-mono">− {formatPaise(pricing.discountPaise)}</span>
                    </div>
                  )}

                  {pricing.error && (
                    <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] font-semibold">
                      {pricing.error}
                    </p>
                  )}

                  <div className="pt-3 border-t border-zinc-200 flex justify-between items-center text-base font-black text-zinc-900">
                    <span>Total Payable</span>
                    <span className="text-[#E23744] font-mono text-xl">
                      {formatPaise(pricing.totalPaise)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="ticket-checkout-form"
                  disabled={isSubmitting || !selectedPass}
                  className="w-full py-3 bg-[#E23744] hover:bg-[#c92a36] text-white font-extrabold rounded-xl text-xs transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Issuing Pass..." : `Get Instant QR Pass · ${formatPaise(pricing.totalPaise)}`}
                </button>

                <div className="pt-3 text-[11px] text-zinc-500 border-t border-zinc-100 space-y-1.5">
                  <p className="flex items-center gap-1.5">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>Instant Scannable QR Pass on checkout</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>Includes live booth navigator &amp; walking map</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>Zero hidden convenience fees</span>
                  </p>
                </div>
              </div>

              {/* Phygital Bridge Card */}
              <div className="rounded-2xl border border-amber-200/80 bg-[#FFF8F3] p-4 text-xs space-y-2">
                <p className="font-extrabold text-amber-950 flex items-center gap-1.5">
                  <span>✨</span>
                  <span>Pre-Browse Stalls Before You Arrive</span>
                </p>
                <p className="text-amber-900/80 text-[11px] leading-relaxed">
                  Bookmark your favourite ceramic, jewellery, and sourdough booths on the interactive venue map.
                </p>
                <Link
                  href={`/events/${params.slug}/map`}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#E23744] hover:underline"
                >
                  <span>Open Live Festival Companion Map</span>
                  <span>→</span>
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* MOBILE STICKY BOTTOM CHECKOUT BAR */}
      {!confirmedBooking && selectedPass && (
        <div className="fixed bottom-0 inset-x-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur-md px-4 py-3 lg:hidden shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-500">
                {selectedPass.name} × {quantity}
              </p>
              <p className="text-base font-black font-mono text-[#E23744]">
                {formatPaise(pricing.totalPaise)}
              </p>
            </div>
            <button
              type="submit"
              form="ticket-checkout-form"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#c92a36] text-white font-extrabold text-xs shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Issuing..." : "Get QR Pass →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
