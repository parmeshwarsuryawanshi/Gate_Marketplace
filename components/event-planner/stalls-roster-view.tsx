"use client";

import React, { useState, useMemo } from "react";
import type { LayoutItem, EventPlan } from "@/lib/event-planner/types";

interface StallsRosterViewProps {
  plan: EventPlan;
  items: LayoutItem[];
  onUpdateItem: (item: LayoutItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onLocateOnMap: (itemId: string) => void;
}

export function StallsRosterView({
  plan,
  items,
  onUpdateItem,
  onDeleteItem,
  onLocateOnMap,
}: StallsRosterViewProps) {
  const [filterStatus, setFilterStatus] = useState<"all" | "available" | "reserved" | "booked">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingStall, setEditingStall] = useState<LayoutItem | null>(null);
  const [invoiceStall, setInvoiceStall] = useState<LayoutItem | null>(null);
  const [paymentAmountStr, setPaymentAmountStr] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter to stall items only
  const stalls = useMemo(() => {
    return items.filter((item) => item.kind === "stall");
  }, [items]);

  // Derived filtered stalls
  const filteredStalls = useMemo(() => {
    return stalls.filter((stall) => {
      const matchesStatus = filterStatus === "all" || (stall.status || "available") === filterStatus;
      const matchesSearch =
        stall.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (stall.vendorName && stall.vendorName.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesStatus && matchesSearch;
    });
  }, [stalls, filterStatus, searchQuery]);

  // Calculated totals (paise to rupees conversion)
  const totals = useMemo(() => {
    let bookedCount = 0;
    let reservedCount = 0;
    let availableCount = 0;
    let totalBookedValuePaise = 0;
    let totalCollectedPaise = 0;

    for (const stall of stalls) {
      if (stall.status === "booked") {
        bookedCount++;
        totalBookedValuePaise += stall.price || 0;
        totalCollectedPaise += stall.paid || 0;
      } else if (stall.status === "reserved") {
        reservedCount++;
        totalBookedValuePaise += stall.price || 0;
        totalCollectedPaise += stall.paid || 0;
      } else {
        availableCount++;
      }
    }

    const totalDuePaise = Math.max(0, totalBookedValuePaise - totalCollectedPaise);
    const occupancyRate = stalls.length > 0 ? Math.round(((bookedCount + reservedCount) / stalls.length) * 100) : 0;

    return {
      totalCount: stalls.length,
      bookedCount,
      reservedCount,
      availableCount,
      totalBookedValuePaise,
      totalCollectedPaise,
      totalDuePaise,
      occupancyRate,
    };
  }, [stalls]);

  const formatRupees = (paise: number) => {
    return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  };

  const handleSaveStallEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStall) return;
    setIsSubmitting(true);
    try {
      await onUpdateItem(editingStall);
      setEditingStall(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecordPayment = async (stall: LayoutItem) => {
    const additionalPaise = Math.round(parseFloat(paymentAmountStr || "0") * 100);
    if (isNaN(additionalPaise) || additionalPaise <= 0) return;
    setIsSubmitting(true);
    try {
      const newPaidPaise = (stall.paid || 0) + additionalPaise;
      const updated: LayoutItem = {
        ...stall,
        paid: newPaidPaise,
        status: newPaidPaise >= (stall.price || 0) ? "booked" : stall.status,
      };
      await onUpdateItem(updated);
      setPaymentAmountStr("");
      setEditingStall(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Stalls</p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">{totals.totalCount}</span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {totals.occupancyRate}% Occupied
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {totals.bookedCount} booked · {totals.reservedCount} reserved · {totals.availableCount} available
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Stall Value Booked</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatRupees(totals.totalBookedValuePaise)}</p>
          <p className="text-xs text-slate-400 mt-1">Committed stall fees</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Collected Amount</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatRupees(totals.totalCollectedPaise)}</p>
          <p className="text-xs text-slate-400 mt-1">Directly received payments</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Outstanding Due</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{formatRupees(totals.totalDuePaise)}</p>
          <p className="text-xs text-slate-400 mt-1">Pending payments from vendors</p>
        </div>
      </div>

      {/* Control bar: search, filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <input
              type="text"
              placeholder="Search by stall label or vendor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
            />
            <svg
              className="w-4 h-4 text-slate-400 absolute left-3 top-2.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
            {(["all", "available", "reserved", "booked"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1 font-medium capitalize rounded-md transition ${
                  filterStatus === status ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 self-end md:self-auto">
          Showing <span className="font-semibold text-slate-800">{filteredStalls.length}</span> of {stalls.length} stalls
        </div>
      </div>

      {/* Stalls Roster Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Stall</th>
                <th className="px-4 py-3">Size (W × D)</th>
                <th className="px-4 py-3">Vendor / Business</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Due</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStalls.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No stalls found. Add stalls using the 2D Layout editor palette or adjust your filters.
                  </td>
                </tr>
              ) : (
                filteredStalls.map((stall) => {
                  const pricePaise = stall.price || 0;
                  const paidPaise = stall.paid || 0;
                  const duePaise = Math.max(0, pricePaise - paidPaise);
                  const currentStatus = stall.status || "available";

                  return (
                    <tr key={stall.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                currentStatus === "booked"
                                  ? "#10B981"
                                  : currentStatus === "reserved"
                                  ? "#3B82F6"
                                  : "#F59E0B",
                            }}
                          />
                          {stall.label}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-xs">
                        {stall.w} × {stall.h} ft ({stall.w * stall.h} sq ft)
                      </td>
                      <td className="px-4 py-3">
                        {stall.vendorName ? (
                          <span className="font-medium text-slate-800">{stall.vendorName}</span>
                        ) : (
                          <span className="text-slate-400 italic">None assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium uppercase tracking-wide ${
                            currentStatus === "booked"
                              ? "bg-emerald-100 text-emerald-800"
                              : currentStatus === "reserved"
                              ? "bg-[#FFE4E6] text-[#C81E2B]"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {currentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">{formatRupees(pricePaise)}</td>
                      <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatRupees(paidPaise)}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        <span className={duePaise > 0 ? "text-amber-600" : "text-slate-400"}>
                          {formatRupees(duePaise)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLocateOnMap(stall.id)}
                            title="Locate on 2D Layout Map"
                            className="p-1 rounded text-slate-500 hover:text-[#E23744] hover:bg-slate-100 transition"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStall(stall)}
                            title="Edit Stall Details"
                            className="p-1 rounded text-slate-500 hover:text-[#E23744] hover:bg-slate-100 transition"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => setInvoiceStall(stall)}
                            title="View / Print Stall Invoice"
                            className="p-1 rounded text-slate-500 hover:text-emerald-600 hover:bg-slate-100 transition"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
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

      {/* Edit Stall Modal */}
      {editingStall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Configure Stall {editingStall.label}</h3>
              <button
                type="button"
                onClick={() => setEditingStall(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStallEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Stall Label / Code</label>
                <input
                  type="text"
                  value={editingStall.label}
                  onChange={(e) => setEditingStall({ ...editingStall, label: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Vendor / Business Name</label>
                <input
                  type="text"
                  placeholder="e.g. Blue Tokai Coffee / Artisan Pottery"
                  value={editingStall.vendorName || ""}
                  onChange={(e) => setEditingStall({ ...editingStall, vendorName: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Status</label>
                  <select
                    value={editingStall.status || "available"}
                    onChange={(e) =>
                      setEditingStall({
                        ...editingStall,
                        status: e.target.value as "available" | "reserved" | "booked",
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  >
                    <option value="available">Available (Amber)</option>
                    <option value="reserved">Reserved (Blue)</option>
                    <option value="booked">Booked (Green)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Total Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={Math.round((editingStall.price || 0) / 100)}
                    onChange={(e) =>
                      setEditingStall({
                        ...editingStall,
                        price: Math.round(parseFloat(e.target.value || "0") * 100),
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]/30"
                  />
                </div>
              </div>

              {/* Direct Record Payment */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Payment Status:</span>
                  <span className="font-medium text-slate-600">
                    Paid {formatRupees(editingStall.paid || 0)} of {formatRupees(editingStall.price || 0)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="Record payment (₹)..."
                    value={paymentAmountStr}
                    onChange={(e) => setPaymentAmountStr(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleRecordPayment(editingStall)}
                    className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition"
                  >
                    Add Payment
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStall(null)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-[#E23744] text-white text-sm font-semibold rounded-lg hover:bg-[#CB202D] disabled:opacity-50 transition"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stall Invoice Modal */}
      {invoiceStall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex justify-between items-start border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">STALL BOOKING INVOICE</h2>
                <p className="text-xs text-slate-500 mt-1">{plan.name} · {plan.location}</p>
                <p className="text-xs text-slate-400">Date: {plan.date || "TBD"}</p>
              </div>
              <div className="text-right">
                <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded">
                  INV-STALL-{invoiceStall.label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold text-slate-500 uppercase">Vendor Details</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{invoiceStall.vendorName || "Unassigned"}</p>
                <p className="text-slate-500">Stall Allocation: {invoiceStall.label}</p>
                <p className="text-slate-500">Dimensions: {invoiceStall.w} × {invoiceStall.h} ft</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500 uppercase">Organizer / Event</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{plan.name}</p>
                <p className="text-slate-500">Type: {plan.type.toUpperCase()}</p>
                <p className="text-slate-500">Status: {(invoiceStall.status || "available").toUpperCase()}</p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  <tr>
                    <th className="p-3 text-left">Description</th>
                    <th className="p-3 text-right">Area (sq ft)</th>
                    <th className="p-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  <tr>
                    <td className="p-3">
                      Stall License Fee ({invoiceStall.label})
                    </td>
                    <td className="p-3 text-right font-mono">{invoiceStall.w * invoiceStall.h}</td>
                    <td className="p-3 text-right font-bold">{formatRupees(invoiceStall.price || 0)}</td>
                  </tr>
                  {plan.gstRatePct > 0 && (
                    <tr className="text-slate-500">
                      <td className="p-3 italic">
                        GST ({plan.gstRatePct}%) {plan.pricesIncludeGst ? "included" : "additional"}
                      </td>
                      <td className="p-3 text-right">-</td>
                      <td className="p-3 text-right font-mono">
                        {plan.pricesIncludeGst
                          ? `(incl. in fee)`
                          : formatRupees(Math.round(((invoiceStall.price || 0) * plan.gstRatePct) / 100))}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-emerald-50 text-emerald-900 font-semibold">
                    <td className="p-3">Payment Received</td>
                    <td className="p-3 text-right">-</td>
                    <td className="p-3 text-right">{formatRupees(invoiceStall.paid || 0)}</td>
                  </tr>
                  <tr className="bg-amber-50 text-amber-900 font-bold">
                    <td className="p-3">Balance Outstanding Due</td>
                    <td className="p-3 text-right">-</td>
                    <td className="p-3 text-right">
                      {formatRupees(Math.max(0, (invoiceStall.price || 0) - (invoiceStall.paid || 0)))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setInvoiceStall(null)}
                className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-[#E23744] text-white text-sm font-semibold rounded-lg hover:bg-[#CB202D] transition flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
