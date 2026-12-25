"use client";

import React, { useState, useMemo } from "react";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, field, Note, Badge } from "@/components/ui";
import { inr } from "@/lib/format";
import { ReceiptModal, type UnifiedReceiptData } from "@/components/receipts/receipt-modal";
import Link from "next/link";

export default function FinancePage() {
  const { state, addExpense, removeExpense } = useMarket();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Expense Modal State
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseCategory, setExpenseCategory] = useState<string>("stall_fee");
  const [expenseNotes, setExpenseNotes] = useState("");

  // Receipt & QR Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<UnifiedReceiptData | null>(null);
  const [receiptFilter, setReceiptFilter] = useState<"all" | "pos" | "online">("all");
  const [receiptSearch, setReceiptSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const shop = state.shop;
  const invoices = state.invoices ?? [];
  const expenses = shop?.expenses ?? [];
  const counterSales = shop?.counterSales ?? [];

  // Filter online orders for this shop
  const onlineOrders = useMemo(() => {
    return (state.orders ?? []).filter(
      (o) => (shop && (o.shopId === shop.id || o.shopSlug === shop.slug)) || !shop
    );
  }, [state.orders, shop]);

  // Unified Receipts list (Online Storefront + Offline POS Counter Sales)
  const unifiedReceipts: UnifiedReceiptData[] = useMemo(() => {
    const list: UnifiedReceiptData[] = [];

    // 1. Offline POS Invoices
    for (const inv of invoices) {
      list.push({
        id: inv.id,
        receiptNumber: inv.invoiceNumber,
        source: "offline_pos",
        shop: {
          id: shop?.id || inv.shopId,
          name: shop?.name || "Stall Store",
          phone: shop?.phone || "9822001101",
          area: shop?.area || "Hadapsar",
          category: shop?.category,
        },
        customer: {
          name: inv.customerName,
          phone: inv.customerPhone,
          address: "Flea Stall / On-Site Counter",
        },
        items: inv.items.map((it) => ({
          name: it.name,
          qty: it.qty,
          unitPrice: it.unitPrice,
          total: it.total,
        })),
        subtotal: inv.subtotal,
        taxTotal: inv.taxTotal,
        deliveryFee: 0,
        grandTotal: inv.grandTotal,
        paymentMode: inv.paymentMode.toUpperCase(),
        status: inv.status,
        date: new Date(inv.createdAt).toLocaleString("en-IN", {
          dateStyle: "short",
          timeStyle: "short",
        }),
        notes: inv.notes,
      });
    }

    // 2. Online Storefront Orders
    for (const ord of onlineOrders) {
      const grossTotal = ord.total;
      const tax = ord.taxTotal ?? Math.round(grossTotal - grossTotal / 1.05);
      const sub = grossTotal - tax;
      list.push({
        id: ord.id,
        receiptNumber: `ORD-${ord.id.slice(-6).toUpperCase()}`,
        source: "online_storefront",
        shop: {
          id: shop?.id || ord.shopId,
          name: ord.shopName || shop?.name || "Online Boutique",
          phone: ord.shopPhone || shop?.phone,
          area: ord.area || shop?.area,
          category: shop?.category,
        },
        customer: {
          name: ord.customerName || "Customer",
          phone: ord.customerPhone || "",
          address: `${ord.address}, ${ord.area}`,
        },
        items: ord.lines.map((l) => ({
          name: l.name,
          qty: l.qty,
          unitPrice: l.price,
          total: l.price * l.qty,
        })),
        subtotal: sub,
        taxTotal: tax,
        deliveryFee: 0,
        grandTotal: grossTotal,
        paymentMode: "Pay on Delivery",
        status: ord.status,
        date: new Date(ord.createdAt).toLocaleString("en-IN", {
          dateStyle: "short",
          timeStyle: "short",
        }),
        notes: ord.note,
      });
    }

    // Sort latest first
    return list.sort((a, b) => b.id.localeCompare(a.id));
  }, [invoices, onlineOrders, shop]);

  const filteredReceipts = useMemo(() => {
    return unifiedReceipts.filter((r) => {
      const matchFilter =
        receiptFilter === "all" ||
        (receiptFilter === "pos" && r.source === "offline_pos") ||
        (receiptFilter === "online" && r.source === "online_storefront");

      const matchSearch =
        r.receiptNumber.toLowerCase().includes(receiptSearch.toLowerCase()) ||
        r.customer.name.toLowerCase().includes(receiptSearch.toLowerCase()) ||
        (r.customer.phone && r.customer.phone.includes(receiptSearch)) ||
        r.items.some((it) => it.name.toLowerCase().includes(receiptSearch.toLowerCase()));

      return matchFilter && matchSearch;
    });
  }, [unifiedReceipts, receiptFilter, receiptSearch]);

  const offlineCount = unifiedReceipts.filter((r) => r.source === "offline_pos").length;
  const onlineCount = unifiedReceipts.filter((r) => r.source === "online_storefront").length;

  // Totals Calculation from active (non-declined, non-refunded) revenue
  const activeOnlineRevenue = onlineOrders
    .filter((o) => o.status !== "declined" && o.returnRequest?.status !== "refunded")
    .reduce((acc, o) => acc + o.total, 0);
  const posRevenue = invoices.reduce((acc, inv) => acc + inv.grandTotal, 0);
  const manualCounterRevenue = counterSales
    .filter((cs) => !cs.title.startsWith("POS Receipt #"))
    .reduce((acc, cs) => acc + cs.amount, 0);
  const grossRevenue = posRevenue + manualCounterRevenue + activeOnlineRevenue;
  const totalExpenses = expenses.reduce((acc, exp) => acc + exp.amount, 0);
  const netProfit = grossRevenue - totalExpenses;
  const netMargin = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseTitle.trim() || expenseAmount <= 0) return;
    setFeedback(null);
    const res = await addExpense({
      title: expenseTitle.trim(),
      amount: expenseAmount,
      category: expenseCategory,
      notes: expenseNotes,
    });
    setFeedback(res.message);
    if (res.ok) {
      setExpenseTitle("");
      setExpenseAmount(0);
      setExpenseNotes("");
      setExpenseModalOpen(false);
    }
  };

  const handleRemoveExpense = async (id: string) => {
    if (!confirm("Are you sure you want to remove this expense entry?")) return;
    const res = await removeExpense(id);
    setFeedback(res.message);
  };

  const handleCopyReceiptLink = (r: UnifiedReceiptData) => {
    const receiptKey = r.source === "offline_pos" ? (r.receiptNumber || r.id) : r.id;
    const url = `${window.location.origin}/receipts/${receiptKey}`;
    navigator.clipboard.writeText(url);
    setCopiedId(r.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <DashboardLayout
      title="Finance, Receipts & Invoicing Hub"
      subtitle="Unified receipts repository for online orders and offline POS sales with instant QR generation and customer share links."
      actions={
        <div className="flex items-center gap-2">
          <Link href="/pos" className={btnSecondary}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Open POS Register
          </Link>
          <button onClick={() => setExpenseModalOpen(true)} className={btnPrimary}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Record Expense
          </button>
        </div>
      }
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <Note>{feedback}</Note>

        {/* P&L Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Gross Sales Revenue</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{inr(grossRevenue)}</p>
            <p className="text-[11px] text-zinc-400 mt-0.5">{unifiedReceipts.length} total receipts (POS + Online)</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Total Stall Expenses</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{inr(totalExpenses)}</p>
            <p className="text-[11px] text-zinc-400 mt-0.5">{expenses.length} expense items</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Net Operating Profit</p>
            <p className={`text-2xl font-bold mt-1 ${netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
              {inr(netProfit)}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">After fees, travel &amp; packaging</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Net Profit Margin</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{netMargin}%</p>
            <p className="text-[11px] text-zinc-400 mt-0.5">Operating efficiency</p>
          </div>
        </div>

        {/* BANK SETTLEMENTS & PLATFORM FEE LEDGER */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Bank Settlements &amp; Platform Fee Ledger</h3>
              <p className="text-xs text-zinc-500">
                Estimated T+1 bank payout schedule after standard 2% digital payment &amp; platform processing fee.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
              Payout Cycle: T+1 Business Day
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-4 text-xs">
            <div className="rounded-xl bg-zinc-50 border border-zinc-200/70 p-3">
              <p className="text-zinc-500 font-medium">Gross Collected</p>
              <p className="text-lg font-bold text-zinc-900 mt-0.5">{inr(grossRevenue)}</p>
            </div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200/70 p-3">
              <p className="text-zinc-500 font-medium">Digital UPI / Card Volume</p>
              <p className="text-lg font-bold text-zinc-900 mt-0.5">
                {inr(
                  invoices
                    .filter((i) => i.paymentMode !== "cash")
                    .reduce((s, i) => s + i.grandTotal, 0) + activeOnlineRevenue
                )}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200/70 p-3">
              <p className="text-zinc-500 font-medium">Est. Platform Fee (2%)</p>
              <p className="text-lg font-bold text-amber-700 mt-0.5">
                -{inr(
                  Math.round(
                    (invoices
                      .filter((i) => i.paymentMode !== "cash")
                      .reduce((s, i) => s + i.grandTotal, 0) +
                      activeOnlineRevenue) *
                      0.02
                  )
                )}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
              <p className="text-emerald-800 font-semibold">Net Bank Settlement</p>
              <p className="text-lg font-extrabold text-emerald-700 mt-0.5">
                {inr(
                  grossRevenue -
                    Math.round(
                      (invoices
                        .filter((i) => i.paymentMode !== "cash")
                        .reduce((s, i) => s + i.grandTotal, 0) +
                        activeOnlineRevenue) *
                        0.02
                    )
                )}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 1: ALL RECEIPTS REPOSITORY (ONLINE & OFFLINE) */}
        <div id="receipts" className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden shadow-xs space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" />
                <h3 className="text-base font-bold text-zinc-900">All Customer Receipts (Online &amp; Offline)</h3>
                <span className="text-xs font-semibold bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-full">
                  {unifiedReceipts.length} recorded
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Every sale generates a public digital e-receipt. Customers can scan the QR code at your stall or receive an instant link via WhatsApp.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setReceiptFilter("all")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  receiptFilter === "all" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                All ({unifiedReceipts.length})
              </button>
              <button
                type="button"
                onClick={() => setReceiptFilter("pos")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  receiptFilter === "pos" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <span>🏬 Offline POS</span>
                <span className="text-[10px] text-zinc-400">({offlineCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptFilter("online")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  receiptFilter === "online" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <span>🌐 Online Orders</span>
                <span className="text-[10px] text-zinc-400">({onlineCount})</span>
              </button>
            </div>
          </div>

          {/* Search bar & Quick Info */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="w-full sm:w-80">
              <input
                type="text"
                placeholder="Search by receipt #, customer, phone, or item..."
                value={receiptSearch}
                onChange={(e) => setReceiptSearch(e.target.value)}
                className={field}
              />
            </div>

            <div className="text-xs text-zinc-500 flex items-center gap-2">
              <span className="text-emerald-600 font-bold">● Digital E-Receipts Active</span>
              <span>· Tap <strong>&quot;QR Code&quot;</strong> on any bill to display on screen for buyer scan.</span>
            </div>
          </div>

          {/* Unified Receipts Table */}
          {filteredReceipts.length === 0 ? (
            <div className="p-10 text-center text-zinc-500 text-xs bg-zinc-50 rounded-xl border border-dashed border-zinc-200">
              No receipts matched your search or filters. Process a checkout in the POS Register or accept an online storefront order.
            </div>
          ) : (
            <div className="overflow-x-auto border border-zinc-200/80 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50/80 border-b border-zinc-100 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Receipt / Invoice #</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3 text-right">Receipt Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-xs">
                  {filteredReceipts.map((r) => {
                    const isCopied = copiedId === r.id;
                    const cleanPhone = r.customer.phone?.replace(/\D/g, "") || "";
                    const receiptKey = r.source === "offline_pos" ? (r.receiptNumber || r.id) : r.id;
                    const waUrl = cleanPhone.length === 10
                      ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                          `Hi ${r.customer.name}! Here is your digital receipt for ${inr(r.grandTotal)} from ${r.shop.name}: ${
                            typeof window !== "undefined" ? window.location.origin : ""
                          }/receipts/${receiptKey}`
                        )}`
                      : null;

                    return (
                      <tr key={r.id} className="hover:bg-zinc-50/60 transition group">
                        <td className="px-4 py-3.5 font-mono font-bold text-zinc-900">
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(r)}
                            className="text-[#E23744] hover:underline"
                            title="Click to view digital receipt"
                          >
                            {r.receiptNumber}
                          </button>
                        </td>

                        <td className="px-4 py-3.5">
                          {r.source === "offline_pos" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-semibold text-[10px] border border-slate-200">
                              <span>🏬 Stall POS</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[10px] border border-blue-200">
                              <span>🌐 Online Store</span>
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="font-bold text-zinc-900">{r.customer.name}</p>
                          <p className="text-[11px] text-zinc-400">{r.customer.phone || "Walk-in Buyer"}</p>
                        </td>

                        <td className="px-4 py-3.5 max-w-[200px]">
                          <p className="truncate font-medium text-zinc-800">
                            {r.items.map((it) => `${it.qty}× ${it.name}`).join(", ")}
                          </p>
                          <p className="text-[10px] text-zinc-400">{r.items.length} items</p>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-zinc-700 uppercase bg-zinc-100 px-1.5 py-0.5 rounded text-[10px]">
                            {r.paymentMode}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-zinc-500 text-[11px]">
                          {r.date}
                        </td>

                        <td className="px-4 py-3.5 font-black text-zinc-900 text-sm">
                          {inr(r.grandTotal)}
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {/* View E-Receipt */}
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(r)}
                              className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-semibold text-xs transition"
                              title="View interactive digital receipt"
                            >
                              View
                            </button>

                            {/* Show QR Code */}
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(r)}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center gap-1 shadow-2xs"
                              title="Show QR Code for customer to scan"
                            >
                              <span>QR</span>
                            </button>

                            {/* Copy Link */}
                            <button
                              type="button"
                              onClick={() => handleCopyReceiptLink(r)}
                              className="p-1 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-600 transition"
                              title="Copy online receipt URL"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                            </button>

                            {/* WhatsApp link */}
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition border border-emerald-200"
                                title="Send receipt to customer on WhatsApp"
                              >
                                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.062-2.128-.535-1.428-.592-2.348-2.029-2.42-2.124-.072-.095-.572-.76-.572-1.448 0-.689.362-1.028.491-1.171.13-.143.284-.179.378-.179.095 0 .19.002.272.006.088.005.207-.033.324.249.12.289.414 1.013.452 1.088.037.075.062.164.012.263-.05.1-.075.163-.15.25-.075.088-.158.196-.226.263-.075.075-.153.157-.066.307.087.15.388.641.832 1.037.573.511 1.057.669 1.207.744.15.075.238.063.326-.038.088-.1.376-.438.476-.588.1-.15.2-.125.338-.075.138.05.877.413 1.028.488.15.075.25.113.288.175.037.062.037.362-.107.767z" />
                                </svg>
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* SECTION 2: EXPENSE BREAKDOWN LEDGER */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Stall &amp; Business Expense Ledger</h3>
              <p className="text-xs text-zinc-500">Track stall booking fees, travel, packaging, helpers, and raw materials</p>
            </div>
            <button
              onClick={() => setExpenseModalOpen(true)}
              className="text-xs font-bold text-[#E23744] hover:text-[#CB202D]"
            >
              + Add Expense
            </button>
          </div>

          {expenses.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-xs">
              No expenses recorded yet. Keep track of stall rental fees and operational costs.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50/70 border-b border-zinc-100 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Expense Title</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Amount</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-zinc-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-zinc-900">{exp.title}</div>
                        {exp.notes && <div className="text-xs text-zinc-500">{exp.notes}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="primary">{exp.category.replace("_", " ").toUpperCase()}</Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-zinc-500">{exp.date}</td>
                      <td className="px-6 py-4 font-bold text-rose-600">{inr(exp.amount)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleRemoveExpense(exp.id)}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-2.5 py-1 rounded hover:bg-rose-50 transition"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Record Expense Modal */}
      {expenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">Record Stall Expense</h3>
              <button onClick={() => setExpenseModalOpen(false)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleExpenseSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Expense Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flea Market Stall Fee or Ice Box Rental"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  className={field}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="1500"
                    value={expenseAmount || ""}
                    onChange={(e) => setExpenseAmount(Number(e.target.value))}
                    className={field}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Expense Category</label>
                  <select
                    value={expenseCategory}
                    onChange={(e) => setExpenseCategory(e.target.value)}
                    className={field}
                  >
                    <option value="stall_fee">Stall Booking Fee</option>
                    <option value="travel_logistics">Travel &amp; Transport</option>
                    <option value="packaging">Packaging &amp; Carry Bags</option>
                    <option value="helpers">Staff &amp; Helpers</option>
                    <option value="raw_materials">Raw Materials</option>
                    <option value="misc">Miscellaneous</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Notes (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Additional context or invoice reference..."
                  value={expenseNotes}
                  onChange={(e) => setExpenseNotes(e.target.value)}
                  className={field}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setExpenseModalOpen(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Digital E-Receipt & QR Code Modal */}
      {selectedReceipt && (
        <ReceiptModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </DashboardLayout>
  );
}

