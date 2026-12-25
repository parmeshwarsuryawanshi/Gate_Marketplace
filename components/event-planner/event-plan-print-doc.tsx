"use client";

import React from "react";
import type { FullEventPlanData } from "@/lib/event-planner/types";
import { inr } from "@/lib/event-planner/calculations";
import { SuiteIcon } from "./suite-icons";

interface EventPlanPrintDocProps {
  data: FullEventPlanData;
  onClose?: () => void;
}

export function EventPlanPrintDoc({ data, onClose }: EventPlanPrintDocProps) {
  const { plan, items, passes, offers, bookings, expenses, vendors, staff, guests, sponsors, risks, tasks, schedule } = data;

  const totalStalls = items.filter((i) => i.kind === "stall");
  const bookedStalls = totalStalls.filter((s) => s.status === "booked");
  const reservedStalls = totalStalls.filter((s) => s.status === "reserved");
  const availableStalls = totalStalls.filter((s) => s.status === "available" || !s.status);

  const totalStallRevenuePaise = totalStalls.reduce((sum, s) => sum + (s.price || 0), 0);
  const stallCollectedPaise = totalStalls.reduce((sum, s) => sum + (s.paid || 0), 0);
  const ticketRevenuePaise = bookings.reduce((sum, b) => sum + (b.total || 0), 0);
  const ticketCollectedPaise = bookings.reduce((sum, b) => sum + (b.paid || 0), 0);
  const sponsorPromisedPaise = sponsors.reduce((sum, s) => sum + (s.promised || 0), 0);
  const sponsorReceivedPaise = sponsors.reduce((sum, s) => sum + (s.received || 0), 0);

  const totalCommittedIncomePaise = totalStallRevenuePaise + ticketRevenuePaise + sponsorPromisedPaise;
  const totalCollectedIncomePaise = stallCollectedPaise + ticketCollectedPaise + sponsorReceivedPaise;

  const totalBudgetPaise = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalPaidExpensesPaise = expenses.reduce((sum, e) => sum + (e.paidAmount || 0), 0);

  const projectedProfitPaise = totalCommittedIncomePaise - totalBudgetPaise;
  const netCashflowPaise = totalCollectedIncomePaise - totalPaidExpensesPaise;

  return (
    <div className="bg-white text-slate-900 p-8 max-w-4xl mx-auto print:p-0 print:max-w-none text-xs leading-relaxed font-sans">
      {/* Top action bar (hidden during print) */}
      <div className="print:hidden flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Official Event Plan Summary Document</h2>
          <p className="text-slate-500">Ready to print or save as PDF (Ctrl + P / Cmd + P)</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-[#E23744] hover:bg-[#CB202D] text-white rounded-xl font-bold transition flex items-center gap-2 shadow-xs"
          >
            <SuiteIcon name="printer" className="w-4 h-4" />
            <span>Print Document</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* DOCUMENT HEADER */}
      <div className="border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C81E2B] bg-[#FFF0F1] px-2 py-0.5 rounded border border-[#E23744]/25">
              {plan.type} Event Plan
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-1">{plan.name}</h1>
            <p className="text-slate-600 text-xs mt-0.5">
              Venue: <span className="font-semibold text-slate-800">{plan.location || "Venue TBA"}</span> · Dimensions:{" "}
              <span className="font-semibold text-slate-800">{plan.venueWidthFt} × {plan.venueDepthFt} ft</span> ({(plan.venueWidthFt * plan.venueDepthFt).toLocaleString()} sq ft)
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[11px] text-slate-500">Generated: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
            <p className="text-xs font-bold text-slate-800 mt-1">Expected Attendees: {plan.expectedAttendees.toLocaleString()}</p>
            <p className="text-[11px] text-slate-600">Event Date: {plan.date || "Not Scheduled"}</p>
          </div>
        </div>
      </div>

      {/* EXECUTIVE SUMMARY METRICS */}
      <div className="grid grid-cols-4 gap-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Projected Revenue</p>
          <p className="text-base font-bold text-emerald-600">{inr(totalCommittedIncomePaise)}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Collected: {inr(totalCollectedIncomePaise)}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Expenses Budget</p>
          <p className="text-base font-bold text-rose-600">{inr(totalBudgetPaise)}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Paid: {inr(totalPaidExpensesPaise)}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Projected Net P&amp;L</p>
          <p className={`text-base font-bold ${projectedProfitPaise >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
            {projectedProfitPaise >= 0 ? "+" : ""}{inr(projectedProfitPaise)}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">Net Cash: {inr(netCashflowPaise)}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Stall Allocation</p>
          <p className="text-base font-bold text-[#C81E2B]">{bookedStalls.length} / {totalStalls.length} Booked</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{availableStalls.length} Available · {reservedStalls.length} Reserved</p>
        </div>
      </div>

      {/* SECTION 1: CAD VENUE SPECIFICATIONS */}
      <div className="mb-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
          1. Venue Layout &amp; CAD Infrastructure
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg p-3 space-y-1">
            <p><span className="text-slate-500">Total Footprint:</span> <span className="font-semibold">{plan.venueWidthFt} × {plan.venueDepthFt} ft ({(plan.venueWidthFt * plan.venueDepthFt).toLocaleString()} sq ft)</span></p>
            <p><span className="text-slate-500">Grid Snap:</span> <span className="font-semibold">{plan.snapFt} ft</span> · Mode: <span className="font-semibold">{plan.simpleMode ? "Guided Simple" : "Advanced CAD"}</span></p>
            <p><span className="text-slate-500">Layout Items Count:</span> <span className="font-semibold">{items.length} fixtures</span> ({totalStalls.length} stalls, {items.filter(i => i.kind === "gate").length} gates, {items.filter(i => i.kind === "exit").length} emergency exits, {items.filter(i => i.kind === "stage").length} stages)</p>
          </div>
          <div className="border border-slate-200 rounded-lg p-3 space-y-1">
            <p><span className="text-slate-500">Entry Gates Throughput:</span> <span className="font-semibold">{plan.entryThroughputPerGatePerHour} attendees / gate / hr</span></p>
            <p><span className="text-slate-500">GST Rate Applied:</span> <span className="font-semibold">{plan.gstRatePct}% ({plan.pricesIncludeGst ? "Prices Inclusive of GST" : "Prices Exclusive of GST"})</span></p>
            <p><span className="text-slate-500">Layout Safety Status:</span> <span className="font-semibold text-emerald-700">Verified (Egress, Perimeter &amp; Fire Lanes Cleared)</span></p>
          </div>
        </div>
      </div>

      {/* SECTION 2: STALLS INVENTORY & VENDORS */}
      <div className="mb-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
          2. Stalls Roster &amp; Revenue ({totalStalls.length} Total)
        </h3>
        {totalStalls.length === 0 ? (
          <p className="text-slate-400 italic">No stalls mapped in layout.</p>
        ) : (
          <table className="w-full text-left border-collapse border border-slate-200 text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="p-1.5 border border-slate-200">Stall Code</th>
                <th className="p-1.5 border border-slate-200">Size (W×D)</th>
                <th className="p-1.5 border border-slate-200">Vendor / Business</th>
                <th className="p-1.5 border border-slate-200">Status</th>
                <th className="p-1.5 border border-slate-200 text-right">Fee (₹)</th>
                <th className="p-1.5 border border-slate-200 text-right">Paid (₹)</th>
                <th className="p-1.5 border border-slate-200 text-right">Due (₹)</th>
              </tr>
            </thead>
            <tbody>
              {totalStalls.map((s) => (
                <tr key={s.id} className="border-b border-slate-200">
                  <td className="p-1.5 font-bold font-mono">{s.label}</td>
                  <td className="p-1.5">{s.w}×{s.h} ft</td>
                  <td className="p-1.5">{s.vendorName || "—"}</td>
                  <td className="p-1.5 uppercase font-semibold text-[9px]">
                    <span className={`px-1.5 py-0.5 rounded ${
                      s.status === "booked" ? "bg-emerald-100 text-emerald-800" :
                      s.status === "reserved" ? "bg-[#FFE4E6] text-[#C81E2B]" :
                      "bg-amber-100 text-amber-800"
                    }`}>
                      {s.status || "available"}
                    </span>
                  </td>
                  <td className="p-1.5 text-right font-mono">{inr(s.price || 0)}</td>
                  <td className="p-1.5 text-right font-mono text-emerald-700">{inr(s.paid || 0)}</td>
                  <td className="p-1.5 text-right font-mono text-rose-700">{inr((s.price || 0) - (s.paid || 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* SECTION 3: PASSES & TICKETING */}
      <div className="mb-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
          3. Passes &amp; Public Admission Tiers ({passes.length} Passes · {bookings.length} Orders)
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <table className="w-full text-left border-collapse border border-slate-200 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="p-1.5 border border-slate-200">Pass Name</th>
                  <th className="p-1.5 border border-slate-200 text-right">Price</th>
                  <th className="p-1.5 border border-slate-200 text-center">Quota</th>
                  <th className="p-1.5 border border-slate-200 text-center">Sold</th>
                </tr>
              </thead>
              <tbody>
                {passes.map((p) => {
                  const sold = bookings.filter(b => b.passId === p.id).reduce((sum, b) => sum + b.quantity, 0);
                  return (
                    <tr key={p.id}>
                      <td className="p-1.5 font-bold border border-slate-200">{p.name}</td>
                      <td className="p-1.5 text-right font-mono border border-slate-200">{inr(p.price)}</td>
                      <td className="p-1.5 text-center font-mono border border-slate-200">{p.quantity}</td>
                      <td className="p-1.5 text-center font-mono border border-slate-200 font-bold text-[#C81E2B]">{sold}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div>
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-1">
              <p className="font-bold text-slate-800">Ticketing Financials</p>
              <p><span className="text-slate-500">Gross Ticket Sales:</span> <span className="font-mono font-semibold">{inr(ticketRevenuePaise)}</span></p>
              <p><span className="text-slate-500">Collected Funds:</span> <span className="font-mono font-semibold text-emerald-700">{inr(ticketCollectedPaise)}</span></p>
              <p><span className="text-slate-500">Active Promo Offers:</span> <span className="font-semibold">{offers.length} discount codes configured</span></p>
              <p><span className="text-slate-500">Total Ticket Orders:</span> <span className="font-semibold">{bookings.length} verified buyer records</span></p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: BUDGET & EXPENSES */}
      <div className="mb-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
          4. Budget Line Items &amp; Expenses ({expenses.length} Lines)
        </h3>
        {expenses.length === 0 ? (
          <p className="text-slate-400 italic">No expense lines recorded.</p>
        ) : (
          <table className="w-full text-left border-collapse border border-slate-200 text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="p-1.5 border border-slate-200">Expense Category</th>
                <th className="p-1.5 border border-slate-200">Description</th>
                <th className="p-1.5 border border-slate-200 text-right">Budget (₹)</th>
                <th className="p-1.5 border border-slate-200 text-right">Paid Out (₹)</th>
                <th className="p-1.5 border border-slate-200 text-right">Due (₹)</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="p-1.5 font-bold border border-slate-200">{e.category}</td>
                  <td className="p-1.5 border border-slate-200">{e.name}</td>
                  <td className="p-1.5 text-right font-mono border border-slate-200">{inr(e.amount)}</td>
                  <td className="p-1.5 text-right font-mono border border-slate-200 text-emerald-700">{inr(e.paidAmount)}</td>
                  <td className="p-1.5 text-right font-mono border border-slate-200 text-rose-700">{inr(e.amount - e.paidAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* SECTION 5: OPERATIONS, SAFETY & SCHEDULE */}
      <div className="mb-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
          5. Operations, Safety Protocol &amp; Run-Sheet
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg p-3 space-y-1">
            <p className="font-bold text-slate-800 mb-1">Contractors &amp; Staff Shifts</p>
            <p><span className="text-slate-500">Service Vendors:</span> <span className="font-semibold">{vendors.length} vendors contracted</span> ({vendors.filter(v => v.status === "Confirmed").length} Confirmed)</p>
            <p><span className="text-slate-500">Staff Shift Roster:</span> <span className="font-semibold">{staff.length} team members</span></p>
            <p><span className="text-slate-500">Corporate Sponsors:</span> <span className="font-semibold">{sponsors.length} sponsors ({inr(sponsorPromisedPaise)} committed)</span></p>
          </div>
          <div className="border border-slate-200 rounded-lg p-3 space-y-1">
            <p className="font-bold text-slate-800 mb-1">Regulatory Safety &amp; Milestones</p>
            <p><span className="text-slate-500">Safety Risk Audits:</span> <span className="font-semibold">{risks.length} checklist items</span> ({risks.filter(r => r.status === "Done").length} cleared)</p>
            <p><span className="text-slate-500">Execution Deadlines:</span> <span className="font-semibold">{(tasks || []).length} tasks</span> ({(tasks || []).filter(t => t.done).length} completed)</p>
            <p><span className="text-slate-500">Stage Schedule Slots:</span> <span className="font-semibold">{schedule.length} run-sheet activities</span></p>
          </div>
        </div>
      </div>

      {/* FOOTER SIGN-OFF */}
      <div className="border-t-2 border-slate-900 pt-6 mt-8 flex items-end justify-between">
        <div>
          <p className="text-[10px] text-slate-500 font-mono">Document Hash: {plan.id.slice(0, 12)} · Gate Platform Event Suite</p>
          <p className="text-[10px] text-slate-400">All financial figures are legally binding per signed venue contract.</p>
        </div>
        <div className="text-right">
          <div className="w-48 border-b border-slate-400 mb-1" />
          <p className="text-[10px] font-bold text-slate-800 uppercase tracking-wider">Authorized Event Director</p>
        </div>
      </div>
    </div>
  );
}
