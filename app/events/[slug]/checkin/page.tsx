"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { ArrowLeftIcon, btnBackPill, btnPrimary, field, Note, Badge } from "@/components/ui";
import { SvgQrCode } from "@/components/gate-access-scanner";
import {
  IconBadgeCheck,
  IconCheckCircle,
  IconShieldCheck,
  IconCalendar,
  IconMapPin,
  IconReceipt,
} from "@/components/standard-icons";

export default function EventCheckinPage() {
  const params = useParams();
  const slug = String(params?.slug ?? "");
  const { events, state, setArrival } = useMarket();

  // Active Mode: Visitor Self-Serve Gate Pass (Default) vs Merchant Roster
  const [activeMode, setActiveMode] = useState<"visitor_pass" | "merchant_roster">("visitor_pass");

  // Visitor Self-Registration Form State
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [visitorPax, setVisitorPax] = useState("1");
  const [optInUpcoming, setOptInUpcoming] = useState(true);
  const [issuingPass, setIssuingPass] = useState(false);
  const [generatedPass, setGeneratedPass] = useState<{
    ticketId: string;
    name: string;
    phone: string;
    email: string;
    pax: number;
    timestamp: string;
  } | null>(null);

  // Merchant Roster State
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const allAvailableEvents = useMemo(() => {
    return [...events, ...state.customEvents];
  }, [events, state.customEvents]);

  const event = useMemo(() => {
    return allAvailableEvents.find((e) => e.slug === slug) ?? null;
  }, [allAvailableEvents, slug]);

  const [plannerStalls, setPlannerStalls] = useState<Array<{
    id: string;
    businessName: string;
    stallNumber?: string;
    category: string;
    phone: string;
  }>>([]);

  useEffect(() => {
    let active = true;
    fetch(`/api/event-planner?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active || !Array.isArray(data?.layoutItems)) return;
        const booked = (data.layoutItems as Array<{
          id: string;
          kind?: string;
          type?: string;
          status?: string;
          label?: string;
          vendorName?: string;
          vendorCategory?: string;
          vendorPhone?: string;
        }>)
          .filter((i) => (i.kind === "stall" || i.type === "stall") && (i.status === "booked" || i.status === "reserved"))
          .map((i) => ({
            id: i.id,
            businessName: i.vendorName || `Stall ${i.label || i.id}`,
            stallNumber: i.label,
            category: i.vendorCategory || "Flea Stall",
            phone: i.vendorPhone || "",
          }));
        setPlannerStalls(booked);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [slug]);

  const eventBookings = useMemo(() => {
    if (!event) return [];
    const legacy = state.bookings.filter((b) => b.eventId === event.id || b.eventSlug === event.slug);
    const seenStalls = new Set(legacy.map((b) => b.stallNumber).filter(Boolean));
    const mergedFromPlanner = plannerStalls
      .filter((ps) => !ps.stallNumber || !seenStalls.has(ps.stallNumber))
      .map((ps) => ({
        id: ps.id,
        eventId: event.id,
        eventSlug: event.slug,
        sellerId: ps.id,
        businessName: ps.businessName,
        stallNumber: ps.stallNumber,
        category: ps.category,
        phone: ps.phone,
        stallName: ps.stallNumber ? `Stall ${ps.stallNumber}` : "Flea Stall",
        stallPrice: 0,
        status: "confirmed" as const,
        createdAt: "",
      }));
    return [...legacy, ...mergedFromPlanner];
  }, [state.bookings, event, plannerStalls]);

  const arrivals = state.arrivals ?? {};

  const filteredBookings = useMemo(() => {
    return eventBookings.filter(
      (b) =>
        b.businessName.toLowerCase().includes(search.toLowerCase()) ||
        (b.stallNumber && b.stallNumber.toLowerCase().includes(search.toLowerCase())) ||
        b.id.toLowerCase().includes(search.toLowerCase())
    );
  }, [eventBookings, search]);

  const checkedInCount = eventBookings.filter((b) => arrivals[b.id] === "in").length;
  const totalBookings = eventBookings.length;
  const checkinRate = totalBookings > 0 ? Math.round((checkedInCount / totalBookings) * 100) : 0;

  const handleToggleCheckin = async (bookingId: string, currentArrival: string | undefined) => {
    const next = currentArrival === "in" ? null : "in";
    const res = await setArrival(bookingId, next);
    setFeedback(res.message);
  };

  const handleGenerateVisitorPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim()) {
      setFeedback("Please enter your name and WhatsApp contact number to generate your entry pass.");
      return;
    }

    const paxCount = parseInt(visitorPax, 10) || 1;
    const now = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    setIssuingPass(true);
    setFeedback(null);

    try {
      const planRes = await fetch(`/api/event-planner?slug=${encodeURIComponent(slug)}`);
      const planData = await planRes.json();
      const planId: string | undefined = planData?.plan?.id;
      const planPasses: Array<{ id: string; name: string; price: number }> = Array.isArray(planData?.passes)
        ? planData.passes
        : [];
      const freePass = planPasses.find((p) => p.price === 0);

      if (!planId || !freePass) {
        throw new Error("Free walk-in pass is not enabled for this event. Please purchase a ticket.");
      }

      const bookRes = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createTicketBooking",
          slug,
          planId,
          passId: freePass.id,
          quantity: paxCount,
          buyerName: visitorName.trim(),
          phone: visitorPhone.trim(),
          buyerEmail: visitorEmail.trim() || `${visitorPhone.replace(/\D/g, "")}@gate.guest`,
          isFreeRegistration: freePass.price === 0,
          paymentMode: "Cash",
          amountPaid: 0,
        }),
      });
      const bookJson = await bookRes.json();
      const ticketId: string | undefined = bookJson?.ticketNo || bookJson?.data?.ticketNo;

      if (!bookRes.ok || !bookJson?.ok || !ticketId) {
        throw new Error(bookJson?.message || "Could not issue gate pass.");
      }

      setGeneratedPass({
        ticketId,
        name: visitorName.trim(),
        phone: visitorPhone.trim(),
        email: visitorEmail.trim() || `${visitorPhone.replace(/\D/g, "")}@gate.guest`,
        pax: paxCount,
        timestamp: now,
      });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not issue visitor gate pass.");
    } finally {
      setIssuingPass(false);
    }
  };

  if (!event) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-8 flex flex-col items-center justify-center text-center">
        <h2 className="text-xl font-bold text-slate-900">Event Not Found</h2>
        <p className="text-xs text-slate-500 mt-1">The event slug &quot;{slug}&quot; does not match any active market.</p>
        <Link href="/" className={`${btnPrimary} mt-4`}>
          Back to Gate Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-16 font-sans">
      {/* Top Gate Banner */}
      <div className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-4 shadow-2xs">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Link href={`/events/${event.slug}`} className={btnBackPill}>
                <ArrowLeftIcon />
                <span>View Event Details</span>
              </Link>
              <span className="text-xs text-slate-300">/</span>
              <span className="px-2 py-0.5 rounded-full bg-red-100 text-[#E23744] text-[10px] font-black uppercase tracking-wider">
                OFFICIAL GATE ACCESS PORTAL
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {event.title}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
              <span className="flex items-center gap-1">
                <IconMapPin className="w-3.5 h-3.5 text-[#E23744]" />
                <span>{event.venue.name} ({event.venue.area})</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <IconCalendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{event.date} ({event.start} - {event.end})</span>
              </span>
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setActiveMode("visitor_pass")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeMode === "visitor_pass"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Visitor Entry Pass
            </button>
            <button
              type="button"
              onClick={() => setActiveMode("merchant_roster")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeMode === "merchant_roster"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Merchant Stalls Roster
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {feedback && <Note>{feedback}</Note>}

        {/* =========================================================================
            TAB 1: VISITOR DIGITAL GATE PASS & LEAD CAPTURE
           ========================================================================= */}
        {activeMode === "visitor_pass" && (
          <div className="space-y-6">
            {!generatedPass ? (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <IconShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Free Walk-In &amp; Verified Gate Entry</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    Fast 10-Second Digital Gate Pass
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Enter your contact details once to generate an instant scannable admission pass. Show this at the gate turnstile for fast-track entry.
                  </p>
                </div>

                <form onSubmit={handleGenerateVisitorPass} className="space-y-4 max-w-lg">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20 transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">WhatsApp Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98200 12345"
                        value={visitorPhone}
                        onChange={(e) => setVisitorPhone(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20 transition font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Number of Guests / Pax</label>
                      <select
                        value={visitorPax}
                        onChange={(e) => setVisitorPax(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20 transition"
                      >
                        <option value="1">1 Person (Individual Pass)</option>
                        <option value="2">2 Persons (Couple / Duo)</option>
                        <option value="3">3 Persons (Family Trio)</option>
                        <option value="4">4 Persons (Group Pass)</option>
                        <option value="5">5+ Persons (VIP Group)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Email Address (Optional for e-invoice &amp; pass backup)</label>
                    <input
                      type="email"
                      placeholder="rahul.sharma@gmail.com"
                      value={visitorEmail}
                      onChange={(e) => setVisitorEmail(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20 transition"
                    />
                  </div>

                  <div className="pt-1 flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="optin"
                      checked={optInUpcoming}
                      onChange={(e) => setOptInUpcoming(e.target.checked)}
                      className="mt-0.5 rounded text-[#E23744] focus:ring-[#E23744]"
                    />
                    <label htmlFor="optin" className="text-xs text-slate-600 leading-snug cursor-pointer">
                      Send me 1-click VIP invites and discount passes on WhatsApp for upcoming flea markets by <strong>{event.host.name}</strong>.
                    </label>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={issuingPass}
                      className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] disabled:opacity-60 text-white font-extrabold text-sm shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{issuingPass ? "Issuing Pass..." : "Generate Digital Gate Pass & Admit"}</span>
                      <span>→</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Verified Digital Gate Pass Display */
              <div className="max-w-md mx-auto space-y-4">
                <div className="rounded-3xl border-2 border-slate-900 bg-white p-6 shadow-xl space-y-5 text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-3 bg-[#E23744]" />

                  {/* Header */}
                  <div className="pt-2 space-y-1">
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-black uppercase tracking-wider border border-emerald-200 inline-flex items-center gap-1">
                      <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>OFFICIAL GATE ADMISSION PASS</span>
                    </span>
                    <h3 className="text-xl font-black text-slate-900">{event.title}</h3>
                    <p className="text-xs text-slate-500">{event.venue.name} · {event.date}</p>
                  </div>

                  {/* QR Code Matrix */}
                  <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <SvgQrCode value={`GATE-TICKET:${generatedPass.ticketId}:${generatedPass.phone}:${generatedPass.pax}`} size={190} />
                    <span className="font-mono font-black text-sm tracking-wider text-slate-900 mt-2">
                      {generatedPass.ticketId}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Valid for Single Entry at Turnstile</span>
                  </div>

                  {/* Guest Meta */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-left space-y-1.5 font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Attendee:</span>
                      <strong className="text-slate-900 font-sans">{generatedPass.name}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Admit Pax:</span>
                      <strong className="text-slate-900">{generatedPass.pax} {generatedPass.pax === 1 ? "Person" : "Persons"}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Contact:</span>
                      <span className="text-slate-700">{generatedPass.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Issued At:</span>
                      <span className="text-slate-700">{generatedPass.timestamp}</span>
                    </div>
                  </div>

                  {/* Instructions */}
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Show this verified QR code to the gate security officer or scan directly under the turnstile scanner for barrier lift.
                  </p>

                  <div className="pt-1 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Print Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => setGeneratedPass(null)}
                      className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-[#E23744] transition cursor-pointer"
                    >
                      Issue Another Pass
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 2: STALL MERCHANT CHECK-IN ROSTER TABLE
           ========================================================================= */}
        {activeMode === "merchant_roster" && (
          <div className="space-y-6">
            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-bold text-slate-500">Confirmed Stalls</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{totalBookings}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-bold text-slate-500">Stalls Checked In</p>
                <p className="text-2xl font-black text-emerald-600 mt-1">{checkedInCount}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-bold text-slate-500">Awaiting Arrival</p>
                <p className="text-2xl font-black text-amber-600 mt-1">{totalBookings - checkedInCount}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-bold text-slate-500">Arrival Rate</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{checkinRate}%</p>
              </div>
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-80">
              <input
                type="text"
                placeholder="Search by merchant name or stall #..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={field}
              />
            </div>

            {/* Staller Check-in Roster Table */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Event Stall Roster</h3>
                <span className="text-xs text-slate-500">{filteredBookings.length} stalls listed</span>
              </div>

              {filteredBookings.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No stall bookings found for this event query.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/70 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Stall #</th>
                        <th className="px-6 py-3.5">Business / Merchant</th>
                        <th className="px-6 py-3.5">Category</th>
                        <th className="px-6 py-3.5">Type &amp; Price</th>
                        <th className="px-6 py-3.5">Status</th>
                        <th className="px-6 py-3.5 text-right">Entrance Gate Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBookings.map((b) => {
                        const isArrived = arrivals[b.id] === "in";
                        return (
                          <tr key={b.id} className="hover:bg-slate-50/50 transition">
                            <td className="px-6 py-4">
                              <span className="font-mono font-bold text-sm text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                                {b.stallNumber || "UNASSIGNED"}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900">{b.businessName}</div>
                              <div className="text-xs text-slate-500">Booking ID: {b.id.slice(-6)}</div>
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-slate-700">{b.category}</td>
                            <td className="px-6 py-4 text-xs text-slate-600">
                              {b.stallName} (₹{b.stallPrice})
                            </td>
                            <td className="px-6 py-4">
                              {isArrived ? (
                                <Badge variant="success">CHECKED IN (ARRIVED)</Badge>
                              ) : (
                                <Badge variant="warning">AWAITING ARRIVAL</Badge>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => handleToggleCheckin(b.id, arrivals[b.id])}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                                  isArrived
                                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
                                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                                }`}
                              >
                                {isArrived ? "Undo Check-in" : "Mark Arrived"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
