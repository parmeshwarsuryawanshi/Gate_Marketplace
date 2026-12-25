"use client";

import React, { useMemo } from "react";
import { useParams } from "next/navigation";
import { WorkspaceShell, formatBytes } from "@/components/workspace/workspace-shell";
import { useMarket } from "@/components/market-provider";
import { inr } from "@/lib/format";

export default function WorkspaceReportsPage() {
  const params = useParams<{ orgSlug: string }>();
  const { state, events } = useMarket();
  const orgSlug = params.orgSlug;
  const org = state.myOrganizations?.find((o) => o.slug === orgSlug) ?? state.activeOrganization;
  const shop = state.shop;
  const usage = state.orgUsage;

  const orders = useMemo(
    () => state.orders.filter((o) => !shop || o.shopId === shop.id),
    [state.orders, shop]
  );
  const onlineRevenue = orders
    .filter((o) => o.status !== "declined" && o.returnRequest?.status !== "refunded")
    .reduce((s, o) => s + o.total, 0);
  const deliveredRevenue = orders
    .filter((o) => o.status === "delivered")
    .reduce((s, o) => s + o.total, 0);
  const counterSales = shop?.counterSales ?? [];
  const counterRevenue = counterSales.reduce((s, c) => s + c.amount, 0);
  const posInvoicesTotal = state.invoices.reduce((s, inv) => s + inv.grandTotal, 0);
  const expenses = shop?.expenses ?? [];
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const grossRevenue = onlineRevenue + counterRevenue;
  const netProfit = grossRevenue - totalExpenses;

  const orgEvents = [...events, ...state.customEvents].filter(
    (e) => e.organizationId === org?.id || (org?.linkedHostId && e.host.id === org.linkedHostId)
  );
  const stallParticipations = state.bookings.filter(
    (b) => (org && b.vendorOrgId === org.id) || b.sellerId === state.actorId
  );

  function downloadCsvReport() {
    const rows = [
      ["Metric", "Value (INR / Count)"],
      ["Organization", org?.name || orgSlug],
      ["Shareable Website Route", `/${orgSlug}/website`],
      ["Online Orders Count", String(orders.length)],
      ["Online Revenue (INR)", String(onlineRevenue)],
      ["Delivered Revenue (INR)", String(deliveredRevenue)],
      ["POS Counter Sales (INR)", String(counterRevenue)],
      ["POS Invoices Total (INR)", String(posInvoicesTotal)],
      ["Expenses (INR)", String(totalExpenses)],
      ["Net Profit (INR)", String(netProfit)],
      ["Storage Used", formatBytes(usage?.storageUsedBytes ?? 0)],
      ["Storage Quota", formatBytes(usage?.storageQuotaBytes ?? 0)],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${orgSlug}-gate-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <WorkspaceShell
      orgSlug={orgSlug}
      section="reports"
      title={`${org?.name || orgSlug} · Reports & Analytics`}
      subtitle="Unified business, event participation, POS, and domain storage analytics"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-600">
          Real-time ledger reconciled across Online Orders, Counter POS, and Event Stalls.
        </p>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="rounded-xl border border-[#ECE5D8] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#FCF7EF] cursor-pointer"
        >
          Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Gross Revenue</p>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] font-mono">{inr(grossRevenue)}</p>
          <p className="mt-1 text-[11px] text-slate-500">{orders.length} online orders · {counterSales.length} counter entries</p>
        </div>
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Delivered Settlement</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700 font-mono">{inr(deliveredRevenue)}</p>
          <p className="mt-1 text-[11px] text-slate-500">POS Billed: {inr(posInvoicesTotal)}</p>
        </div>
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Operating Expenses</p>
          <p className="mt-2 text-2xl font-extrabold text-[#E23744] font-mono">{inr(totalExpenses)}</p>
          <p className="mt-1 text-[11px] text-slate-500">{expenses.length} expense items</p>
        </div>
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Net Profit</p>
          <p className={`mt-2 text-2xl font-extrabold font-mono ${netProfit >= 0 ? "text-emerald-700" : "text-[#E23744]"}`}>
            {inr(netProfit)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Est. monthly plan: {inr(usage?.estimatedMonthlyInr ?? 0)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Channel Revenue Breakdown</h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Online Storefront &amp; Marketplace Orders</span>
              <span className="font-mono font-bold text-[#0F172A]">{inr(onlineRevenue)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Offline POS &amp; Event Counter Sales</span>
              <span className="font-mono font-bold text-[#0F172A]">{inr(counterRevenue)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Stall Participations / Event Bookings</span>
              <span className="font-mono font-bold text-[#0F172A]">{stallParticipations.length} bookings</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Hosted Events Managed</span>
              <span className="font-mono font-bold text-[#0F172A]">{orgEvents.length} events</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Domain Storage &amp; Resource Metering</h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Storage Used / Quota</span>
              <span className="font-mono font-bold text-[#0F172A]">
                {formatBytes(usage?.storageUsedBytes ?? 0)} / {formatBytes(usage?.storageQuotaBytes ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Uploaded Vault Media Files</span>
              <span className="font-mono font-bold text-[#0F172A]">{usage?.mediaCount ?? 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Saved Design Studio Projects</span>
              <span className="font-mono font-bold text-[#0F172A]">{usage?.designProjectCount ?? 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] px-3.5 py-2.5">
              <span className="font-semibold text-slate-700">Storage Overage Charge</span>
              <span className="font-mono font-bold text-[#0F172A]">{inr(usage?.overageFeeInr ?? 0)} / mo</span>
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
