"use client";

import { SvgQrCode } from "@/components/gate-access-scanner";
import { TicketGateMark } from "@/components/brand-logo";
import { inr, longDate, whenLabel } from "@/lib/format";
import type { MarketEvent } from "@/lib/types";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { executeRazorpayPayment } from "@/lib/payments/client-checkout";
import { CheckCircleIcon, FlameIcon, ShieldCheckIcon, SparklesIcon, TicketIcon, UsersIcon } from "./icons";

export type TicketTier = {
  id: string;
  name: string;
  badge?: string;
  price: number;
  description: string;
  benefits: string[];
  recommended?: boolean;
};

export const TICKET_TIERS: TicketTier[] = [
  {
    id: "free",
    name: "General Visitor Pass",
    badge: "Free Entry",
    price: 0,
    description: "Standard fast-track QR entry to the flea market, artisan booths, and live lawn area.",
    benefits: ["Contactless QR gate entry", "Access to 50+ artisan and food stalls", "Open lawn seating and public stage"],
  },
  {
    id: "vip",
    name: "VIP Lounge & Front-Row Pass",
    badge: "Most Popular",
    price: 499,
    recommended: true,
    description: "Premium fast-track access with air-cooled lounge and reserved live show seats.",
    benefits: [
      "Dedicated express VIP entry lane (zero wait)",
      "Access to private VIP lounge with charging stations",
      "1 Complimentary craft beverage / mocktail",
      "Reserved front-row seating for all stage performances",
    ],
  },
  {
    id: "food_bundle",
    name: "Gourmet Foodie Tasting Bundle",
    badge: "Best Value",
    price: 799,
    description: "Special curated pass for food enthusiasts with tasting coupons across popups.",
    benefits: [
      "Express visitor QR entry",
      "5 Gourmet food tasting tokens (worth ₹1,000)",
      "Exclusive GATE artisan souvenir cloth tote bag",
      "10% off on all dessert and bakery stalls",
    ],
  },
  {
    id: "family",
    name: "All-Access Family Pass (4 Guests)",
    badge: "Family Special",
    price: 1199,
    description: "Complete festival package for 2 adults and 2 children with parking included.",
    benefits: [
      "Fast-track entry for up to 4 family members",
      "Reserved parking slot inside the venue",
      "4 Kids carnival and game zone tokens",
      "10% discount on artisan handicrafts purchases",
    ],
  },
];

export function EventTicketTiers({ event }: { event: MarketEvent }) {
  const [tiers, setTiers] = useState<TicketTier[]>(TICKET_TIERS);
  const [quantities, setQuantities] = useState<Record<string, number>>({
    free: 1,
    vip: 0,
    food_bundle: 0,
    family: 0,
  });

  useEffect(() => {
    let active = true;
    fetch(`/api/event-planner?slug=${encodeURIComponent(event.slug)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active || !Array.isArray(data?.passes) || data.passes.length === 0) return;
        const mapped: TicketTier[] = (data.passes as Array<{
          id: string;
          name: string;
          price: number;
          description?: string;
          benefits?: string[];
        }>).map((p, idx) => ({
          id: p.id,
          name: p.name,
          badge: p.price === 0 ? "Free Entry" : idx === 1 ? "Most Popular" : undefined,
          price: Math.round((p.price || 0) / 100),
          description: p.description || "Official Gate digital QR pass for event entry.",
          benefits:
            Array.isArray(p.benefits) && p.benefits.length > 0
              ? p.benefits
              : ["Contactless QR gate entry", "Instant digital wallet pass"],
          recommended: idx === 1 && p.price > 0,
        }));
        setTiers(mapped);
        setQuantities({ [mapped[0].id]: 1 });
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [event.slug]);

  const [attendeeName, setAttendeeName] = useState("");
  const [attendeePhone, setAttendeePhone] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedPass, setConfirmedPass] = useState<{
    ticketId: string;
    extraTicketIds?: string[];
    tierName: string;
    totalAmount: number;
    totalGuests: number;
    name: string;
    phone: string;
  } | null>(null);

  const updateQuantity = (tierId: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[tierId] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [tierId]: next };
    });
  };

  const totalAmount = tiers.reduce(
    (sum, tier) => sum + tier.price * (quantities[tier.id] || 0),
    0
  );

  const totalGuests = Object.entries(quantities).reduce((sum, [id, qty]) => {
    if (id === "family") return sum + qty * 4;
    return sum + qty;
  }, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (!attendeeName.trim() || !attendeePhone.trim()) {
      setCheckoutError("Please provide your name and phone number for the digital QR pass.");
      return;
    }

    const selectedTiers = tiers.filter((t) => (quantities[t.id] || 0) > 0);
    if (selectedTiers.length === 0) {
      setCheckoutError("Select at least one ticket pass quantity.");
      return;
    }

    setIsSubmitting(true);
    try {
      const planRes = await fetch(`/api/event-planner?slug=${encodeURIComponent(event.slug)}`);
      const planData = await planRes.json();
      const planId: string | undefined = planData?.plan?.id;
      const planPasses: Array<{ id: string; name: string; price: number }> = Array.isArray(planData?.passes)
        ? planData.passes
        : [];

      const createdTicketNos: string[] = [];

      if (planId && planPasses.length > 0) {
        for (const tier of selectedTiers) {
          const qty = quantities[tier.id] || 1;
          const bookingQty = tier.id === "family" ? qty * 4 : qty;
          const targetPaise = tier.price * 100;
          const matchedPass =
            planPasses.find((p) => p.id === tier.id) ||
            planPasses.find((p) => p.name.toLowerCase() === tier.name.toLowerCase()) ||
            planPasses.find((p) => p.price === targetPaise) ||
            (tier.price === 0
              ? planPasses.find((p) => p.price === 0)
              : planPasses.find((p) => p.price > 0)) ||
            planPasses[0];

          let paymentIntentId: string | undefined;
          const expectedTotalPaise = (matchedPass.price || 0) * bookingQty;
          if (expectedTotalPaise > 0) {
            const payRes = await executeRazorpayPayment({
              kind: "ticket",
              amountPaise: expectedTotalPaise,
              receipt: `tier_${matchedPass.id}_${Date.now().toString().slice(-6)}`,
              title: event.title,
              description: `${bookingQty} × ${matchedPass.name}`,
              prefill: {
                name: attendeeName.trim(),
                email: attendeeEmail.trim() || undefined,
                contact: attendeePhone.trim(),
              },
              notes: {
                planId,
                passId: matchedPass.id,
                quantity: String(bookingQty),
              },
            });
            if (!payRes.ok) {
              throw new Error(payRes.cancelled ? "Payment cancelled." : (payRes.error || "Payment verification failed."));
            }
            paymentIntentId = payRes.paymentIntentId;
          }

          const bookRes = await fetch("/api/event-planner", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "createTicketBooking",
              slug: event.slug,
              planId,
              passId: matchedPass.id,
              quantity: bookingQty,
              buyerName: attendeeName.trim(),
              phone: attendeePhone.trim(),
              buyerEmail: attendeeEmail.trim() || undefined,
              isFreeRegistration: expectedTotalPaise === 0,
              paymentMode: expectedTotalPaise === 0 ? "Cash" : "UPI",
              paymentIntentId,
            }),
          });
          const bookJson = await bookRes.json();
          const tNo = bookJson?.ticketNo || bookJson?.data?.ticketNo;
          if (!bookRes.ok || !bookJson?.ok || !tNo) {
            throw new Error(bookJson?.message || "Could not issue digital ticket.");
          }
          createdTicketNos.push(tNo);
        }
      } else {
        throw new Error("Ticketing plan unavailable for this event.");
      }

      setConfirmedPass({
        ticketId: createdTicketNos[0],
        extraTicketIds: createdTicketNos.length > 1 ? createdTicketNos : undefined,
        tierName: selectedTiers.map((t) => `${quantities[t.id]}x ${t.name}`).join(", "),
        totalAmount,
        totalGuests,
        name: attendeeName.trim(),
        phone: attendeePhone.trim(),
      });
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Failed to issue QR pass.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedPass) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="text-center max-w-md mx-auto space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircleIcon className="w-9 h-9" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
              Pass Confirmed
            </span>
            <h3 className="text-2xl font-black text-zinc-900 mt-2">
              You're Ready for {event.title}!
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              {whenLabel(event.date, event.start, event.end)} · {event.venue.name}
            </p>
          </div>

          {/* Scannable QR Ticket Card */}
          <div className="p-5 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8] text-slate-900 shadow-sm text-left space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-3">
              <div className="flex items-center gap-2.5">
                <TicketGateMark className="w-9 h-6 shrink-0" />
                <div>
                  <span className="text-[10px] font-mono tracking-wider text-slate-500 block uppercase">
                    Digital Pass ID
                  </span>
                  <span className="text-sm font-bold font-mono text-[#E23744]">
                    {confirmedPass.ticketId}
                  </span>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                Verified QR
              </span>
            </div>

            <div className="flex items-center gap-4 py-2">
              <div className="p-2 bg-white border border-slate-200 rounded-xl shadow-xs shrink-0">
                <SvgQrCode value={`${confirmedPass.ticketId}|${event.slug}|${confirmedPass.name}`} size={84} />
              </div>
              <div className="space-y-1 text-xs">
                <p className="text-slate-900 font-semibold">{confirmedPass.tierName}</p>
                <p className="text-slate-600">Guest: {confirmedPass.name}</p>
                <p className="text-slate-600">Admit: {confirmedPass.totalGuests} Guests</p>
                <p className="text-emerald-700 font-bold">
                  {confirmedPass.totalAmount === 0 ? "Free Entry" : inr(confirmedPass.totalAmount)}
                </p>
              </div>
            </div>

            {confirmedPass.extraTicketIds && confirmedPass.extraTicketIds.length > 1 && (
              <p className="text-[11px] font-mono text-slate-600">
                Issued Passes: {confirmedPass.extraTicketIds.join(", ")}
              </p>
            )}

            <p className="text-[10px] text-slate-500 border-t border-slate-200 pt-2">
              Show this QR code at {event.venue.name} main security gate for fast-track entry.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Link
              href={`/events/${event.slug}/checkin`}
              className="px-5 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition shadow-xs"
            >
              Open in Pass Wallet →
            </Link>
            <button
              type="button"
              onClick={() => setConfirmedPass(null)}
              className="px-4 py-2.5 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-xs font-bold transition"
            >
              Book Another Pass
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <TicketIcon className="w-5 h-5 text-[#E23744]" />
            <h2 className="text-2xl font-black text-zinc-950 tracking-tight">
              Event Passes &amp; Visitor Tickets
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Select your entry pass package or free general admission. Instant QR verification at the gate.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 self-start sm:self-auto">
          <ShieldCheckIcon className="w-4 h-4 text-emerald-600" />
          <span>Official Gate Ticketing</span>
        </span>
      </div>

      {/* Ticket Tiers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tiers.map((tier) => {
          const qty = quantities[tier.id] || 0;
          const isSelected = qty > 0;

          return (
            <div
              key={tier.id}
              className={`p-5 rounded-2xl border transition duration-200 flex flex-col justify-between ${
                isSelected
                  ? "border-[#E23744] bg-red-50/20 shadow-xs"
                  : "border-zinc-200 bg-zinc-50/50 hover:bg-white hover:border-zinc-300"
              }`}
            >
              <div>
                {/* Header row */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-extrabold text-base text-zinc-900">{tier.name}</span>
                  {tier.badge && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        tier.recommended
                          ? "bg-[#E23744] text-white"
                          : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {tier.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-2xl font-black text-zinc-950">
                    {tier.price === 0 ? "FREE" : inr(tier.price)}
                  </span>
                  {tier.price > 0 && <span className="text-xs text-zinc-500">/ pass</span>}
                </div>

                <p className="text-xs text-zinc-600 mb-3">{tier.description}</p>

                {/* Benefits List */}
                <ul className="space-y-1.5 mb-4 text-xs text-zinc-600">
                  {tier.benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quantity Selector */}
              <div className="pt-3 border-t border-zinc-200/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-600">Tickets</span>
                <div className="flex items-center gap-2.5 bg-white border border-zinc-200 rounded-xl px-2 py-1 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => updateQuantity(tier.id, -1)}
                    disabled={qty === 0}
                    className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 disabled:opacity-40 flex items-center justify-center font-bold text-zinc-700 text-sm transition cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-5 text-center font-bold text-xs text-zinc-900">{qty}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(tier.id, 1)}
                    className="w-6 h-6 rounded-lg bg-[#E23744] hover:bg-[#CB202D] flex items-center justify-center font-bold text-white text-sm transition cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Attendee Details & Checkout Bar */}
      {totalGuests > 0 && (
        <form
          onSubmit={handleCheckout}
          className="mt-6 p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 shadow-sm space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Order Summary
              </span>
              <p className="text-lg font-bold text-slate-900">
                {totalGuests} {totalGuests === 1 ? "Guest" : "Guests"} Admission
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500 block">Total Amount</span>
              <span className="text-2xl font-black text-emerald-700">
                {totalAmount === 0 ? "FREE" : inr(totalAmount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Your Full Name *</label>
              <input
                required
                type="text"
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                placeholder="Rohan Sharma"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Phone Number (For QR Pass) *</label>
              <input
                required
                type="tel"
                value={attendeePhone}
                onChange={(e) => setAttendeePhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email Address (Optional)</label>
              <input
                type="email"
                value={attendeeEmail}
                onChange={(e) => setAttendeeEmail(e.target.value)}
                placeholder="rohan@example.com"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
              />
            </div>
          </div>

          {checkoutError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {checkoutError}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] text-slate-600">
              ✓ Instant QR Pass generation · No convenience fee · Contactless gate access
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] disabled:opacity-60 font-bold text-xs text-white shadow-md transition active:scale-95 cursor-pointer"
            >
              {isSubmitting ? "Issuing QR Pass..." : "Confirm & Generate QR Pass →"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
