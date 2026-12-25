"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { ArrowRightIcon, btnForwardLink, btnForwardPill } from "@/components/ui";
import { inr, orderLabel } from "@/lib/format";

type SourceFilter = "all" | "online" | "pos";

export default function ReceiptsIndexPage() {
  const router = useRouter();
  const { state, booted } = useMarket();
  const [receiptNumber, setReceiptNumber] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [query, setQuery] = useState("");

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptNumber.trim()) return;
    router.push(`/receipts/${encodeURIComponent(receiptNumber.trim())}`);
  };

  const combinedReceipts = useMemo(() => {
    const orderItems = state.orders.map((o) => {
      const isFlea = o.address.toLowerCase().includes("flea") || o.note.toLowerCase().includes("flea pickup");
      return {
        id: o.id,
        number: o.id,
        source: "online" as const,
        sourceLabel: isFlea ? "Flea Stall Pickup" : "Online Order",
        shopName: o.shopName,
        shopSlug: o.shopSlug,
        itemsSummary: o.lines.map((l) => `${l.qty}× ${l.name}`).join(", "),
        amount: o.total,
        status: orderLabel(o.status),
        createdAt: o.createdAt,
      };
    });
    const invoiceItems = (state.invoices ?? []).map((inv) => {
      const shop = state.shops.find((s) => s.id === inv.shopId);
      return {
        id: inv.id,
        number: inv.invoiceNumber,
        source: "pos" as const,
        sourceLabel: `POS (${inv.paymentMode.toUpperCase()})`,
        shopName: shop?.name || "Stall POS",
        shopSlug: shop?.slug || "",
        itemsSummary: inv.items.map((l) => `${l.qty}× ${l.name}`).join(", "),
        amount: inv.grandTotal,
        status: inv.status.toUpperCase(),
        createdAt: inv.createdAt,
      };
    });
    return [...orderItems, ...invoiceItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.orders, state.invoices, state.shops]);

  const filtered = useMemo(() => {
    return combinedReceipts.filter((item) => {
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        item.number.toLowerCase().includes(q) ||
        item.shopName.toLowerCase().includes(q) ||
        item.itemsSummary.toLowerCase().includes(q)
      );
    });
  }, [combinedReceipts, sourceFilter, query]);

  const totalSpend = combinedReceipts.reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="min-h-screen bg-[#FCF7EF] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Lookup Card */}
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E23744]">
              Gate Digital E-Receipts &amp; Spend History
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#0F172A] tracking-tight">
              Receipts &amp; Purchase Ledger
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Look up any receipt by ID or browse your complete online, flea-pickup, and POS spend history.
            </p>
          </div>
          <form onSubmit={handleLookup} className="flex items-center gap-2 w-full md:w-auto">
            <input
              type="text"
              required
              placeholder="e.g. ord-... or INV-2026-0001"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              className="w-full md:w-64 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-2 text-xs font-mono font-bold text-[#0F172A] outline-none focus:border-[#E23744]"
            />
            <button type="submit" className={btnForwardPill}>
              <span>Find Receipt</span>
              <ArrowRightIcon />
            </button>
          </form>
        </div>

        {/* Spend KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">Total Recorded Spend</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F172A] font-mono">{inr(totalSpend)}</p>
          </div>
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">Online &amp; Flea Orders</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F172A] font-mono">{state.orders.length}</p>
          </div>
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">POS Counter Receipts</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F172A] font-mono">{(state.invoices ?? []).length}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${combinedReceipts.length})` },
                { id: "online", label: `Online & Flea (${state.orders.length})` },
                { id: "pos", label: `POS Counter (${(state.invoices ?? []).length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  sourceFilter === tab.id
                    ? "bg-[#E23744] text-white"
                    : "text-slate-600 hover:bg-[#FCF7EF]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by receipt ID, stall, or item…"
            className="w-full sm:w-64 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-1.5 text-xs font-semibold"
          />
        </div>

        {/* Receipts & Spend List View */}
        {!booted ? (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-10 text-center text-xs text-slate-500">
            Loading your receipts…
          </div>
        ) : !state.account ? (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-10 text-center space-y-3">
            <p className="text-sm font-bold text-[#0F172A]">Sign in to view your full spend history &amp; order receipts</p>
            <Link href="/login?next=/receipts" className={btnForwardPill}>
              <span>Sign in to Gate</span>
              <ArrowRightIcon />
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#0F172A]">No matching receipts found</p>
            <p className="text-xs text-slate-500">Place an order in the Marketplace or adjust your filters.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-[#ECE5D8] bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#0F172A]">
                      {rec.number}
                    </span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {rec.sourceLabel}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {rec.status}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#0F172A]">{rec.shopName}</p>
                  <p className="text-xs text-slate-600 truncate">{rec.itemsSummary}</p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(rec.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <p className="text-lg font-extrabold text-[#0F172A] font-mono">{inr(rec.amount)}</p>
                  <Link href={`/receipts/${encodeURIComponent(rec.id)}`} className={btnForwardLink}>
                    <span>Open E-Receipt &amp; QR</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
