"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useMarket } from "@/components/market-provider";
import type { Pass, Offer, BookingOrder, EventPlan } from "@/lib/event-planner/types";
import { calculateOfferDiscount } from "@/lib/event-planner/calculations";
import { SuiteIcon } from "./suite-icons";

interface PassesOffersViewProps {
  plan: EventPlan;
  passes: Pass[];
  offers: Offer[];
  bookings: BookingOrder[];
  onAddPass: (pass: Omit<Pass, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onDeletePass: (passId: string) => Promise<void>;
  onAddOffer: (offer: Omit<Offer, "id" | "planId" | "createdAt" | "updatedAt" | "usedCount">) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
  onCreateBooking: (bookingData: {
    buyerName: string;
    phone: string;
    passId: string;
    quantity: number;
    offerCode?: string;
    paidPaise?: number;
    paymentMode: "UPI" | "Cash" | "Card" | "Bank transfer";
  }) => Promise<void>;
  onUpdateBookingPaid: (bookingId: string, additionalPaidPaise: number) => Promise<void>;
  onDeleteBooking: (bookingId: string) => Promise<void>;
  onCheckInTicket: (ticketNo: string, count?: number) => Promise<void>;
}

export function PassesOffersView({
  plan,
  passes,
  offers,
  bookings,
  onAddPass,
  onDeletePass,
  onAddOffer,
  onDeleteOffer,
  onCreateBooking,
  onUpdateBookingPaid,
  onDeleteBooking,
  onCheckInTicket,
}: PassesOffersViewProps) {
  const { events } = useMarket();
  const activeEventSlug = events.find((e) => e.slug.includes("amanora"))?.slug || events[0]?.slug || "amanora-saturday";
  // Tab state
  const [activeTab, setActiveTab] = useState<"sales" | "passes" | "offers" | "checkin">("sales");

  // Booking Form State
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [selectedPassId, setSelectedPassId] = useState(passes[0]?.id || "");
  const [quantity, setQuantity] = useState(1);
  const [offerCodeInput, setOfferCodeInput] = useState("");
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Cash" | "Card" | "Bank transfer">("UPI");
  const [amountReceivedStr, setAmountReceivedStr] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);

  // New Pass Form State
  const [newPassName, setNewPassName] = useState("");
  const [newPassPriceRupees, setNewPassPriceRupees] = useState("");
  const [newPassQuantity, setNewPassQuantity] = useState("");
  const [newPassDesc, setNewPassDesc] = useState("");
  const [showAddPassModal, setShowAddPassModal] = useState(false);

  // New Offer Form State
  const [newOfferCode, setNewOfferCode] = useState("");
  const [newOfferType, setNewOfferType] = useState<"percent" | "flat">("percent");
  const [newOfferValue, setNewOfferValue] = useState("");
  const [newOfferPassId, setNewOfferPassId] = useState<string>("");
  const [newOfferMaxUses, setNewOfferMaxUses] = useState<string>("0");
  const [showAddOfferModal, setShowAddOfferModal] = useState(false);

  // Check-In State
  const [checkInTicketNo, setCheckInTicketNo] = useState("");
  const [checkInFeedback, setCheckInFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Selected Booking Invoice Modal
  const [invoiceBooking, setInvoiceBooking] = useState<BookingOrder | null>(null);
  const [recordPaidBookingId, setRecordPaidBookingId] = useState<string | null>(null);
  const [recordPaidAmountStr, setRecordPaidAmountStr] = useState("");

  const formatRupees = (paise: number) => {
    return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  };

  // Compute sold and left per pass
  const passStats = useMemo(() => {
    const stats: Record<string, { sold: number; revenuePaise: number }> = {};
    for (const p of passes) {
      stats[p.id] = { sold: 0, revenuePaise: 0 };
    }
    for (const b of bookings) {
      if (stats[b.passId]) {
        stats[b.passId].sold += b.quantity;
        stats[b.passId].revenuePaise += b.total;
      }
    }
    return stats;
  }, [passes, bookings]);

  // Selected pass for booking
  const selectedPass = useMemo(() => {
    return passes.find((p) => p.id === selectedPassId) || passes[0];
  }, [passes, selectedPassId]);

  // Live calculation of booking pricing
  const bookingPricing = useMemo(() => {
    if (!selectedPass) return { subtotalPaise: 0, discountPaise: 0, totalPaise: 0, error: "No pass selected" };

    const remaining = Math.max(0, selectedPass.quantity - (passStats[selectedPass.id]?.sold || 0));
    if (quantity > remaining) {
      return {
        subtotalPaise: 0,
        discountPaise: 0,
        totalPaise: 0,
        error: `Only ${remaining} ticket(s) remaining for ${selectedPass.name}`,
      };
    }

    const subtotalPaise = selectedPass.price * quantity;
    const matchedOffer = offers.find((o) => o.code.toUpperCase() === offerCodeInput.trim().toUpperCase());
    const discountRes = calculateOfferDiscount(subtotalPaise, matchedOffer, selectedPass.id);

    return {
      subtotalPaise,
      discountPaise: discountRes.discountPaise,
      totalPaise: subtotalPaise - discountRes.discountPaise,
      error: discountRes.error,
    };
  }, [selectedPass, quantity, offers, offerCodeInput, passStats]);

  // Handle Quick Add Preset Pass
  const handleAddPresetPass = async (name: string, priceRupees: number, qty: number, desc: string) => {
    await onAddPass({
      name,
      price: priceRupees * 100,
      quantity: qty,
      description: desc,
    });
  };

  // Submit Booking
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPass) return;
    if (bookingPricing.error) {
      setBookingError(bookingPricing.error);
      return;
    }

    setBookingError(null);
    setIsSubmittingBooking(true);
    try {
      const paidPaise = amountReceivedStr.trim()
        ? Math.round(parseFloat(amountReceivedStr) * 100)
        : bookingPricing.totalPaise;

      await onCreateBooking({
        buyerName,
        phone: buyerPhone,
        passId: selectedPass.id,
        quantity,
        offerCode: offerCodeInput.trim() || undefined,
        paidPaise,
        paymentMode,
      });

      // Reset form
      setBuyerName("");
      setBuyerPhone("");
      setQuantity(1);
      setOfferCodeInput("");
      setAmountReceivedStr("");
    } catch (err: any) {
      setBookingError(err.message || "Failed to create booking order");
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // Submit Custom Pass
  const handleCustomPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceRupees = parseFloat(newPassPriceRupees);
    const qty = parseInt(newPassQuantity, 10);
    if (!newPassName || isNaN(priceRupees) || isNaN(qty)) return;

    await onAddPass({
      name: newPassName.trim(),
      price: Math.round(priceRupees * 100),
      quantity: qty,
      description: newPassDesc.trim(),
    });

    setNewPassName("");
    setNewPassPriceRupees("");
    setNewPassQuantity("");
    setNewPassDesc("");
    setShowAddPassModal(false);
  };

  // Submit Custom Offer
  const handleCustomOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newOfferValue);
    const maxUses = parseInt(newOfferMaxUses, 10) || 0;
    if (!newOfferCode || isNaN(val)) return;

    await onAddOffer({
      code: newOfferCode.trim().toUpperCase(),
      type: newOfferType,
      value: newOfferType === "flat" ? Math.round(val * 100) : val,
      passId: newOfferPassId ? newOfferPassId : null,
      maxUses,
    });

    setNewOfferCode("");
    setNewOfferValue("");
    setNewOfferPassId("");
    setNewOfferMaxUses("0");
    setShowAddOfferModal(false);
  };

  // Check In Ticket
  const handleDoCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = checkInTicketNo.trim().toUpperCase();
    if (!code) return;

    try {
      await onCheckInTicket(code, 1);
      setCheckInFeedback({
        success: true,
        message: `Successfully verified and checked in ${code}!`,
      });
      setCheckInTicketNo("");
    } catch (err: any) {
      setCheckInFeedback({
        success: false,
        message: err.message || `Check-in failed for ${code}`,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Navigation Pill Tabs */}
      <div className="flex border-b border-slate-200 gap-4 text-sm font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("sales")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 ${
            activeTab === "sales"
              ? "border-[#E23744] text-[#E23744]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="tickets" className="w-4 h-4" />
            <span>Ticket Bookings &amp; Sales</span>
          </span>
          <span className="text-xs bg-[#FFF0F1] text-[#C81E2B] px-2 py-0.5 rounded-full">
            {bookings.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("passes")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 ${
            activeTab === "passes"
              ? "border-[#E23744] text-[#E23744]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="tag" className="w-4 h-4" />
            <span>Pass Types &amp; Inventory</span>
          </span>
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{passes.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("offers")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 ${
            activeTab === "offers"
              ? "border-[#E23744] text-[#E23744]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="gift" className="w-4 h-4" />
            <span>Promo Codes &amp; Offers</span>
          </span>
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{offers.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("checkin")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 ${
            activeTab === "checkin"
              ? "border-[#E23744] text-[#E23744]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="search" className="w-4 h-4" />
            <span>Gate QR Check-In</span>
          </span>
        </button>
      </div>

      {/* TAB 1: TICKET SALES & BOOKING ROSTER */}
      {activeTab === "sales" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Issue Ticket Booking (Counter / POS)</h3>
                <p className="text-xs text-slate-500">Atomic inventory locking with sequential T-0001 numbering</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg">
                Instant Confirmation
              </span>
            </div>

            <form onSubmit={handleBookingSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Buyer Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Pass Tier</label>
                  <select
                    value={selectedPass?.id || ""}
                    onChange={(e) => setSelectedPassId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  >
                    {passes.map((p) => {
                      const left = Math.max(0, p.quantity - (passStats[p.id]?.sold || 0));
                      return (
                        <option key={p.id} value={p.id}>
                          {p.name} · {formatRupees(p.price)} ({left} left)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    max={selectedPass ? Math.max(1, selectedPass.quantity - (passStats[selectedPass.id]?.sold || 0)) : 10}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value || "1", 10)))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Promo / Offer Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EARLY10"
                    value={offerCodeInput}
                    onChange={(e) => setOfferCodeInput(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-sm uppercase font-mono rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  >
                    <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="Cash">Cash at Counter</option>
                    <option value="Card">Credit / Debit Card</option>
                    <option value="Bank transfer">Direct Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Amount Received (₹) <span className="text-slate-400 font-normal">(Blank = Full)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder={formatRupees(bookingPricing.totalPaise)}
                    value={amountReceivedStr}
                    onChange={(e) => setAmountReceivedStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  />
                </div>
              </div>

              {/* Order calculation breakdown preview */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between text-xs">
                <div className="space-y-1">
                  <p className="text-slate-600">
                    Subtotal: <span className="font-semibold text-slate-900">{formatRupees(bookingPricing.subtotalPaise)}</span>
                    {bookingPricing.discountPaise > 0 && (
                      <span className="text-emerald-600 font-semibold ml-2">
                        - {formatRupees(bookingPricing.discountPaise)} Discount
                      </span>
                    )}
                  </p>
                  {bookingPricing.error && (
                    <p className="text-amber-600 font-semibold">{bookingPricing.error}</p>
                  )}
                  {bookingError && <p className="text-red-600 font-semibold">{bookingError}</p>}
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">Total Payable</span>
                    <span className="text-lg font-bold text-slate-900">{formatRupees(bookingPricing.totalPaise)}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingBooking || !!bookingPricing.error}
                    className="px-6 py-2.5 bg-[#E23744] text-white rounded-lg font-semibold hover:bg-[#CB202D] disabled:opacity-50 transition shadow-xs"
                  >
                    {isSubmittingBooking ? "Booking..." : "Confirm & Issue Ticket"}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Bookings Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm">Issued Ticket Orders ({bookings.length})</h4>
              <p className="text-xs text-slate-500">Includes partial payments, check-in status and printable receipts</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Ticket No</th>
                    <th className="px-4 py-3">Buyer &amp; Phone</th>
                    <th className="px-4 py-3">Pass Tier</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Due</th>
                    <th className="px-4 py-3 text-center">Gate Check-In</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                        No ticket bookings yet. Issue one using the form above.
                      </td>
                    </tr>
                  ) : (
                    bookings.map((b) => {
                      const pass = passes.find((p) => p.id === b.passId);
                      const duePaise = Math.max(0, b.total - b.paid);

                      return (
                        <tr key={b.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-3 font-mono font-bold text-[#C81E2B]">{b.ticketNo}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{b.buyerName}</p>
                            <p className="text-slate-400 font-mono">{b.phone}</p>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-800">{pass?.name || "Standard Pass"}</td>
                          <td className="px-4 py-3 text-center font-bold">{b.quantity}</td>
                          <td className="px-4 py-3 text-right font-medium text-slate-900">{formatRupees(b.total)}</td>
                          <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatRupees(b.paid)}</td>
                          <td className="px-4 py-3 text-right font-semibold">
                            <span className={duePaise > 0 ? "text-amber-600" : "text-slate-400"}>
                              {formatRupees(duePaise)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full font-medium ${
                                b.checkedInCount >= b.quantity
                                  ? "bg-emerald-100 text-emerald-800"
                                  : b.checkedInCount > 0
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {b.checkedInCount} / {b.quantity} In
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {duePaise > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setRecordPaidBookingId(b.id)}
                                  title="Record Payment"
                                  className="p-1 rounded text-emerald-600 hover:bg-emerald-50 transition"
                                >
                                  ₹+
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setInvoiceBooking(b)}
                                title="Print Ticket Invoice"
                                className="p-1 rounded text-slate-500 hover:text-[#E23744] hover:bg-slate-100 transition"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Cancel ticket ${b.ticketNo} and restore ${b.quantity} seat(s) to stock?`)) {
                                    onDeleteBooking(b.id);
                                  }
                                }}
                                title="Cancel Ticket"
                                className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-slate-100 transition"
                              >
                                ✕
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PASSES & INVENTORY MANAGEMENT */}
      {activeTab === "passes" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Quick-Add Standard Pass Presets</h3>
                <p className="text-xs text-slate-500">1-click create standard industry event passes</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPassModal(true)}
                className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
              >
                + Custom Pass
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <button
                type="button"
                onClick={() => handleAddPresetPass("General Admission", 500, 300, "Standard day pass entry")}
                className="p-3 text-left rounded-xl border border-slate-200 hover:border-[#E23744]/25 hover:bg-[#FFF0F1]/30 transition group"
              >
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#E23744]">General</p>
                <p className="text-sm font-extrabold text-slate-800 mt-1">₹500</p>
                <p className="text-[10px] text-slate-400 mt-0.5">300 tickets</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddPresetPass("VIP Access Pass", 1500, 50, "Front row seating + lounge & refreshments")}
                className="p-3 text-left rounded-xl border border-slate-200 hover:border-[#E23744]/25 hover:bg-[#FFF0F1]/30 transition group"
              >
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#E23744]">VIP Access</p>
                <p className="text-sm font-extrabold text-purple-600 mt-1">₹1,500</p>
                <p className="text-[10px] text-slate-400 mt-0.5">50 tickets</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddPresetPass("Early Bird Special", 350, 100, "Discounted pre-registration pass")}
                className="p-3 text-left rounded-xl border border-slate-200 hover:border-[#E23744]/25 hover:bg-[#FFF0F1]/30 transition group"
              >
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#E23744]">Early Bird</p>
                <p className="text-sm font-extrabold text-amber-600 mt-1">₹350</p>
                <p className="text-[10px] text-slate-400 mt-0.5">100 tickets</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddPresetPass("Group Pass (5 Pax)", 2000, 30, "Admits 5 individuals together")}
                className="p-3 text-left rounded-xl border border-slate-200 hover:border-[#E23744]/25 hover:bg-[#FFF0F1]/30 transition group"
              >
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#E23744]">Group of 5</p>
                <p className="text-sm font-extrabold text-emerald-600 mt-1">₹2,000</p>
                <p className="text-[10px] text-slate-400 mt-0.5">30 passes (150 pax)</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddPresetPass("Student / Youth Pass", 300, 100, "Valid college ID required")}
                className="p-3 text-left rounded-xl border border-slate-200 hover:border-[#E23744]/25 hover:bg-[#FFF0F1]/30 transition group"
              >
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#E23744]">Student</p>
                <p className="text-sm font-extrabold text-[#E23744] mt-1">₹300</p>
                <p className="text-[10px] text-slate-400 mt-0.5">100 tickets</p>
              </button>
            </div>
          </div>

          {/* Passes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {passes.map((pass) => {
              const stat = passStats[pass.id] || { sold: 0, revenuePaise: 0 };
              const left = Math.max(0, pass.quantity - stat.sold);
              const percentSold = pass.quantity > 0 ? Math.round((stat.sold / pass.quantity) * 100) : 0;
              const hasBookings = stat.sold > 0;

              return (
                <div key={pass.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-base">{pass.name}</h4>
                        <p className="text-xl font-extrabold text-[#E23744] mt-1">{formatRupees(pass.price)}</p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {left} remaining
                      </span>
                    </div>

                    {pass.description && (
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2">{pass.description}</p>
                    )}

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span>Sold: {stat.sold} of {pass.quantity}</span>
                        <span className="font-semibold">{percentSold}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#E23744] rounded-full transition-all"
                          style={{ width: `${percentSold}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-emerald-600 font-semibold">
                      Revenue: {formatRupees(stat.revenuePaise)}
                    </span>
                    <button
                      type="button"
                      disabled={hasBookings}
                      onClick={() => onDeletePass(pass.id)}
                      title={hasBookings ? "Cannot delete pass with active bookings" : "Delete pass"}
                      className="text-xs text-red-500 hover:text-red-700 disabled:opacity-30 disabled:cursor-not-allowed font-medium"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROMO CODES & OFFERS */}
      {activeTab === "offers" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Discount Codes &amp; Promotional Offers</h3>
                <p className="text-xs text-slate-500">
                  Offers are validated case-insensitively, check pass-eligibility, and enforce usage limits
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddOfferModal(true)}
                className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
              >
                + Create Promo Code
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Applies To</th>
                    <th className="px-4 py-3 text-center">Usage Limit</th>
                    <th className="px-4 py-3 text-center">Used Count</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {offers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No promotional offers active. Create your first code above.
                      </td>
                    </tr>
                  ) : (
                    offers.map((offer) => {
                      const pass = passes.find((p) => p.id === offer.passId);
                      const isExhausted = offer.maxUses > 0 && offer.usedCount >= offer.maxUses;

                      return (
                        <tr key={offer.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold bg-[#FFF0F1] text-[#C81E2B] px-2 py-1 rounded">
                              {offer.code}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {offer.type === "percent" ? `${offer.value}% OFF` : `${formatRupees(offer.value)} FLAT`}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {pass ? pass.name : <span className="font-medium text-[#E23744]">All Passes</span>}
                          </td>
                          <td className="px-4 py-3 text-center font-mono">
                            {offer.maxUses === 0 ? "Unlimited" : offer.maxUses}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-slate-900">{offer.usedCount}</td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isExhausted ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {isExhausted ? "Exhausted" : "Active"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => onDeleteOffer(offer.id)}
                              className="text-red-500 hover:text-red-700 font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GATE QR CHECK-IN SIMULATOR */}
      {activeTab === "checkin" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs max-w-xl mx-auto space-y-6">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFF0F1] border border-[#E23744]/20 flex items-center justify-center text-[#E23744]">
              <SuiteIcon name="tickets" className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg mt-2.5">Gate Access &amp; Ticket Scanner</h3>
            <p className="text-xs text-slate-500 mt-1">
              Verify ticket validity, prevent duplicate entry, and update checked-in headcount
            </p>
          </div>

          {/* Quick Launch Dedicated Mobile Camera Turnstile Scanner */}
          <div className="p-4 rounded-2xl bg-[#FFF0F1] border border-[#E23744]/25 flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E23744]/25 flex items-center justify-center text-[#E23744] shrink-0">
                <SuiteIcon name="camera" className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900 text-xs">Mobile Camera Turnstile Scanner</p>
                <p className="text-[11px] text-slate-600">Open full-screen video scanner with chimes &amp; flashlight</p>
              </div>
            </div>
            <Link
              href={`/events/${activeEventSlug}/scan`}
              target="_blank"
              className="px-3.5 py-1.5 bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-xs rounded-xl transition shadow-xs shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <span>Launch ↗</span>
            </Link>
          </div>

          <form onSubmit={handleDoCheckIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Scan or Enter Ticket Number
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. T-0001"
                  value={checkInTicketNo}
                  onChange={(e) => setCheckInTicketNo(e.target.value.toUpperCase())}
                  className="flex-1 px-4 py-2 text-base font-mono uppercase rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  required
                />
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg hover:bg-[#CB202D] transition"
                >
                  Verify &amp; Admit
                </button>
              </div>
            </div>
          </form>

          {checkInFeedback && (
            <div
              className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-3 ${
                checkInFeedback.success
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              <SuiteIcon name={checkInFeedback.success ? "check" : "alert"} className="w-4 h-4 shrink-0" />
              <span>{checkInFeedback.message}</span>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex justify-between text-xs text-slate-500">
            <span>
              Total Checked-In:{" "}
              <strong className="text-slate-900">
                {bookings.reduce((sum, b) => sum + b.checkedInCount, 0)}
              </strong>
            </span>
            <span>
              Total Issued Tickets:{" "}
              <strong className="text-slate-900">
                {bookings.reduce((sum, b) => sum + b.quantity, 0)}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Record Additional Payment Modal */}
      {recordPaidBookingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Record Ticket Payment</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Additional Amount (₹)</label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 500"
                value={recordPaidAmountStr}
                onChange={(e) => setRecordPaidAmountStr(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRecordPaidBookingId(null)}
                className="px-3 py-1.5 text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const add = Math.round(parseFloat(recordPaidAmountStr || "0") * 100);
                  if (add > 0) {
                    await onUpdateBookingPaid(recordPaidBookingId, add);
                    setRecordPaidAmountStr("");
                    setRecordPaidBookingId(null);
                  }
                }}
                className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 transition"
              >
                Save Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Ticket Receipt Modal */}
      {invoiceBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <span className="font-mono text-sm font-extrabold text-[#C81E2B] bg-[#FFF0F1] px-2 py-0.5 rounded">
                  {invoiceBooking.ticketNo}
                </span>
                <h3 className="font-bold text-slate-900 text-base mt-2">{plan.name}</h3>
                <p className="text-xs text-slate-500">{plan.location} · {plan.date || "Date TBD"}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-slate-400">Official Pass</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Attendee Name:</span>
                <span className="font-bold text-slate-900">{invoiceBooking.buyerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contact:</span>
                <span className="font-mono text-slate-800">{invoiceBooking.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pass Type:</span>
                <span className="font-semibold text-[#E23744]">
                  {passes.find((p) => p.id === invoiceBooking.passId)?.name || "Event Pass"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Admit Quantity:</span>
                <span className="font-bold text-slate-900">{invoiceBooking.quantity} Person(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode:</span>
                <span className="text-slate-800">{invoiceBooking.paymentMode}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">Total Price:</span>
                <span className="font-bold text-slate-900">{formatRupees(invoiceBooking.total)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Amount Paid:</span>
                <span>{formatRupees(invoiceBooking.paid)}</span>
              </div>
              {invoiceBooking.total > invoiceBooking.paid && (
                <div className="flex justify-between text-amber-600 font-semibold">
                  <span>Due Balance:</span>
                  <span>{formatRupees(invoiceBooking.total - invoiceBooking.paid)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setInvoiceBooking(null)}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-800 font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-[#E23744] text-white text-xs font-semibold rounded-lg hover:bg-[#CB202D] transition"
              >
                Print Pass Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Pass Modal */}
      {showAddPassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Create Custom Pass Tier</h3>
              <button type="button" onClick={() => setShowAddPassModal(false)} className="text-slate-400">✕</button>
            </div>

            <form onSubmit={handleCustomPassSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Pass Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Gala Dinner Pass"
                  value={newPassName}
                  onChange={(e) => setNewPassName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="999"
                    value={newPassPriceRupees}
                    onChange={(e) => setNewPassPriceRupees(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Total Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="100"
                    value={newPassQuantity}
                    onChange={(e) => setNewPassQuantity(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Description / Perks</label>
                <textarea
                  rows={2}
                  placeholder="Includes buffet dinner, reserved table..."
                  value={newPassDesc}
                  onChange={(e) => setNewPassDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddPassModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#E23744] text-white text-xs font-semibold rounded-lg hover:bg-[#CB202D] transition"
                >
                  Save Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Offer Modal */}
      {showAddOfferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Create Promotional Discount Code</h3>
              <button type="button" onClick={() => setShowAddOfferModal(false)} className="text-slate-400">✕</button>
            </div>

            <form onSubmit={handleCustomOfferSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Coupon Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FESTIVE20"
                  value={newOfferCode}
                  onChange={(e) => setNewOfferCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Discount Type</label>
                  <select
                    value={newOfferType}
                    onChange={(e) => setNewOfferType(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  >
                    <option value="percent">Percentage (% OFF)</option>
                    <option value="flat">Flat Amount (₹ OFF)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Value {newOfferType === "percent" ? "(%)" : "(₹)"}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder={newOfferType === "percent" ? "20" : "150"}
                    value={newOfferValue}
                    onChange={(e) => setNewOfferValue(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Applies To</label>
                <select
                  value={newOfferPassId}
                  onChange={(e) => setNewOfferPassId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                >
                  <option value="">All Passes</option>
                  {passes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Max Uses <span className="text-slate-400 font-normal">(0 = Unlimited)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={newOfferMaxUses}
                  onChange={(e) => setNewOfferMaxUses(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddOfferModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#E23744] text-white text-xs font-semibold rounded-lg hover:bg-[#CB202D] transition"
                >
                  Create Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
