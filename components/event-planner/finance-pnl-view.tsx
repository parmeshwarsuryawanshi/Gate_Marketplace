"use client";

import React, { useState, useMemo } from "react";
import type {
  EventPlan,
  LayoutItem,
  Pass,
  BookingOrder,
  Expense,
  SponsorPlan,
  ExpenseCategory,
} from "@/lib/event-planner/types";
import { calculatePnl } from "@/lib/event-planner/calculations";
import { SuiteIcon } from "./suite-icons";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Venue",
  "Decoration",
  "Advertising",
  "Staff",
  "Security",
  "Sound & lights",
  "Food & catering",
  "Permits",
  "Transport",
  "Other",
];

interface FinancePnlViewProps {
  plan: EventPlan;
  items: LayoutItem[];
  passes: Pass[];
  bookings: BookingOrder[];
  expenses: Expense[];
  sponsors: SponsorPlan[];
  onUpdatePlan: (updatedPlan: Partial<EventPlan>) => Promise<void>;
  onAddExpense: (expense: Omit<Expense, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onUpdateExpense: (expense: Expense) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export function FinancePnlView({
  plan,
  items,
  passes,
  bookings,
  expenses,
  sponsors,
  onUpdatePlan,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}: FinancePnlViewProps) {
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [newExpName, setNewExpName] = useState("");
  const [newExpCategory, setNewExpCategory] = useState<ExpenseCategory>("Venue");
  const [newExpAmountStr, setNewExpAmountStr] = useState("");
  const [newExpPaidStr, setNewExpPaidStr] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  // Editing / Record payment for expense
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [addPaymentAmountStr, setAddPaymentAmountStr] = useState("");

  // Calculate comprehensive P&L figures
  const pnl = useMemo(() => {
    return calculatePnl(plan, items, passes, bookings, sponsors, expenses);
  }, [plan, items, passes, bookings, sponsors, expenses]);

  const totalPassCapacity = useMemo(() => {
    return passes.reduce((sum, p) => sum + p.quantity, 0);
  }, [passes]);

  const ticketsSold = useMemo(() => {
    return bookings.reduce((sum, b) => sum + b.quantity, 0);
  }, [bookings]);

  const formatRupees = (paise: number) => {
    return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  };

  // Filtered expense list
  const filteredExpenses = useMemo(() => {
    if (filterCategory === "all") return expenses;
    return expenses.filter((e) => e.category === filterCategory);
  }, [expenses, filterCategory]);

  // Handle Add Expense
  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = Math.round(parseFloat(newExpAmountStr || "0") * 100);
    const paidPaise = Math.round(parseFloat(newExpPaidStr || "0") * 100);
    if (!newExpName || isNaN(amountPaise) || amountPaise <= 0) return;

    await onAddExpense({
      name: newExpName.trim(),
      category: newExpCategory,
      amount: amountPaise,
      paidAmount: isNaN(paidPaise) ? 0 : paidPaise,
    });

    setNewExpName("");
    setNewExpAmountStr("");
    setNewExpPaidStr("");
    setShowAddExpenseModal(false);
  };

  // Handle Record Additional Payment on Expense
  const handleRecordExpensePayment = async () => {
    if (!editingExpense) return;
    const addPaise = Math.round(parseFloat(addPaymentAmountStr || "0") * 100);
    if (isNaN(addPaise) || addPaise <= 0) return;

    await onUpdateExpense({
      ...editingExpense,
      paidAmount: editingExpense.paidAmount + addPaise,
    });

    setAddPaymentAmountStr("");
    setEditingExpense(null);
  };

  return (
    <div className="space-y-6">
      {/* =========================================================
          SECTION 1: HIGH-LEVEL PROFIT & LOSS EXECUTIVE SUMMARY
         ========================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Booked Income */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Booked Income</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{formatRupees(pnl.incomeBookedPaise)}</p>
          <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
            <div className="flex justify-between">
              <span>Stalls:</span>
              <span className="font-semibold text-slate-700">{formatRupees(pnl.stallIncomeBookedPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tickets:</span>
              <span className="font-semibold text-slate-700">{formatRupees(pnl.ticketIncomeBookedPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Sponsors:</span>
              <span className="font-semibold text-slate-700">{formatRupees(pnl.sponsorsPromisedPaise)}</span>
            </div>
          </div>
        </div>

        {/* Collected Cashflow */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Collected Revenue</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatRupees(pnl.collectedPaise)}</p>
          <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
            <div className="flex justify-between">
              <span>Stalls Collected:</span>
              <span className="font-semibold text-emerald-700">{formatRupees(pnl.stallCollectedPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tickets Collected:</span>
              <span className="font-semibold text-emerald-700">{formatRupees(pnl.ticketCollectedPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Sponsors Received:</span>
              <span className="font-semibold text-emerald-700">{formatRupees(pnl.sponsorsReceivedPaise)}</span>
            </div>
          </div>
        </div>

        {/* Committed & Paid Expenses */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Committed Expenses</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{formatRupees(pnl.expensesCommittedPaise)}</p>
          <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
            <div className="flex justify-between">
              <span>Paid to Vendors:</span>
              <span className="font-semibold text-slate-800">{formatRupees(pnl.expensesPaidPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span>Outstanding Due:</span>
              <span className="font-semibold text-amber-600">
                {formatRupees(Math.max(0, pnl.expensesCommittedPaise - pnl.expensesPaidPaise))}
              </span>
            </div>
          </div>
        </div>

        {/* Projected Net Profit */}
        <div
          className={`p-5 rounded-2xl border shadow-xs ${
            pnl.projectedProfitPaise >= 0
              ? "bg-emerald-50/60 border-emerald-200"
              : "bg-red-50/60 border-red-200"
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Projected Net Profit</p>
          <p
            className={`text-2xl font-black mt-1 ${
              pnl.projectedProfitPaise >= 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {formatRupees(pnl.projectedProfitPaise)}
          </p>
          <div className="mt-2 text-[11px] text-slate-600 space-y-0.5">
            <div className="flex justify-between">
              <span>Profit So Far (Cash):</span>
              <span
                className={`font-semibold ${
                  pnl.profitSoFarPaise >= 0 ? "text-emerald-700" : "text-red-600"
                }`}
              >
                {formatRupees(pnl.profitSoFarPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>GST Liability (Est.):</span>
              <span className="font-semibold text-slate-700">{formatRupees(pnl.gstEstimatePaise)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          SECTION 2: BREAK-EVEN & TAX CONFIGURATION
         ========================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Break-Even Analysis */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <SuiteIcon name="target" className="w-4 h-4 text-[#E23744]" />
              <span>Ticket Sales &amp; Break-Even Target</span>
            </h4>
            <span className="text-xs font-mono font-bold bg-[#FFF0F1] text-[#C81E2B] px-2.5 py-1 rounded-lg">
              {pnl.breakEvenTickets} Tickets to Break Even
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Tickets Sold: {ticketsSold}</span>
              <span className="font-bold text-slate-900">
                {totalPassCapacity > 0
                  ? `${Math.round((ticketsSold / totalPassCapacity) * 100)}% of pass inventory`
                  : "0%"}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E23744] rounded-full transition-all"
                style={{
                  width: `${
                    totalPassCapacity > 0
                      ? Math.min(100, (ticketsSold / totalPassCapacity) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Formula: Based on remaining unrecovered event expenses after stall fees booked (
            {formatRupees(Math.max(0, pnl.expensesCommittedPaise - pnl.stallIncomeBookedPaise))}), divided by your average pass price (
            {formatRupees(pnl.averagePassPricePaise)}). Selling {pnl.breakEvenTickets} tickets covers your entire event production budget.
          </p>
        </div>

        {/* GST Configuration & Liability */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <SuiteIcon name="building" className="w-4 h-4 text-amber-600" />
              <span>GST Compliance &amp; Estimation</span>
            </h4>
            <span className="text-xs text-amber-600 font-semibold bg-amber-50 px-2.5 py-1 rounded-lg">
              Estimated Computation
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold uppercase mb-1">Applicable GST Rate</label>
              <select
                value={plan.gstRatePct}
                onChange={(e) => onUpdatePlan({ gstRatePct: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST (Standard)</option>
                <option value={28}>28% GST</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold uppercase mb-1">Pricing Model</label>
              <select
                value={plan.pricesIncludeGst ? "inclusive" : "exclusive"}
                onChange={(e) => onUpdatePlan({ pricesIncludeGst: e.target.value === "inclusive" })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              >
                <option value="inclusive">Prices INCLUDE GST</option>
                <option value="exclusive">Prices EXCLUDE GST</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
            <span className="text-slate-600">Estimated Output GST on Booked Income:</span>
            <span className="text-base font-bold text-slate-900">{formatRupees(pnl.gstEstimatePaise)}</span>
          </div>
        </div>
      </div>

      {/* =========================================================
          SECTION 3: EXPENSE BREAKDOWN BY CATEGORY
         ========================================================= */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <SuiteIcon name="audit" className="w-4 h-4 text-[#E23744]" />
          <span>Expense Distribution by Category</span>
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {EXPENSE_CATEGORIES.map((cat) => {
            const amount = pnl.expensesByCategoryPaise[cat] || 0;
            const pct = pnl.expensesCommittedPaise > 0 ? Math.round((amount / pnl.expensesCommittedPaise) * 100) : 0;
            return (
              <div key={cat} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-800">{cat}</span>
                  <span className="font-bold text-slate-500">{pct}%</span>
                </div>
                <p className="text-sm font-extrabold text-slate-900">{formatRupees(amount)}</p>
                <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#E23744] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =========================================================
          SECTION 4: EXPENSES LINE-ITEM ROSTER & ACTIONS
         ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Line-Item Expenses ({expenses.length})</h4>
            <p className="text-xs text-slate-500">Track vendor purchase orders, stage rentals, permits and payments</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200"
            >
              <option value="all">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAddExpenseModal(true)}
              className="px-4 py-1.5 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
            >
              + Add Expense Line
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Expense Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Committed</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Due</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No expense items logged. Click "+ Add Expense Line" to record venue rentals, sound &amp; lights, or security costs.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => {
                  const duePaise = Math.max(0, exp.amount - exp.paidAmount);
                  const isFullyPaid = exp.paidAmount >= exp.amount;

                  return (
                    <tr key={exp.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-semibold text-slate-900">{exp.name}</td>
                      <td className="px-4 py-3">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium text-[11px]">
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">{formatRupees(exp.amount)}</td>
                      <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatRupees(exp.paidAmount)}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        <span className={duePaise > 0 ? "text-amber-600" : "text-slate-400"}>
                          {formatRupees(duePaise)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isFullyPaid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {isFullyPaid ? "Fully Paid" : "Balance Due"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {duePaise > 0 && (
                            <button
                              type="button"
                              onClick={() => setEditingExpense(exp)}
                              title="Record Payment"
                              className="px-2 py-0.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded text-[11px] font-semibold"
                            >
                              + Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id)}
                            title="Delete Expense"
                            className="p-1 text-slate-400 hover:text-red-600 transition"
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

      {/* Add Expense Modal */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Add Expense Item</h3>
              <button type="button" onClick={() => setShowAddExpenseModal(false)} className="text-slate-400">✕</button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expense Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sound & Lighting Rig Setup"
                  value={newExpName}
                  onChange={(e) => setNewExpName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Category</label>
                <select
                  value={newExpCategory}
                  onChange={(e) => setNewExpCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Committed (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="25000"
                    value={newExpAmountStr}
                    onChange={(e) => setNewExpAmountStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Paid So Far (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="10000"
                    value={newExpPaidStr}
                    onChange={(e) => setNewExpPaidStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#E23744] text-white text-xs font-semibold rounded-lg hover:bg-[#CB202D] transition"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment on Expense Modal */}
      {editingExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Record Payment to Vendor</h3>
            <p className="text-xs text-slate-500">{editingExpense.name}</p>
            <div className="text-xs space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="flex justify-between">
                <span>Committed:</span>
                <span className="font-bold">{formatRupees(editingExpense.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Already Paid:</span>
                <span className="font-semibold text-emerald-600">{formatRupees(editingExpense.paidAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Remaining Due:</span>
                <span className="font-semibold text-amber-600">
                  {formatRupees(Math.max(0, editingExpense.amount - editingExpense.paidAmount))}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Payment Amount (₹)</label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 5000"
                value={addPaymentAmountStr}
                onChange={(e) => setAddPaymentAmountStr(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingExpense(null)}
                className="px-3 py-1.5 text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRecordExpensePayment}
                className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 transition"
              >
                Record Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
